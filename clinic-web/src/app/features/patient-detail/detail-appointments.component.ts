import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgTemplateOutlet } from '@angular/common';
import { ApiService } from '../../core/api.service';
import { StoreService } from '../../core/store.service';
import { ToastService } from '../../core/toast.service';
import { Appointment, PatientJourney } from '../../core/models';
import { errorMessage, fmtDate, fmtRelativeDay, fmtTime, fromDateInput } from '../../core/format';
import { IconComponent } from '../../shared/icon.component';
import { AvatarComponent } from '../../shared/avatar.component';

@Component({
  selector: 'pd-detail-appointments',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, NgTemplateOutlet, IconComponent, AvatarComponent],
  template: `
    <div class="top">
      @if (!formOpen()) {
        <button class="btn btn-primary sm" (click)="openForm()"><pd-icon name="calendar-plus" [size]="15" /> Nueva cita</button>
      }
    </div>

    @if (formOpen()) {
      <form class="form card" (ngSubmit)="save()">
        <div class="grid-3">
          <div class="field">
            <label for="ap-title">Motivo</label>
            <input id="ap-title" class="input" name="title" [(ngModel)]="title" required placeholder="Revisión de cicatrización" />
          </div>
          <div class="field">
            <label for="ap-date">Fecha y hora</label>
            <input id="ap-date" class="input" type="datetime-local" name="date" [(ngModel)]="date" required />
          </div>
          <div class="field">
            <label for="ap-loc">Lugar</label>
            <input id="ap-loc" class="input" name="loc" [(ngModel)]="location" placeholder="Gabinete 2" />
          </div>
        </div>
        <button type="button" class="more-toggle" (click)="more.set(!more())" [attr.aria-expanded]="more()">
          <pd-icon [name]="more() ? 'chevron-up' : 'chevron-down'" [size]="14" /> Más opciones
        </button>
        @if (more()) {
          <div class="grid-3">
            <div class="field">
              <label for="ap-dur">Duración</label>
              <select id="ap-dur" class="select" name="dur" [(ngModel)]="duration">
                @for (d of durations; track d) { <option [ngValue]="d">{{ d }} min</option> }
              </select>
            </div>
            <div class="field">
              <label for="ap-pro">Profesional</label>
              <select id="ap-pro" class="select" name="pro" [(ngModel)]="professionalId">
                @for (p of store.professionals(); track p.id) { <option [value]="p.id">{{ p.name }}</option> }
              </select>
            </div>
            <div class="field">
              <label for="ap-prep">Preparación</label>
              <input id="ap-prep" class="input" name="prep" [(ngModel)]="preparation" placeholder="Ven 10 minutos antes" />
            </div>
          </div>
        }
        <div class="form-foot">
          <button type="button" class="btn btn-ghost sm" (click)="formOpen.set(false)">Cancelar</button>
          <button type="submit" class="btn btn-primary sm" [disabled]="saving() || !title.trim() || !date">{{ saving() ? 'Guardando…' : 'Programar cita' }}</button>
        </div>
      </form>
    }

    @if (!upcoming().length && !past().length) {
      <div class="empty"><div class="empty-icon"><pd-icon name="calendar" [size]="22" /></div><p>No hay citas en este tratamiento.</p></div>
    }
    @if (upcoming().length) {
      <h4 class="sec">Próximas</h4>
      @for (a of upcoming(); track a.id) { <ng-container *ngTemplateOutlet="row; context: { $implicit: a, up: true }" /> }
    }
    @if (past().length) {
      <h4 class="sec">Anteriores</h4>
      @for (a of past(); track a.id) { <ng-container *ngTemplateOutlet="row; context: { $implicit: a, up: false }" /> }
    }

    <ng-template #row let-a let-up="up">
      <div class="appt" [class.past]="!up">
        <div class="date-tile"><span>{{ month(a.date) }}</span><strong>{{ day(a.date) }}</strong></div>
        <div class="appt-main">
          <div class="appt-title">{{ a.title }}</div>
          <div class="appt-meta">
            <span><pd-icon name="clock" [size]="12" /> {{ rel(a.date) }} · {{ time(a.date) }} · {{ a.durationMin }} min</span>
            <span><pd-icon name="map-pin" [size]="12" /> {{ a.location }}</span>
          </div>
          @if (a.preparation) { <div class="prep"><pd-icon name="info" [size]="12" /> {{ a.preparation }}</div> }
        </div>
        @if (store.professional(a.professionalId); as p) {
          <div class="pro"><pd-avatar [name]="p.name" [label]="p.initials" [color]="p.color" [size]="26" /><span>{{ p.name }}</span></div>
        }
      </div>
    </ng-template>
  `,
  styles: `
    .top { display: flex; justify-content: flex-end; margin-bottom: 4px; }
    .form { padding: 16px; display: flex; flex-direction: column; gap: 12px; margin-bottom: 18px; background: var(--surface-2); animation: pop-in .18s var(--ease); }
    .form-foot { display: flex; justify-content: flex-end; gap: 8px; }
    .more-toggle { align-self: flex-start; display: inline-flex; align-items: center; gap: 5px; border: 0; background: transparent; padding: 0; font-size: 12.5px; font-weight: 600; color: var(--text-2); }
    .more-toggle:hover { color: var(--primary); }
    .sec { font-size: 12px; text-transform: uppercase; letter-spacing: .05em; color: var(--text-3); margin: 14px 0 8px; font-family: var(--font-body); }
    .appt { display: flex; gap: 14px; align-items: center; padding: 12px; border: 1px solid var(--border); border-radius: var(--r-md); margin-bottom: 8px; }
    .appt.past { opacity: .7; .date-tile { background: var(--surface-3); color: var(--text-2); } }
    .date-tile { width: 50px; height: 54px; border-radius: 12px; background: var(--primary-softer); color: var(--primary); display: flex; flex-direction: column; align-items: center; justify-content: center; flex-shrink: 0; line-height: 1.1; span { font-size: 10.5px; font-weight: 700; text-transform: uppercase; } strong { font-size: 20px; font-family: var(--font-display); } }
    .appt-main { flex: 1; min-width: 0; }
    .appt-title { font-weight: 600; font-size: 14px; }
    .appt-meta { display: flex; gap: 14px; flex-wrap: wrap; font-size: 12.5px; color: var(--text-2); margin-top: 3px; span { display: inline-flex; align-items: center; gap: 4px; } }
    .prep { display: inline-flex; gap: 5px; align-items: center; font-size: 12px; color: #0369A1; background: #F0F9FF; border-radius: 6px; padding: 2px 8px; margin-top: 6px; }
    .pro { display: flex; align-items: center; gap: 8px; font-size: 12.5px; color: var(--text-2); white-space: nowrap; }
    @media (max-width: 760px) { .pro span { display: none; } }
  `,
})
export class DetailAppointmentsComponent {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  readonly store = inject(StoreService);
  readonly journey = input.required<PatientJourney>();
  readonly updated = output<PatientJourney>();

