import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Inquiry, InquiryWithContext, PatientJourney } from '../../core/models';
import { CATEGORY_ICON, CATEGORY_LABEL, PRIORITY_LABEL, STATUS_LABEL, timeAgo } from '../../core/format';
import { IconComponent } from '../../shared/icon.component';
import { InquiryThreadComponent } from '../../shared/inquiry-thread.component';

@Component({
  selector: 'pd-detail-inquiries',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IconComponent, InquiryThreadComponent],
  template: `
    @if (!inquiries().length) {
      <div class="empty"><div class="empty-icon"><pd-icon name="messages-square" [size]="22" /></div><h3>Sin consultas</h3><p>Este paciente no ha enviado consultas todavía.</p></div>
    } @else {
      <div class="split">
        <ul class="list">
          @for (i of sorted(); track i.id) {
            <li>
              <button type="button" class="item" [class.sel]="selected().id === i.id" (click)="selectedId.set(i.id)" [class]="'p-' + i.priority + ' s-' + i.status">
                <span class="prio"></span>
                <span class="ic"><pd-icon [name]="catIcon[i.category]" [size]="14" /></span>
                <span class="main">
                  <span class="reason">{{ i.reason }} @if (i.severity != null) { <span class="sev">{{ i.severity }}/10</span> }</span>
                  <span class="meta">{{ catLabel[i.category] }} · {{ stageTitle(i.stageKey) }} · {{ timeAgo(i.updatedAt) }}</span>
                </span>
                <span class="chip sm" [class.danger]="i.status === 'open' && i.priority === 'urgent'" [class.warning]="i.status === 'open' && i.priority !== 'urgent'" [class.success]="i.status === 'answered'">{{ i.status === 'open' && i.priority === 'urgent' ? prioLabel.urgent : statusLabel[i.status] }}</span>
              </button>
            </li>
          }
        </ul>
        @if (selected(); as s) {
          <div class="pane">
            <pd-inquiry-thread [inquiry]="s" [patientName]="patientName()" [avatarColor]="avatarColor()" (replied)="onReplied($event)" />
            <a class="open-inbox" routerLink="/consultas" [queryParams]="{ id: s.id }">Abrir en la bandeja <pd-icon name="arrow-right" [size]="13" /></a>
          </div>
        }
      </div>
    }
  `,
  styles: `
    .split { display: grid; grid-template-columns: 300px minmax(0, 1fr); gap: 16px; align-items: start; }
    .list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
    .item { position: relative; overflow: hidden; width: 100%; display: flex; gap: 10px; align-items: center; text-align: left; padding: 10px 10px 10px 14px; border-radius: var(--r-md); border: 1px solid var(--border); background: var(--surface); transition: all .15s; }
    .item:hover { background: var(--surface-2); }
    .item.sel { border-color: var(--accent); background: var(--primary-softer); }
    .prio { position: absolute; left: 0; top: 0; bottom: 0; width: 3px; background: var(--border-strong); }
    .p-urgent.s-open .prio { background: var(--danger); }
    .p-normal.s-open .prio { background: var(--patient-dot); }
    .ic { width: 26px; height: 26px; border-radius: 8px; display: grid; place-items: center; background: var(--surface-3); color: var(--text-2); flex-shrink: 0; }
    .main { flex: 1; min-width: 0; display: flex; flex-direction: column; line-height: 1.3; }
    .reason { font-weight: 600; font-size: 13px; }
    .sev { color: var(--danger-text); font-size: 11.5px; }
    .meta { font-size: 11.5px; color: var(--text-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .pane { display: flex; flex-direction: column; gap: 8px; min-height: 360px; max-height: 620px; }
    .pane pd-inquiry-thread { flex: 1; min-height: 0; }
    .open-inbox { align-self: flex-end; font-size: 12.5px; font-weight: 600; display: inline-flex; align-items: center; gap: 4px; }
    @media (max-width: 900px) { .split { grid-template-columns: 1fr; } }
  `,
})
export class DetailInquiriesComponent {
  readonly inquiries = input<Inquiry[]>([]);
  readonly journey = input.required<PatientJourney>();
  readonly patientName = input('');
  readonly avatarColor = input('#5B6B73');
  readonly changed = output<Inquiry[]>();

  readonly selectedId = signal<string | null>(null);
  readonly catIcon = CATEGORY_ICON;
  readonly catLabel = CATEGORY_LABEL;
  readonly statusLabel = STATUS_LABEL;
  readonly prioLabel = PRIORITY_LABEL;
  readonly timeAgo = timeAgo;

  private rank(i: Inquiry): number {
    return (i.status === 'open' ? 0 : i.status === 'answered' ? 10 : 20) + (i.priority === 'urgent' ? 0 : i.priority === 'normal' ? 1 : 2);
  }
  readonly sorted = computed(() => [...this.inquiries()].sort((a, b) => this.rank(a) - this.rank(b) || +new Date(b.updatedAt) - +new Date(a.updatedAt)));
  readonly selected = computed(() => this.sorted().find((i) => i.id === this.selectedId()) ?? this.sorted()[0] ?? null);

  stageTitle(key: string): string {
    return this.journey().stages.find((s) => s.key === key)?.title ?? '';
  }

  onReplied(r: InquiryWithContext): void {
    this.selectedId.set(r.id);
    this.changed.emit(this.inquiries().map((i) => (i.id === r.id ? r : i)));
  }
}
