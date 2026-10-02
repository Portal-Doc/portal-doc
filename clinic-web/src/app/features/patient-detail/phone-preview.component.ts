import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Appointment, PatientJourney } from '../../core/models';
import { fmtDate, fmtRelativeDay, fmtTime, initials } from '../../core/format';
import { StoreService } from '../../core/store.service';
import { IconComponent } from '../../shared/icon.component';
import { StatusDraft } from './detail.types';

/**
 * Réplica fiel de la tarjeta «Ahora mismo» de la app del paciente, dentro de un marco de móvil.
 * Se alimenta del borrador para previsualizar los cambios en vivo antes de publicar.
 */
@Component({
  selector: 'pd-phone-preview',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  template: `
    <div class="phone" aria-label="Previsualización de la app del paciente">
      <div class="screen">
        <div class="statusbar"><span>9:41</span><span class="island"></span><span class="sb-icons"><i></i><i></i><i></i></span></div>
        <div class="app-head">
          <span class="brand-logo">{{ clinicInitials() }}</span>
          <span class="brand-name">{{ clinicName() || 'Portal Doc' }}</span>
          <span class="me">{{ meInitials() }}</span>
        </div>
        <div class="scroll">
          <div class="greet">
            <p>Buenas tardes,</p>
            <h1>Hola, {{ firstName() }}</h1>
          </div>

          <section class="hero">
            <div class="hero-top">
              <span class="live"><span class="live-dot"></span>Ahora mismo</span>
              <span class="hero-updated">ahora</span>
            </div>
            <h2>{{ draft().headline || 'Escribe un titular…' }}</h2>
            @if (draft().detail) { <p class="hero-detail">{{ draft().detail }}</p> }

            <div class="actor" [class]="'actor--' + draft().actor">
              <span class="actor-icon"><pd-icon [name]="actorIcon()" [size]="17" [stroke]="2.2" /></span>
              <span class="actor-text">
                @switch (draft().actor) {
                  @case ('patient') {
                    <strong>Necesitamos algo de ti</strong>
                    <small>@if (pendingPatient()) { Tienes {{ pendingPatient() }} {{ pendingPatient() === 1 ? 'tarea pendiente' : 'tareas pendientes' }} } @else { Revisa las indicaciones de tu clínica }</small>
                  }
                  @case ('clinic') {
                    <strong>Le toca a la clínica</strong>
                    <small>No necesitas hacer nada. Te avisaremos.</small>
                  }
                  @default {
                    <strong>No necesitas realizar ninguna acción ahora</strong>
                    <small>Todo va según lo previsto.</small>
                  }
                }
              </span>
            </div>

            @if (draft().nextStep || draft().estimatedDate) {
              <div class="next">
                <span class="next-icon"><pd-icon name="arrow-right" [size]="14" /></span>
                <div class="next-body">
                  <span class="next-label">Próximo paso</span>
                  <p>{{ draft().nextStep || '—' }}</p>
                  @if (draft().estimatedDate) {
                    <span class="next-eta"><pd-icon name="clock" [size]="12" /> Aproximadamente el {{ eta() }}</span>
                  }
                </div>
              </div>
            }

            @if (me(); as p) {
              <div class="hero-by">
                <span class="by-av" [style.background]="p.color">{{ p.initials }}</span>
                <span>Actualizado por <strong>{{ p.name }}</strong></span>
              </div>
            }
          </section>

          <section class="mini">
            <div class="mini-head"><span>Tu tratamiento</span><span class="mini-chip">Etapa {{ journey().currentStageIndex + 1 }} de {{ journey().stages.length }}</span></div>
            <div class="mini-title">{{ journey().title }}</div>
            <div class="mini-steps">
              @for (s of journey().stages; track s.key) { <span [class]="s.status"></span> }
            </div>
            <div class="mini-stage">{{ journey().stages[journey().currentStageIndex]?.title }}</div>
          </section>

          @if (nextAppointment(); as a) {
            <section class="mini appt">
              <div class="date-tile"><span>{{ apptMonth() }}</span><strong>{{ apptDay() }}</strong></div>
              <div>
                <div class="mini-head"><span>Próxima cita · {{ relDay(a.date) }}</span></div>
                <div class="mini-title">{{ a.title }}</div>
                <div class="mini-sub">{{ time(a.date) }} · {{ a.location }}</div>
              </div>
            </section>
          }
        </div>
        <div class="home-ind"></div>
      </div>
    </div>
  `,
  styles: `
    :host { display: block; }
    .phone {
      width: 340px; max-width: 100%; margin: 0 auto; padding: 11px; border-radius: 46px;
      background: linear-gradient(145deg, #1c2a33, #0a141a);
      box-shadow: 0 30px 60px -24px rgba(11,34,48,.55), inset 0 0 0 1.5px rgba(255,255,255,.08), 0 0 0 1px #0b1419;
    }
    .screen { position: relative; height: 640px; border-radius: 36px; overflow: hidden; background: #F4F7F6; display: flex; flex-direction: column; }
    .statusbar { height: 40px; display: flex; align-items: center; justify-content: space-between; padding: 0 24px 0 28px; font-size: 13px; font-weight: 700; color: #0B2230; flex-shrink: 0; }
    .island { width: 92px; height: 26px; border-radius: 20px; background: #000; }
    .sb-icons { display: flex; gap: 3px; align-items: flex-end; i { display: block; width: 4px; background: #0B2230; border-radius: 1px; } i:nth-child(1) { height: 5px; } i:nth-child(2) { height: 8px; } i:nth-child(3) { height: 11px; } }
    .app-head { display: flex; align-items: center; gap: 8px; padding: 6px 16px 8px; flex-shrink: 0; }
    .brand-logo { width: 26px; height: 26px; border-radius: 8px; background: var(--primary); color: #fff; display: grid; place-items: center; font-family: var(--font-display); font-weight: 800; font-size: 10px; }
    .brand-name { font-family: var(--font-display); font-weight: 700; font-size: 13px; flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .me { width: 28px; height: 28px; border-radius: 50%; background: #fff; border: 1px solid var(--border); display: grid; place-items: center; font-size: 10.5px; font-weight: 700; color: var(--ink); }
    .scroll { flex: 1; overflow-y: auto; padding: 4px 14px 24px; scrollbar-width: none; }
    .greet { padding: 4px 4px 12px; p { font-size: 12.5px; color: var(--text-2); } h1 { font-size: 24px; font-weight: 800; letter-spacing: -0.035em; margin-top: 1px; } }

    .hero {
      position: relative; overflow: hidden; border-radius: 24px; padding: 16px 16px 14px; color: #fff;
      background: radial-gradient(340px 180px at 110% -20%, rgba(20,184,166,.55), transparent 60%), radial-gradient(260px 170px at -20% 120%, rgba(15,118,110,.6), transparent 60%), linear-gradient(160deg, #0b2230 0%, #0e3a3f 100%);
      box-shadow: 0 20px 40px -22px rgba(11,34,48,.65), 0 2px 6px rgba(11,34,48,.12);
      animation: fade-in .3s;
      h2 { color: #fff; font-size: 19px; line-height: 1.22; font-weight: 800; letter-spacing: -0.025em; margin-top: 10px; word-break: break-word; }
    }
    .hero-top { display: flex; justify-content: space-between; align-items: center; }
    .live { display: inline-flex; align-items: center; gap: 7px; font-size: 10.5px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: #99f6e4; }
    .live-dot { width: 7px; height: 7px; border-radius: 50%; background: #5eead4; box-shadow: 0 0 0 3px rgba(94,234,212,.2); }
    .hero-updated { font-size: 11px; color: rgba(230,244,241,.6); }
    .hero-detail { margin-top: 7px; font-size: 13px; line-height: 1.5; color: rgba(230,244,241,.82); word-break: break-word; }
    .actor { display: flex; align-items: center; gap: 10px; margin-top: 14px; padding: 10px 11px; border-radius: 15px; transition: background .2s, color .2s; }
    .actor-icon { display: grid; place-items: center; width: 31px; height: 31px; border-radius: 10px; flex: 0 0 auto; transition: background .2s, color .2s; }
    .actor-text { display: flex; flex-direction: column; line-height: 1.3; strong { font-size: 12.5px; font-weight: 700; } small { font-size: 11.5px; opacity: .85; margin-top: 1px; } }
    .actor--none { background: var(--none-bg); color: #14532d; .actor-icon { background: #fff; color: var(--none-dot); } }
    .actor--patient { background: var(--patient-bg); color: #78350f; .actor-icon { background: var(--patient-dot); color: #fff; } }
    .actor--clinic { background: var(--clinic-bg); color: #134e4a; .actor-icon { background: var(--primary); color: #fff; } }
    .next { display: flex; gap: 10px; margin-top: 13px; padding-top: 13px; border-top: 1px solid rgba(255,255,255,.1); }
    .next-icon { display: grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; background: rgba(255,255,255,.1); color: #5eead4; flex: 0 0 auto; }
    .next-label { font-size: 10.5px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: rgba(230,244,241,.6); }
    .next p { margin-top: 2px; font-size: 13.5px; font-weight: 600; line-height: 1.4; word-break: break-word; }
    .next-eta { display: inline-flex; align-items: center; gap: 4px; margin-top: 6px; font-size: 11.5px; color: #99f6e4; }
    .hero-by { display: flex; align-items: center; gap: 7px; margin-top: 13px; font-size: 11px; color: rgba(230,244,241,.65); strong { color: rgba(255,255,255,.9); font-weight: 600; } }
    .by-av { width: 20px; height: 20px; border-radius: 50%; display: grid; place-items: center; font-size: 8.5px; font-weight: 700; color: #fff; box-shadow: 0 0 0 2px rgba(255,255,255,.15); }

    .mini { margin-top: 12px; background: #fff; border-radius: 20px; padding: 13px 14px; box-shadow: 0 1px 2px rgba(11,34,48,.05); border: 1px solid #EDF2F0; }
    .mini-head { display: flex; justify-content: space-between; align-items: center; font-size: 10.5px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: var(--text-3); }
    .mini-chip { text-transform: none; letter-spacing: 0; font-size: 10.5px; color: var(--primary); background: var(--primary-softer); padding: 2px 7px; border-radius: 999px; }
    .mini-title { font-family: var(--font-display); font-weight: 700; font-size: 14px; margin-top: 4px; }
    .mini-sub { font-size: 11.5px; color: var(--text-2); margin-top: 1px; }
    .mini-steps { display: flex; gap: 3px; margin-top: 9px; span { flex: 1; height: 4px; border-radius: 3px; background: var(--surface-3); } .done { background: #5EB8AE; } .current { background: var(--primary); } }
    .mini-stage { font-size: 11.5px; color: var(--text-2); margin-top: 6px; }
    .appt { display: flex; gap: 12px; align-items: center; }
    .date-tile { width: 46px; height: 50px; border-radius: 13px; background: var(--primary-softer); color: var(--primary); display: flex; flex-direction: column; align-items: center; justify-content: center; flex-shrink: 0; line-height: 1.1; span { font-size: 9.5px; font-weight: 700; text-transform: uppercase; } strong { font-size: 19px; font-family: var(--font-display); } }
    .home-ind { position: absolute; bottom: 7px; left: 50%; transform: translateX(-50%); width: 110px; height: 4px; border-radius: 3px; background: rgba(11,34,48,.85); }
  `,
})
export class PhonePreviewComponent {
  private store = inject(StoreService);
  readonly firstName = input('');
  readonly journey = input.required<PatientJourney>();
  readonly draft = input.required<StatusDraft>();
  readonly nextAppointment = input<Appointment | null>(null);
  readonly clinicName = input('');

  readonly clinicInitials = computed(() => this.store.clinic()?.logoInitials ?? initials(this.clinicName() || 'Portal Doc'));
  readonly meInitials = computed(() => (this.firstName() || 'P').charAt(0).toUpperCase());
  readonly me = computed(() => this.store.me());
  readonly pendingPatient = computed(() => this.journey().actions.filter((a) => a.owner === 'patient' && !a.done).length);
  readonly actorIcon = computed(() => ({ clinic: 'stethoscope', patient: 'hand', none: 'circle-check' })[this.draft().actor]);
  readonly eta = computed(() => {
    const v = this.draft().estimatedDate;
    return v ? fmtDate(`${v}T12:00:00`, { day: 'numeric', month: 'long' }) : '';
  });
  readonly apptMonth = computed(() => (this.nextAppointment() ? fmtDate(this.nextAppointment()!.date, { month: 'short' }) : ''));
  readonly apptDay = computed(() => (this.nextAppointment() ? fmtDate(this.nextAppointment()!.date, { day: 'numeric' }) : ''));
  relDay = fmtRelativeDay;
  time = fmtTime;
}
