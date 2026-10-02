import { Component, computed, input, output } from '@angular/core';
import { IonRange } from '@ionic/angular/standalone';
import { painMeta } from '../core/catalog';
import { FaceComponent } from './face.component';

/** Escala 0-10 con cara: la usan el diario (dolor) y la nueva consulta (intensidad del síntoma). */
@Component({
  selector: 'pd-pain-slider',
  imports: [IonRange, FaceComponent],
  template: `
    <div class="ps" [style.--pain]="info().color" [style.--pain-soft]="info().soft">
      <div class="ps-top">
        <pd-face [mood]="1 - value() / 10" [color]="info().color" [fill]="info().soft" [size]="64" />
        <div class="ps-val">
          <span class="num">{{ value() }}</span><span class="of">/10</span>
          <span class="lab">{{ info().label }}</span>
        </div>
      </div>
      <ion-range
        class="pd-range ps-range"
        [min]="0"
        [max]="10"
        [step]="1"
        [snaps]="true"
        [ticks]="true"
        [value]="value()"
        (ionInput)="onInput($event.detail.value)"
        [attr.aria-label]="label() + ' de 0 a 10'"
      ></ion-range>
      <div class="ps-scale"><span>Nada</span><span>El peor</span></div>
    </div>
  `,
  styles: `
    :host { display: block; }
    .ps { padding: 16px 16px 10px; border-radius: 22px; background: linear-gradient(180deg, var(--pain-soft) -40%, #fff 70%); border: 1px solid rgba(227, 234, 232, 0.7); transition: background .35s ease; }
    .ps-top { display: flex; align-items: center; gap: 16px; }
    pd-face { filter: drop-shadow(0 8px 14px rgba(11, 34, 48, .12)); }
    .ps-val { display: flex; align-items: baseline; flex-wrap: wrap; column-gap: 2px; font-family: var(--pd-font-title); line-height: 1; }
    .num { font-size: 44px; font-weight: 800; color: var(--pain); letter-spacing: -.04em; transition: color .3s ease; }
    .of { font-size: 18px; font-weight: 700; color: var(--pd-text-3); }
    .lab { flex-basis: 100%; margin-top: 4px; font-family: var(--pd-font-text); font-size: 15px; font-weight: 700; color: var(--pd-ink-2); }
    .ps-range { margin-top: 6px; --bar-background-active: var(--pain); --knob-background: #fff; --pin-background: var(--pain); }
    .ps-scale { display: flex; justify-content: space-between; padding: 0 4px; font-size: 12.5px; font-weight: 500; color: var(--pd-text-3); }
  `,
})
export class PainSliderComponent {
  readonly value = input(0);
  readonly label = input('Intensidad');
  readonly valueChange = output<number>();

  readonly info = computed(() => painMeta(this.value()));

  onInput(v: unknown): void {
    this.valueChange.emit(typeof v === 'number' ? v : Number(v) || 0);
  }
}
