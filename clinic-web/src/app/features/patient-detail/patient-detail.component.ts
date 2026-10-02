import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { StoreService } from '../../core/store.service';
import { ToastService } from '../../core/toast.service';
import { Actor, CheckIn, Inquiry, Patient, PatientJourney, UpdateStatusDto } from '../../core/models';
import {
  ACTOR_LONG, ATTENTION_LABEL, age, dayDiff, errorMessage, fmtDate, fromDateInput, fullName, timeAgo, toDateInput,
} from '../../core/format';
import { IconComponent } from '../../shared/icon.component';
import { AvatarComponent } from '../../shared/avatar.component';
import { ActorChipComponent } from '../../shared/actor-chip.component';
import { PhonePreviewComponent } from './phone-preview.component';
import { DetailTasksComponent } from './detail-tasks.component';
import { DetailInstructionsComponent } from './detail-instructions.component';
import { DetailDocumentsComponent } from './detail-documents.component';
import { DetailAppointmentsComponent } from './detail-appointments.component';
import { DetailFollowupComponent } from './detail-followup.component';
import { DetailInquiriesComponent } from './detail-inquiries.component';
import { StatusDraft } from './detail.types';

type Tab = 'tareas' | 'instrucciones' | 'documentos' | 'citas' | 'seguimiento' | 'consultas';


@Component({
  selector: 'pd-patient-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule, RouterLink, IconComponent, AvatarComponent, ActorChipComponent, PhonePreviewComponent,
    DetailTasksComponent, DetailInstructionsComponent, DetailDocumentsComponent, DetailAppointmentsComponent,
    DetailFollowupComponent, DetailInquiriesComponent,
  ],
  templateUrl: './patient-detail.component.html',
  styleUrl: './patient-detail.component.scss',
})
export class PatientDetailComponent {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  readonly store = inject(StoreService);

  readonly id = input.required<string>();

  readonly loading = signal(true);
  readonly error = signal('');
  readonly patient = signal<Patient | null>(null);
  readonly journey = signal<PatientJourney | null>(null);
  readonly checkins = signal<CheckIn[]>([]);
  readonly inquiries = signal<Inquiry[]>([]);

  readonly tab = signal<Tab>('tareas');
  readonly confirm = signal<'advance' | 'back' | null>(null);
  readonly moving = signal(false);

  readonly draft = signal<StatusDraft>({ headline: '', detail: '', actor: 'clinic', nextStep: '', estimatedDate: '' });
  readonly savingStatus = signal(false);

  readonly fullName = fullName;
  readonly timeAgo = timeAgo;
  readonly fmtDate = fmtDate;
  readonly actorLong = ACTOR_LONG;
  readonly attentionLabel = ATTENTION_LABEL;
  readonly actors: Actor[] = ['clinic', 'patient', 'none'];

  constructor() {
    const t = this.route.snapshot.queryParamMap.get('tab') as Tab | null;
    if (t) this.tab.set(t);
    // Recarga al cambiar de paciente (p. ej. desde la búsqueda global)
    effect(() => {
      this.id();
      untracked(() => {
        this.confirm.set(null);
        this.load();
      });
    });
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    const id = this.id();
    forkJoin({
      patient: this.api.patient(id),
      journey: this.api.patientJourney(id),
      checkins: this.api.patientCheckins(id),
      inquiries: this.api.patientInquiries(id),
    }).subscribe({
      next: (r) => {
        this.patient.set(r.patient);
        this.setJourney(r.journey);
        this.checkins.set(r.checkins);
        this.inquiries.set(r.inquiries);
        if (!this.route.snapshot.queryParamMap.get('tab')) {
          if (r.inquiries.some((i) => i.status === 'open' && i.priority === 'urgent')) this.tab.set('consultas');
          else if (r.checkins.some((c) => c.flagged)) this.tab.set('seguimiento');
        }
        this.loading.set(false);
      },
      error: (e) => {
        this.error.set(errorMessage(e, 'No se ha podido cargar la ficha del paciente.'));
        this.loading.set(false);
      },
    });
  }

