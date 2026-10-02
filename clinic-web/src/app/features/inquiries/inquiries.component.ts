import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { StoreService } from '../../core/store.service';
import { InquiryCategory, InquiryWithContext, PatientSummary } from '../../core/models';
import { CATEGORY_ICON, CATEGORY_LABEL, PRIORITY_LABEL, STATUS_LABEL, errorMessage, fmtRelativeDay, fmtTime, timeAgo } from '../../core/format';
import { IconComponent } from '../../shared/icon.component';
import { AvatarComponent } from '../../shared/avatar.component';
import { ActorChipComponent } from '../../shared/actor-chip.component';
import { StageBarComponent } from '../../shared/stage-bar.component';
import { InquiryThreadComponent } from '../../shared/inquiry-thread.component';

type Box = 'open' | 'urgent' | 'answered' | 'closed' | 'all';

@Component({
  selector: 'pd-inquiries',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IconComponent, AvatarComponent, ActorChipComponent, StageBarComponent, InquiryThreadComponent],
  templateUrl: './inquiries.component.html',
  styleUrl: './inquiries.component.scss',
})
export class InquiriesComponent implements OnInit {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private store = inject(StoreService);

  readonly loading = signal(true);
  readonly error = signal('');
  readonly all = signal<InquiryWithContext[]>([]);
  readonly patients = signal<PatientSummary[]>([]);
  readonly box = signal<Box>('open');
  readonly category = signal<InquiryCategory | ''>('');
  readonly q = signal('');
  readonly selectedId = signal<string | null>(null);

  readonly catIcon = CATEGORY_ICON;
  readonly catLabel = CATEGORY_LABEL;
  readonly prioLabel = PRIORITY_LABEL;
  readonly statusLabel = STATUS_LABEL;
  readonly timeAgo = timeAgo;
  readonly categories: InquiryCategory[] = ['symptom', 'appointment', 'documents', 'treatment', 'billing', 'other'];

  readonly boxes: { key: Box; label: string; icon: string }[] = [
    { key: 'open', label: 'Abiertas', icon: 'inbox' },
    { key: 'urgent', label: 'Urgentes', icon: 'triangle-alert' },
    { key: 'answered', label: 'Respondidas', icon: 'reply' },
    { key: 'closed', label: 'Cerradas', icon: 'circle-check' },
    { key: 'all', label: 'Todas', icon: 'layers' },
  ];

  ngOnInit(): void {
    const id = this.route.snapshot.queryParamMap.get('id');
    if (id) this.selectedId.set(id);
    this.load();
    this.api.patients().subscribe({ next: (p) => this.patients.set(p), error: () => {} });
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.inquiries().subscribe({
      next: (list) => {
        this.all.set(list);
        this.loading.set(false);
        const sel = list.find((i) => i.id === this.selectedId());
        if (sel && !this.matchesBox(sel, this.box())) this.box.set(sel.status === 'open' ? 'open' : sel.status);
      },
      error: (e) => { this.error.set(errorMessage(e, 'No se han podido cargar las consultas.')); this.loading.set(false); },
    });
  }

  matchesBox(i: InquiryWithContext, b: Box): boolean {
    switch (b) {
      case 'open': return i.status === 'open';
      case 'urgent': return i.status === 'open' && i.priority === 'urgent';
      case 'answered': return i.status === 'answered';
      case 'closed': return i.status === 'closed';
      default: return true;
    }
  }

  readonly boxCounts = computed(() => {
    const c: Record<Box, number> = { open: 0, urgent: 0, answered: 0, closed: 0, all: 0 };
    for (const i of this.all()) for (const b of this.boxes) if (this.matchesBox(i, b.key)) c[b.key]++;
    return c;
  });

  private inBox = computed(() => this.all().filter((i) => this.matchesBox(i, this.box())));

  readonly catCounts = computed(() => {
    const c: Partial<Record<InquiryCategory, number>> = {};
    for (const i of this.inBox()) c[i.category] = (c[i.category] ?? 0) + 1;
    return c;
  });

  private prioRank = { urgent: 0, normal: 1, low: 2 } as const;

  readonly list = computed(() => {
    const cat = this.category();
    const q = this.q().trim().toLowerCase();
    return this.inBox()
      .filter((i) => !cat || i.category === cat)
      .filter((i) => !q || `${i.patientName} ${i.reason} ${i.messages.map((m) => m.text).join(' ')}`.toLowerCase().includes(q))
      .sort((a, b) =>
        a.status === 'open' && b.status === 'open'
          ? this.prioRank[a.priority] - this.prioRank[b.priority] || +new Date(a.createdAt) - +new Date(b.createdAt)
          : +new Date(b.updatedAt) - +new Date(a.updatedAt),
      );
  });

  readonly selected = computed<InquiryWithContext | null>(() => {
    const id = this.selectedId();
    return this.all().find((i) => i.id === id) ?? this.list()[0] ?? null;
  });

  readonly patient = computed(() => this.patients().find((p) => p.id === this.selected()?.patientId) ?? null);
  readonly patientInquiries = computed(() => this.all().filter((i) => i.patientId === this.selected()?.patientId).length);

  setBox(b: Box): void {
    this.box.set(b);
    this.category.set('');
    this.selectedId.set(null);
  }

  select(i: InquiryWithContext): void {
    this.selectedId.set(i.id);
    this.router.navigate([], { relativeTo: this.route, queryParams: { id: i.id }, replaceUrl: true });
  }

  onReplied(r: InquiryWithContext): void {
    this.all.update((l) => l.map((i) => (i.id === r.id ? { ...i, ...r } : i)));
    this.selectedId.set(r.id);
    this.store.refreshInquiries();
  }

  lastMessage(i: InquiryWithContext): string {
    return i.messages.at(-1)?.text ?? '';
  }

  waitingLong(i: InquiryWithContext): boolean {
    return i.status === 'open' && Date.now() - +new Date(i.createdAt) > 24 * 3600_000;
  }

  apptText(p: PatientSummary): string {
    return p.nextAppointment ? `${fmtRelativeDay(p.nextAppointment.date)} · ${fmtTime(p.nextAppointment.date)}` : 'Sin cita programada';
  }
}
