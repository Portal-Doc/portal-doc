import { ChangeDetectionStrategy, Component, ElementRef, OnInit, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { StoreService } from '../../core/store.service';
import { Appointment, PatientSummary } from '../../core/models';
import { CATEGORY_ICON, errorMessage, fmtDate, fmtLongDate, fmtRelativeDay, fmtTime, fullName, greeting, timeAgo } from '../../core/format';
import { IconComponent } from '../../shared/icon.component';
import { AvatarComponent } from '../../shared/avatar.component';

const WEEK_MS = 7 * 86400000;

interface UpcomingItem { a: Appointment; p: PatientSummary }

interface AttentionItem {
  key: string;
  name: string;
  color: string;
  title: string;
  detail: string;
  icon: string;
  tone: 'danger' | 'clinic';
  action: string;
  link: string[];
  query?: Record<string, string>;
}

@Component({
  selector: 'pd-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IconComponent, AvatarComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements OnInit {
  private api = inject(ApiService);
  readonly store = inject(StoreService);

  readonly loading = signal(true);
  readonly error = signal('');
  readonly patients = signal<PatientSummary[]>([]);
  readonly apptsSection = viewChild<ElementRef<HTMLElement>>('appts');

  readonly greeting = greeting();
  readonly today = fmtLongDate(new Date().toISOString());
  readonly firstName = computed(() => (this.store.me()?.name ?? '').replace(/^(Dra?\.?\s+)/i, '').split(' ')[0] || '');

  readonly fullName = fullName;
  readonly fmtTime = fmtTime;

  constructor() {
    // Recarga si se crea un paciente desde el modal global
    effect(() => {
      if (this.store.patientsVersion() > 0) untracked(() => this.load(false));
    });
  }

  ngOnInit(): void {
    this.load(true);
  }

  load(showSkeleton = true): void {
    if (showSkeleton) this.loading.set(true);
    this.error.set('');
    this.api.patients().subscribe({
      next: (p) => {
        this.patients.set(p);
        this.loading.set(false);
      },
      error: (e) => {
        this.error.set(errorMessage(e, 'No se ha podido cargar el resumen de hoy.'));
        this.loading.set(false);
      },
    });
    this.store.refreshInquiries();
  }

  /** Pacientes cuyo siguiente paso depende de la clínica, los que más llevan esperando primero. */
  readonly waitingOnClinic = computed(() =>
    this.patients().filter((p) => p.actor === 'clinic').sort((a, b) => b.daysInStage - a.daysInStage),
  );

  private readonly upcoming = computed<UpcomingItem[]>(() => {
    const from = Date.now() - 3600_000;
    const to = Date.now() + WEEK_MS;
    return this.patients()
      .filter((p) => p.nextAppointment && +new Date(p.nextAppointment.date) >= from && +new Date(p.nextAppointment.date) <= to)
      .map((p) => ({ a: p.nextAppointment as Appointment, p }))
      .sort((x, y) => +new Date(x.a.date) - +new Date(y.a.date));
  });

  readonly upcomingCount = computed(() => this.upcoming().length);
  readonly todayCount = computed(() => this.upcoming().filter((x) => fmtRelativeDay(x.a.date) === 'Hoy').length);

  readonly attention = computed<AttentionItem[]>(() => {
    const items: AttentionItem[] = [];
    const urgent = this.store.openInquiries().filter((i) => i.priority === 'urgent');
    const withUrgent = new Set(urgent.map((i) => i.patientId));
    for (const i of urgent) {
      items.push({
        key: 'i' + i.id, name: i.patientName, color: i.patientAvatarColor,
        title: i.reason + (i.severity != null ? ` · intensidad ${i.severity}/10` : ''),
        detail: `Consulta urgente · ${timeAgo(i.createdAt)}`, icon: CATEGORY_ICON[i.category], tone: 'danger',
        action: 'Responder', link: ['/consultas'], query: { id: i.id },
      });
    }
    for (const p of this.waitingOnClinic().filter((x) => !withUrgent.has(x.id))) {
      items.push({
        key: 'p' + p.id, name: fullName(p), color: p.avatarColor,
        title: `Espera a la clínica · ${p.currentStage}`,
        detail: `${p.journeyTitle} · ${p.daysInStage === 1 ? '1 día' : p.daysInStage + ' días'} en esta etapa`,
        icon: 'hourglass', tone: 'clinic', action: 'Actualizar estado', link: ['/pacientes', p.id],
      });
    }
    return items;
  });

  readonly appointments = computed(() => {
    const groups: { day: string; date: string; items: UpcomingItem[] }[] = [];
    for (const it of this.upcoming()) {
      const day = fmtRelativeDay(it.a.date);
      let g = groups.find((x) => x.day === day);
      if (!g) groups.push((g = { day, date: fmtDate(it.a.date, { day: 'numeric', month: 'long' }), items: [] }));
      g.items.push(it);
    }
    return groups;
  });

  scrollToAppointments(): void {
    this.apptsSection()?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
