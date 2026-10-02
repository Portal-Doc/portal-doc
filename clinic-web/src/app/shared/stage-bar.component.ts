import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Mini barra de progreso segmentada: un segmento por etapa. */
@Component({
  selector: 'pd-stage-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="segs" [attr.aria-label]="'Etapa ' + (current() + 1) + ' de ' + total()">
      @for (s of segs(); track $index) {
        <span class="seg" [class.done]="s === 'done'" [class.cur]="s === 'current'" [style.--c]="color()"></span>
      }
    </div>
  `,
  styles: `
    :host { display: block; }
    .segs { display: flex; gap: 2px; }
    .seg { flex: 1; height: 5px; border-radius: 3px; background: var(--surface-3); min-width: 6px; }
    .seg.done { background: var(--c, var(--primary)); opacity: 0.55; }
    .seg.cur { background: var(--c, var(--primary)); }
  `,
})
export class StageBarComponent {
  readonly current = input(0);
  readonly total = input(1);
  readonly color = input<string>('#0F766E');
  readonly segs = computed(() =>
    Array.from({ length: Math.max(1, this.total()) }, (_, i) =>
      i < this.current() ? 'done' : i === this.current() ? 'current' : 'upcoming',
    ),
  );
}
