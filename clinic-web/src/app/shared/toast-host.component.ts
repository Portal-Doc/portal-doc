import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ToastService } from '../core/toast.service';
import { IconComponent } from './icon.component';

@Component({
  selector: 'pd-toast-host',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  template: `
    <div class="toasts" aria-live="polite">
      @for (t of toast.toasts(); track t.id) {
        <div class="toast" [class]="t.kind" (click)="toast.dismiss(t.id)">
          <pd-icon [name]="t.kind === 'error' ? 'circle-alert' : t.kind === 'info' ? 'info' : 'circle-check'" [size]="17" />
          <span>{{ t.text }}</span>
        </div>
      }
    </div>
  `,
  styles: `
    .toasts { position: fixed; bottom: 22px; left: 50%; transform: translateX(-50%); z-index: 300; display: flex; flex-direction: column; gap: 8px; align-items: center; }
    .toast { display: flex; align-items: center; gap: 9px; background: var(--ink); color: #fff; padding: 10px 16px 10px 13px; border-radius: 12px; box-shadow: var(--shadow-lg); font-size: 13.5px; font-weight: 500; animation: pop-in .22s var(--ease); cursor: pointer; }
    .toast.success pd-icon { color: #5EEAD4; }
    .toast.error pd-icon { color: #FCA5A5; }
    .toast.info pd-icon { color: #93C5FD; }
  `,
})
export class ToastHostComponent {
  readonly toast = inject(ToastService);
}
