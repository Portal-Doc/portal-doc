import { ChangeDetectionStrategy, Component, HostListener, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { StoreService } from '../../core/store.service';
import { ToastService } from '../../core/toast.service';
import { Actor, JourneyTemplate, StageTemplate } from '../../core/models';
import { ACTOR_LABEL, ACTOR_PATIENT_VIEW, errorMessage } from '../../core/format';
import { IconComponent } from '../../shared/icon.component';

const COLORS = ['#0F766E', '#4F46E5', '#DB2777', '#D97706', '#0284C7', '#7C3AED', '#16A34A', '#DC2626'];
const ICONS = ['tooth', 'smile', 'bone', 'heart-pulse', 'eye', 'baby', 'sparkles', 'stethoscope', 'syringe', 'person-standing'];

function slug(s: string): string {
  const base = s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24);
  return `${base || 'etapa'}-${Math.random().toString(36).slice(2, 6)}`;
}

function emptyStage(n: number): StageTemplate {
  return {
    key: slug(`etapa-${n}`),
    title: `Nueva etapa ${n}`,
    description: '',
    typicalDays: 7,
    defaultHeadline: '',
    defaultActor: 'clinic',
    patientInstructions: [],
  };
}

@Component({
  selector: 'pd-journey-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, IconComponent],
  templateUrl: './journey-editor.component.html',
  styleUrl: './journey-editor.component.scss',
})
export class JourneyEditorComponent {
  private api = inject(ApiService);
  private store = inject(StoreService);
  private toast = inject(ToastService);
  private router = inject(Router);

  readonly id = input.required<string>();
  readonly isNew = computed(() => this.id() === 'nuevo');

  readonly loading = signal(true);
  readonly error = signal('');
  readonly saving = signal(false);
  readonly tpl = signal<JourneyTemplate | null>(null);
  private original = signal('');
  readonly selected = signal(0);
  readonly confirmDelete = signal<number | null>(null);
  readonly newInstruction = signal('');
  readonly flash = signal<number | null>(null);
  readonly moreOptions = signal(false);

