import { Injectable } from '@nestjs/common';
import { DbService } from '../store/db.service';
import type { AnalyticsOverview, InquiryCategory } from './models';

const DAY = 86_400_000;
/** Minutos de recepción que cuesta, de media, resolver una duda por teléfono o WhatsApp */
const MINUTES_PER_CALL = 7;

const INSIGHTS: Record<InquiryCategory, string> = {
  treatment: 'Los pacientes preguntan cuánto dura esta fase: muestra un plazo estimado y avisa automáticamente al terminar.',
  billing: 'Concentra dudas de pago: añade el desglose y las opciones de financiación como instrucción de la etapa.',
  appointment: 'Muchas consultas son de citas: activa recordatorios y permite proponer cambio de cita desde la app.',
  symptom: 'Picos de síntomas en esta etapa: refuerza las instrucciones de cuidados y «qué es normal».',
  documents: 'Dudas sobre documentos: deja disponibles informes y justificantes al cerrar la etapa.',
  other: 'Consultas variadas: revisa si falta información general (horarios, parking, contacto).',
};

@Injectable()
export class AnalyticsService {
  constructor(private readonly db: DbService) {}

  overview(): AnalyticsOverview {
    const { inquiries, journeys, templates, phoneBaseline } = this.db.data;
    const now = Date.now();
    const last30 = inquiries.filter((i) => now - Date.parse(i.createdAt) <= 30 * DAY);

    // tiempo medio de primera respuesta
    const responseHours = inquiries
      .map((i) => {
        const first = i.messages.find((m) => m.from === 'clinic');
        return first ? (Date.parse(first.at) - Date.parse(i.createdAt)) / 3_600_000 : null;
      })
      .filter((h): h is number => h !== null);
    const avgResponseHours = responseHours.length ? responseHours.reduce((a, b) => a + b, 0) / responseHours.length : 0;

    const resolved30 = last30.filter((i) => i.status !== 'open').length;
    const callsAvoided30d = resolved30 + Math.round(journeys.length * 2.5); // + consultas de estado que el paciente ve sin llamar
    const active = journeys.filter((j) => !j.stages[j.stages.length - 1].completedAt);

    // agregados por etapa (título) y categoría
    const stageTitle = (journeyId: string, key: string) => journeys.find((j) => j.id === journeyId)?.stages.find((s) => s.key === key)?.title ?? key;
    const byStage = new Map<string, number>();
    const byCat = new Map<InquiryCategory, number>();
    for (const i of inquiries) {
      const t = stageTitle(i.journeyId, i.stageKey);
      byStage.set(t, (byStage.get(t) ?? 0) + 1);
      byCat.set(i.category, (byCat.get(i.category) ?? 0) + 1);
    }

    // duración típica vs real (media de etapas completadas + en curso)
    const durations = new Map<string, { typical: number[]; actual: number[] }>();
    for (const j of journeys) {
      for (const s of j.stages) {
        if (!s.startedAt || s.typicalDays > 60) continue;
        const end = s.completedAt ? Date.parse(s.completedAt) : now;
        const row = durations.get(s.title) ?? { typical: [], actual: [] };
        row.typical.push(s.typicalDays);
        row.actual.push((end - Date.parse(s.startedAt)) / DAY);
        durations.set(s.title, row);
      }
    }
    const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / (xs.length || 1);

    // semanas: portal (consultas reales) vs teléfono (línea base)
    const weeklyInquiries = phoneBaseline.map((w) => {
      const end = Date.parse(w.week) + DAY;
      const start = end - 7 * DAY;
      const portal = inquiries.filter((i) => {
        const t = Date.parse(i.createdAt);
        return t > start && t <= end;
      }).length;
      return { week: w.week, portal, phone: w.phone };
    });

    // puntos de fricción: consultas por paciente que ha pasado por la etapa
    const friction: AnalyticsOverview['frictionPoints'] = [];
    for (const tpl of templates) {
      const js = journeys.filter((j) => j.templateId === tpl.id);
      for (const st of tpl.stages) {
        const passed = js.filter((j) => j.stages.findIndex((s) => s.key === st.key) <= j.currentStageIndex).length;
        if (!passed) continue;
        const inStage = inquiries.filter((i) => js.some((j) => j.id === i.journeyId) && i.stageKey === st.key);
        if (inStage.length < 2) continue;
        const cats = new Map<InquiryCategory, number>();
        inStage.forEach((i) => cats.set(i.category, (cats.get(i.category) ?? 0) + 1));
        const top = [...cats.entries()].sort((a, b) => b[1] - a[1])[0][0];
        friction.push({ stage: st.title, journey: tpl.name, score: inStage.length / passed, insight: INSIGHTS[top] });
      }
    }
    const maxScore = Math.max(...friction.map((f) => f.score), 1);
    const frictionPoints = friction
      .map((f) => ({ ...f, score: Math.round((f.score / maxScore) * 100) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);

    return {
      kpis: {
        activePatients: active.length,
        openInquiries: inquiries.filter((i) => i.status === 'open').length,
        urgentInquiries: inquiries.filter((i) => i.status === 'open' && i.priority === 'urgent').length,
        avgResponseHours: Math.round(avgResponseHours * 10) / 10,
        callsAvoided30d,
        adminHoursSaved30d: Math.round((callsAvoided30d * MINUTES_PER_CALL) / 6) / 10,
        patientsWaitingOnClinic: active.filter((j) => j.status.actor === 'clinic').length,
        satisfaction: 4.7,
      },
      inquiriesByStage: [...byStage.entries()].map(([stage, count]) => ({ stage, count })).sort((a, b) => b.count - a.count).slice(0, 8),
      inquiriesByCategory: [...byCat.entries()].map(([category, count]) => ({ category, count })).sort((a, b) => b.count - a.count),
      stageDurations: [...durations.entries()]
        .map(([stage, r]) => ({ stage, typicalDays: Math.round(avg(r.typical) * 10) / 10, actualDays: Math.round(avg(r.actual) * 10) / 10 }))
        .sort((a, b) => b.actualDays - b.typicalDays - (a.actualDays - a.typicalDays))
        .slice(0, 8),
      weeklyInquiries,
      frictionPoints,
    };
  }
}
