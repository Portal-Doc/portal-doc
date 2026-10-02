import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Micro-tendencia: línea de 2px en tono de baja énfasis, punto final en el acento. */
@Component({
  selector: 'pd-sparkline',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg [attr.viewBox]="'0 0 ' + w() + ' ' + h()" [attr.width]="w()" [attr.height]="h()" role="img" [attr.aria-label]="label()">
      <path [attr.d]="area()" [attr.fill]="color()" fill-opacity="0.1" />
      <path [attr.d]="line()" fill="none" [attr.stroke]="muted()" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
      @if (last(); as l) {
        <circle [attr.cx]="l.x" [attr.cy]="l.y" r="4" [attr.fill]="color()" stroke="#fff" stroke-width="2" />
      }
    </svg>
  `,
  host: { style: 'display:inline-flex' },
})
export class SparklineComponent {
  readonly values = input<number[]>([]);
  readonly color = input('#0D9488');
  readonly muted = input('#9DB5B0');
  readonly w = input(96);
  readonly h = input(32);
  readonly label = input('Tendencia');

  private pts = computed(() => {
    const v = this.values();
    if (v.length < 2) return [] as { x: number; y: number }[];
    const min = Math.min(...v);
    const max = Math.max(...v);
    const pad = 5;
    const span = max - min || 1;
    return v.map((val, i) => ({
      x: pad + (i / (v.length - 1)) * (this.w() - pad * 2),
      y: pad + (1 - (val - min) / span) * (this.h() - pad * 2),
    }));
  });
  readonly line = computed(() => this.pts().map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(''));
  readonly area = computed(() => {
    const p = this.pts();
    if (!p.length) return '';
    return `${this.line()}L${p[p.length - 1]!.x.toFixed(1)},${this.h()}L${p[0]!.x.toFixed(1)},${this.h()}Z`;
  });
  readonly last = computed(() => this.pts().at(-1) ?? null);
}
