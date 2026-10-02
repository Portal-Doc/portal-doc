import { Component, computed, inject, signal } from '@angular/core';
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
import { daysFromToday, longDate, monthShort, relativeDay, shortDate, time, weekdayShort } from '../../core/format';
import { Instruction, JourneyStage, PatientDocument, PendingAction } from '../../core/models';
import { PatientStore } from '../../core/store.service';
import { AvatarButtonComponent } from '../../shared/avatar-button.component';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { ErrorStateComponent } from '../../shared/error-state.component';
import { InstructionOpener } from '../../shared/instruction-opener.service';
import { UiService } from '../../shared/ui.service';

type Tab = 'stages' | 'instructions' | 'documents' | 'appointments';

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

  readonly instructionGroups = computed(() => {
    const list = this.store.journey()?.instructions ?? [];
    const groups = new Map<Instruction['category'], Instruction[]>();
    for (const i of list) {
      if (!groups.has(i.category)) groups.set(i.category, []);
      groups.get(i.category)!.push(i);
    }
    return [...groups.entries()]
      .map(([key, items]) => ({
        key,
        meta: INSTRUCTION_CATEGORY[key] ?? INSTRUCTION_CATEGORY.general,
        items: items.sort((a, b) => Number(!!a.readAt) - Number(!!b.readAt)),
      }))
      .sort((a, b) => a.meta.order - b.meta.order);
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
  readonly pastAppts = computed(() => {
    const now = Date.now() - 3_600_000;
    return this.store
      .sortedAppointments()
      .filter((a) => new Date(a.date).getTime() < now)
      .reverse();
  });

  readonly insTitle = instructionTitle;
  readonly insPreview = instructionPreview;
  readonly kind = DOCUMENT_KIND;
  readonly docStatus = DOCUMENT_STATUS;
  readonly f = { shortDate, longDate, time, monthShort, weekdayShort, relativeDay };

  dayNum(d: string): number {
    return new Date(d).getDate();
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

  stageDates(s: JourneyStage): string {
    if (s.status === 'done' && s.completedAt) {
      return s.startedAt
        ? `${shortDate(s.startedAt)} – ${shortDate(s.completedAt)}`
        : `Completada el ${shortDate(s.completedAt)}`;
    }
    if (s.status === 'current' && s.startedAt) {
      const days = Math.max(0, -daysFromToday(s.startedAt));
      return `Desde el ${shortDate(s.startedAt)} · ${days === 0 ? 'hoy' : days === 1 ? 'hace 1 día' : `hace ${days} días`}`;
    }
    return '';
  }

  duration(days: number): string {
    if (!days) return 'Un día';
    if (days === 1) return '1 día aprox.';
    if (days < 14) return `${days} días aprox.`;
    if (days < 60) return `${Math.round(days / 7)} semanas aprox.`;
    return `${Math.round(days / 30)} meses aprox.`;
  }

  async toggle(a: PendingAction): Promise<void> {
    try {
      await this.store.toggleAction(a.id, !a.done);
    } catch {
      await this.ui.error('No hemos podido guardar el cambio. Inténtalo de nuevo.');
    }
  }

  openInstruction(i: Instruction): void {
    void this.opener.open(i);
  }

  async openDoc(d: PatientDocument): Promise<void> {
    if (d.status === 'pending') {
      await this.ui.toast(
        d.kind === 'consent'
          ? 'Podrás firmarlo en tu próxima visita o en recepción'
          : 'Puedes entregarlo en recepción o enviarlo desde Consultas',
        'information-circle',
        3200,
      );
    } else if (d.status === 'available') {
      await this.ui.toast('La descarga de documentos estará disponible muy pronto', 'cloud-download');
    } else {
      await this.ui.toast('La clínica ya ha recibido este documento', 'checkmark-circle');
    }
  }
}
