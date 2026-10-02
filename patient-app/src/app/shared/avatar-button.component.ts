import { Component, computed, inject } from '@angular/core';
import { NavController } from '@ionic/angular/standalone';
import { AuthService } from '../core/auth.service';
import { PatientStore } from '../core/store.service';
import { initials } from '../core/format';

@Component({
  selector: 'pd-avatar-button',
  template: `
    <button class="avatar-btn" type="button" (click)="open()" aria-label="Abrir mi perfil">
      <span class="pd-avatar" [style.background]="color()">{{ label() }}</span>
      @if (badge()) {
        <span class="dot" aria-hidden="true"></span>
      }
    </button>
  `,
  styles: `
    :host { display: inline-flex; padding: 0 12px 0 4px; }
    .avatar-btn { position: relative; appearance: none; border: 0; padding: 0; background: none; cursor: pointer; border-radius: 50%; transition: transform .2s var(--pd-ease); }
    .avatar-btn:active { transform: scale(.92); }
    .pd-avatar { width: 34px; height: 34px; font-size: 12.5px; box-shadow: 0 0 0 2px #fff, 0 4px 12px -4px rgba(11,34,48,.35); }
    .dot { position: absolute; top: -1px; right: -1px; width: 10px; height: 10px; border-radius: 50%; background: var(--pd-patient-strong); box-shadow: 0 0 0 2px var(--pd-bg); }
  `,
})
export class AvatarButtonComponent {
  private store = inject(PatientStore);
  private auth = inject(AuthService);
  private nav = inject(NavController);

  readonly label = computed(() => {
    const p = this.store.patient();
    if (p) return initials(p.firstName, p.lastName);
    const name = this.auth.session()?.displayName ?? '';
    const parts = name.split(/\s+/);
    return initials(parts[0], parts[1]);
  });
  readonly color = computed(() => this.store.patient()?.avatarColor ?? 'var(--pd-primary)');
  readonly badge = computed(() => this.store.pendingPatientActions().length > 0);

  open(): void {
    this.nav.navigateForward('/perfil');
  }
}
