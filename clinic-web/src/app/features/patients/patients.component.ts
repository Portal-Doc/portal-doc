import { ChangeDetectionStrategy, Component, OnInit, computed, effect, inject, signal, untracked } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { StoreService } from '../../core/store.service';
import { PatientSummary } from '../../core/models';
import { errorMessage, fmtRelativeDay, fmtTime, fullName } from '../../core/format';
import { IconComponent } from '../../shared/icon.component';
import { AvatarComponent } from '../../shared/avatar.component';
import { ActorChipComponent } from '../../shared/actor-chip.component';
import { StageBarComponent } from '../../shared/stage-bar.component';

type View = 'todos' | 'clinica' | 'atencion';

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
  readonly view = signal<View>('todos');

  readonly fullName = fullName;
  readonly fmtRelativeDay = fmtRelativeDay;
  readonly fmtTime = fmtTime;
  readonly views: { key: View; label: string }[] = [
    { key: 'todos', label: 'Todos' },
    { key: 'clinica', label: 'Le toca a la clínica' },
    { key: 'atencion', label: 'Requieren atención' },
  ];

  constructor() {
    effect(() => {
      if (this.store.patientsVersion() > 0) untracked(() => this.load(false));
    });
  }

  ngOnInit(): void {
    const qp = this.route.snapshot.queryParamMap;
    this.q.set(qp.get('q') ?? '');
    const v = qp.get('vista') as View | null;
    if (v && this.views.some((x) => x.key === v)) this.view.set(v);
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

  private matches(p: PatientSummary, v: View): boolean {
    if (v === 'clinica') return p.actor === 'clinic';
    if (v === 'atencion') return p.attention === 'high';
    return true;
  }

  /** Filtrado por búsqueda (antes de aplicar la vista, para poder contar). */
  private searched = computed(() => {
    const q = this.q().trim().toLowerCase();
    if (!q) return this.all();
    return this.all().filter((p) => `${p.firstName} ${p.lastName} ${p.email} ${p.phone}`.toLowerCase().includes(q));
  });

  readonly viewCounts = computed(() => {
    const c: Record<View, number> = { todos: 0, clinica: 0, atencion: 0 };
    for (const p of this.searched()) for (const v of this.views) if (this.matches(p, v.key)) c[v.key]++;
    return c;
  });

  /** Orden fijo y predecible: primero lo que requiere atención, luego lo que espera a la clínica, luego por nombre. */
  readonly rows = computed(() => {
    const v = this.view();
    const rank = (p: PatientSummary) => (p.attention === 'high' ? 0 : p.actor === 'clinic' ? 1 : 2);
    return this.searched()
      .filter((p) => this.matches(p, v))
      .sort((a, b) => rank(a) - rank(b) || `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`, 'es'));
  });

  readonly hasFilters = computed(() => !!this.q() || this.view() !== 'todos');

  private typicalDays(p: PatientSummary): number | null {
    const t = this.store.templates().find((x) => x.name === p.journeyTitle);
    return t?.stages[p.currentStageIndex]?.typicalDays ?? null;
  }

  /** Texto del aviso si la etapa va retrasada; vacío si va en plazo. */
  overdueText(p: PatientSummary): string {
    const t = this.typicalDays(p);
    return t != null && p.daysInStage > t ? `Etapa retrasada: lleva ${p.daysInStage} días (lo habitual son ${t})` : '';
  }

  setView(v: View): void {
    this.view.set(v);
    this.syncUrl();
  }

  clearFilters(): void {
    this.q.set('');
    this.view.set('todos');
    this.syncUrl();
  }

  syncUrl(): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { q: this.q() || null, vista: this.view() === 'todos' ? null : this.view() },
      replaceUrl: true,
    });
  }

  open(p: PatientSummary): void {
    this.router.navigate(['/pacientes', p.id]);
  }
}
