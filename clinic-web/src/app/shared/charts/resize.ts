import { DestroyRef, ElementRef, inject, signal } from '@angular/core';

/** Signal con el ancho del elemento host, actualizado con ResizeObserver. */
export function hostWidth(initial = 600) {
  const el = inject(ElementRef<HTMLElement>);
  const w = signal(initial);
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver((entries) => {
      const width = Math.floor(entries[0]?.contentRect.width ?? initial);
      if (width > 0 && width !== w()) w.set(width);
    });
    ro.observe(el.nativeElement);
    inject(DestroyRef).onDestroy(() => ro.disconnect());
  }
  return w;
}

export function niceMax(v: number): number {
  if (v <= 0) return 1;
  const exp = Math.pow(10, Math.floor(Math.log10(v)));
  const f = v / exp;
  const nf = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
  return nf * exp;
}

export function ticks(min: number, max: number, count = 4): number[] {
  const step = (max - min) / count;
  return Array.from({ length: count + 1 }, (_, i) => +(min + step * i).toFixed(2));
}

/** Paso "bonito" (1, 2, 2.5, 5 × 10^k) para dividir v en ~target intervalos. */
export function niceStep(v: number, target = 4): number {
  if (v <= 0) return 1;
  const raw = v / target;
  const exp = Math.pow(10, Math.floor(Math.log10(raw)));
  const f = raw / exp;
  const nf = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
  return nf * exp;
}
