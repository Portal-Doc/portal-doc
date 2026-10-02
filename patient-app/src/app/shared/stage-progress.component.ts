import { Component, input } from '@angular/core';
import { JourneyStage } from '../core/models';

@Component({
  selector: 'pd-stage-progress',
  template: `
    <div class="bar" role="img" [attr.aria-label]="'Etapa ' + (current() + 1) + ' de ' + stages().length">
      @for (s of stages(); track s.key; let i = $index) {
        <span class="seg" [class.done]="s.status === 'done'" [class.current]="s.status === 'current'" [style.--i]="i">
          <span class="fill"></span>
        </span>
      }
    </div>
  `,
  styles: `
    .bar { display: flex; gap: 4px; height: 8px; }
    .seg { position: relative; flex: 1 1 0; border-radius: 6px; background: #e6eceb; overflow: hidden; }
    .fill { position: absolute; inset: 0; border-radius: inherit; transform-origin: left; transform: scaleX(0); background: var(--pd-primary); animation: grow .7s cubic-bezier(.22,1,.36,1) both; animation-delay: calc(var(--i) * 90ms + 150ms); }
    .seg.done .fill { transform: scaleX(1); }
    .seg.current .fill { background: linear-gradient(90deg, var(--pd-primary), var(--pd-accent)); animation-name: grow-half; }
    .seg.current::after { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, transparent, rgba(255,255,255,.55), transparent); transform: translateX(-100%); animation: sheen 2.4s ease-in-out 1.2s infinite; }
    .seg:not(.done):not(.current) .fill { display: none; }
    @keyframes grow { from { transform: scaleX(0); } to { transform: scaleX(1); } }
    @keyframes grow-half { from { transform: scaleX(0); } to { transform: scaleX(.55); } }
    @keyframes sheen { to { transform: translateX(100%); } }
  `,
})
export class StageProgressComponent {
  readonly stages = input.required<JourneyStage[]>();
  readonly current = input(0);
}
