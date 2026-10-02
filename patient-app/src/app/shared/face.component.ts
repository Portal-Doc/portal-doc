import { Component, computed, input } from '@angular/core';

/**
 * Cara SVG dibujada a mano. `mood` 0 (muy mal) … 1 (muy bien).
 * La curvatura de la boca y las cejas se interpolan de forma continua.
 */
@Component({
  selector: 'pd-face',
  template: `
    <svg [attr.width]="size()" [attr.height]="size()" viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r="22" [attr.fill]="fill()" />
      <circle cx="24" cy="24" r="22" fill="none" [attr.stroke]="color()" stroke-opacity=".18" stroke-width="1.5" />
      <path [attr.d]="brows()" [attr.stroke]="color()" stroke-width="2.4" stroke-linecap="round" fill="none" opacity=".55" />
      <circle cx="17" cy="21" r="2.6" [attr.fill]="color()" />
      <circle cx="31" cy="21" r="2.6" [attr.fill]="color()" />
      <path [attr.d]="mouth()" [attr.stroke]="color()" stroke-width="3" stroke-linecap="round" fill="none" />
    </svg>
  `,
  styles: `:host { display: inline-flex; line-height: 0; } path, circle { transition: all .35s cubic-bezier(.22,1,.36,1); }`,
})
export class FaceComponent {
  readonly mood = input(0.5);
  readonly color = input('#0F766E');
  readonly fill = input('#F0FDFA');
  readonly size = input(44);

  readonly mouth = computed(() => {
    const m = Math.max(0, Math.min(1, this.mood()));
    const curve = (m - 0.5) * 16; // -8 … 8
    const y = 32 - curve * 0.25;
    return `M15 ${y.toFixed(1)} Q24 ${(y + curve).toFixed(1)} 33 ${y.toFixed(1)}`;
  });
  readonly brows = computed(() => {
    const m = Math.max(0, Math.min(1, this.mood()));
    if (m >= 0.4) return 'M0 0';
    const tilt = (0.5 - m) * 6; // tristeza → cejas inclinadas hacia fuera
    return `M13 ${(15 + tilt).toFixed(1)} L20 ${(15 - tilt * 0.4).toFixed(1)} M35 ${(15 + tilt).toFixed(1)} L28 ${(15 - tilt * 0.4).toFixed(1)}`;
  });
}