  readonly formOpen = signal(false);
  readonly more = signal(false);
  readonly saving = signal(false);
  readonly durations = [15, 30, 45, 60, 90, 120];
  title = '';
  date = '';
  duration = 30;
  professionalId = '';
  location = '';
  preparation = '';

  readonly upcoming = computed(() =>
    this.journey().appointments.filter((a) => +new Date(a.date) >= Date.now() - 3600_000).sort((a, b) => +new Date(a.date) - +new Date(b.date)),
  );
  readonly past = computed(() =>
    this.journey().appointments.filter((a) => +new Date(a.date) < Date.now() - 3600_000).sort((a, b) => +new Date(b.date) - +new Date(a.date)),
  );

  month = (d: string) => fmtDate(d, { month: 'short' });
  day = (d: string) => fmtDate(d, { day: 'numeric' });
  rel = fmtRelativeDay;
  time = fmtTime;

  openForm(): void {
    this.professionalId = this.journey().professionalId;
    this.location = this.journey().appointments.at(-1)?.location ?? 'Gabinete 1';
    this.more.set(false);
    this.formOpen.set(true);
  }

  save(): void {
    const iso = fromDateInput(this.date);
    if (!iso || !this.title.trim()) return;
    this.saving.set(true);
    const dto: Omit<Appointment, 'id'> = {
      date: iso, durationMin: this.duration, title: this.title.trim(), professionalId: this.professionalId,
      location: this.location.trim() || 'Clínica', preparation: this.preparation.trim() || undefined,
    };
    this.api.addAppointment(this.journey().id, dto).subscribe({
      next: (j) => {
        this.saving.set(false);
        this.formOpen.set(false);
        this.title = ''; this.date = ''; this.preparation = '';
        this.updated.emit(j);
        this.toast.success('Cita programada. El paciente la verá en su app.');
      },
      error: (e) => { this.saving.set(false); this.toast.error(errorMessage(e, 'No se ha podido crear la cita.')); },
    });
  }
}
