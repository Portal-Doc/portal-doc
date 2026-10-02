import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { PatientJourney } from '../../core/models';
import { DOC_KIND_LABEL, DOC_STATUS_LABEL, fmtDate } from '../../core/format';
import { IconComponent } from '../../shared/icon.component';

@Component({
  selector: 'pd-detail-documents',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  template: `
    @if (!docs().length) {
      <div class="empty"><div class="empty-icon"><pd-icon name="file-text" [size]="22" /></div><p>No hay documentos asociados a este tratamiento.</p></div>
    } @else {
      <div class="summary">
        <span><strong>{{ pending() }}</strong> pendientes del paciente</span>
        <span><strong>{{ received() }}</strong> recibidos</span>
        <span><strong>{{ shared() }}</strong> compartidos por la clínica</span>
      </div>
      <div class="docs">
        @for (d of docs(); track d.id) {
          <div class="doc" [class]="'s-' + d.status">
            <span class="doc-ic"><pd-icon [name]="d.status === 'pending' ? 'file-text' : 'file-check'" [size]="17" /></span>
            <div class="doc-main">
              <div class="doc-name">{{ d.name }} @if (d.required) { <span class="req">Obligatorio</span> }</div>
              <div class="doc-meta">{{ kind[d.kind] }} · actualizado {{ fmtDate(d.updatedAt) }}</div>
            </div>
            <span class="chip sm" [class.warning]="d.status === 'pending'" [class.success]="d.status === 'received'" [class.teal]="d.status === 'available'">{{ status[d.status] }}</span>
          </div>
        }
      </div>
    }
  `,
  styles: `
    .summary { display: flex; gap: 20px; font-size: 13px; color: var(--text-2); margin-bottom: 14px; flex-wrap: wrap; strong { color: var(--ink); } }
    .docs { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 10px; }
    .doc { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border-radius: var(--r-md); border: 1px solid var(--border); }
    .doc-ic { width: 36px; height: 36px; border-radius: 10px; display: grid; place-items: center; background: var(--surface-3); color: var(--text-2); flex-shrink: 0; }
    .s-pending .doc-ic { background: var(--warning-bg); color: #B45309; }
    .s-received .doc-ic { background: var(--success-bg); color: var(--none); }
    .s-available .doc-ic { background: var(--primary-softer); color: var(--primary); }
    .doc-main { flex: 1; min-width: 0; }
    .doc-name { font-weight: 600; font-size: 13.5px; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .req { font-size: 10.5px; font-weight: 700; color: var(--danger-text); text-transform: uppercase; letter-spacing: .04em; }
    .doc-meta { font-size: 12px; color: var(--text-3); margin-top: 1px; }
  `,
})
export class DetailDocumentsComponent {
  readonly journey = input.required<PatientJourney>();
  readonly kind = DOC_KIND_LABEL;
  readonly status = DOC_STATUS_LABEL;
  readonly fmtDate = fmtDate;
  readonly docs = computed(() => [...this.journey().documents].sort((a, b) => (a.status === 'pending' ? -1 : 0) - (b.status === 'pending' ? -1 : 0)));
  readonly pending = computed(() => this.docs().filter((d) => d.status === 'pending').length);
  readonly received = computed(() => this.docs().filter((d) => d.status === 'received').length);
  readonly shared = computed(() => this.docs().filter((d) => d.status === 'available').length);
}
