import { Injectable, inject } from '@angular/core';
import { ToastController } from '@ionic/angular/standalone';

@Injectable({ providedIn: 'root' })
export class UiService {
  private toasts = inject(ToastController);

  async toast(message: string, icon = 'checkmark-circle', duration = 2400): Promise<void> {
    const t = await this.toasts.create({
      message,
      icon,
      duration,
      position: 'top',
      cssClass: 'pd-toast',
    });
    await t.present();
  }

  async error(message = 'No hemos podido conectar con la clínica. Inténtalo de nuevo.'): Promise<void> {
    await this.toast(message, 'cloud-offline', 3200);
  }
}
