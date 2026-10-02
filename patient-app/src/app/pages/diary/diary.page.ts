import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonRefresher,
  IonRefresherContent,
  IonSpinner,
  IonTextarea,
  IonTitle,
  IonToolbar,
  RefresherCustomEvent,
} from '@ionic/angular/standalone';
import { SYMPTOMS, painMeta } from '../../core/catalog';
import { daysFromToday, shortDate, time, weekdayShort } from '../../core/format';
import { CheckIn } from '../../core/models';
import { AvatarButtonComponent } from '../../shared/avatar-button.component';
import { PatientStore } from '../../core/store.service';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { ErrorStateComponent } from '../../shared/error-state.component';
import { PainChartComponent } from '../../shared/pain-chart.component';
import { PainSliderComponent } from '../../shared/pain-slider.component';
import { UiService } from '../../shared/ui.service';

@Component({
  selector: 'pd-diary',
  imports: [
    FormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    AvatarButtonComponent,
    IonButton,
    IonContent,
    IonIcon,
    IonTextarea,
    IonSpinner,
    IonRefresher,
    IonRefresherContent,
    EmptyStateComponent,
    ErrorStateComponent,
    PainChartComponent,
    PainSliderComponent,
  ],
  templateUrl: './diary.page.html',
  styleUrl: './diary.page.scss',
})
export class DiaryPage {
  readonly store = inject(PatientStore);
  private ui = inject(UiService);

  readonly symptomsList = SYMPTOMS;

  readonly pain = signal(2);
  readonly symptoms = signal<string[]>([]);
  readonly note = signal('');
  readonly moreOpen = signal(false);
  readonly saving = signal(false);
  readonly adding = signal(false);

  readonly showForm = computed(() => this.adding() || !this.store.todayCheckin());
  readonly recent = computed(() => this.store.checkins().slice(-14));
  readonly history = computed(() => [...this.store.checkins()].reverse());

  /** Tendencia: media de los últimos 7 registros frente a los 7 anteriores. */
  readonly trend = computed<'down' | 'up' | 'flat' | null>(() => {
    const list = this.store.checkins();
    if (list.length < 2) return null;
    const avg = (a: CheckIn[]) => a.reduce((s, c) => s + c.pain, 0) / (a.length || 1);
    const prev = list.slice(-14, -7);
    const delta = prev.length ? avg(list.slice(-7)) - avg(prev) : list[list.length - 1].pain - list[0].pain;
    return delta < -0.4 ? 'down' : delta > 0.4 ? 'up' : 'flat';
  });

  readonly f = { time };
  readonly painMeta = painMeta;

  ionViewWillEnter(): void {
    this.store.loadCheckins().catch(() => undefined);
    if (!this.store.clinic()) void this.store.loadClinic();
  }

  async refresh(ev: RefresherCustomEvent): Promise<void> {
    try {
      await this.store.loadCheckins();
    } catch {
      await this.ui.error();
    } finally {
      ev.target.complete();
    }
  }

  retry(): void {
    this.store.loadCheckins().catch(() => undefined);
  }

  toggleSymptom(s: string): void {
    const cur = this.symptoms();
    this.symptoms.set(cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]);
  }

  async save(): Promise<void> {
    if (this.saving()) return;
    this.saving.set(true);
    try {
      const c = await this.store.createCheckin({
        pain: this.pain(),
        symptoms: this.symptoms(),
        note: this.note().trim() || undefined,
      });
      this.adding.set(false);
      this.pain.set(2);
      this.symptoms.set([]);
      this.note.set('');
      this.moreOpen.set(false);
      await this.ui.toast(
        c.flagged ? 'Guardado. Hemos avisado a tu equipo médico' : '¡Guardado! Gracias',
        c.flagged ? 'alert-circle' : 'checkmark-circle',
        3000,
      );
    } catch {
      await this.ui.error('No se ha podido guardar. Inténtalo otra vez.');
    } finally {
      this.saving.set(false);
    }
  }

  dayLabel(d: string): string {
    const n = daysFromToday(d);
    if (n === 0) return 'Hoy';
    if (n === -1) return 'Ayer';
    return `${weekdayShort(d)} ${shortDate(d)}`;
  }
}
