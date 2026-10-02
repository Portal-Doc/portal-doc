import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import {
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonLabel,
  IonRefresher,
  IonRefresherContent,
  IonSegment,
  IonSegmentButton,
  IonTitle,
  IonToolbar,
  RefresherCustomEvent,
} from '@ionic/angular/standalone';
import { DOCUMENT_KIND, DOCUMENT_STATUS, INSTRUCTION_CATEGORY, instructionPreview, instructionTitle } from '../../core/catalog';
import { shortDate, time, weekdayShort } from '../../core/format';
import { Instruction, PatientDocument, PendingAction } from '../../core/models';
import { PatientStore } from '../../core/store.service';
import { AvatarButtonComponent } from '../../shared/avatar-button.component';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { ErrorStateComponent } from '../../shared/error-state.component';
import { InstructionOpener } from '../../shared/instruction-opener.service';
import { UiService } from '../../shared/ui.service';

type Tab = 'stages' | 'instructions' | 'documents';

/** Valores de `?ver=` para abrir directamente un segmento (p. ej. desde Inicio). */
const TAB_PARAM: Record<string, Tab> = { etapas: 'stages', indicaciones: 'instructions', documentos: 'documents' };

@Component({
  selector: 'pd-treatment',
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonContent,
    IonIcon,
    IonLabel,
    IonSegment,
    IonSegmentButton,
    IonRefresher,
    IonRefresherContent,
    AvatarButtonComponent,
    ErrorStateComponent,
    EmptyStateComponent,
  ],
  templateUrl: './treatment.page.html',
  styleUrl: './treatment.page.scss',
})
export class TreatmentPage {
  readonly store = inject(PatientStore);
  private opener = inject(InstructionOpener);
  private ui = inject(UiService);

  readonly tab = signal<Tab>('stages');
  readonly professional = computed(() =>
    this.store.professional(this.store.journey()?.professionalId),
  );
  readonly ring = computed(() => {
    const p = this.store.journey()?.progress ?? 0;
    const c = 2 * Math.PI * 26;
    return { c, offset: c * (1 - p / 100) };
  });

  /** Indicaciones en una sola lista: primero las importantes sin leer, luego el resto sin leer, luego las leídas. */
  readonly instructions = computed(() => {
    const rank = (i: Instruction) => (i.readAt ? 2 : i.important ? 0 : 1);
    return [...(this.store.journey()?.instructions ?? [])].sort((a, b) => rank(a) - rank(b));
  });

  readonly pendingDocs = computed(() =>
    (this.store.journey()?.documents ?? []).filter((d) => d.status === 'pending'),
  );
  readonly otherDocs = computed(() =>
    (this.store.journey()?.documents ?? []).filter((d) => d.status !== 'pending'),
  );

  readonly upcomingAppts = computed(() => {
    const now = Date.now() - 3_600_000;
    return this.store.sortedAppointments().filter((a) => new Date(a.date).getTime() >= now);
  });

  readonly insTitle = instructionTitle;
  readonly insPreview = instructionPreview;
  readonly insCat = (i: Instruction) => INSTRUCTION_CATEGORY[i.category] ?? INSTRUCTION_CATEGORY.general;
  readonly kind = DOCUMENT_KIND;
  readonly docStatus = DOCUMENT_STATUS;
  readonly f = { shortDate, time, weekdayShort };

  constructor() {
    inject(ActivatedRoute).queryParamMap.subscribe((q) => {
      const t = TAB_PARAM[q.get('ver') ?? ''];
      if (t) this.tab.set(t);
    });
  }

  onSegment(value: unknown): void {
    this.tab.set((value as Tab) ?? 'stages');
  }

  async refresh(ev: RefresherCustomEvent): Promise<void> {
    try {
      await this.store.load(true);
    } catch {
      await this.ui.error();
    } finally {
      ev.target.complete();
    }
  }

  retry(): void {
    this.store.load(true).catch(() => undefined);
  }

  duration(days: number): string {
    if (days <= 1) return 'Un día';
    if (days < 14) return `Unos ${days} días`;
    if (days < 60) return `Unas ${Math.round(days / 7)} semanas`;
    return `Unos ${Math.round(days / 30)} meses`;
  }

  async toggle(a: PendingAction): Promise<void> {
    try {
      await this.store.toggleAction(a.id, !a.done);
    } catch {
      await this.ui.error('No se ha podido guardar. Inténtalo otra vez.');
    }
  }

  openInstruction(i: Instruction): void {
    void this.opener.open(i);
  }

  async openDoc(d: PatientDocument): Promise<void> {
    if (d.status === 'pending') {
      await this.ui.toast(
        d.kind === 'consent' ? 'Puedes firmarlo en recepción' : 'Puedes entregarlo en recepción o desde Consultas',
        'information-circle',
        3200,
      );
    } else if (d.status === 'available') {
      await this.ui.toast('Pronto podrás descargarlo aquí', 'cloud-download');
    } else {
      await this.ui.toast('La clínica ya lo tiene', 'checkmark-circle');
    }
  }
}
