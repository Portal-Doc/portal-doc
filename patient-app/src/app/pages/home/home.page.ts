import { Component, computed, inject } from '@angular/core';
import {
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonRefresher,
  IonRefresherContent,
  IonToolbar,
  NavController,
  RefresherCustomEvent,
} from '@ionic/angular/standalone';
import { ACTOR, instructionPreview, instructionTitle } from '../../core/catalog';
import {
  daysFromToday,
  firstName,
  greeting,
  longDate,
  monthShort,
  relativeDay,
  shortDate,
  time,
  timeAgo,
  weekdayShort,
} from '../../core/format';
import { Instruction, PendingAction } from '../../core/models';
import { PatientStore } from '../../core/store.service';
import { AvatarButtonComponent } from '../../shared/avatar-button.component';
import { ErrorStateComponent } from '../../shared/error-state.component';
import { InstructionOpener } from '../../shared/instruction-opener.service';
import { StageProgressComponent } from '../../shared/stage-progress.component';
import { UiService } from '../../shared/ui.service';

@Component({
  selector: 'pd-home',
  imports: [
    IonHeader,
    IonToolbar,
    IonButtons,
    IonContent,
    IonIcon,
    IonRefresher,
    IonRefresherContent,
    AvatarButtonComponent,
    ErrorStateComponent,
    StageProgressComponent,
  ],
  templateUrl: './home.page.html',
  styleUrl: './home.page.scss',
})
export class HomePage {
  readonly store = inject(PatientStore);
  private nav = inject(NavController);
  private ui = inject(UiService);
  private opener = inject(InstructionOpener);

  readonly greeting = greeting();
  readonly name = computed(() => firstName(this.store.patient()?.firstName));
  readonly status = computed(() => this.store.journey()?.status ?? null);
  readonly actor = computed(() => ACTOR[this.status()?.actor ?? 'none']);
  readonly updatedBy = computed(() => this.store.professional(this.status()?.updatedBy));
  readonly mainProfessional = computed(() =>
    this.store.professional(this.store.journey()?.professionalId),
  );
  readonly appt = computed(() => this.store.nextAppointment());
  readonly apptPro = computed(() => this.store.professional(this.appt()?.professionalId));
  readonly todo = computed(() => {
    const list = this.store.patientActions();
    return [...list].sort((a, b) => Number(a.done) - Number(b.done));
  });
  readonly todoDone = computed(() => this.store.patientActions().filter((a) => a.done).length);
  readonly busy = new Set<string>();
  readonly insTitle = instructionTitle;
  readonly insPreview = instructionPreview;

  readonly f = { shortDate, longDate, time, monthShort, weekdayShort, relativeDay, timeAgo, daysFromToday };

  dayNum(d: string): number {
    return new Date(d).getDate();
  }

  async refresh(ev: RefresherCustomEvent): Promise<void> {
    try {
      await Promise.all([this.store.load(true), this.store.loadInquiries()]);
    } catch {
      await this.ui.error();
    } finally {
      ev.target.complete();
    }
  }

  retry(): void {
    this.store.load(true).catch(() => undefined);
  }

  async toggle(a: PendingAction): Promise<void> {
    if (this.busy.has(a.id)) return;
    this.busy.add(a.id);
    try {
      await this.store.toggleAction(a.id, !a.done);
      if (!a.done) {
        const left = this.store.pendingPatientActions().length;
        await this.ui.toast(
          left ? '¡Hecho! Lo hemos notificado a la clínica' : '¡Todo al día! La clínica ya lo sabe',
          'checkmark-circle',
        );
      }
    } catch {
      await this.ui.error('No hemos podido guardar el cambio. Inténtalo de nuevo.');
    } finally {
      this.busy.delete(a.id);
    }
  }

  openInstruction(i: Instruction): void {
    void this.opener.open(i);
  }

  go(path: string): void {
    this.nav.navigateForward(path);
  }
  tab(path: string): void {
    this.nav.navigateRoot(path, { animated: false });
  }

  dueLabel(a: PendingAction): string | null {
    if (!a.dueDate) return null;
    const d = daysFromToday(a.dueDate);
    if (d < 0) return `Venció el ${shortDate(a.dueDate)}`;
    if (d === 0) return 'Para hoy';
    if (d === 1) return 'Para mañana';
    return `Antes del ${shortDate(a.dueDate)}`;
  }
  isOverdue(a: PendingAction): boolean {
    return !!a.dueDate && !a.done && daysFromToday(a.dueDate) < 0;
  }
}
