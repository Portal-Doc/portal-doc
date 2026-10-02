import { Component, computed, inject } from '@angular/core';
import {
  AlertController,
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonTitle,
  IonToolbar,
  NavController,
} from '@ionic/angular/standalone';
import { AuthService } from '../../core/auth.service';
import { fmtDate, initials, shortDate } from '../../core/format';
import { PatientStore } from '../../core/store.service';

@Component({
  selector: 'pd-profile',
  imports: [IonHeader, IonToolbar, IonTitle, IonButtons, IonBackButton, IonContent, IonIcon],
  templateUrl: './profile.page.html',
  styleUrl: './profile.page.scss',
})
export class ProfilePage {
  readonly store = inject(PatientStore);
  private auth = inject(AuthService);
  private alerts = inject(AlertController);
  private nav = inject(NavController);

  readonly p = computed(() => this.store.patient());
  readonly initials = computed(() => initials(this.p()?.firstName, this.p()?.lastName));
  readonly professional = computed(() => this.store.professional(this.store.journey()?.professionalId));
  readonly birth = computed(() => {
    const b = this.p()?.birthDate;
    return b ? fmtDate(b, { day: 'numeric', month: 'long', year: 'numeric' }) : '—';
  });
  readonly since = computed(() => {
    const s = this.store.journey()?.startedAt;
    return s ? shortDate(s) : '';
  });

  ionViewWillEnter(): void {
    if (!this.store.patient()) this.store.load().catch(() => undefined);
  }

  async logout(): Promise<void> {
    const a = await this.alerts.create({
      header: '¿Cerrar sesión?',
      message: 'Podrás volver a entrar en cualquier momento con tu email y un código.',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Cerrar sesión',
          role: 'destructive',
          handler: () => {
            this.store.reset();
            this.auth.logout(false);
            this.nav.navigateRoot('/login', { animationDirection: 'back' });
          },
        },
      ],
    });
    await a.present();
  }
}
