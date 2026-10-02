import { Component, computed, effect, input, signal } from '@angular/core';
import { painMeta } from '../core/catalog';
import { shortDate, weekdayShort } from '../core/format';
import { CheckIn } from '../core/models';

const W = 340;
const H = 176;
const PAD = { top: 16, right: 14, bottom: 28, left: 26 };

/** Gráfico SVG hecho a mano: evolución del dolor (0-10) en los últimos registros. */
@Component({
  selector: 'pd-pain-chart',
  template: `
    <div class="readout" aria-live="polite">
      @if (sel(); as s) {
        <span class="ro-dot" [style.background]="s.color"></span>
        <strong>{{ s.pain }}/10</strong>
        <span class="ro-label">{{ s.label }}</span>
        <span class="ro-date">{{ s.date }}</span>
      }
    </div>
    <div class="chart">
      <svg [attr.viewBox]="'0 0 ' + W + ' ' + H" role="img" [attr.aria-label]="aria()">
        <defs>
          <linearGradient id="painArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#14B8A6" stop-opacity=".28" />
            <stop offset="1" stop-color="#14B8A6" stop-opacity="0" />
          </linearGradient>
        </defs>

        @for (g of grid; track g) {
          <line [attr.x1]="PAD.left" [attr.x2]="W - PAD.right" [attr.y1]="y(g)" [attr.y2]="y(g)" class="grid" [class.grid--base]="g === 0" />
          <text [attr.x]="PAD.left - 8" [attr.y]="y(g) + 4" class="ylab">{{ g }}</text>
        }

        @if (points().length > 1) {
          <path [attr.d]="area()" fill="url(#painArea)" class="area" />
          <path [attr.d]="line()" class="line" pathLength="1" />
        }

        @if (sel(); as s) {
          <line [attr.x1]="s.x" [attr.x2]="s.x" [attr.y1]="PAD.top" [attr.y2]="H - PAD.bottom" class="cross" />
        }

        @for (p of points(); track p.id; let i = $index) {
          <circle [attr.cx]="p.x" [attr.cy]="p.y" [attr.r]="i === selected() ? 6 : 4.5" [attr.fill]="p.color" class="dot" [class.dot--on]="i === selected()" />
        }

        @for (l of xLabels(); track l.x) {
          <text [attr.x]="l.x" [attr.y]="H - 8" class="xlab" [attr.text-anchor]="l.anchor">{{ l.label }}</text>
        }

        <!-- zonas de toque más grandes que la marca -->
        @for (p of points(); track p.id; let i = $index) {
          <rect [attr.x]="p.x - hit() / 2" [attr.y]="0" [attr.width]="hit()" [attr.height]="H" fill="transparent" class="hit" (click)="selected.set(i)" (mouseenter)="selected.set(i)" />
        }
      </svg>

    </div>
  `,
  styles: `
    :host { display: block; }
    .chart { position: relative; width: 100%; aspect-ratio: ${W} / ${H}; }
    svg { display: block; width: 100%; height: 100%; overflow: visible; }
    .grid { stroke: #E3EAE8; stroke-width: 1; stroke-dasharray: 3 4; vector-effect: non-scaling-stroke; }
    .grid--base { stroke-dasharray: none; stroke: #D3DCDA; }
    .ylab, .xlab { font-family: var(--pd-font-text); font-size: 10.5px; fill: #8A989F; }
    .ylab { text-anchor: end; }
    .line { fill: none; stroke: #0F766E; stroke-width: 2.5; stroke-linejoin: round; stroke-linecap: round; vector-effect: non-scaling-stroke; stroke-dasharray: 1; stroke-dashoffset: 1; animation: draw 1.1s cubic-bezier(.22,1,.36,1) .1s forwards; }
    .area { opacity: 0; animation: fade .8s ease .5s forwards; }
    .dot { stroke: #fff; stroke-width: 2; transition: r .2s ease; }
    .dot--on { stroke-width: 3; filter: drop-shadow(0 2px 4px rgba(11,34,48,.25)); }
    .cross { stroke: #B3BFBC; stroke-width: 1; stroke-dasharray: 2 3; vector-effect: non-scaling-stroke; }
    .hit { cursor: pointer; }
    .readout { display: flex; align-items: center; gap: 8px; height: 28px; margin: 0 4px 6px; font-size: 13px; color: var(--pd-text-2); }
    .readout strong { font-family: var(--pd-font-title); font-size: 15px; color: var(--pd-ink); }
    .ro-dot { width: 10px; height: 10px; border-radius: 50%; box-shadow: 0 0 0 2px #fff, 0 0 0 3px #E3EAE8; }
    .ro-date { margin-left: auto; display: inline-block; }
    .ro-date::first-letter { text-transform: uppercase; }
    @keyframes draw { to { stroke-dashoffset: 0; } }
    @keyframes fade { to { opacity: 1; } }
  `,
})
export class PainChartComponent {
  readonly data = input.required<CheckIn[]>();
  readonly W = W;
  readonly H = H;
  readonly PAD = PAD;
  readonly grid = [0, 5, 10];
  readonly selected = signal(-1);

  constructor() {
    effect(() => {
      this.selected.set(this.points().length - 1);
    });
  }

  y(v: number): number {
    return PAD.top + ((10 - v) / 10) * (H - PAD.top - PAD.bottom);
  }

  readonly points = computed(() => {
    const d = this.data();
    const n = d.length;
    const iw = W - PAD.left - PAD.right - 12;
    return d.map((c, i) => ({
      id: c.id,
      x: PAD.left + 6 + (n === 1 ? iw / 2 : (i / (n - 1)) * iw),
      y: this.y(c.pain),
      pain: c.pain,
      color: painMeta(c.pain).color,
      label: painMeta(c.pain).label,
      date: `${weekdayShort(c.date)} ${shortDate(c.date)}`,
    }));
  });

  readonly hit = computed(() => {
    const n = this.points().length;
    return n > 1 ? Math.max(18, (W - PAD.left - PAD.right) / (n - 1)) : 60;
  });

  readonly line = computed(() =>
    this.points()
      .map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' '),
  );

  readonly area = computed(() => {
    const pts = this.points();
    if (pts.length < 2) return '';
    const base = this.y(0);
    return `${this.line()} L${pts[pts.length - 1].x.toFixed(1)} ${base} L${pts[0].x.toFixed(1)} ${base} Z`;
  });

  readonly xLabels = computed(() => {
    const pts = this.points();
    const d = this.data();
    if (!pts.length) return [];
    const idx = pts.length > 2 ? [0, Math.floor((pts.length - 1) / 2), pts.length - 1] : pts.map((_, i) => i);
    return [...new Set(idx)].map((i, k, arr) => ({
      x: pts[i].x,
      label: shortDate(d[i].date),
      anchor: k === 0 && arr.length > 1 ? 'start' : k === arr.length - 1 && arr.length > 1 ? 'end' : 'middle',
    }));
  });

  readonly sel = computed(() => this.points()[this.selected()] ?? null);
  readonly aria = computed(() => {
    const d = this.data();
    if (!d.length) return 'Sin registros';
    return `Evolución del dolor en ${d.length} registros: de ${d[0].pain} a ${d[d.length - 1].pain} sobre 10`;
  });
}
