import { NgTemplateOutlet } from '@angular/common';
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
import { timeAgo } from '../../core/format';
import { Inquiry } from '../../core/models';
import { PatientStore } from '../../core/store.service';
import { AvatarButtonComponent } from '../../shared/avatar-button.component';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { ErrorStateComponent } from '../../shared/error-state.component';
import { UiService } from '../../shared/ui.service';

@Component({
  selector: 'pd-inquiries',
  imports: [
    NgTemplateOutlet,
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

  readonly active = computed(() => this.store.inquiries().filter((i) => i.status !== 'closed'));
  readonly closed = computed(() => this.store.inquiries().filter((i) => i.status === 'closed'));
  readonly statusMeta = INQUIRY_STATUS;
  readonly cat = categoryMeta;
  readonly ago = timeAgo;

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

  last(i: Inquiry) {
    return i.messages[i.messages.length - 1];
  }

  preview(i: Inquiry): string {
    const m = this.last(i);
    if (!m) return 'Sin mensajes';
    const who = m.from === 'clinic' ? (this.store.professional(m.authorId)?.name ?? 'Clínica') : 'Tú';
    return `${who}: ${m.text}`;
  }

  open(i: Inquiry): void {
    this.nav.navigateForward(`/consultas/${i.id}`);
  }

  create(): void {
    this.nav.navigateForward('/consultas/nueva');
  }
}
