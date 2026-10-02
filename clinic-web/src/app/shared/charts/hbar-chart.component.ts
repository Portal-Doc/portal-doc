import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { hostWidth, niceStep } from './resize';

export interface HBarRow {
  label: string;
  values: number[]; // una por serie
  sub?: string;
  alert?: boolean; // resalta la fila (p. ej. duración real > típica)
}

/**
 * Barras horizontales en SVG: ≤ 18px de grosor, extremo de dato redondeado 4px y
 * base recta, valor en la punta, hueco de 2px entre barras de un grupo, tooltip por barra.
 */
@Component({
  selector: 'pd-hbar-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="wrap">
      <svg [attr.width]="width()" [attr.height]="svgH()" role="img" [attr.aria-label]="ariaLabel()">
        @for (t of gridTicks(); track t) {
          <line [attr.x1]="x(t)" [attr.x2]="x(t)" y1="0" [attr.y2]="svgH() - 18" class="grid" />
          <text [attr.x]="x(t)" [attr.y]="svgH() - 4" class="tick" text-anchor="middle">{{ fmt(t) }}{{ suffix() }}</text>
        }
        @for (r of layout(); track r.label; let ri = $index) {
          <g class="row" [class.dim]="hover() !== null && hover()!.r !== ri">
            <text [attr.x]="0" [attr.y]="r.cy + 4" class="label" [class.alert]="r.alert">{{ trim(r.label) }}</text>
            @if (r.sub) { <text [attr.x]="0" [attr.y]="r.cy + 17" class="sub">{{ r.sub }}</text> }
            @for (b of r.bars; track $index; let si = $index) {
              <path [attr.d]="b.d" [attr.fill]="colors()[si]" class="bar" />
              <rect [attr.x]="labelW()" [attr.y]="b.y - 1" [attr.width]="plotW()" [attr.height]="b.h + 2" fill="transparent"
                (pointerenter)="hover.set({ r: ri, s: si })" (pointerleave)="hover.set(null)" tabindex="0"
                (focus)="hover.set({ r: ri, s: si })" (blur)="hover.set(null)" [attr.aria-label]="r.label + ': ' + b.v" />
              <text [attr.x]="b.x2 + 6" [attr.y]="b.y + b.h / 2 + 4" class="val">{{ fmt(b.v) }}{{ suffix() }}</text>
            }
          </g>
        }
      </svg>
      @if (hover(); as h) {
        @if (layout()[h.r]; as r) {
          <div class="chart-tip" [style.left.px]="tipLeft(r.bars[h.s]!.x2)" [style.top.px]="r.bars[h.s]!.y">
            <div class="tip-title">{{ r.label }}</div>
            @for (b of r.bars; track $index; let si = $index) {
              <div class="tip-row"><span class="tip-key" [style.background]="colors()[si]"></span><span class="tip-val">{{ fmt(b.v) }}{{ suffix() }}</span>
                @if (seriesNames()[si]) { <span class="tip-name">{{ seriesNames()[si] }}</span> }
              </div>
            }
          </div>
        }
      }
    </div>
  `,
  styles: `
    :host { display: block; width: 100%; }
    .wrap { position: relative; }
    svg { display: block; overflow: visible; }
    .grid { stroke: var(--grid); stroke-width: 1; }
    .tick { font-size: 11px; fill: var(--text-3); font-variant-numeric: tabular-nums; }
    .label { font-size: 12.5px; fill: var(--text); font-weight: 500; }
    .label.alert { font-weight: 650; }
    .sub { font-size: 11px; fill: var(--text-3); }
    .val { font-size: 12px; font-weight: 650; fill: var(--text); font-variant-numeric: tabular-nums; }
    .bar { transition: opacity .15s; }
    .row { transition: opacity .15s; }
    .row.dim { opacity: .45; }
    rect:focus { outline: none; }
    .tip-name { color: rgba(255,255,255,.7); }
  `,
})
export class HBarChartComponent {
  readonly rows = input<HBarRow[]>([]);
  readonly colors = input<string[]>(['#0D9488']);
  readonly seriesNames = input<string[]>([]);
  readonly labelWidth = input(150);
  readonly barH = input(16);
  readonly rowGap = input(16);
  readonly suffix = input('');
  readonly ariaLabel = input('Gráfico de barras');
  readonly maxValue = input<number | null>(null);

  readonly width = hostWidth(500);
  readonly hover = signal<{ r: number; s: number } | null>(null);

  readonly labelW = computed(() => Math.min(this.labelWidth(), this.width() * 0.42));
  readonly plotW = computed(() => Math.max(60, this.width() - this.labelW() - 44));
  private step = computed(() => niceStep(this.maxValue() ?? Math.max(1, ...this.rows().flatMap((r) => r.values)), 3));
  private max = computed(() => {
    const top = this.maxValue() ?? Math.max(1, ...this.rows().flatMap((r) => r.values));
    return Math.ceil(top / this.step()) * this.step();
  });

  readonly gridTicks = computed(() => {
    const out: number[] = [];
    for (let v = 0; v <= this.max() + 1e-9; v += this.step()) out.push(+v.toFixed(2));
    return out;
  });

  x(v: number): number {
    return this.labelW() + (v / this.max()) * this.plotW();
  }

  private groupH = computed(() => {
    const n = Math.max(1, this.rows()[0]?.values.length ?? 1);
    return n * this.barH() + (n - 1) * 2;
  });

  private rowH = computed(() => Math.max(this.groupH(), this.rows().some((r) => r.sub) ? 30 : 0) + this.rowGap());

  readonly svgH = computed(() => this.rows().length * this.rowH() + 18);

  readonly layout = computed(() =>
    this.rows().map((r, i) => {
      const top = i * this.rowH() + this.rowGap() / 2;
      const gh = this.groupH();
      const cy = top + gh / 2 - (r.sub ? 6 : 0);
      const bars = r.values.map((v, si) => {
        const y = top + si * (this.barH() + 2);
        const x0 = this.labelW();
        const x2 = this.x(v);
        return { v, y, h: this.barH(), x2, d: barPath(x0, y, x2 - x0, this.barH()) };
      });
      return { label: r.label, sub: r.sub, alert: r.alert, cy, bars };
    }),
  );

  tipLeft(x: number): number {
    return Math.min(Math.max(x, 70), this.width() - 70);
  }

  trim(s: string): string {
    const maxChars = Math.floor(this.labelW() / 6.8);
    return s.length > maxChars ? s.slice(0, maxChars - 1) + '…' : s;
  }

  fmt(v: number): string {
    return Number.isInteger(v) ? String(v) : v.toLocaleString('es-ES', { maximumFractionDigits: 1 });
  }
}

/** Rectángulo con esquinas redondeadas (4px) sólo en el extremo del dato. */
function barPath(x: number, y: number, w: number, h: number): string {
  if (w <= 0) return '';
  const r = Math.min(4, w, h / 2);
  return `M${x},${y}H${x + w - r}A${r},${r} 0 0 1 ${x + w},${y + r}V${y + h - r}A${r},${r} 0 0 1 ${x + w - r},${y + h}H${x}Z`;
}
