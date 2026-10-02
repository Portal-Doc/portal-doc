import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { CheckIn } from '../../core/models';
import { fmtDate, fmtNumber, fmtTime, timeAgo } from '../../core/format';
import { IconComponent } from '../../shared/icon.component';
import { LineChartComponent, LineSeries } from '../../shared/charts/line-chart.component';

/** Seguimiento post-tratamiento: dolor (y bienestar, si hay datos antiguos) como gráficos pequeños con el mismo eje X (nunca doble eje). */
@Component({
  selector: 'pd-detail-followup',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent, LineChartComponent],
  template: `
    @if (!checkins().length) {
      <div class="empty">
        <div class="empty-icon"><pd-icon name="activity" [size]="22" /></div>
        <h3>Sin registros de seguimiento</h3>
        <p>Cuando {{ patientName() }} complete su diario (dolor y síntomas) verás aquí su evolución.</p>
      </div>
    } @else {
      <div class="stats">
        <div class="stat"><span class="s-label">Último dolor</span><span class="s-val" [class.bad]="last()!.pain >= 7">{{ last()!.pain }}<small>/10</small></span><span class="s-sub">{{ timeAgo(last()!.date) }}</span></div>
        <div class="stat"><span class="s-label">Dolor medio · 7 días</span><span class="s-val">{{ avgPain() }}<small>/10</small></span><span class="s-sub">{{ trendText() }}</span></div>
        @if (lastWell(); as w) {
          <div class="stat"><span class="s-label">Bienestar actual</span><span class="s-val">{{ w.wellbeing }}<small>/5</small></span><span class="s-sub">{{ wellText(w.wellbeing!) }}</span></div>
        }
        <div class="stat" [class.alert]="flagged().length"><span class="s-label">Registros con alarma</span><span class="s-val">{{ flagged().length }}</span><span class="s-sub">de {{ checkins().length }} registros</span></div>
      </div>

      <div class="charts">
        <div class="chart-card">
          <div class="c-head">
            <h3>Dolor</h3><span class="subtle small">Escala 0–10 · registro diario</span>
            @if (flagged().length) { <span class="flag-key"><span class="fk"></span> Alarma (dolor ≥ 7 o síntoma de alarma)</span> }
          </div>
          <pd-line-chart [labels]="labels()" [series]="pain()" [min]="0" [max]="10" [tickCount]="5" [height]="190" [flags]="flags()" [tipNote]="note" ariaLabel="Evolución del dolor" />
        </div>
        @if (withWell().length > 1) {
          <div class="chart-card">
            <div class="c-head"><h3>Bienestar</h3><span class="subtle small">Escala 1–5 · solo registros antiguos que lo incluían</span></div>
            <pd-line-chart [labels]="wellLabels()" [series]="wellbeing()" [min]="1" [max]="5" [tickCount]="4" [height]="150" ariaLabel="Evolución del bienestar" />
          </div>
        }
      </div>

      <div class="log-head">
        <h3>Diario del paciente</h3>
        <div class="segmented">
          <button type="button" [class.active]="!onlyFlagged()" (click)="onlyFlagged.set(false)">Todos</button>
          <button type="button" [class.active]="onlyFlagged()" (click)="onlyFlagged.set(true)">Con alarma ({{ flagged().length }})</button>
        </div>
      </div>
      <div class="table-wrap log">
        <table class="table">
          <thead><tr><th>Fecha</th><th class="right">Dolor</th>@if (withWell().length) { <th class="right">Bienestar</th> }<th>Síntomas</th><th>Nota</th></tr></thead>
          <tbody>
            @for (c of rows(); track c.id) {
              <tr [class.flag]="c.flagged">
                <td class="nowrap">@if (c.flagged) { <pd-icon name="triangle-alert" [size]="13" class="fl-ic" /> } {{ fmtDate(c.date) }} · {{ fmtTime(c.date) }}</td>
                <td class="right"><span class="pain" [class.bad]="c.pain >= 7">{{ c.pain }}</span></td>
                @if (withWell().length) { <td class="right">{{ c.wellbeing ? c.wellbeing + '/5' : '—' }}</td> }
                <td class="sym">@for (s of c.symptoms; track s) { <span class="chip sm outline">{{ s }}</span> } @empty { <span class="subtle">—</span> }</td>
                <td class="note">{{ c.note || '—' }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
  styles: `
    .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; margin-bottom: 16px; }
    .stat { border: 1px solid var(--border); border-radius: var(--r-md); padding: 12px 14px; display: flex; flex-direction: column; gap: 2px; }
    .stat.alert { border-color: #FECACA; background: #FFFBFB; }
    .s-label { font-size: 12px; color: var(--text-2); }
    .s-val { font-size: 24px; font-weight: 700; letter-spacing: -0.02em; small { font-size: 13px; color: var(--text-3); font-weight: 600; } }
    .s-val.bad { color: var(--danger-text); }
    .s-sub { font-size: 11.5px; color: var(--text-3); }
    .charts { display: flex; flex-direction: column; gap: 6px; }
    .chart-card { padding: 4px 0 6px; }
    .c-head { display: flex; align-items: baseline; gap: 10px; margin-bottom: 6px; flex-wrap: wrap; h3 { font-size: 13.5px; } }
    .flag-key { margin-left: auto; display: inline-flex; align-items: center; gap: 6px; font-size: 11.5px; color: var(--text-2); }
    .fk { width: 10px; height: 10px; border-radius: 50%; background: #DC2626; box-shadow: 0 0 0 2px #fff, 0 0 0 3px #FECACA; }
    .log-head { display: flex; justify-content: space-between; align-items: center; margin: 18px 0 8px; h3 { font-size: 13.5px; } }
    .log { border: 1px solid var(--border); border-radius: var(--r-md); max-height: 320px; overflow-y: auto; }
    .log .table td { padding: 9px 12px; font-size: 13px; }
    .log .table th { padding: 8px 12px; }
    tr.flag td { background: #FFF7F7; }
    .fl-ic { color: var(--danger); vertical-align: -2px; }
    .pain { font-weight: 700; }
    .pain.bad { color: var(--danger-text); }
    .sym { display: flex; gap: 4px; flex-wrap: wrap; }
    .note { color: var(--text-2); max-width: 280px; white-space: normal; }
  `,
})
export class DetailFollowupComponent {
  readonly checkins = input<CheckIn[]>([]);
  readonly patientName = input('');
  readonly onlyFlagged = signal(false);
  readonly fmtDate = fmtDate;
  readonly fmtTime = fmtTime;
  readonly timeAgo = timeAgo;

  private sorted = computed(() => [...this.checkins()].sort((a, b) => +new Date(a.date) - +new Date(b.date)));
  readonly last = computed(() => this.sorted().at(-1) ?? null);
  readonly flagged = computed(() => this.sorted().filter((c) => c.flagged));
  readonly labels = computed(() => this.sorted().map((c) => fmtDate(c.date)));
  readonly flags = computed(() => this.sorted().map((c) => c.flagged));
  readonly pain = computed<LineSeries[]>(() => [{ name: 'Dolor', color: '#0D9488', values: this.sorted().map((c) => c.pain) }]);
  /** El bienestar es opcional (la app del paciente ya no lo pide): solo se pinta con los registros que lo traen. */
  readonly withWell = computed(() => this.sorted().filter((c) => c.wellbeing != null));
  readonly lastWell = computed(() => (this.last()?.wellbeing != null ? this.last() : null));
  readonly wellLabels = computed(() => this.withWell().map((c) => fmtDate(c.date)));
  readonly wellbeing = computed<LineSeries[]>(() => [{ name: 'Bienestar', color: '#0D9488', values: this.withWell().map((c) => c.wellbeing!) }]);
  readonly rows = computed(() => [...(this.onlyFlagged() ? this.flagged() : this.sorted())].reverse());

  private lastWeek = computed(() => {
    const from = Date.now() - 7 * 86400000;
    return this.sorted().filter((c) => +new Date(c.date) >= from);
  });
  readonly avgPain = computed(() => {
    const w = this.lastWeek().length ? this.lastWeek() : this.sorted();
    return fmtNumber(w.reduce((a, c) => a + c.pain, 0) / Math.max(1, w.length), 1);
  });
  readonly trendText = computed(() => {
    const s = this.sorted();
    if (s.length < 2) return 'Primer registro';
    const d = s.at(-1)!.pain - s.at(-2)!.pain;
    return d === 0 ? 'Estable respecto al anterior' : d < 0 ? `Baja ${-d} pts respecto al anterior` : `Sube ${d} pts respecto al anterior`;
  });

  wellText(w: number): string {
    return ['', 'Muy mal', 'Mal', 'Regular', 'Bien', 'Muy bien'][w] ?? '';
  }

  readonly note = (i: number): string | null => {
    const c = this.sorted()[i];
    if (!c?.flagged) return null;
    return `Alarma${c.symptoms.length ? ': ' + c.symptoms.join(', ') : ''}`;
  };
}
