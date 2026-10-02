import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { hostWidth, niceStep, ticks } from './resize';

export interface LineSeries {
  name: string;
  color: string;
  values: (number | null)[];
}

interface Pt { x: number; y: number; v: number; i: number }

/**
 * Gráfico de líneas/áreas en SVG hecho a mano.
 * - Líneas de 2px, área al 10 %, rejilla de 1px sólida y recesiva.
 * - Crosshair que se ajusta a la X más cercana + tooltip con todas las series.
 * - Etiqueta directa sólo en el último punto de cada serie.
 * - `flags` marca puntos de la primera serie (p. ej. check-ins con alarma).
 */
@Component({
  selector: 'pd-line-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="wrap" [style.height.px]="height()">
      <svg [attr.width]="width()" [attr.height]="height()" role="img" [attr.aria-label]="ariaLabel()"
        (pointermove)="onMove($event)" (pointerleave)="hover.set(-1)">
        <!-- rejilla -->
        @for (t of yTicks(); track t) {
          <line [attr.x1]="padL" [attr.x2]="width() - padR()" [attr.y1]="y(t)" [attr.y2]="y(t)" class="grid" />
          <text [attr.x]="padL - 8" [attr.y]="y(t) + 4" class="tick" text-anchor="end">{{ fmt(t) }}</text>
        }
        @for (l of xLabels(); track l.i) {
          <text [attr.x]="l.x" [attr.y]="height() - 8" class="tick" [attr.text-anchor]="l.anchor">{{ l.text }}</text>
        }

        <!-- series -->
        @for (s of paths(); track s.name) {
          @if (area()) { <path [attr.d]="s.area" [attr.fill]="s.color" fill-opacity="0.1" /> }
          <path [attr.d]="s.line" fill="none" [attr.stroke]="s.color" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />
        }

        <!-- crosshair -->
        @if (hover() >= 0) {
          <line [attr.x1]="xAt(hover())" [attr.x2]="xAt(hover())" [attr.y1]="padT" [attr.y2]="plotBottom()" class="cross" />
          @for (h of hoverPts(); track h.name) {
            <circle [attr.cx]="h.x" [attr.cy]="h.y" r="4.5" [attr.fill]="h.color" stroke="#fff" stroke-width="2" />
          }
        }

        <!-- puntos finales + etiqueta directa -->
        @for (s of paths(); track s.name) {
          @if (s.pts.at(-1); as p) {
            <circle [attr.cx]="p.x" [attr.cy]="p.y" r="4" [attr.fill]="s.color" stroke="#fff" stroke-width="2" />
            @if (endLabels()) {
              <text [attr.x]="p.x + 9" [attr.y]="p.y + 4" class="end">{{ fmt(p.v) }}{{ suffix() }}</text>
            }
          }
        }
        <!-- marcas de alarma -->
        @for (f of flagPts(); track f.i) {
          <circle [attr.cx]="f.x" [attr.cy]="f.y" r="6" fill="#DC2626" stroke="#fff" stroke-width="2" />
          <text [attr.x]="f.x" [attr.y]="f.y + 3.5" text-anchor="middle" class="flag-mark">!</text>
        }

      </svg>

      @if (hover() >= 0) {
        <div class="chart-tip" [style.left.px]="tipX()" [style.top.px]="padT + 4">
          <div class="tip-title">{{ labels()[hover()] }}</div>
          @for (s of series(); track s.name) {
            @if (s.values[hover()] != null) {
              <div class="tip-row"><span class="tip-key" [style.background]="s.color"></span><span class="tip-val">{{ fmt(s.values[hover()]!) }}{{ suffix() }}</span><span class="tip-name">{{ s.name }}</span></div>
            }
          }
          @if (tipNote()(hover()); as note) { <div class="tip-note">{{ note }}</div> }
        </div>
      }
    </div>
  `,
  styles: `
    :host { display: block; width: 100%; }
    .wrap { position: relative; }
    svg { display: block; overflow: visible; touch-action: none; }
    .grid { stroke: var(--grid); stroke-width: 1; }
    .tick { font-size: 11px; fill: var(--text-3); font-variant-numeric: tabular-nums; }
    .end { font-size: 11.5px; font-weight: 600; fill: var(--text); font-variant-numeric: tabular-nums; }
    .cross { stroke: var(--border-strong); stroke-width: 1; }
    .flag-mark { font-size: 9px; font-weight: 800; fill: #fff; pointer-events: none; }
    .tip-name { color: rgba(255,255,255,.7); }
    .tip-note { margin-top: 4px; color: #FCA5A5; font-weight: 600; }
  `,
})
export class LineChartComponent {
  readonly labels = input<string[]>([]);
  readonly series = input<LineSeries[]>([]);
  readonly height = input(220);
  readonly min = input<number | null>(0);
  readonly max = input<number | null>(null);
  readonly tickCount = input(4);
  readonly area = input(true);
  readonly endLabels = input(true);
  readonly suffix = input('');
  readonly flags = input<boolean[]>([]);
  readonly ariaLabel = input('Gráfico de evolución');
  readonly tipNote = input<(i: number) => string | null>(() => null);
  readonly maxXLabels = input(8);

  readonly width = hostWidth(600);
  readonly hover = signal(-1);

  readonly padL = 34;
  readonly padT = 12;
  readonly padR = computed(() => (this.endLabels() ? 40 : 14));
  readonly plotBottom = computed(() => this.height() - 28);

  private range = computed(() => {
    const all = this.series().flatMap((s) => s.values.filter((v): v is number => v != null));
    const lo = this.min() ?? Math.min(0, ...all);
    if (this.max() != null) return { lo, hi: this.max()!, count: this.tickCount() };
    const top = Math.max(1, ...all);
    const step = niceStep(top - lo, this.tickCount());
    const hi = lo + Math.ceil((top - lo) / step) * step;
    return { lo, hi, count: Math.round((hi - lo) / step) };
  });

  readonly yTicks = computed(() => ticks(this.range().lo, this.range().hi, this.range().count));

  y(v: number): number {
    const { lo, hi } = this.range();
    return this.padT + (1 - (v - lo) / (hi - lo || 1)) * (this.plotBottom() - this.padT);
  }

  xAt(i: number): number {
    const n = this.labels().length;
    const w = this.width() - this.padL - this.padR() - 8;
    return this.padL + 8 + (n <= 1 ? w / 2 : (i / (n - 1)) * w);
  }

  readonly xLabels = computed(() => {
    const ls = this.labels();
    const step = Math.max(1, Math.ceil(ls.length / this.maxXLabels()));
    return ls
      .map((text, i) => ({ text, i, x: this.xAt(i), anchor: i === 0 ? 'start' : i === ls.length - 1 ? 'end' : 'middle' }))
      .filter((l) => l.i % step === 0 || l.i === ls.length - 1)
      .filter((l, idx, arr) => !(idx === arr.length - 2 && arr.length > 2 && ls.length - 1 - l.i < step));
  });

  readonly paths = computed(() =>
    this.series().map((s) => {
      const pts: Pt[] = [];
      s.values.forEach((v, i) => { if (v != null) pts.push({ x: this.xAt(i), y: this.y(v), v, i }); });
      const line = pts.map((p, k) => `${k ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join('');
      const base = this.y(this.range().lo);
      const area = pts.length ? `${line}L${pts.at(-1)!.x.toFixed(1)},${base}L${pts[0]!.x.toFixed(1)},${base}Z` : '';
      return { name: s.name, color: s.color, pts, line, area };
    }),
  );

  readonly flagPts = computed(() => {
    const f = this.flags();
    const first = this.paths()[0];
    if (!first || !f.length) return [];
    return first.pts.filter((p) => f[p.i]);
  });

  readonly hoverPts = computed(() => {
    const h = this.hover();
    return this.paths().flatMap((s) => {
      const p = s.pts.find((q) => q.i === h);
      return p ? [{ name: s.name, color: s.color, x: p.x, y: p.y }] : [];
    });
  });

  readonly tipX = computed(() => {
    const x = this.xAt(this.hover());
    return Math.min(Math.max(x, 80), this.width() - 80);
  });

  onMove(e: PointerEvent): void {
    const n = this.labels().length;
    if (!n) return;
    const rect = (e.currentTarget as SVGElement).getBoundingClientRect();
    const x = e.clientX - rect.left;
    let best = 0;
    let bd = Infinity;
    for (let i = 0; i < n; i++) {
      const d = Math.abs(this.xAt(i) - x);
      if (d < bd) { bd = d; best = i; }
    }
    this.hover.set(best);
  }

  fmt(v: number): string {
    return Number.isInteger(v) ? String(v) : v.toLocaleString('es-ES', { maximumFractionDigits: 1 });
  }
}
