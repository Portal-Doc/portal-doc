import { ChangeDetectionStrategy, Component, OnInit, computed, effect, inject, signal, untracked } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { StoreService } from '../../core/store.service';
import { Actor, Patient, PatientSummary } from '../../core/models';
import { ACTOR_LABEL, errorMessage, fmtRelativeDay, fmtTime, fullName, timeAgo } from '../../core/format';
import { IconComponent } from '../../shared/icon.component';
import { AvatarComponent } from '../../shared/avatar.component';
import { ActorChipComponent } from '../../shared/actor-chip.component';
import { StageBarComponent } from '../../shared/stage-bar.component';

type SortKey = 'name' | 'stage' | 'days' | 'appointment' | 'inquiries' | 'activity';

@Component({
  selector: 'pd-patients',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent, AvatarComponent, ActorChipComponent, StageBarComponent],
  templateUrl: './patients.component.html',
  styleUrl: './patients.component.scss',
})
export class PatientsComponent implements OnInit {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  readonly store = inject(StoreService);

  readonly loading = signal(true);
  readonly error = signal('');
  readonly all = signal<PatientSummary[]>([]);

  readonly q = signal('');
  readonly journey = signal('');
  readonly actor = signal<Actor | ''>('');
  readonly attention = signal<Patient['attention'] | ''>('');
  readonly sort = signal<{ key: SortKey; dir: 1 | -1 }>({ key: 'activity', dir: -1 });

  readonly fullName = fullName;
  readonly timeAgo = timeAgo;
  readonly fmtRelativeDay = fmtRelativeDay;
  readonly fmtTime = fmtTime;
  readonly actorLabel = ACTOR_LABEL;
  readonly actors: (Actor | '')[] = ['', 'clinic', 'patient', 'none'];

  constructor() {
    effect(() => {
      if (this.store.patientsVersion() > 0) untracked(() => this.load(false));
    });
  }

  ngOnInit(): void {
    const qp = this.route.snapshot.queryParamMap;
    this.q.set(qp.get('q') ?? '');
    this.journey.set(qp.get('templateId') ?? '');
    this.actor.set((qp.get('actor') as Actor) ?? '');
    this.attention.set((qp.get('attention') as Patient['attention']) ?? '');
    this.load();
  }

  load(skeleton = true): void {
    if (skeleton) this.loading.set(true);
    this.error.set('');
    this.api.patients().subscribe({
      next: (p) => { this.all.set(p); this.loading.set(false); },
      error: (e) => { this.error.set(errorMessage(e, 'No se ha podido cargar la lista de pacientes.')); this.loading.set(false); },
    });
  }

  private templateName = computed(() => this.store.templates().find((t) => t.id === this.journey())?.name ?? '');

  /** Filtrado antes de aplicar el actor (para contar por actor). */
  private base = computed(() => {
    const q = this.q().trim().toLowerCase();
    const tn = this.templateName();
    const att = this.attention();
    return this.all().filter((p) => {
      if (tn && p.journeyTitle !== tn) return false;
      if (att && p.attention !== att) return false;
      if (q) {
        const hay = `${p.firstName} ${p.lastName} ${p.email} ${p.phone} ${p.journeyTitle}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  });

  readonly actorCounts = computed(() => {
    const c: Record<string, number> = { '': 0, clinic: 0, patient: 0, none: 0 };
    for (const p of this.base()) { c[''] = (c[''] ?? 0) + 1; c[p.actor] = (c[p.actor] ?? 0) + 1; }
    return c;
  });

  readonly highCount = computed(() => this.all().filter((p) => p.attention === 'high').length);

  readonly rows = computed(() => {
    const a = this.actor();
    const { key, dir } = this.sort();
    const list = this.base().filter((p) => !a || p.actor === a);
    const val = (p: PatientSummary): number | string => {
      switch (key) {
        case 'name': return `${p.lastName} ${p.firstName}`.toLowerCase();
        case 'stage': return p.progress;
        case 'days': return p.daysInStage;
        case 'appointment': return p.nextAppointment ? +new Date(p.nextAppointment.date) : Number.MAX_SAFE_INTEGER * dir;
        case 'inquiries': return p.openInquiries;
        default: return +new Date(p.lastActivityAt);
      }
    };
    return [...list].sort((x, y) => {
      const ax = val(x), by = val(y);
      if (ax < by) return -1 * dir;
      if (ax > by) return 1 * dir;
      return 0;
    });
  });

  readonly hasFilters = computed(() => !!(this.q() || this.journey() || this.actor() || this.attention()));

  typicalDays(p: PatientSummary): number | null {
    const t = this.store.templates().find((x) => x.name === p.journeyTitle);
    return t?.stages[p.currentStageIndex]?.typicalDays ?? null;
  }

  isOverdue(p: PatientSummary): boolean {
    const t = this.typicalDays(p);
    return t != null && p.daysInStage > t;
  }

  setSort(key: SortKey): void {
    const s = this.sort();
    this.sort.set({ key, dir: s.key === key ? (s.dir === 1 ? -1 : 1) : key === 'name' || key === 'appointment' ? 1 : -1 });
  }

  sortIcon(key: SortKey): string {
    const s = this.sort();
    return s.key !== key ? 'arrow-up-down' : s.dir === 1 ? 'arrow-up' : 'arrow-down';
  }

  clearFilters(): void {
    this.q.set(''); this.journey.set(''); this.actor.set(''); this.attention.set('');
    this.syncUrl();
  }

  syncUrl(): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { q: this.q() || null, templateId: this.journey() || null, actor: this.actor() || null, attention: this.attention() || null },
      replaceUrl: true,
    });
  }

  open(p: PatientSummary): void {
    this.router.navigate(['/pacientes', p.id]);
  }
}
