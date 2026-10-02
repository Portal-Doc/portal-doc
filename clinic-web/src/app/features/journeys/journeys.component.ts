import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { StoreService } from '../../core/store.service';
import { JourneyTemplate } from '../../core/models';
import { ACTOR_LABEL, errorMessage } from '../../core/format';
import { IconComponent } from '../../shared/icon.component';

@Component({
  selector: 'pd-journeys',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IconComponent],
  template: `
    <div class="page">
      <div class="page-head">
        <div>
          <h1>Journeys</h1>
          <p>Plantillas de tratamiento: define una vez las etapas y lo que el paciente ve en cada una.</p>
        </div>
        <a class="btn btn-primary" routerLink="/journeys/nuevo"><pd-icon name="plus" [size]="16" /> Nueva plantilla</a>
      </div>

      @if (error()) {
        <div class="card empty error">
          <div class="empty-icon"><pd-icon name="circle-alert" [size]="22" /></div>
          <p>{{ error() }}</p>
          <button class="btn btn-secondary sm" (click)="load()">Reintentar</button>
        </div>
      } @else {
        <div class="grid">
          @if (loading()) {
            @for (i of [1, 2, 3]; track i) { <div class="skeleton" style="height: 250px; border-radius: 14px"></div> }
          } @else {
            @for (t of templates(); track t.id) {
              <a class="card tpl" [routerLink]="['/journeys', t.id]" [style.--c]="t.color">
                <div class="tpl-top">
                  <span class="tpl-ic"><pd-icon [name]="t.icon" [size]="22" /></span>
                  <span class="tpl-active"><strong>{{ t.activePatients ?? 0 }}</strong> pacientes activos</span>
                </div>
                <h2>{{ t.name }}</h2>
                <p class="spec">{{ t.specialty }}</p>
                <div class="flow" [attr.aria-label]="t.stages.length + ' etapas'">
                  @for (s of t.stages; track s.key; let last = $last) {
                    <span class="node" [title]="s.title"></span>
                    @if (!last) { <span class="link"></span> }
                  }
                </div>
                <ol class="stages">
                  @for (s of t.stages.slice(0, 4); track s.key; let i = $index) {
                    <li><span class="n">{{ i + 1 }}</span><span class="truncate">{{ s.title }}</span><span class="d">{{ s.typicalDays }} d</span></li>
                  }
                  @if (t.stages.length > 4) { <li class="more">+ {{ t.stages.length - 4 }} etapas más</li> }
                </ol>
                <div class="tpl-foot">
                  <span><pd-icon name="layers" [size]="14" /> {{ t.stages.length }} etapas</span>
                  <span><pd-icon name="clock" [size]="14" /> ~{{ totalDays(t) }} días</span>
                  <span class="edit">Editar <pd-icon name="arrow-right" [size]="14" /></span>
                </div>
              </a>
            }
            <a class="card tpl new" routerLink="/journeys/nuevo">
              <span class="new-ic"><pd-icon name="plus" [size]="22" /></span>
              <h2>Crear plantilla</h2>
              <p class="spec">Define etapas, textos e instrucciones para un nuevo tratamiento.</p>
            </a>
          }
        </div>
      }
    </div>
  `,
  styles: `
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 18px; }
    .tpl { position: relative; overflow: hidden; display: flex; flex-direction: column; padding: 20px; color: inherit; transition: transform .18s var(--ease), box-shadow .18s, border-color .18s; }
    .tpl::before { content: ''; position: absolute; inset: 0 0 auto 0; height: 4px; background: var(--c); }
    .tpl:hover { transform: translateY(-2px); box-shadow: var(--shadow); border-color: var(--border-strong); color: inherit; }
    .tpl-top { display: flex; justify-content: space-between; align-items: flex-start; }
    .tpl-ic { width: 46px; height: 46px; border-radius: 13px; display: grid; place-items: center; color: var(--c); background: color-mix(in srgb, var(--c) 12%, white); }
    .tpl-active { font-size: 12px; color: var(--text-2); background: var(--surface-2); border: 1px solid var(--border); padding: 3px 9px; border-radius: 999px; strong { color: var(--ink); } }
    h2 { margin-top: 14px; font-size: 17px; }
    .spec { color: var(--text-2); font-size: 13px; margin-top: 2px; }
    .flow { display: flex; align-items: center; margin: 16px 0 12px; }
    .node { width: 10px; height: 10px; border-radius: 50%; background: var(--c); flex-shrink: 0; box-shadow: 0 0 0 3px color-mix(in srgb, var(--c) 15%, white); }
    .link { flex: 1; height: 2px; background: color-mix(in srgb, var(--c) 35%, white); }
    .stages { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 5px; font-size: 13px; }
    .stages li { display: flex; align-items: center; gap: 8px; min-width: 0; }
    .n { width: 18px; height: 18px; border-radius: 5px; background: var(--surface-3); font-size: 10.5px; font-weight: 700; display: grid; place-items: center; color: var(--text-2); flex-shrink: 0; }
    .d { margin-left: auto; color: var(--text-3); font-size: 12px; font-variant-numeric: tabular-nums; }
    .more { color: var(--text-3); font-size: 12px; padding-left: 26px; }
    .tpl-foot { margin-top: auto; padding-top: 16px; display: flex; gap: 14px; font-size: 12.5px; color: var(--text-2); span { display: inline-flex; align-items: center; gap: 5px; } }
    .tpl-foot .edit { margin-left: auto; color: var(--primary); font-weight: 600; opacity: 0; transform: translateX(-4px); transition: all .18s; }
    .tpl:hover .edit { opacity: 1; transform: none; }
    .new { border-style: dashed; align-items: center; justify-content: center; text-align: center; background: transparent; box-shadow: none; min-height: 250px; }
    .new::before { display: none; }
    .new-ic { width: 46px; height: 46px; border-radius: 13px; display: grid; place-items: center; background: var(--primary-softer); color: var(--primary); }
  `,
})
export class JourneysComponent implements OnInit {
  private api = inject(ApiService);
  private store = inject(StoreService);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly templates = signal<JourneyTemplate[]>([]);
  readonly actorLabel = ACTOR_LABEL;

  ngOnInit(): void { this.load(); }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.templates().subscribe({
      next: (t) => { this.templates.set(t); this.store.templates.set(t); this.loading.set(false); },
      error: (e) => { this.error.set(errorMessage(e, 'No se han podido cargar las plantillas.')); this.loading.set(false); },
    });
  }

  totalDays(t: JourneyTemplate): number {
    return t.stages.reduce((a, s) => a + (s.typicalDays || 0), 0);
  }
}
