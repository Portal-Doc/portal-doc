import { ChangeDetectionStrategy, Component, OnInit, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { StoreService } from '../../core/store.service';
import { ActivityEvent, AnalyticsOverview, Appointment, PatientSummary } from '../../core/models';
import {
  ACTIVITY_ICON, CATEGORY_ICON, errorMessage, fmtDate, fmtLongDate, fmtNumber, fmtRelativeDay, fmtTime, fullName,
  greeting, timeAgo,
} from '../../core/format';
import { IconComponent } from '../../shared/icon.component';
import { AvatarComponent } from '../../shared/avatar.component';
import { SparklineComponent } from '../../shared/charts/sparkline.component';

interface AttentionItem {
  key: string;
  patientId: string;
  name: string;
  color: string;
  title: string;
  detail: string;
  icon: string;
  at?: string;
  tone: 'danger' | 'warning';
  link: string[];
  query?: Record<string, string>;
}

interface Kpi {
  label: string;
  value: string;
  unit?: string;
  icon: string;
  foot: string;
  delta?: { text: string; good: boolean; up: boolean };
  trend?: number[];
  tone?: 'danger';
  link?: string;
}

@Component({
  selector: 'pd-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IconComponent, AvatarComponent, SparklineComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements OnInit {
  private api = inject(ApiService);
  readonly store = inject(StoreService);

  readonly loading = signal(true);
  readonly error = signal('');
  readonly analytics = signal<AnalyticsOverview | null>(null);
  readonly patients = signal<PatientSummary[]>([]);
  readonly activity = signal<ActivityEvent[]>([]);
  readonly pipelineTemplate = signal<string>('');

  readonly greeting = greeting();
  readonly today = fmtLongDate(new Date().toISOString());
  readonly firstName = computed(() => (this.store.me()?.name ?? '').replace(/^(Dra?\.?\s+)/i, '').split(' ')[0] || '');
  readonly titleName = computed(() => this.store.me()?.name ?? '');

  readonly fullName = fullName;
  readonly timeAgo = timeAgo;
  readonly fmtTime = fmtTime;
  readonly activityIcon = ACTIVITY_ICON;

  constructor() {
    // Recarga si se crea un paciente desde el modal global
    effect(() => {
      if (this.store.patientsVersion() > 0) this.load(false);
    });
  }

  ngOnInit(): void {
    this.load(true);
  }

  load(showSkeleton = true): void {
    if (showSkeleton) this.loading.set(true);
    this.error.set('');
    forkJoin({
      analytics: this.api.analytics(),
      patients: this.api.patients(),
      activity: this.api.activity(8),
    }).subscribe({
      next: ({ analytics, patients, activity }) => {
        this.analytics.set(analytics);
        this.patients.set(patients);
        this.activity.set(activity);
        this.loading.set(false);
        if (!this.pipelineTemplate()) {
          const counts = new Map<string, number>();
          patients.forEach((p) => counts.set(p.journeyTitle, (counts.get(p.journeyTitle) ?? 0) + 1));
          const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
          const tpl = this.store.templates().find((t) => t.name === top) ?? this.store.templates()[0];
          if (tpl) this.pipelineTemplate.set(tpl.id);
        }
      },
      error: (e) => {
        this.error.set(errorMessage(e, 'No se ha podido cargar el panel.'));
        this.loading.set(false);
      },
    });
    this.store.refreshInquiries();
  }

  readonly kpis = computed<Kpi[]>(() => {
    const a = this.analytics();
    if (!a) return [];
    const k = a.kpis;
    const weeks = a.weeklyInquiries;
    const portal = weeks.map((w) => w.portal);
    const phone = weeks.map((w) => w.phone);
    const share = weeks.map((w) => (w.portal + w.phone ? Math.round((w.portal / (w.portal + w.phone)) * 100) : 0));
    const pct = (arr: number[]) => {
      if (arr.length < 2) return null;
      const prev = arr[arr.length - 2]!;
      const last = arr[arr.length - 1]!;
      if (!prev) return null;
      return Math.round(((last - prev) / prev) * 100);
    };
    const phoneDelta = pct(phone);
    const portalDelta = pct(portal);
    return [
      {
        label: 'Pacientes activos', value: fmtNumber(k.activePatients), icon: 'users',
        foot: `${fmtNumber(k.patientsWaitingOnClinic)} esperan a la clínica`, link: '/pacientes',
      },
      {
        label: 'Consultas abiertas', value: fmtNumber(k.openInquiries), icon: 'messages-square',
        foot: k.urgentInquiries ? `${fmtNumber(k.urgentInquiries)} urgentes sin responder` : 'Ninguna urgente',
        tone: k.urgentInquiries ? 'danger' : undefined, link: '/consultas',
      },
      {
        label: 'Tiempo de respuesta', value: fmtNumber(k.avgResponseHours, 1), unit: 'h', icon: 'timer',
        foot: 'Media · objetivo < 24 h',
        delta: { text: k.avgResponseHours <= 24 ? 'En objetivo' : 'Revisar', good: k.avgResponseHours <= 24, up: false },
      },
      {
        label: 'Llamadas evitadas', value: fmtNumber(k.callsAvoided30d), icon: 'phone-off',
        foot: '30 días · resueltas por el portal', trend: portal,
        delta: portalDelta != null ? { text: `${portalDelta > 0 ? '+' : ''}${portalDelta} % vs. semana ant.`, good: portalDelta >= 0, up: portalDelta >= 0 } : undefined,
      },
      {
        label: 'Horas ahorradas', value: fmtNumber(k.adminHoursSaved30d, 1), unit: 'h', icon: 'hourglass',
        foot: `30 días · ${share.at(-1) ?? 0} % de consultas por portal`, trend: share,
        delta: phoneDelta != null ? { text: `Teléfono ${phoneDelta > 0 ? '+' : ''}${phoneDelta} %`, good: phoneDelta <= 0, up: phoneDelta > 0 } : undefined,
      },
    ];
  });

  readonly attention = computed<AttentionItem[]>(() => {
    const items: AttentionItem[] = [];
    const urgent = this.store.openInquiries().filter((i) => i.priority === 'urgent');
    const withUrgent = new Set(urgent.map((i) => i.patientId));
    for (const i of urgent) {
      items.push({
        key: 'i' + i.id, patientId: i.patientId, name: i.patientName, color: i.patientAvatarColor,
        title: i.reason + (i.severity != null ? ` · intensidad ${i.severity}/10` : ''),
        detail: `Consulta urgente · ${i.stageTitle}`, icon: CATEGORY_ICON[i.category], at: i.createdAt, tone: 'danger',
        link: ['/consultas'], query: { id: i.id },
      });
    }
    for (const p of this.patients().filter((x) => x.attention === 'high' && !withUrgent.has(x.id))) {
      items.push({
        key: 'p' + p.id, patientId: p.id, name: fullName(p), color: p.avatarColor,
        title: p.openInquiries ? `${p.openInquiries} consulta${p.openInquiries > 1 ? 's' : ''} sin cerrar` : 'Revisar evolución del paciente',
        detail: `${p.journeyTitle} · ${p.currentStage}`, icon: 'triangle-alert', at: p.lastActivityAt, tone: 'warning',
        link: ['/pacientes', p.id],
      });
    }
    return items.slice(0, 7);
  });

  readonly pipelineTemplates = computed(() => this.store.templates().filter((t) => (t.activePatients ?? 1) > 0));

  readonly pipeline = computed(() => {
    const tpl = this.store.templates().find((t) => t.id === this.pipelineTemplate());
    if (!tpl) return [];
    const pts = this.patients().filter((p) => p.journeyTitle === tpl.name);
    return tpl.stages.map((s, idx) => {
      const inStage = pts.filter((p) => p.currentStageIndex === idx);
      return {
        key: s.key, title: s.title, typicalDays: s.typicalDays, patients: inStage,
        overdue: inStage.filter((p) => p.daysInStage > s.typicalDays).length,
        color: tpl.color,
      };
    });
  });

  readonly pipelineTotal = computed(() => this.pipeline().reduce((a, s) => a + s.patients.length, 0));

  readonly appointments = computed(() => {
    const list: { a: Appointment; p: PatientSummary }[] = [];
    const now = Date.now() - 60 * 60 * 1000;
    for (const p of this.patients()) {
      if (p.nextAppointment && new Date(p.nextAppointment.date).getTime() >= now) list.push({ a: p.nextAppointment, p });
    }
    list.sort((x, y) => +new Date(x.a.date) - +new Date(y.a.date));
    const groups: { day: string; date: string; items: typeof list }[] = [];
    for (const it of list.slice(0, 8)) {
      const day = fmtRelativeDay(it.a.date);
      let g = groups.find((x) => x.day === day);
      if (!g) groups.push((g = { day, date: fmtDate(it.a.date, { day: 'numeric', month: 'long' }), items: [] }));
      g.items.push(it);
    }
    return groups;
  });

  readonly todayCount = computed(() => this.appointments().find((g) => g.day === 'Hoy')?.items.length ?? 0);

  proName(id: string): string {
    return this.store.professional(id)?.name ?? '';
  }
}
