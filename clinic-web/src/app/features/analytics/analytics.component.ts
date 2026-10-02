import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { StoreService } from '../../core/store.service';
import { AnalyticsOverview } from '../../core/models';
import { CATEGORY_ICON, CATEGORY_LABEL, errorMessage, fmtDate, fmtNumber } from '../../core/format';
import { IconComponent } from '../../shared/icon.component';
import { LineChartComponent, LineSeries } from '../../shared/charts/line-chart.component';
import { HBarChartComponent, HBarRow } from '../../shared/charts/hbar-chart.component';

type ChartKey = 'weekly' | 'stage' | 'category' | 'durations';

/** Colores de serie validados (CVD ΔE adyacente ≥ 8, contraste ≥ 3:1 sobre blanco). */
const SERIES_1 = '#0D9488';
const SERIES_2 = '#EB6834';
const REFERENCE = '#B8C7C3';

@Component({
  selector: 'pd-analytics',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IconComponent, LineChartComponent, HBarChartComponent],
  templateUrl: './analytics.component.html',
  styleUrl: './analytics.component.scss',
})
export class AnalyticsComponent implements OnInit {
  private api = inject(ApiService);
  private store = inject(StoreService);

  readonly loading = signal(true);
  readonly error = signal('');
  readonly data = signal<AnalyticsOverview | null>(null);
  readonly tableView = signal<Record<ChartKey, boolean>>({ weekly: false, stage: false, category: false, durations: false });

  readonly s1 = SERIES_1;
  readonly s2 = SERIES_2;
  readonly ref = REFERENCE;
  readonly catLabel = CATEGORY_LABEL;
  readonly catIcon = CATEGORY_ICON;
  readonly fmtNumber = fmtNumber;
  readonly fmtDate = fmtDate;

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.analytics().subscribe({
      next: (d) => { this.data.set(d); this.loading.set(false); },
      error: (e) => { this.error.set(errorMessage(e, 'No se han podido cargar los datos de analítica.')); this.loading.set(false); },
    });
  }

  toggleTable(k: ChartKey): void {
    this.tableView.update((t) => ({ ...t, [k]: !t[k] }));
  }

  // ---------- Semanal ----------
  readonly weekLabels = computed(() => (this.data()?.weeklyInquiries ?? []).map((w) => fmtDate(w.week)));
  readonly weeklySeries = computed<LineSeries[]>(() => {
    const w = this.data()?.weeklyInquiries ?? [];
    return [
      { name: 'Portal', color: SERIES_1, values: w.map((x) => x.portal) },
      { name: 'Teléfono', color: SERIES_2, values: w.map((x) => x.phone) },
    ];
  });
  readonly portalShare = computed(() => {
    const w = this.data()?.weeklyInquiries ?? [];
    const share = (x?: { portal: number; phone: number }) => (x && x.portal + x.phone ? Math.round((x.portal / (x.portal + x.phone)) * 100) : 0);
    return { now: share(w.at(-1)), first: share(w[0]) };
  });
  readonly phoneDrop = computed(() => {
    const w = this.data()?.weeklyInquiries ?? [];
    if (w.length < 2 || !w[0]!.phone) return 0;
    return Math.round(((w[0]!.phone - w.at(-1)!.phone) / w[0]!.phone) * 100);
  });

  // ---------- Por etapa / categoría ----------
  readonly stageRows = computed<HBarRow[]>(() =>
    [...(this.data()?.inquiriesByStage ?? [])].sort((a, b) => b.count - a.count).map((s) => ({ label: s.stage, values: [s.count] })),
  );
  readonly categoryRows = computed<HBarRow[]>(() =>
    [...(this.data()?.inquiriesByCategory ?? [])].sort((a, b) => b.count - a.count).map((c) => ({ label: CATEGORY_LABEL[c.category], values: [c.count] })),
  );
  readonly totalInquiries = computed(() => (this.data()?.inquiriesByCategory ?? []).reduce((a, c) => a + c.count, 0));
  readonly topCategory = computed(() => [...(this.data()?.inquiriesByCategory ?? [])].sort((a, b) => b.count - a.count)[0] ?? null);

  // ---------- Duraciones ----------
  readonly durationRows = computed<HBarRow[]>(() =>
    [...(this.data()?.stageDurations ?? [])]
      .sort((a, b) => b.actualDays - b.typicalDays - (a.actualDays - a.typicalDays))
      .map((d) => {
        const over = d.actualDays - d.typicalDays;
        return {
          label: d.stage,
          values: [d.typicalDays, d.actualDays],
          sub: over > 0.5 ? `+${fmtNumber(over, 1)} d sobre lo previsto` : 'En plazo',
          alert: over > 0.5,
        };
      }),
  );
  readonly overdueStages = computed(() => (this.data()?.stageDurations ?? []).filter((d) => d.actualDays - d.typicalDays > 0.5).length);

  // ---------- Fricción ----------
  readonly friction = computed(() =>
    [...(this.data()?.frictionPoints ?? [])].sort((a, b) => b.score - a.score).map((f) => ({
      ...f,
      level: f.score >= 85 ? 'high' : f.score >= 60 ? 'mid' : 'low',
      templateId: this.store.templates().find((t) => t.name === f.journey)?.id ?? null,
    })),
  );
}
