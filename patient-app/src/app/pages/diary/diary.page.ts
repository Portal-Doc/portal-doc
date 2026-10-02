import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonRange,
  IonRefresher,
  IonRefresherContent,
  IonSpinner,
  IonTextarea,
  IonTitle,
  IonToolbar,
  RefresherCustomEvent,
} from '@ionic/angular/standalone';
import { SYMPTOMS, WELLBEING, instructionPreview, instructionTitle, painMeta, wellbeingColor } from '../../core/catalog';
import { daysFromToday, isToday, longDate, shortDate, time } from '../../core/format';
import { CheckIn } from '../../core/models';
import { PatientStore } from '../../core/store.service';
import { AvatarButtonComponent } from '../../shared/avatar-button.component';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { ErrorStateComponent } from '../../shared/error-state.component';
import { FaceComponent } from '../../shared/face.component';
import { PainChartComponent } from '../../shared/pain-chart.component';
import { UiService } from '../../shared/ui.service';

@Component({
  selector: 'pd-diary',
  imports: [
    FormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonContent,
    IonIcon,
    IonRange,
    IonTextarea,
    IonSpinner,
    IonRefresher,
    IonRefresherContent,
    AvatarButtonComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    FaceComponent,
    PainChartComponent,
  ],
  templateUrl: './diary.page.html',
  styleUrl: './diary.page.scss',
})
export class DiaryPage {
  readonly store = inject(PatientStore);
  private ui = inject(UiService);

  readonly symptomsList = SYMPTOMS;
  readonly wellbeingList = WELLBEING;

  readonly pain = signal(2);
  readonly wellbeing = signal<number | null>(null);
  readonly symptoms = signal<string[]>([]);
  readonly note = signal('');
  readonly saving = signal(false);
  readonly adding = signal(false);
  readonly lastSaved = signal<CheckIn | null>(null);

  readonly painInfo = computed(() => painMeta(this.pain()));
  readonly todayEntry = computed(() => {
    const list = this.store.checkins();
    for (let i = list.length - 1; i >= 0; i--) if (isToday(list[i].date)) return list[i];
    return null;
  });
  readonly showForm = computed(() => this.adding() || !this.todayEntry());
  readonly recent = computed(() => this.store.checkins().slice(-14));
  readonly history = computed(() => [...this.store.checkins()].reverse());

  readonly stats = computed(() => {
    const list = this.store.checkins();
    if (!list.length) return null;
    const last7 = list.slice(-7);
    const prev7 = list.slice(-14, -7);
    const avg = (a: CheckIn[]) => a.reduce((s, c) => s + c.pain, 0) / (a.length || 1);
    const a7 = avg(last7);
    const delta = prev7.length ? a7 - avg(prev7) : list.length > 1 ? list[list.length - 1].pain - list[0].pain : 0;
    const wb = last7.reduce((s, c) => s + c.wellbeing, 0) / last7.length;
    return {
      avg: Math.round(a7 * 10) / 10,
      delta: Math.round(delta * 10) / 10,
      trend: delta < -0.4 ? 'down' : delta > 0.4 ? 'up' : 'flat',
      wellbeing: Math.round(wb * 10) / 10,
      count: list.length,
    };
  });

  /** Mensaje tranquilizador basado en las indicaciones de cuidados de la clínica. */
  readonly reassurance = computed(() => {
    const j = this.store.journey();
    const ins = j?.instructions ?? [];
    const stageKey = this.store.currentStage()?.key;
    const pick =
      ins.find((i) => i.category === 'aftercare' && i.stageKey === stageKey) ??
      ins.find((i) => i.category === 'aftercare') ??
      ins.find((i) => i.category === 'medication');
    if (pick) {
      const title = instructionTitle(pick);
      const body = instructionPreview(pick).split(/(?<=[.!?])\s+/)[0];
      const eyebrow = pick.category === 'aftercare' ? 'Lo que es normal ahora' : 'Recuerda';
      return { title, body, source: true, eyebrow };
    }
    return {
      title: 'Es normal tener altibajos',
      body: 'Tras un tratamiento es habitual notar molestias leves o inflamación los primeros días. Registrarlo nos ayuda a ver tu evolución.',
      source: false,
      eyebrow: 'Lo que es normal ahora',
    };
  });

  readonly f = { longDate, shortDate, time, daysFromToday };
  readonly painMeta = painMeta;
  readonly wbColor = wellbeingColor;

  ionViewWillEnter(): void {
    this.store.loadCheckins().catch(() => undefined);
    if (!this.store.journey()) this.store.load().catch(() => undefined);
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

  onPain(v: unknown): void {
    this.pain.set(typeof v === 'number' ? v : Number(v) || 0);
  }

  toggleSymptom(s: string): void {
    const cur = this.symptoms();
    this.symptoms.set(cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]);
  }

  wbLabel(v: number): string {
    return WELLBEING.find((w) => w.value === v)?.label ?? '';
  }

  wbMood(v: number): number {
    return (v - 1) / 4;
  }

  async save(): Promise<void> {
    const wb = this.wellbeing();
    if (wb === null || this.saving()) return;
    this.saving.set(true);
    try {
      const c = await this.store.createCheckin({
        pain: this.pain(),
        wellbeing: wb,
        symptoms: this.symptoms(),
        note: this.note().trim() || undefined,
      });
      this.lastSaved.set(c);
      this.adding.set(false);
      this.pain.set(2);
      this.wellbeing.set(null);
      this.symptoms.set([]);
      this.note.set('');
      await this.ui.toast(
        c.flagged ? 'Registro guardado. Hemos avisado a tu equipo médico' : '¡Registro guardado! Gracias por contárnoslo',
        c.flagged ? 'alert-circle' : 'checkmark-circle',
        3000,
      );
    } catch {
      await this.ui.error('No hemos podido guardar tu registro. Inténtalo de nuevo.');
    } finally {
      this.saving.set(false);
    }
  }

  dayLabel(d: string): string {
    const n = daysFromToday(d);
    if (n === 0) return 'Hoy';
    if (n === -1) return 'Ayer';
    return longDate(d);
  }
}
