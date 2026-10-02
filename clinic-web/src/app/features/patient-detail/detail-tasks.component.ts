import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { ToastService } from '../../core/toast.service';
import { Actor, PatientJourney, PendingAction } from '../../core/models';
import { errorMessage, fmtDate, fromDateInput } from '../../core/format';
import { IconComponent } from '../../shared/icon.component';

@Component({
  selector: 'pd-detail-tasks',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, IconComponent],
  template: `
    <div class="cols">
      @for (col of columns(); track col.owner) {
        <div class="col">
          <div class="col-head">
            <span class="col-dot" [class]="'d-' + col.owner"></span>
            <h3>{{ col.title }}</h3>
            <span class="count">{{ col.pending }} pendiente{{ col.pending === 1 ? '' : 's' }}</span>
          </div>
          <p class="col-hint">{{ col.hint }}</p>
          <ul class="tasks">
            @for (a of col.items; track a.id) {
              <li class="task" [class.done]="a.done" [class.busy]="busy() === a.id">
                <button type="button" class="check" (click)="toggle(a)" [attr.aria-pressed]="a.done" [attr.aria-label]="(a.done ? 'Desmarcar ' : 'Marcar ') + a.label">
                  @if (a.done) { <pd-icon name="check" [size]="12" [stroke]="3" /> }
                </button>
                <span class="t-label">{{ a.label }}</span>
                @if (a.dueDate) {
                  <span class="due" [class.late]="!a.done && isLate(a)"><pd-icon name="calendar" [size]="12" /> {{ fmtDate(a.dueDate) }}</span>
                }
              </li>
            } @empty {
              <li class="none">Sin tareas</li>
            }
          </ul>
        </div>
      }
    </div>

    <form class="add" (ngSubmit)="add()">
      <pd-icon name="plus" [size]="16" class="add-ic" />
      <input class="input sm" name="label" [(ngModel)]="label" placeholder="Añadir tarea… (p. ej. «Firmar consentimiento informado»)" aria-label="Nueva tarea" />
      <div class="segmented">
        <button type="button" [class.active]="owner === 'patient'" (click)="owner = 'patient'">Paciente</button>
        <button type="button" [class.active]="owner === 'clinic'" (click)="owner = 'clinic'">Clínica</button>
      </div>
      <input class="input sm date" type="date" name="due" [(ngModel)]="due" aria-label="Fecha límite" />
      <button class="btn btn-primary sm" type="submit" [disabled]="!label.trim() || adding()">Añadir</button>
    </form>
  `,
  styles: `
    .cols { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
    .col-head { display: flex; align-items: center; gap: 8px; h3 { font-size: 14px; } .count { margin-left: auto; font-size: 12px; color: var(--text-3); } }
    .col-dot { width: 9px; height: 9px; border-radius: 50%; }
    .d-patient { background: var(--patient-dot); } .d-clinic { background: var(--clinic); }
    .col-hint { font-size: 12px; color: var(--text-3); margin: 2px 0 10px; }
    .tasks { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
    .task { display: flex; align-items: center; gap: 10px; padding: 9px 12px; border: 1px solid var(--border); border-radius: var(--r); background: var(--surface); transition: background .15s, opacity .15s; }
    .task:hover { background: var(--surface-2); }
    .task.busy { opacity: .55; }
    .task.done .t-label { color: var(--text-3); text-decoration: line-through; }
    .check { width: 18px; height: 18px; border-radius: 6px; border: 1.5px solid var(--border-strong); background: var(--surface); display: grid; place-items: center; padding: 0; flex-shrink: 0; color: #fff; transition: all .15s; }
    .check:hover { border-color: var(--primary); }
    .task.done .check { background: var(--primary); border-color: var(--primary); }
    .t-label { flex: 1; font-size: 13.5px; }
    .due { display: inline-flex; align-items: center; gap: 4px; font-size: 12px; color: var(--text-2); white-space: nowrap; }
    .due.late { color: var(--danger-text); font-weight: 600; }
    .none { font-size: 13px; color: var(--text-3); padding: 10px 2px; }
    .add { display: flex; align-items: center; gap: 8px; margin-top: 18px; padding: 8px 8px 8px 12px; border: 1px dashed var(--border-strong); border-radius: var(--r-md); background: var(--surface-2); flex-wrap: wrap; }
    .add-ic { color: var(--text-3); }
    .add .input { flex: 1 1 220px; border-color: transparent; background: transparent; box-shadow: none; padding-left: 4px; }
    .add .input:focus { background: var(--surface); border-color: var(--accent); }
    .add .date { flex: 0 0 150px; background: var(--surface); border-color: var(--border); }
    @media (max-width: 760px) { .cols { grid-template-columns: 1fr; } }
  `,
})
export class DetailTasksComponent {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  readonly journey = input.required<PatientJourney>();
  readonly updated = output<PatientJourney>();

  readonly busy = signal<string | null>(null);
  readonly adding = signal(false);
  label = '';
  owner: Actor = 'patient';
  due = '';
  readonly fmtDate = fmtDate;

  readonly columns = computed(() => {
    const acts = this.journey().actions;
    const mk = (owner: 'patient' | 'clinic', title: string, hint: string) => {
      const items = acts.filter((a) => a.owner === owner).sort((a, b) => Number(a.done) - Number(b.done));
      return { owner, title, hint, items, pending: items.filter((a) => !a.done).length };
    };
    return [
      mk('patient', 'Tareas del paciente', 'Las ve en su app como «Te toca a ti».'),
      mk('clinic', 'Tareas de la clínica', 'Internas: el paciente sólo ve que la clínica está trabajando.'),
    ];
  });

  isLate(a: PendingAction): boolean {
    return !!a.dueDate && new Date(a.dueDate).getTime() < Date.now();
  }

  toggle(a: PendingAction): void {
    this.busy.set(a.id);
    this.api.toggleAction(this.journey().id, a.id, !a.done).subscribe({
      next: (j) => { this.busy.set(null); this.updated.emit(j); },
      error: (e) => { this.busy.set(null); this.toast.error(errorMessage(e, 'No se ha podido actualizar la tarea.')); },
    });
  }

  add(): void {
    if (!this.label.trim()) return;
    this.adding.set(true);
    this.api.addAction(this.journey().id, { label: this.label.trim(), owner: this.owner, dueDate: fromDateInput(this.due) }).subscribe({
      next: (j) => {
        this.adding.set(false);
        this.label = '';
        this.due = '';
        this.updated.emit(j);
        this.toast.success(this.owner === 'patient' ? 'Tarea enviada al paciente' : 'Tarea de la clínica añadida');
      },
      error: (e) => { this.adding.set(false); this.toast.error(errorMessage(e, 'No se ha podido añadir la tarea.')); },
    });
  }
}
