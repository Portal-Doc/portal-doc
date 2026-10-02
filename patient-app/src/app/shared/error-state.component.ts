import { Component, input, output } from '@angular/core';
import { IonButton, IonIcon } from '@ionic/angular/standalone';

@Component({
  selector: 'pd-error-state',
  imports: [IonButton, IonIcon],
  template: `
    <div class="wrap pd-enter">
      <div class="art" aria-hidden="true">
        <span class="ring"></span>
        <span class="pd-icon pd-icon--lg pd-icon--muted"><ion-icon name="cloud-offline"></ion-icon></span>
      </div>
      <h3>{{ title() }}</h3>
      <p class="pd-muted">{{ message() }}</p>
      <ion-button class="pd-btn" (click)="retry.emit()">
        <ion-icon slot="start" name="refresh"></ion-icon>
        Reintentar
      </ion-button>
    </div>
  `,
  styles: `
    .wrap { display: flex; flex-direction: column; align-items: center; text-align: center; padding: 56px 24px; gap: 8px; }
    .art { position: relative; margin-bottom: 14px; }
    .ring { position: absolute; inset: -14px; border-radius: 28px; border: 1px dashed var(--pd-border-strong); }
    h3 { font-size: 19px; font-weight: 700; margin-top: 6px; }
    p { margin: 0 0 18px; font-size: 14.5px; line-height: 1.55; max-width: 280px; }
    ion-button { min-width: 180px; }
  `,
})
export class ErrorStateComponent {
  readonly title = input('No hemos podido conectar con la clínica');
  readonly message = input(
    'Comprueba tu conexión a internet. Tus datos están a salvo; vuelve a intentarlo en unos segundos.',
  );
  readonly retry = output<void>();
}
