import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { ToastService } from '../../core/toast.service';
import { Instruction, PatientJourney } from '../../core/models';
import { INSTRUCTION_CATEGORY_ICON, INSTRUCTION_CATEGORY_LABEL, errorMessage, fmtDate, timeAgo } from '../../core/format';
import { IconComponent } from '../../shared/icon.component';

@Component({
  selector: 'pd-detail-instructions',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, IconComponent],
  template: `
    <div class="wrap">
      <div class="list">
        @for (g of groups(); track g.key) {
          <div class="group">
            <div class="g-head">
              <span>{{ g.title }}</span>
              @if (g.current) { <span class="chip sm teal">Etapa actual</span> }
            </div>
            @for (i of g.items; track i.id) {
              <article class="ins" [class.important]="i.important">
                <span class="ins-ic" [class]="'c-' + i.category"><pd-icon [name]="catIcon[i.category]" [size]="15" /></span>
                <div class="ins-main">
                  <div class="ins-title">
                    {{ i.title }}
                    @if (i.important) { <span class="chip sm danger">Importante</span> }
                  </div>
                  @if (i.body && i.body !== i.title) { <p class="ins-body">{{ i.body }}</p> }
                  <div class="ins-meta">
                    <span>{{ catLabel[i.category] }}</span>
                    <span>·</span>
                    <span>Enviada {{ fmtDate(i.createdAt) }}</span>
                    <span>·</span>
                    @if (i.readAt) { <span class="read"><pd-icon name="circle-check" [size]="12" /> Leída {{ timeAgo(i.readAt) }}</span> }
                    @else { <span class="unread"><span class="u-dot"></span> Sin leer</span> }
                  </div>
                </div>
              </article>
            }
          </div>
        } @empty {
          <div class="empty"><div class="empty-icon"><pd-icon name="clipboard-list" [size]="22" /></div><p>Aún no hay instrucciones para este paciente.</p></div>
        }
      </div>

      <form class="composer card" (ngSubmit)="send()">
        <h3><pd-icon name="send" [size]="15" /> Enviar nueva instrucción</h3>
        <p class="muted small">Se adjunta a la etapa «{{ stageTitle() }}» y le llega como notificación.</p>
        <div class="field">
          <label for="in-title">Título</label>
          <input id="in-title" class="input" name="title" [(ngModel)]="title" placeholder="Ayuno de 8 horas antes de la cirugía" />
        </div>
        <div class="field">
          <label for="in-body">Mensaje</label>
          <textarea id="in-body" class="textarea" name="body" rows="4" [(ngModel)]="body" placeholder="Explica qué debe hacer, cuándo y por qué."></textarea>
        </div>
        <div class="field">
          <span class="label">Categoría</span>
          <div class="cats">
            @for (c of categories; track c) {
              <button type="button" class="cat" [class.sel]="category === c" (click)="category = c">
                <pd-icon [name]="catIcon[c]" [size]="14" /> {{ catLabel[c] }}
              </button>
            }
          </div>
        </div>
        <label class="checkbox imp">
          <input type="checkbox" name="important" [(ngModel)]="important" />
          <span><strong>Marcar como importante</strong><br /><span class="muted xs">Se destaca en rojo y se fija arriba en su app.</span></span>
        </label>
        <button class="btn btn-primary block" type="submit" [disabled]="!title.trim() || sending()">
          <pd-icon name="send" [size]="15" /> {{ sending() ? 'Enviando…' : 'Enviar al paciente' }}
        </button>
      </form>
    </div>
  `,
  styles: `
    .wrap { display: grid; grid-template-columns: minmax(0, 1fr) 320px; gap: 20px; align-items: start; }
    .list { display: flex; flex-direction: column; gap: 18px; min-width: 0; }
    .g-head { display: flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: .05em; color: var(--text-3); margin-bottom: 8px; }
    .ins { display: flex; gap: 12px; padding: 12px; border-radius: var(--r-md); border: 1px solid var(--border); margin-bottom: 8px; }
    .ins.important { border-color: #FECACA; background: #FFFBFB; }
    .ins-ic { width: 30px; height: 30px; border-radius: 9px; display: grid; place-items: center; flex-shrink: 0; background: var(--surface-3); color: var(--text-2); }
    .c-preparation { background: #E0F2FE; color: #0369A1; }
    .c-aftercare { background: var(--primary-softer); color: var(--primary); }
    .c-medication { background: #F3E8FF; color: #7E22CE; }
    .ins-main { min-width: 0; flex: 1; }
    .ins-title { font-weight: 600; font-size: 13.5px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .ins-body { font-size: 13px; color: var(--text-2); margin-top: 3px; }
    .ins-meta { display: flex; flex-wrap: wrap; gap: 6px; font-size: 11.5px; color: var(--text-3); margin-top: 6px; align-items: center; }
    .read { display: inline-flex; align-items: center; gap: 4px; color: var(--none); }
    .unread { display: inline-flex; align-items: center; gap: 5px; color: #92400E; font-weight: 600; }
    .u-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--patient-dot); }
    .composer { padding: 16px; display: flex; flex-direction: column; gap: 12px; background: var(--surface-2); position: sticky; top: calc(var(--topbar-h) + 16px); }
    .composer h3 { display: flex; gap: 8px; align-items: center; font-size: 14px; pd-icon { color: var(--primary); } }
    .composer > p { margin-top: -8px; }
    .cats { display: flex; flex-wrap: wrap; gap: 6px; }
    .cat { display: inline-flex; align-items: center; gap: 5px; height: 28px; padding: 0 10px; border-radius: 999px; border: 1px solid var(--border); background: var(--surface); font-size: 12px; font-weight: 600; color: var(--text-2); transition: all .15s; }
    .cat:hover { border-color: var(--border-strong); color: var(--ink); }
    .cat.sel { background: var(--primary); border-color: var(--primary); color: #fff; }
    .imp { align-items: flex-start; line-height: 1.35; input { margin-top: 2px; } }
    @media (max-width: 1280px) { .wrap { grid-template-columns: 1fr; } .composer { position: static; } }
  `,
})
export class DetailInstructionsComponent {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  readonly journey = input.required<PatientJourney>();
  readonly updated = output<PatientJourney>();

