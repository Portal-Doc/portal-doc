import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, input, output, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { StoreService } from '../core/store.service';
import { ToastService } from '../core/toast.service';
import { Inquiry, InquiryWithContext } from '../core/models';
import { QUICK_REPLIES } from '../core/quick-replies';
import { CATEGORY_ICON, CATEGORY_LABEL, STATUS_LABEL, errorMessage, fmtDateTime, timeAgo } from '../core/format';
import { IconComponent } from './icon.component';
import { AvatarComponent } from './avatar.component';

/** Hilo de una consulta + caja de respuesta con respuestas rápidas y «responder y cerrar». */
@Component({
  selector: 'pd-inquiry-thread',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, IconComponent, AvatarComponent],
  template: `
    <div class="thread" #scroller>
      <div class="opened">
        <span class="op-ic" [class]="'c-' + inquiry().category"><pd-icon [name]="catIcon[inquiry().category]" [size]="14" /></span>
        <span class="op-text">Consulta estructurada · <strong>{{ catLabel[inquiry().category] }}</strong> · {{ inquiry().reason }}
          @if (inquiry().severity != null) { · intensidad <strong [class.sev-bad]="inquiry().severity! >= 7">{{ inquiry().severity }}/10</strong> }
        </span>
        <span class="op-when">{{ fmtDateTime(inquiry().createdAt) }}</span>
      </div>
      @for (m of inquiry().messages; track m.id) {
        <div class="msg" [class.mine]="m.from === 'clinic'">
          @if (m.from === 'patient') {
            <pd-avatar [name]="patientName()" [color]="avatarColor()" [size]="28" />
          } @else {
            <pd-avatar [name]="author(m.authorId)?.name ?? 'Clínica'" [label]="author(m.authorId)?.initials" [color]="author(m.authorId)?.color ?? '#0F766E'" [size]="28" />
          }
          <div class="bubble-wrap">
            <div class="who">{{ m.from === 'patient' ? patientName() : (author(m.authorId)?.name ?? 'Clínica') }} · <span>{{ timeAgo(m.at) }}</span></div>
            <div class="bubble">{{ m.text }}</div>
          </div>
        </div>
      }
      @if (inquiry().status === 'closed') {
        <div class="closed-note"><pd-icon name="circle-check" [size]="14" /> Consulta cerrada</div>
      }
    </div>

    <div class="composer" [class.focus]="focused()">
      <div class="quick">
        <span class="q-label"><pd-icon name="zap" [size]="13" /> Respuestas rápidas</span>
        @for (q of quick(); track q.label) {
          <button type="button" class="q" (click)="useQuick(q.text)">{{ q.label }}</button>
        }
      </div>
      <textarea #box class="reply" rows="3" [(ngModel)]="text" (focus)="focused.set(true)" (blur)="focused.set(false)"
        [title]="'Ctrl + Enter para enviar'" (keydown.meta.enter)="send(false)" (keydown.control.enter)="send(false)"
        [placeholder]="'Responder a ' + firstName() + '…'" aria-label="Respuesta"></textarea>
      <div class="c-foot">
        <span class="spacer"></span>
        @if (inquiry().status !== 'closed') {
          <button type="button" class="btn btn-ghost sm" (click)="close()" [disabled]="sending()" title="Cerrar sin responder">Cerrar</button>
        } @else {
          <button type="button" class="btn btn-ghost sm" (click)="reopen()" [disabled]="sending()">Reabrir</button>
        }
        <button type="button" class="btn btn-secondary sm" (click)="send(true)" [disabled]="!text.trim() || sending()"><pd-icon name="circle-check" [size]="14" /> Responder y cerrar</button>
        <button type="button" class="btn btn-primary sm" (click)="send(false)" [disabled]="!text.trim() || sending()"><pd-icon name="send" [size]="14" /> {{ sending() ? 'Enviando…' : 'Responder' }}</button>
      </div>
    </div>
  `,
  styles: `
    :host { display: flex; flex-direction: column; min-height: 0; }
    .thread { flex: 1; overflow-y: auto; padding: 4px 2px 12px; display: flex; flex-direction: column; gap: 14px; }
    .opened { display: flex; align-items: center; gap: 8px; font-size: 12.5px; color: var(--text-2); background: var(--surface-2); border: 1px solid var(--border); border-radius: var(--r); padding: 8px 10px; flex-wrap: wrap; strong { color: var(--ink); } }
    .op-ic { width: 24px; height: 24px; border-radius: 7px; display: grid; place-items: center; background: var(--surface-3); color: var(--text-2); flex-shrink: 0; }
    .c-symptom { background: var(--danger-bg); color: var(--danger-text); }
    .op-text { flex: 1; min-width: 0; }
    .opened { flex-wrap: nowrap; align-items: flex-start; }
    .op-when { white-space: nowrap; margin-left: auto; color: var(--text-3); font-size: 11.5px; }
    .sev-bad { color: var(--danger-text) !important; }
    .msg { display: flex; gap: 10px; align-items: flex-start; max-width: 86%; }
    .msg.mine { flex-direction: row-reverse; align-self: flex-end; .who { text-align: right; } .bubble { background: var(--primary); color: #fff; border-radius: 14px 4px 14px 14px; } }
    .bubble-wrap { min-width: 0; }
    .who { font-size: 11.5px; color: var(--text-2); font-weight: 600; margin-bottom: 3px; span { font-weight: 400; color: var(--text-3); } }
    .bubble { background: var(--surface-3); border-radius: 4px 14px 14px 14px; padding: 9px 12px; font-size: 13.5px; line-height: 1.5; white-space: pre-wrap; word-break: break-word; }
    .closed-note { align-self: center; display: inline-flex; gap: 6px; align-items: center; font-size: 12px; color: var(--none); background: var(--none-bg); padding: 4px 10px; border-radius: 999px; }
    .composer { border: 1px solid var(--border-strong); border-radius: var(--r-md); background: var(--surface); transition: border-color .15s, box-shadow .15s; flex-shrink: 0; }
    .composer.focus { border-color: var(--accent); box-shadow: var(--ring); }
    .quick { display: flex; gap: 6px; padding: 8px 10px 0; flex-wrap: wrap; align-items: center; }
    .q-label { display: inline-flex; align-items: center; gap: 4px; font-size: 11.5px; font-weight: 600; color: var(--text-3); margin-right: 2px; pd-icon { color: var(--warning); } }
    .q { height: 24px; padding: 0 9px; border-radius: 999px; border: 1px solid var(--border); background: var(--surface-2); font-size: 11.5px; font-weight: 600; color: var(--text-2); transition: all .15s; }
    .q:hover { border-color: var(--accent); color: var(--primary); background: var(--primary-softer); }
    .reply:focus-visible { box-shadow: none; }
    .reply { width: 100%; border: 0; resize: none; padding: 10px 12px; font-size: 13.5px; line-height: 1.5; background: transparent; outline: none; min-height: 72px; }
    .c-foot { display: flex; align-items: center; gap: 6px; padding: 8px 10px; border-top: 1px solid var(--border); flex-wrap: wrap; }
    .hint { margin-right: auto; display: inline-flex; align-items: center; gap: 4px; }
    @media (max-width: 760px) { .hint { display: none; } }
  `,
})
export class InquiryThreadComponent {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  private store = inject(StoreService);
  readonly inquiry = input.required<Inquiry>();
  readonly patientName = input('');
  readonly avatarColor = input('#5B6B73');
  readonly replied = output<InquiryWithContext>();

  readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');
  readonly box = viewChild<ElementRef<HTMLTextAreaElement>>('box');
  readonly sending = signal(false);
  readonly focused = signal(false);
  text = '';

  readonly catIcon = CATEGORY_ICON;
  readonly catLabel = CATEGORY_LABEL;
  readonly statusLabel = STATUS_LABEL;
  readonly timeAgo = timeAgo;
  readonly fmtDateTime = fmtDateTime;

  readonly firstName = computed(() => this.patientName().split(' ')[0] ?? '');
  readonly quick = computed(() => {
    const c = this.inquiry().category;
    return QUICK_REPLIES.filter((q) => !q.categories || q.categories.includes(c)).slice(0, 4);
  });

  constructor() {
    effect(() => {
      this.inquiry().messages.length;
      queueMicrotask(() => {
        const el = this.scroller()?.nativeElement;
        if (el) el.scrollTop = el.scrollHeight;
      });
    });
    let lastId = '';
    effect(() => {
      const id = this.inquiry().id;
      if (id !== lastId) { lastId = id; this.text = ''; }
    });
  }

  author(id?: string) {
    return this.store.professional(id);
  }

  useQuick(t: string): void {
    this.text = t.replace('{nombre}', this.firstName());
    this.box()?.nativeElement.focus();
  }

  send(close: boolean): void {
    const t = this.text.trim();
    if (!t || this.sending()) return;
    this.sending.set(true);
    this.api.reply(this.inquiry().id, { text: t, close }).subscribe({
      next: (r) => {
        this.sending.set(false);
        this.text = '';
        this.replied.emit(r);
        this.toast.success(close ? 'Respuesta enviada y consulta cerrada' : 'Respuesta enviada al paciente');
      },
      error: (e) => { this.sending.set(false); this.toast.error(errorMessage(e, 'No se ha podido enviar la respuesta.')); },
    });
  }

  close(): void { this.setStatus('closed', 'Consulta cerrada'); }
  reopen(): void { this.setStatus('open', 'Consulta reabierta'); }

  private setStatus(status: Inquiry['status'], msg: string): void {
    this.sending.set(true);
    this.api.updateInquiry(this.inquiry().id, { status }).subscribe({
      next: (r) => { this.sending.set(false); this.replied.emit(r); this.toast.success(msg); },
      error: (e) => { this.sending.set(false); this.toast.error(errorMessage(e, 'No se ha podido actualizar la consulta.')); },
    });
  }
}
