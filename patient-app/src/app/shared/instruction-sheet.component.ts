import { Component, Input, inject } from '@angular/core';
import { IonButton, IonContent, IonIcon, ModalController } from '@ionic/angular/standalone';
import { INSTRUCTION_CATEGORY, instructionPreview, instructionTitle } from '../core/catalog';
import { longDate } from '../core/format';
import { Instruction } from '../core/models';

@Component({
  selector: 'pd-instruction-sheet',
  imports: [IonContent, IonButton, IonIcon],
  template: `
    <ion-content class="ion-padding">
      <div class="sheet">
        <div class="head">
          <span class="pd-icon" [class.pd-icon--patient]="instruction.important"><ion-icon [name]="cat.icon"></ion-icon></span>
          <div>
            <div class="pd-eyebrow">{{ cat.label }}</div>
            @if (instruction.important) {
              <span class="pd-chip pd-chip--sm pd-chip--patient"><ion-icon name="alert-circle"></ion-icon>Importante</span>
            }
          </div>
        </div>
        <h2>{{ title }}</h2>
        <p class="date pd-muted">Publicado el {{ date(instruction.createdAt) }}</p>
        <div class="body">
          @for (p of paragraphs; track $index) {
            <p>{{ p }}</p>
          }
        </div>
        <div class="pd-note pd-note--clinic">
          <ion-icon name="chatbubble-ellipses"></ion-icon>
          <span>¿Algo no te queda claro? Puedes preguntarnos desde <strong>Consultas</strong> y te responderemos por aquí.</span>
        </div>
        <ion-button class="pd-btn" expand="block" (click)="close()">Entendido</ion-button>
      </div>
    </ion-content>
  `,
  styles: `
    ion-content { --background: #fff; }
    .sheet { padding: 18px 6px 24px; }
    .head { display: flex; gap: 12px; align-items: center; margin-bottom: 14px; }
    .head .pd-eyebrow { margin-bottom: 4px; }
    h2 { font-size: 24px; font-weight: 800; line-height: 1.2; }
    .date { font-size: 13px; margin: 6px 0 18px; }
    .body p { font-size: 16px; line-height: 1.65; color: var(--pd-ink-2); margin: 0 0 14px; }
    .pd-note { margin: 8px 0 22px; }
  `,
})
export class InstructionSheetComponent {
  private modalCtrl = inject(ModalController);
  @Input({ required: true }) instruction!: Instruction;

  get cat() {
    return INSTRUCTION_CATEGORY[this.instruction.category] ?? INSTRUCTION_CATEGORY.general;
  }
  get title(): string {
    return instructionTitle(this.instruction);
  }
  get paragraphs(): string[] {
    return instructionPreview(this.instruction).split(/\n+/).filter(Boolean);
  }
  date = longDate;

  close(): void {
    this.modalCtrl.dismiss();
  }
}
