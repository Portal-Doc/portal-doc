import { Component, input } from '@angular/core';
import { IonIcon } from '@ionic/angular/standalone';

@Component({
  selector: 'pd-empty-state',
  imports: [IonIcon],
  template: `
    <div class="wrap pd-enter">
      <span class="pd-icon pd-icon--lg" [class]="'pd-icon--' + tone()"><ion-icon [name]="icon()"></ion-icon></span>
      <h3>{{ title() }}</h3>
      @if (message()) {
        <p class="pd-muted">{{ message() }}</p>
      }
      <ng-content></ng-content>
    </div>
  `,
  styles: `
    .wrap { display: flex; flex-direction: column; align-items: center; text-align: center; padding: 36px 20px; gap: 6px; }
    .pd-icon { margin-bottom: 10px; }
    h3 { font-size: 17px; font-weight: 700; }
    p { margin: 0; font-size: 14px; line-height: 1.55; max-width: 290px; }
  `,
})
export class EmptyStateComponent {
  readonly icon = input('sparkles');
  readonly tone = input<'clinic' | 'patient' | 'none' | 'muted'>('clinic');
  readonly title = input.required<string>();
  readonly message = input<string>('');
}
