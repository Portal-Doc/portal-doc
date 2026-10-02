import { Injectable, inject } from '@angular/core';
import { ModalController } from '@ionic/angular/standalone';
import { Instruction } from '../core/models';
import { PatientStore } from '../core/store.service';
import { InstructionSheetComponent } from './instruction-sheet.component';

@Injectable({ providedIn: 'root' })
export class InstructionOpener {
  private modals = inject(ModalController);
  private store = inject(PatientStore);

  async open(instruction: Instruction): Promise<void> {
    const modal = await this.modals.create({
      component: InstructionSheetComponent,
      componentProps: { instruction },
      breakpoints: [0, 0.7, 1],
      initialBreakpoint: 0.7,
      handle: true,
      cssClass: 'pd-sheet',
    });
    await modal.present();
    void this.store.markInstructionRead(instruction.id);
  }
}
