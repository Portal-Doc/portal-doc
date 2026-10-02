import { ChangeDetectionStrategy, Component, HostListener, OnInit, computed, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { StoreService } from '../../core/store.service';
import { ToastService } from '../../core/toast.service';
import { CreatePatientDto } from '../../core/models';
import { errorMessage, fromDateInput } from '../../core/format';
import { IconComponent } from '../../shared/icon.component';

@Component({
  selector: 'pd-new-patient-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, IconComponent],
  template: `
    <div class="overlay" (mousedown)="onBackdrop($event)">
      <form class="modal np" (ngSubmit)="submit()" #f="ngForm" role="dialog" aria-modal="true" aria-labelledby="np-title">
        <div class="modal-head">
          <div class="np-icon"><pd-icon name="user-plus" [size]="20" /></div>
          <div>
            <h2 id="np-title">Nuevo paciente</h2>
            <p>Elige su tratamiento y le llegará el acceso a su portal.</p>
          </div>
          <button type="button" class="btn btn-ghost icon-only sm" (click)="closed.emit()" aria-label="Cerrar"><pd-icon name="x" [size]="18" /></button>
        </div>

        <div class="modal-body">
          <div class="grid-2">
            <div class="field">
              <label for="np-first">Nombre</label>
              <input id="np-first" class="input" name="firstName" [(ngModel)]="model.firstName" required autofocus placeholder="Laura" />
            </div>
            <div class="field">
              <label for="np-last">Apellidos</label>
              <input id="np-last" class="input" name="lastName" [(ngModel)]="model.lastName" required placeholder="Martínez Soler" />
            </div>
            <div class="field">
              <label for="np-phone">Teléfono</label>
              <input id="np-phone" class="input" type="tel" name="phone" [(ngModel)]="model.phone" required placeholder="600 123 456" />
            </div>
            <div class="field">
              <label for="np-email">Email</label>
              <input id="np-email" class="input" type="email" name="email" [(ngModel)]="model.email" required email placeholder="laura@email.com" />
            </div>
          </div>

          <div class="field">
            <span class="label">Tratamiento</span>
            @if (!store.templates().length) {
              <div class="tpl-grid">
                @for (i of [1, 2, 3, 4]; track i) { <div class="skeleton" style="height: 52px"></div> }
              </div>
            } @else {
              <div class="tpl-grid" role="radiogroup" aria-label="Tratamiento">
                @for (t of store.templates(); track t.id) {
                  <button type="button" class="tpl" role="radio" [attr.aria-checked]="model.templateId === t.id" [class.sel]="model.templateId === t.id" (click)="model.templateId = t.id" [style.--c]="t.color">
                    <span class="tpl-ic"><pd-icon [name]="t.icon" [size]="17" /></span>
                    <span class="tpl-name">{{ t.name }}</span>
                    @if (model.templateId === t.id) { <pd-icon name="circle-check" [size]="17" class="tpl-check" /> }
                  </button>
                }
              </div>
            }
          </div>

          <button type="button" class="more-toggle" (click)="more.set(!more())" [attr.aria-expanded]="more()">
            <pd-icon [name]="more() ? 'chevron-up' : 'chevron-down'" [size]="14" /> Más datos
          </button>
          @if (more()) {
            <div class="grid-2 more">
              <div class="field">
                <label for="np-birth">Fecha de nacimiento <span class="subtle">(opcional)</span></label>
                <input id="np-birth" class="input" type="date" name="birthDate" [(ngModel)]="birth" />
              </div>
              <div class="field">
                <label for="np-pro">Profesional responsable</label>
                <select id="np-pro" class="select" name="professionalId" [(ngModel)]="model.professionalId">
                  <option value="">{{ store.me() ? 'Yo (' + store.me()!.name + ')' : 'Yo' }}</option>
                  @for (p of otherPros(); track p.id) {
                    <option [value]="p.id">{{ p.name }}</option>
                  }
                </select>
              </div>
            </div>
          }

          @if (error()) {
            <div class="chip danger np-error"><pd-icon name="circle-alert" [size]="14" /> {{ error() }}</div>
          }
        </div>

        <div class="modal-foot">
          <button type="button" class="btn btn-secondary" (click)="closed.emit()">Cancelar</button>
          <button type="submit" class="btn btn-primary" [disabled]="saving() || !f.valid || !model.templateId">
            @if (saving()) { Creando… } @else { <pd-icon name="check" [size]="16" /> Crear paciente }
          </button>
        </div>
      </form>
    </div>
  `,
  styles: `
    .np { max-width: 640px; }
    .np-icon { width: 40px; height: 40px; border-radius: 11px; background: var(--primary-softer); color: var(--primary); display: grid; place-items: center; flex-shrink: 0; }
    .tpl-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .tpl { display: flex; align-items: center; gap: 10px; text-align: left; padding: 10px 12px; border-radius: var(--r-md); border: 1px solid var(--border); background: var(--surface); transition: border-color .15s, box-shadow .15s, background .15s; }
    .tpl:hover { border-color: var(--border-strong); background: var(--surface-2); }
    .tpl.sel { border-color: var(--c); box-shadow: 0 0 0 3px color-mix(in srgb, var(--c) 18%, transparent); background: color-mix(in srgb, var(--c) 5%, white); }
    .tpl-ic { width: 32px; height: 32px; border-radius: 9px; display: grid; place-items: center; color: var(--c); background: color-mix(in srgb, var(--c) 13%, white); flex-shrink: 0; }
    .tpl-name { font-weight: 600; font-size: 13px; flex: 1; min-width: 0; line-height: 1.3; }
    .tpl-check { color: var(--c); }
    .more-toggle { align-self: flex-start; display: inline-flex; align-items: center; gap: 5px; border: 0; background: transparent; padding: 0; font-size: 12.5px; font-weight: 600; color: var(--text-2); }
    .more-toggle:hover { color: var(--primary); }
    .more { animation: pop-in .16s var(--ease); }
    .np-error { align-self: flex-start; height: auto; padding: 6px 10px; }
    @media (max-width: 640px) { .tpl-grid { grid-template-columns: 1fr; } }
  `,
})
export class NewPatientModalComponent implements OnInit {
  readonly store = inject(StoreService);
  private api = inject(ApiService);
  private toast = inject(ToastService);
  private router = inject(Router);
  readonly closed = output<void>();

  /** professionalId vacío = el usuario de la sesión (lo resuelve la API). */
  model: Required<Omit<CreatePatientDto, 'birthDate'>> = { firstName: '', lastName: '', phone: '', email: '', templateId: '', professionalId: '' };
  birth = '';
  readonly saving = signal(false);
  readonly error = signal('');
  readonly more = signal(false);
  readonly otherPros = computed(() => this.store.professionals().filter((p) => p.id !== this.store.me()?.id));

  ngOnInit(): void {
    if (!this.store.templates().length) this.store.refreshTemplates();
    this.model.templateId = this.store.templates()[0]?.id ?? '';
  }

  @HostListener('document:keydown.escape')
  onEsc(): void { this.closed.emit(); }

  onBackdrop(e: MouseEvent): void {
    if (e.target === e.currentTarget) this.closed.emit();
  }

  submit(): void {
    if (!this.model.templateId) this.model.templateId = this.store.templates()[0]?.id ?? '';
    this.saving.set(true);
    this.error.set('');
    this.api.createPatient({
      ...this.model,
      professionalId: this.model.professionalId || undefined,
      birthDate: fromDateInput(this.birth),
    }).subscribe({
      next: (p) => {
        this.saving.set(false);
        this.toast.success(`${p.firstName} ${p.lastName} ya tiene su tratamiento activo`);
        this.store.patientsVersion.update((v) => v + 1);
        this.store.refreshTemplates();
        this.closed.emit();
        this.router.navigate(['/pacientes', p.id]);
      },
      error: (e: unknown) => {
        this.saving.set(false);
        this.error.set(errorMessage(e, 'No se ha podido crear el paciente. Revisa los datos e inténtalo de nuevo.'));
      },
    });
  }
}
