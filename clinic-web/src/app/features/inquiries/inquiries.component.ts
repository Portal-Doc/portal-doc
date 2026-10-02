import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { StoreService } from '../../core/store.service';
import { InquiryWithContext, PatientSummary } from '../../core/models';
import { CATEGORY_ICON, STATUS_LABEL, errorMessage, fmtRelativeDay, fmtTime, timeAgo } from '../../core/format';
import { IconComponent } from '../../shared/icon.component';
import { AvatarComponent } from '../../shared/avatar.component';
import { ActorChipComponent } from '../../shared/actor-chip.component';
import { StageBarComponent } from '../../shared/stage-bar.component';
import { InquiryThreadComponent } from '../../shared/inquiry-thread.component';

type Box = 'pending' | 'answered' | 'all';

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
  readonly box = signal<Box>('pending');
  readonly selectedId = signal<string | null>(null);

  readonly catIcon = CATEGORY_ICON;
  readonly statusLabel = STATUS_LABEL;
  readonly timeAgo = timeAgo;

  readonly boxes: { key: Box; label: string }[] = [
    { key: 'pending', label: 'Pendientes' },
    { key: 'answered', label: 'Respondidas' },
    { key: 'all', label: 'Todas' },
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
        if (sel && !this.matchesBox(sel, this.box())) this.box.set('all');
      },
      error: (e) => { this.error.set(errorMessage(e, 'No se han podido cargar las consultas.')); this.loading.set(false); },
    });
  }

  private matchesBox(i: InquiryWithContext, b: Box): boolean {
    if (b === 'pending') return i.status === 'open';
    if (b === 'answered') return i.status !== 'open';
    return true;
  }

  readonly boxCounts = computed(() => {
    const c: Record<Box, number> = { pending: 0, answered: 0, all: 0 };
    for (const i of this.all()) for (const b of this.boxes) if (this.matchesBox(i, b.key)) c[b.key]++;
    return c;
  });

  private isUrgent(i: InquiryWithContext): boolean {
    return i.status === 'open' && i.priority === 'urgent';
  }

  /** Urgentes siempre arriba; luego pendientes por antigüedad y el resto por actividad reciente. */
  readonly list = computed(() =>
    this.all()
      .filter((i) => this.matchesBox(i, this.box()))
      .sort((a, b) => {
        const u = Number(this.isUrgent(b)) - Number(this.isUrgent(a));
        if (u) return u;
        const o = Number(b.status === 'open') - Number(a.status === 'open');
        if (o) return o;
        return a.status === 'open' ? +new Date(a.createdAt) - +new Date(b.createdAt) : +new Date(b.updatedAt) - +new Date(a.updatedAt);
      }),
  );

  readonly selected = computed<InquiryWithContext | null>(() => {
    const id = this.selectedId();
    return this.all().find((i) => i.id === id) ?? this.list()[0] ?? null;
  });

  readonly patient = computed(() => this.patients().find((p) => p.id === this.selected()?.patientId) ?? null);

  setBox(b: Box): void {
    this.box.set(b);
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
    return p.nextAppointment ? `${fmtRelativeDay(p.nextAppointment.date)} · ${fmtTime(p.nextAppointment.date)}` : 'Sin cita';
  }
}
