import { ChangeDetectionStrategy, Component, HostListener, OnInit, computed, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { StoreService } from '../../core/store.service';
import { ToastService } from '../../core/toast.service';
import { CreatePatientDto } from '../../core/models';
import { errorMessage, fromDateInput } from '../../core/format';
import { IconComponent } from '../../shared/icon.component';
import { AvatarComponent } from '../../shared/avatar.component';

@Component({
  selector: 'pd-new-patient-modal',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, IconComponent, AvatarComponent],
  template: `
    <div class="overlay" (mousedown)="onBackdrop($event)">
      <form class="modal np" (ngSubmit)="submit()" #f="ngForm" role="dialog" aria-modal="true" aria-labelledby="np-title">
        <div class="modal-head">
          <div class="np-icon"><pd-icon name="user-plus" [size]="20" /></div>
          <div>
            <h2 id="np-title">Nuevo paciente</h2>
            <p>Elige el journey y el paciente recibirá su portal con la primera etapa ya explicada.</p>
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
          </div>
          <div class="grid-3">
            <div class="field">
              <label for="np-birth">Fecha de nacimiento</label>
              <input id="np-birth" class="input" type="date" name="birthDate" [(ngModel)]="birth" required />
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
            <span class="label">Journey de tratamiento</span>
            @if (!store.templates().length) {
              <div class="tpl-grid">
                @for (i of [1, 2, 3, 4]; track i) { <div class="skeleton" style="height: 58px"></div> }
              </div>
            } @else {
              <div class="tpl-grid" role="radiogroup">
                @for (t of store.templates(); track t.id) {
                  <button type="button" class="tpl" role="radio" [attr.aria-checked]="model.templateId === t.id" [class.sel]="model.templateId === t.id" (click)="model.templateId = t.id" [style.--c]="t.color">
                    <span class="tpl-ic"><pd-icon [name]="t.icon" [size]="17" /></span>
                    <span class="tpl-text">
                      <span class="tpl-name">{{ t.name }}</span>
                      <span class="tpl-meta">{{ t.specialty }} · {{ t.stages.length }} etapas</span>
                    </span>
                    @if (model.templateId === t.id) { <pd-icon name="circle-check" [size]="17" class="tpl-check" /> }
                  </button>
                }
              </div>
            }
          </div>

          <div class="field">
            <label for="np-pro">Profesional responsable</label>
            <div class="pro-row">
              @if (selectedPro(); as p) { <pd-avatar [name]="p.name" [label]="p.initials" [color]="p.color" [size]="30" /> }
              <select id="np-pro" class="select" name="professionalId" [(ngModel)]="model.professionalId" (ngModelChange)="proId.set($event)" required>
                @for (p of store.professionals(); track p.id) {
                  <option [value]="p.id">{{ p.name }} — {{ p.role }}</option>
                }
              </select>
            </div>
          </div>

          @if (error()) {
            <div class="chip danger np-error"><pd-icon name="circle-alert" [size]="14" /> {{ error() }}</div>
          }
        </div>

        <div class="modal-foot">
          <span class="muted small foot-hint"><pd-icon name="shield-check" [size]="14" /> Recibirá el acceso por email</span>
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
    .tpl-text { display: flex; flex-direction: column; min-width: 0; flex: 1; line-height: 1.3; }
    .tpl-name { font-weight: 600; font-size: 13px; }
    .tpl-meta { font-size: 11.5px; color: var(--text-2); }
    .tpl-check { color: var(--c); }
    .pro-row { display: flex; gap: 10px; align-items: center; }
    .np-error { align-self: flex-start; height: auto; padding: 6px 10px; }
    .foot-hint { margin-right: auto; display: inline-flex; align-items: center; gap: 6px; }
    @media (max-width: 640px) { .tpl-grid { grid-template-columns: 1fr; } .foot-hint { display: none; } }
  `,
})
export class NewPatientModalComponent implements OnInit {
  readonly store = inject(StoreService);
  private api = inject(ApiService);
  private toast = inject(ToastService);
  private router = inject(Router);
  readonly closed = output<void>();

  model: Omit<CreatePatientDto, 'birthDate'> = { firstName: '', lastName: '', phone: '', email: '', templateId: '', professionalId: '' };
  birth = '';
  readonly saving = signal(false);
  readonly error = signal('');
  readonly proId = signal('');
  readonly selectedPro = computed(() => this.store.professional(this.proId()));

  ngOnInit(): void {
    if (!this.store.templates().length) this.store.refreshTemplates();
    this.model.professionalId = this.store.me()?.id ?? this.store.professionals()[0]?.id ?? '';
    this.proId.set(this.model.professionalId);
    this.model.templateId = this.store.templates()[0]?.id ?? '';
  }

  @HostListener('document:keydown.escape')
  onEsc(): void { this.closed.emit(); }

  onBackdrop(e: MouseEvent): void {
    if (e.target === e.currentTarget) this.closed.emit();
  }

  submit(): void {
    if (!this.model.templateId) this.model.templateId = this.store.templates()[0]?.id ?? '';
    const birthDate = fromDateInput(this.birth);
    if (!birthDate) { this.error.set('Indica una fecha de nacimiento válida.'); return; }
    this.saving.set(true);
    this.error.set('');
    this.api.createPatient({ ...this.model, birthDate }).subscribe({
      next: (p) => {
        this.saving.set(false);
        this.toast.success(`${p.firstName} ${p.lastName} ya tiene su journey activo`);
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