  readonly catLabel = INSTRUCTION_CATEGORY_LABEL;
  readonly catIcon = INSTRUCTION_CATEGORY_ICON;
  readonly categories: Instruction['category'][] = ['preparation', 'aftercare', 'medication', 'general'];
  readonly fmtDate = fmtDate;
  readonly timeAgo = timeAgo;
  readonly sending = signal(false);

  title = '';
  body = '';
  category: Instruction['category'] = 'general';
  important = false;

  readonly stageTitle = computed(() => this.journey().stages[this.journey().currentStageIndex]?.title ?? '');

  readonly groups = computed(() => {
    const j = this.journey();
    const cur = j.stages[j.currentStageIndex]?.key;
    const order = j.stages.map((s) => s.key);
    const byStage = new Map<string, Instruction[]>();
    for (const i of j.instructions) {
      const arr = byStage.get(i.stageKey) ?? [];
      arr.push(i);
      byStage.set(i.stageKey, arr);
    }
    return [...byStage.entries()]
      .map(([key, items]) => ({
        key,
        current: key === cur,
        title: j.stages.find((s) => s.key === key)?.title ?? 'General',
        items: items.sort((a, b) => Number(!!b.important) - Number(!!a.important) || +new Date(b.createdAt) - +new Date(a.createdAt)),
        rank: key === cur ? -1 : -order.indexOf(key),
      }))
      .sort((a, b) => a.rank - b.rank);
  });

  send(): void {
    if (!this.title.trim()) return;
    this.sending.set(true);
    this.api
      .addInstruction(this.journey().id, { title: this.title.trim(), body: this.body.trim() || this.title.trim(), category: this.category, important: this.important })
      .subscribe({
        next: (j) => {
          this.sending.set(false);
          this.title = '';
          this.body = '';
          this.important = false;
          this.updated.emit(j);
          this.toast.success('Instrucción enviada al paciente');
        },
        error: (e) => { this.sending.set(false); this.toast.error(errorMessage(e, 'No se ha podido enviar la instrucción.')); },
      });
  }
}
