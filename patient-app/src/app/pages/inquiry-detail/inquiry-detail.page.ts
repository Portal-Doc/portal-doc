import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonFooter,
  IonHeader,
  IonIcon,
  IonSpinner,
  IonTextarea,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';
import { INQUIRY_STATUS, categoryMeta, painMeta } from '../../core/catalog';
import { chatStamp, daysFromToday, longDate, time } from '../../core/format';
import { InquiryMessage } from '../../core/models';
import { PatientStore } from '../../core/store.service';
import { EmptyStateComponent } from '../../shared/empty-state.component';
import { ErrorStateComponent } from '../../shared/error-state.component';
import { UiService } from '../../shared/ui.service';

interface DayGroup {
  label: string;
  messages: InquiryMessage[];
}

@Component({
  selector: 'pd-inquiry-detail',
  imports: [
    FormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonBackButton,
    IonContent,
    IonFooter,
    IonIcon,
    IonTextarea,
    IonSpinner,
    EmptyStateComponent,
    ErrorStateComponent,
  ],
  templateUrl: './inquiry-detail.page.html',
  styleUrl: './inquiry-detail.page.scss',
})
export class InquiryDetailPage {
  readonly store = inject(PatientStore);
  private route = inject(ActivatedRoute);
  private ui = inject(UiService);
  private content = viewChild(IonContent);

  readonly id = this.route.snapshot.paramMap.get('id') ?? '';
  readonly draft = signal('');
  readonly sending = signal(false);
  private timer: ReturnType<typeof setInterval> | null = null;

  readonly inquiry = computed(() => this.store.inquiries().find((i) => i.id === this.id) ?? null);
  readonly cat = computed(() => (this.inquiry() ? categoryMeta(this.inquiry()!.category) : null));
  readonly status = computed(() => (this.inquiry() ? INQUIRY_STATUS[this.inquiry()!.status] : null));
  readonly pain = computed(() => painMeta(this.inquiry()?.severity ?? 0));
  readonly stage = computed(
    () => this.store.journey()?.stages.find((s) => s.key === this.inquiry()?.stageKey) ?? null,
  );
  readonly assigned = computed(() => this.store.professional(this.inquiry()?.assignedTo));
  readonly groups = computed<DayGroup[]>(() => {
    const out: DayGroup[] = [];
    for (const m of this.inquiry()?.messages ?? []) {
      const n = daysFromToday(m.at);
      const label = n === 0 ? 'Hoy' : n === -1 ? 'Ayer' : longDate(m.at);
      const last = out[out.length - 1];
      if (last && last.label === label) last.messages.push(m);
      else out.push({ label, messages: [m] });
    }
    return out;
  });
  readonly waiting = computed(() => {
    const msgs = this.inquiry()?.messages ?? [];
    return this.inquiry()?.status === 'open' && msgs[msgs.length - 1]?.from === 'patient';
  });

  readonly stamp = chatStamp;
  readonly time = time;

  async ionViewWillEnter(): Promise<void> {
    if (!this.inquiry()) {
      await this.store.loadInquiries().catch(() => undefined);
    }
    if (!this.store.journey()) this.store.load().catch(() => undefined);
    setTimeout(() => this.scrollBottom(0), 50);
  }

  ionViewDidEnter(): void {
    this.timer = setInterval(() => {
      const before = this.inquiry()?.messages.length ?? 0;
      this.store
        .loadInquiries()
        .then(() => {
          if ((this.inquiry()?.messages.length ?? 0) > before) this.scrollBottom();
        })
        .catch(() => undefined);
    }, 15000);
  }

  ionViewWillLeave(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  retry(): void {
    this.store.loadInquiries().catch(() => undefined);
  }

  author(m: InquiryMessage) {
    return this.store.professional(m.authorId);
  }

  async send(): Promise<void> {
    const text = this.draft().trim();
    if (!text || this.sending()) return;
    this.sending.set(true);
    try {
      await this.store.sendMessage(this.id, text);
      this.draft.set('');
      this.scrollBottom();
    } catch {
      await this.ui.error('No hemos podido enviar tu mensaje. Inténtalo de nuevo.');
    } finally {
      this.sending.set(false);
    }
  }

  onKey(ev: KeyboardEvent): void {
    if (ev.key === 'Enter' && !ev.shiftKey) {
      ev.preventDefault();
      void this.send();
    }
  }

  private scrollBottom(ms = 300): void {
    setTimeout(() => this.content()?.scrollToBottom(ms), 30);
  }
}
