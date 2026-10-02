import type { CheckIn, Inquiry, JourneyStage, PatientJourney, StageTemplate } from './models';

/** Síntomas que, registrados en el diario, deben revisarse siempre por la clínica */
export const ALARM_SYMPTOMS = ['Fiebre', 'Calor en la zona', 'Sangrado abundante', 'Pus o mal olor', 'Hormigueo persistente'];

export function buildStages(templates: StageTemplate[], currentIndex: number): JourneyStage[] {
  return templates.map((t, i) => ({
    key: t.key,
    title: t.title,
    description: t.description,
    typicalDays: t.typicalDays,
    status: i < currentIndex ? 'done' : i === currentIndex ? 'current' : 'upcoming',
  }));
}

/** Progreso: etapas completadas + fracción de la actual según el tiempo transcurrido */
export function computeProgress(j: PatientJourney): number {
  const total = j.stages.length;
  if (!total) return 0;
  const cur = j.stages[j.currentStageIndex];
  let fraction = 0.5;
  if (cur?.startedAt && cur.typicalDays > 0) {
    const days = (Date.now() - Date.parse(cur.startedAt)) / 86_400_000;
    fraction = Math.min(0.9, Math.max(0.1, days / cur.typicalDays));
  }
  if (j.currentStageIndex === total - 1 && cur?.completedAt) return 100;
  return Math.round(((j.currentStageIndex + fraction) / total) * 100);
}

export function inquiryPriority(i: Pick<Inquiry, 'category' | 'severity' | 'reason'>): Inquiry['priority'] {
  if (i.category === 'symptom') {
    if ((i.severity ?? 0) >= 7 || /fiebre|sangrado/i.test(i.reason)) return 'urgent';
    return 'normal';
  }
  if (i.category === 'appointment' && /cambiar/i.test(i.reason)) return 'normal';
  if (i.category === 'other' || i.category === 'documents') return 'low';
  return 'normal';
}

export function isFlagged(c: Pick<CheckIn, 'pain' | 'symptoms'>): boolean {
  return c.pain >= 7 || c.symptoms.some((s) => ALARM_SYMPTOMS.includes(s));
}

export function daysBetween(fromIso: string | undefined, to = Date.now()): number {
  if (!fromIso) return 0;
  return Math.max(0, Math.floor((to - Date.parse(fromIso)) / 86_400_000));
}

/** Título corto legible para una instrucción: primera cláusula, cortada por palabra completa */
export function instructionTitle(text: string): string {
  const clause = text.split(/[:.;,]/)[0].trim();
  if (clause.length <= 44) return clause;
  const cut = clause.slice(0, 44);
  return cut.slice(0, cut.lastIndexOf(' ')).trim();
}
