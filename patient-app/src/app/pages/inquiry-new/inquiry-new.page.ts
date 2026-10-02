import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonFooter,
  IonHeader,
  IonIcon,
  IonRange,
  IonSpinner,
  IonTextarea,
  IonTitle,
  IonToolbar,
  NavController,
} from '@ionic/angular/standalone';
import { CategoryMeta, INQUIRY_CATEGORIES, painMeta } from '../../core/catalog';
import { Inquiry } from '../../core/models';
import { PatientStore } from '../../core/store.service';
import { FaceComponent } from '../../shared/face.component';
import { UiService } from '../../shared/ui.service';

type StepKey = 'category' | 'reason' | 'severity' | 'message';

@Component({
  selector: 'pd-inquiry-new',
  imports: [
    FormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonContent,
    IonFooter,
    IonIcon,
    IonRange,
    IonTextarea,
    IonSpinner,
    FaceComponent,
  ],
  templateUrl: './inquiry-new.page.html',
  styleUrl: './inquiry-new.page.scss',
})
export class InquiryNewPage {
  readonly store = inject(PatientStore);
  private nav = inject(NavController);
  private ui = inject(UiService);

  readonly categories = INQUIRY_CATEGORIES;
  readonly category = signal<CategoryMeta | null>(null);
  readonly reason = signal<string | null>(null);
  readonly severity = signal(3);
  readonly message = signal('');
  readonly stepIndex = signal(0);
  readonly sending = signal(false);
  readonly created = signal<Inquiry | null>(null);
  readonly direction = signal<'fwd' | 'back'>('fwd');

  readonly steps = computed<StepKey[]>(() =>
    this.category()?.key === 'symptom'
      ? ['category', 'reason', 'severity', 'message']
      : ['category', 'reason', 'message'],
  );
  readonly step = computed(() => this.steps()[this.stepIndex()]);
  readonly isLast = computed(() => this.stepIndex() === this.steps().length - 1);
  readonly pain = computed(() => painMeta(this.severity()));
  readonly urgent = computed(() => this.category()?.key === 'symptom' && this.severity() >= 8);
  readonly requiresText = computed(() => /^otro/i.test(this.reason() ?? ''));

  readonly canContinue = computed(() => {
    switch (this.step()) {
      case 'category':
        return !!this.category();
      case 'reason':
        return !!this.reason();
      case 'severity':
        return true;
      case 'message':
        return !this.requiresText() || this.message().trim().length >= 3;
    }
  });

  readonly stepTitle = computed(() => {
    switch (this.step()) {
      case 'category':
        return '¿Sobre qué quieres consultar?';
      case 'reason':
        return this.category()?.key === 'symptom' ? '¿Qué estás notando?' : '¿Cuál es el motivo?';
      case 'severity':
        return '¿Con qué intensidad?';
      default:
        return '¿Algo más que debamos saber?';
    }
  });
  readonly stepSubtitle = computed(() => {
    switch (this.step()) {
      case 'category':
        return 'Así tu consulta llega directamente a la persona adecuada.';
      case 'reason':
        return 'Elige la opción que mejor lo describa.';
      case 'severity':
        return 'Desliza para indicarlo, de 0 (nada) a 10 (el peor imaginable).';
      default:
        return this.requiresText()
          ? 'Cuéntanos brevemente qué necesitas.'
          : 'Es opcional. Revisa el resumen y envíalo.';
    }
  });

  ionViewWillEnter(): void {
    if (!this.store.journey()) this.store.load().catch(() => undefined);
    else void this.store.loadClinic();
  }

  pickCategory(c: CategoryMeta): void {
    if (this.category()?.key !== c.key) this.reason.set(null);
    this.category.set(c);
    setTimeout(() => this.next(), 180);
  }

  pickReason(r: string): void {
    this.reason.set(r);
  }

  onRange(v: unknown): void {
    this.severity.set(typeof v === 'number' ? v : Number(v) || 0);
  }

  next(): void {
    if (!this.canContinue()) return;
    if (this.isLast()) {
      void this.send();
      return;
    }
    this.direction.set('fwd');
    this.stepIndex.update((i) => i + 1);
  }

  back(): void {
    if (this.created()) {
      this.nav.navigateBack('/tabs/consultas');
      return;
    }
    if (this.stepIndex() === 0) {
      this.nav.back();
      return;
    }
    this.direction.set('back');
    this.stepIndex.update((i) => i - 1);
  }

  close(): void {
    this.nav.navigateBack('/tabs/consultas');
  }

  async send(): Promise<void> {
    const c = this.category();
    const r = this.reason();
    if (!c || !r || this.sending()) return;
    this.sending.set(true);
    const isSymptom = c.key === 'symptom';
    const text =
      this.message().trim() ||
      (isSymptom ? `${r} · intensidad ${this.severity()}/10` : `${c.title}: ${r}`);
    try {
      const inq = await this.store.createInquiry({
        category: c.key,
        reason: r,
        severity: isSymptom ? this.severity() : undefined,
        text,
      });
      this.created.set(inq);
    } catch {
      await this.ui.error('No hemos podido enviar tu consulta. Inténtalo de nuevo.');
    } finally {
      this.sending.set(false);
    }
  }

  viewCreated(): void {
    const c = this.created();
    if (c) this.nav.navigateForward(`/consultas/${c.id}`, { replaceUrl: true });
  }

  home(): void {
    this.nav.navigateRoot('/tabs/inicio');
  }
}