  readonly colors = COLORS;
  readonly icons = ICONS;
  readonly actors: Actor[] = ['clinic', 'patient', 'none'];
  readonly actorLabel = ACTOR_LABEL;
  readonly actorPatient = ACTOR_PATIENT_VIEW;

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => this.load(id));
    });
  }

  load(id: string): void {
    this.error.set('');
    this.selected.set(0);
    if (id === 'nuevo') {
      const t: JourneyTemplate = { id: '', name: '', specialty: '', color: COLORS[0]!, icon: 'stethoscope', stages: [emptyStage(1)] };
      t.stages[0]!.title = 'Consulta inicial';
      this.tpl.set(t);
      this.original.set(JSON.stringify(t));
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    this.api.template(id).subscribe({
      next: (t) => {
        const copy = structuredClone(t);
        this.tpl.set(copy);
        this.original.set(JSON.stringify(copy));
        this.loading.set(false);
      },
      error: (e) => { this.error.set(errorMessage(e, 'No se ha podido cargar el tratamiento.')); this.loading.set(false); },
    });
  }

  readonly dirty = computed(() => !!this.tpl() && JSON.stringify(this.tpl()) !== this.original());
  readonly stage = computed(() => this.tpl()?.stages[this.selected()] ?? null);
  readonly totalDays = computed(() => this.tpl()?.stages.reduce((a, s) => a + (+s.typicalDays || 0), 0) ?? 0);
  readonly valid = computed(() => {
    const t = this.tpl();
    return !!t && !!t.name.trim() && t.stages.length > 0 && t.stages.every((s) => s.title.trim());
  });

  // ---------- Edición ----------
  selectStage(i: number): void {
    if (i !== this.selected()) this.moreOptions.set(false);
    this.selected.set(i);
  }

  setField<K extends keyof JourneyTemplate>(key: K, value: JourneyTemplate[K]): void {
    this.tpl.update((t) => (t ? { ...t, [key]: value } : t));
  }

  setStage<K extends keyof StageTemplate>(key: K, value: StageTemplate[K]): void {
    const i = this.selected();
    this.tpl.update((t) => {
      if (!t) return t;
      const stages = t.stages.map((s, idx) => (idx === i ? { ...s, [key]: value } : s));
      return { ...t, stages };
    });
  }

  move(i: number, dir: -1 | 1): void {
    const j = i + dir;
    this.tpl.update((t) => {
      if (!t || j < 0 || j >= t.stages.length) return t;
      const stages = [...t.stages];
      [stages[i], stages[j]] = [stages[j]!, stages[i]!];
      return { ...t, stages };
    });
    if (this.selected() === i) this.selected.set(j);
    else if (this.selected() === j) this.selected.set(i);
    this.flash.set(j);
    setTimeout(() => this.flash.set(null), 600);
  }

  addStage(): void {
    const n = (this.tpl()?.stages.length ?? 0) + 1;
    const insertAt = Math.min(this.selected() + 1, n - 1);
    this.tpl.update((t) => {
      if (!t) return t;
      const stages = [...t.stages];
      stages.splice(insertAt, 0, emptyStage(n));
      return { ...t, stages };
    });
    this.selected.set(insertAt);
  }

  removeStage(i: number): void {
    this.tpl.update((t) => (t ? { ...t, stages: t.stages.filter((_, idx) => idx !== i) } : t));
    this.confirmDelete.set(null);
    this.selected.set(Math.max(0, Math.min(this.selected(), (this.tpl()?.stages.length ?? 1) - 1)));
  }

  addInstruction(): void {
    const v = this.newInstruction().trim();
    if (!v) return;
    this.setStage('patientInstructions', [...(this.stage()?.patientInstructions ?? []), v]);
    this.newInstruction.set('');
  }

  updateInstruction(idx: number, v: string): void {
    this.setStage('patientInstructions', (this.stage()?.patientInstructions ?? []).map((x, i) => (i === idx ? v : x)));
  }

  removeInstruction(idx: number): void {
    this.setStage('patientInstructions', (this.stage()?.patientInstructions ?? []).filter((_, i) => i !== idx));
  }

  discard(): void {
    const o = this.original();
    if (o) this.tpl.set(JSON.parse(o));
    this.selected.set(0);
  }

  // ---------- Guardar ----------
  save(): void {
    const t = this.tpl();
    if (!t || !this.valid()) {
      this.toast.error('Pon un nombre al tratamiento y un título a cada etapa.');
      return;
    }
    const clean: JourneyTemplate = {
      ...t,
      name: t.name.trim(),
      specialty: t.specialty.trim(),
      stages: t.stages.map((s) => ({
        ...s,
        title: s.title.trim(),
        typicalDays: Math.max(0, Math.round(+s.typicalDays || 0)),
        patientInstructions: s.patientInstructions.map((x) => x.trim()).filter(Boolean),
      })),
    };
    this.saving.set(true);
    if (this.isNew()) {
      const { id: _id, activePatients: _a, ...body } = clean;
      this.api.createTemplate(body).subscribe({
        next: (created) => {
          this.saving.set(false);
          this.original.set(JSON.stringify(this.tpl()));
          this.toast.success(`Tratamiento «${created.name}» creado`);
          this.store.refreshTemplates();
          this.router.navigate(['/tratamientos', created.id], { replaceUrl: true });
        },
        error: (e) => { this.saving.set(false); this.toast.error(errorMessage(e, 'No se ha podido crear el tratamiento.')); },
      });
    } else {
      this.api.saveTemplate(clean).subscribe({
        next: (saved) => {
          this.saving.set(false);
          const copy = structuredClone(saved);
          this.tpl.set(copy);
          this.original.set(JSON.stringify(copy));
          this.toast.success('Tratamiento guardado. Se aplicará a los nuevos pacientes.');
          this.store.refreshTemplates();
        },
        error: (e) => { this.saving.set(false); this.toast.error(errorMessage(e, 'No se ha podido guardar el tratamiento.')); },
      });
    }
  }

  @HostListener('document:keydown', ['$event'])
  onKey(e: KeyboardEvent): void {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      if (this.dirty() && !this.saving()) this.save();
    }
  }
}
