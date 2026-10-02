import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonFooter,
  IonHeader,
  IonIcon,
  IonSpinner,
  IonTextarea,
  IonTitle,
  IonToolbar,
  NavController,
} from '@ionic/angular/standalone';
import { CategoryMeta, INQUIRY_CATEGORIES } from '../../core/catalog';
import { Inquiry } from '../../core/models';
import { PatientStore } from '../../core/store.service';
import { PainSliderComponent } from '../../shared/pain-slider.component';
import { UiService } from '../../shared/ui.service';

/** Nueva consulta en 2 pasos: 1) categoría + motivo en la misma pantalla, 2) detalles y enviar. */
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
    IonTextarea,
    IonSpinner,
    PainSliderComponent,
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
  readonly step = signal<1 | 2>(1);
  readonly sending = signal(false);
  readonly created = signal<Inquiry | null>(null);

  readonly isSymptom = computed(() => this.category()?.key === 'symptom');
  readonly urgent = computed(() => this.isSymptom() && this.severity() >= 8);
  readonly requiresText = computed(() => /^otro/i.test(this.reason() ?? ''));
  readonly canSend = computed(() => !this.requiresText() || this.message().trim().length >= 3);

  ionViewWillEnter(): void {
    if (!this.store.journey()) this.store.load().catch(() => undefined);
    else void this.store.loadClinic();
  }

  toggleCategory(c: CategoryMeta): void {
    this.category.set(this.category()?.key === c.key ? null : c);
  }

  pickReason(r: string): void {
    this.reason.set(r);
    setTimeout(() => this.step.set(2), 150);
  }

  back(): void {
    if (this.step() === 2) this.step.set(1);
    else this.nav.back();
  }

  close(): void {
    this.nav.navigateBack('/tabs/consultas');
  }

  async send(): Promise<void> {
    const c = this.category();
    const r = this.reason();
    if (!c || !r || !this.canSend() || this.sending()) return;
    this.sending.set(true);
    const sev = this.isSymptom() ? this.severity() : undefined;
    const text =
      this.message().trim() || (sev !== undefined ? `${r} · intensidad ${sev}/10` : `${c.title}: ${r}`);
    try {
      this.created.set(await this.store.createInquiry({ category: c.key, reason: r, severity: sev, text }));
    } catch {
      await this.ui.error('No se ha podido enviar. Inténtalo otra vez.');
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
