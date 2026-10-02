import { Component, computed, inject } from '@angular/core';
import {
  IonButton,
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
import { ACTOR, painMeta } from '../../core/catalog';
import { daysFromToday, firstName, monthShort, relativeDay, shortDate, time, timeAgo, weekdayShort } from '../../core/format';
import { PendingAction } from '../../core/models';
import { PatientStore } from '../../core/store.service';
import { AvatarButtonComponent } from '../../shared/avatar-button.component';
import { ErrorStateComponent } from '../../shared/error-state.component';
import { UiService } from '../../shared/ui.service';

@Component({
  selector: 'pd-home',
  imports: [
    IonHeader,
    IonToolbar,
    IonButtons,
    IonButton,
    IonContent,
    IonIcon,
    IonRefresher,
    IonRefresherContent,
    AvatarButtonComponent,
    ErrorStateComponent,
  ],
  templateUrl: './home.page.html',
  styleUrl: './home.page.scss',
})
export class HomePage {
  readonly store = inject(PatientStore);
  private nav = inject(NavController);
  private ui = inject(UiService);

  readonly name = computed(() => firstName(this.store.patient()?.firstName));
  readonly status = computed(() => this.store.journey()?.status ?? null);
  readonly actor = computed(() => ACTOR[this.status()?.actor ?? 'none']);
  readonly updatedBy = computed(() => this.store.professional(this.status()?.updatedBy));
  readonly appt = computed(() => this.store.nextAppointment());
  readonly busy = new Set<string>();
  readonly painMeta = painMeta;

  readonly f = { shortDate, time, monthShort, weekdayShort, relativeDay, timeAgo };

  dayNum(d: string): number {
    return new Date(d).getDate();
  }

  async refresh(ev: RefresherCustomEvent): Promise<void> {
    try {
      await Promise.all([this.store.load(true), this.store.loadInquiries(), this.store.loadCheckins()]);
    } catch {
      await this.ui.error();
    } finally {
      ev.target.complete();
    }
  }

  retry(): void {
    this.store.load(true).catch(() => undefined);
  }

  async done(a: PendingAction): Promise<void> {
    if (this.busy.has(a.id)) return;
    this.busy.add(a.id);
    try {
      await this.store.toggleAction(a.id, true);
      const left = this.store.pendingPatientActions().length;
      await this.ui.toast(left ? '¡Hecho! Ya lo sabe la clínica' : '¡Todo al día! Ya lo sabe la clínica', 'checkmark-circle');
    } catch {
      await this.ui.error('No se ha podido guardar. Inténtalo otra vez.');
    } finally {
      this.busy.delete(a.id);
    }
  }

  go(path: string): void {
    this.nav.navigateForward(path);
  }

  tab(path: string): void {
    this.nav.navigateRoot(path, { animated: false });
  }

  openInstructions(): void {
    this.nav.navigateRoot('/tabs/tratamiento', { animated: false, queryParams: { ver: 'indicaciones' } });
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
    return !!a.dueDate && daysFromToday(a.dueDate) < 0;
  }
}
