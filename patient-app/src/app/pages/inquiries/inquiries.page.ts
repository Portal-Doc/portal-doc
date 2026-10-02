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
  NavController,
  RefresherCustomEvent,
} from '@ionic/angular/standalone';
import { INQUIRY_STATUS, categoryMeta } from '../../core/catalog';
import { Inquiry } from '../../core/models';
import { PatientStore } from '../../core/store.service';
import { AvatarButtonComponent } from '../../shared/avatar-button.component';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { ErrorStateComponent } from '../../shared/error-state.component';
import { UiService } from '../../shared/ui.service';

@Component({
  selector: 'pd-inquiries',
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonContent,
    IonIcon,
    IonRefresher,
    IonRefresherContent,
    AvatarButtonComponent,
    EmptyStateComponent,
    ErrorStateComponent,
  ],
  templateUrl: './inquiries.page.html',
  styleUrl: './inquiries.page.scss',
})
export class InquiriesPage {
  readonly store = inject(PatientStore);
  private nav = inject(NavController);
  private ui = inject(UiService);

  /** Una sola lista: primero las respondidas, luego las enviadas y al final las cerradas. */
  readonly sorted = computed(() => {
    const rank = { answered: 0, open: 1, closed: 2 } as const;
    return [...this.store.inquiries()].sort((a, b) => rank[a.status] - rank[b.status]);
  });
  readonly cat = categoryMeta;

  ionViewWillEnter(): void {
    this.store.loadInquiries().catch(() => undefined);
  }

  async refresh(ev: RefresherCustomEvent): Promise<void> {
    try {
      await this.store.loadInquiries();
    } catch {
      await this.ui.error();
    } finally {
      ev.target.complete();
    }
  }

  retry(): void {
    this.store.loadInquiries().catch(() => undefined);
  }

  st(i: Inquiry) {
    return INQUIRY_STATUS[i.status] ?? INQUIRY_STATUS.open;
  }

  preview(i: Inquiry): string {
    const m = i.messages[i.messages.length - 1];
    if (!m) return '';
    return `${m.from === 'clinic' ? 'Clínica' : 'Tú'}: ${m.text}`;
  }

  open(i: Inquiry): void {
    this.nav.navigateForward(`/consultas/${i.id}`);
  }

  create(): void {
    this.nav.navigateForward('/consultas/nueva');
  }
}
