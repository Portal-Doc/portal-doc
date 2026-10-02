import { Component, OnInit, inject } from '@angular/core';
import { IonBadge, IonIcon, IonLabel, IonTabBar, IonTabButton, IonTabs } from '@ionic/angular/standalone';
import { PatientStore } from '../../core/store.service';

@Component({
  selector: 'pd-tabs',
  imports: [IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel, IonBadge],
  template: `
    <ion-tabs>
      <ion-tab-bar slot="bottom">
        <ion-tab-button tab="inicio">
          <ion-icon name="home"></ion-icon>
          <ion-label>Inicio</ion-label>
          @if (store.pendingPatientActions().length) {
            <ion-badge color="warning">{{ store.pendingPatientActions().length }}</ion-badge>
          }
        </ion-tab-button>
        <ion-tab-button tab="tratamiento">
          <ion-icon name="pulse"></ion-icon>
          <ion-label>Tratamiento</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="citas">
          <ion-icon name="calendar"></ion-icon>
          <ion-label>Citas</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="consultas">
          <ion-icon name="chatbubbles"></ion-icon>
          <ion-label>Consultas</ion-label>
          @if (store.answeredInquiries()) {
            <ion-badge color="primary">{{ store.answeredInquiries() }}</ion-badge>
          }
        </ion-tab-button>
        <ion-tab-button tab="diario">
          <ion-icon name="heart"></ion-icon>
          <ion-label>Diario</ion-label>
        </ion-tab-button>
      </ion-tab-bar>
    </ion-tabs>
  `,
  styles: `
    ion-badge { --padding-start: 5px; --padding-end: 5px; min-width: 18px; height: 18px; font-size: 11px; font-weight: 700; border-radius: 9px; box-shadow: 0 0 0 2px #fff; top: 4px; }
  `,
})
export class TabsPage implements OnInit {
  readonly store = inject(PatientStore);

  ngOnInit(): void {
    this.store.load().catch(() => undefined);
    this.store.loadInquiries().catch(() => undefined);
    this.store.loadCheckins().catch(() => undefined);
  }
}
