import { Component, computed, inject } from '@angular/core';
import {
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonRefresher,
  IonRefresherContent,
  IonTitle,
  IonToolbar,
  RefresherCustomEvent,
} from '@ionic/angular/standalone';
import * as f from '../../core/format';
import { Appointment } from '../../core/models';
import { PatientStore } from '../../core/store.service';
import { AvatarButtonComponent } from '../../shared/avatar-button.component';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { ErrorStateComponent } from '../../shared/error-state.component';
import { UiService } from '../../shared/ui.service';

/** Citas del paciente: próximas primero, luego las anteriores. */
@Component({
  selector: 'pd-appointments',
  imports: [IonHeader, IonToolbar, IonTitle, IonButtons, IonContent, IonIcon, IonRefresher, IonRefresherContent, AvatarButtonComponent, EmptyStateComponent, ErrorStateComponent],
  templateUrl: './appointments.page.html',
  styleUrl: './appointments.page.scss',
})
export class AppointmentsPage {
  readonly store = inject(PatientStore);
  private readonly ui = inject(UiService);
  readonly f = f;

  private readonly cutoff = () => Date.now() - 60 * 60 * 1000;
  readonly upcoming = computed(() => this.store.sortedAppointments().filter((a) => new Date(a.date).getTime() >= this.cutoff()));
  readonly past = computed(() =>
    this.store
      .sortedAppointments()
      .filter((a) => new Date(a.date).getTime() < this.cutoff())
      .reverse(),
  );

  dayNum(d: string): number {
    return new Date(d).getDate();
  }

  who(a: Appointment): string {
    return this.store.professional(a.professionalId)?.name ?? '';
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
}