  /** Actualiza el journey y reinicia el borrador del estado visible. */
  setJourney(j: PatientJourney, resetDraft = true): void {
    this.journey.set(j);
    if (resetDraft) this.draft.set(this.fromStatus(j));
  }

  private fromStatus(j: PatientJourney): StatusDraft {
    return {
      headline: j.status.headline ?? '',
      detail: j.status.detail ?? '',
      actor: j.status.actor ?? 'clinic',
      nextStep: j.status.nextStep ?? '',
      estimatedDate: toDateInput(j.status.estimatedDate),
    };
  }

  /** Cuando un sub-panel actualiza el journey no se pisa el borrador si hay cambios sin publicar. */
  onJourneyUpdated(j: PatientJourney): void {
    this.setJourney(j, !this.dirty());
  }

  // ---------- Derivados ----------
  readonly name = computed(() => (this.patient() ? fullName(this.patient()!) : ''));
  readonly age = computed(() => age(this.patient()?.birthDate));
  readonly professional = computed(() => this.store.professional(this.journey()?.professionalId));
  readonly template = computed(() => this.store.templates().find((t) => t.id === this.journey()?.templateId));
  readonly currentStage = computed(() => {
    const j = this.journey();
    return j ? j.stages[j.currentStageIndex] ?? null : null;
  });
  readonly nextStage = computed(() => {
    const j = this.journey();
    return j ? j.stages[j.currentStageIndex + 1] ?? null : null;
  });
  readonly prevStage = computed(() => {
    const j = this.journey();
    return j ? j.stages[j.currentStageIndex - 1] ?? null : null;
  });
  readonly daysInStage = computed(() => {
    const s = this.currentStage();
    return s?.startedAt ? Math.max(0, dayDiff(new Date(), new Date(s.startedAt))) : 0;
  });

  readonly steps = computed(() => {
    const j = this.journey();
    if (!j) return [];
    return j.stages.map((s, i) => {
      let meta = `~${s.typicalDays} d`;
      let over = false;
      if (s.status === 'done' && s.startedAt && s.completedAt) {
        const d = Math.max(0, dayDiff(new Date(s.completedAt), new Date(s.startedAt)));
        meta = `${d} d · ${fmtDate(s.completedAt)}`;
      } else if (s.status === 'current') {
        const d = this.daysInStage();
        over = d > s.typicalDays;
        meta = `Día ${d + 1} de ~${s.typicalDays}`;
      }
      return { ...s, i, meta, over };
    });
  });

  readonly dirty = computed(() => {
    const j = this.journey();
    if (!j) return false;
    const a = this.draft();
    const b = this.fromStatus(j);
    return a.headline !== b.headline || a.detail !== b.detail || a.actor !== b.actor || a.nextStep !== b.nextStep || a.estimatedDate !== b.estimatedDate;
  });

  readonly updatedBy = computed(() => this.store.professional(this.journey()?.status.updatedBy)?.name ?? '');

  readonly counts = computed(() => {
    const j = this.journey();
    return {
      tareas: j?.actions.filter((a) => !a.done).length ?? 0,
      instrucciones: j?.instructions.filter((i) => !i.readAt).length ?? 0,
      documentos: j?.documents.filter((d) => d.status === 'pending').length ?? 0,
      citas: j?.appointments.filter((a) => new Date(a.date).getTime() > Date.now()).length ?? 0,
      seguimiento: this.checkins().filter((c) => c.flagged).length,
      consultas: this.inquiries().filter((i) => i.status === 'open').length,
    };
  });

  readonly tabs: { key: Tab; label: string; icon: string; tone?: 'danger' }[] = [
    { key: 'tareas', label: 'Tareas', icon: 'list-checks' },
    { key: 'instrucciones', label: 'Instrucciones', icon: 'clipboard-list' },
    { key: 'documentos', label: 'Documentos', icon: 'file-text' },
    { key: 'citas', label: 'Citas', icon: 'calendar' },
    { key: 'seguimiento', label: 'Seguimiento', icon: 'activity', tone: 'danger' },
    { key: 'consultas', label: 'Consultas', icon: 'messages-square', tone: 'danger' },
  ];

  readonly nextAppointment = computed(() =>
    [...(this.journey()?.appointments ?? [])]
      .filter((a) => new Date(a.date).getTime() > Date.now() - 3600_000)
      .sort((a, b) => +new Date(a.date) - +new Date(b.date))[0] ?? null,
  );

  // ---------- Etapas ----------
  askMove(kind: 'advance' | 'back'): void {
    this.confirm.set(kind);
  }

  doMove(): void {
    const j = this.journey();
    const kind = this.confirm();
    if (!j || !kind) return;
    this.moving.set(true);
    const target = kind === 'advance' ? this.nextStage() : this.prevStage();
    (kind === 'advance' ? this.api.advance(j.id) : this.api.back(j.id)).subscribe({
      next: (nj) => {
        this.moving.set(false);
        this.confirm.set(null);
        this.setJourney(nj);
        this.toast.success(kind === 'advance' ? `Etapa avanzada a «${target?.title ?? ''}». El paciente ya lo ve.` : `Etapa devuelta a «${target?.title ?? ''}».`);
        this.store.patientsVersion.update((v) => v + 1);
      },
      error: (e) => {
        this.moving.set(false);
        this.toast.error(errorMessage(e, 'No se ha podido cambiar la etapa.'));
      },
    });
  }

  // ---------- Estado visible ----------
  patch<K extends keyof StatusDraft>(key: K, value: StatusDraft[K]): void {
    this.draft.update((d) => ({ ...d, [key]: value }));
  }

  resetDraft(): void {
    const j = this.journey();
    if (j) this.draft.set(this.fromStatus(j));
  }

  useStageDefaults(): void {
    const j = this.journey();
    const st = this.template()?.stages.find((s) => s.key === this.currentStage()?.key) ?? this.template()?.stages[j?.currentStageIndex ?? 0];
    if (!st) return;
    const next = this.nextStage();
    const est = new Date();
    est.setDate(est.getDate() + Math.max(0, st.typicalDays - this.daysInStage()));
    this.draft.update((d) => ({
      ...d,
      headline: st.defaultHeadline,
      detail: st.description,
      actor: st.defaultActor,
      nextStep: next ? `Siguiente etapa: ${next.title}` : 'Fin del tratamiento',
      estimatedDate: toDateInput(est.toISOString()),
    }));
  }

  publishStatus(): void {
    const j = this.journey();
    if (!j) return;
    const d = this.draft();
    if (!d.headline.trim()) { this.toast.error('El titular no puede estar vacío.'); return; }
    const dto: UpdateStatusDto = {
      headline: d.headline.trim(),
      detail: d.detail.trim(),
      actor: d.actor,
      nextStep: d.nextStep.trim(),
      estimatedDate: fromDateInput(d.estimatedDate),
    };
    this.savingStatus.set(true);
    this.api.updateStatus(j.id, dto).subscribe({
      next: (nj) => {
        this.savingStatus.set(false);
        this.setJourney(nj);
        this.toast.success('Estado publicado. El paciente ya ve la actualización.');
        this.store.patientsVersion.update((v) => v + 1);
      },
      error: (e) => {
        this.savingStatus.set(false);
        this.toast.error(errorMessage(e, 'No se ha podido publicar el estado.'));
      },
    });
  }

  setTab(t: Tab): void {
    this.tab.set(t);
    this.router.navigate([], { relativeTo: this.route, queryParams: { tab: t }, replaceUrl: true });
  }

  onInquiriesChanged(list: Inquiry[]): void {
    this.inquiries.set(list);
    this.store.refreshInquiries();
  }
}
