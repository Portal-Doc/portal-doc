/** Utilidades de formato en español de España. */
const LOCALE = 'es-ES';

const toDate = (d: string | Date) => (d instanceof Date ? d : new Date(d));

export function fmtDate(d: string | Date, opts: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(LOCALE, opts).format(toDate(d)).replace('.', '');
}

/** "18 oct" */
export const shortDate = (d: string | Date) => fmtDate(d, { day: 'numeric', month: 'short' });
/** "jueves, 18 de octubre" */
export const longDate = (d: string | Date) =>
  fmtDate(d, { weekday: 'long', day: 'numeric', month: 'long' });
/** "10:30" */
export const time = (d: string | Date) => fmtDate(d, { hour: '2-digit', minute: '2-digit' });
/** "oct" */
export const monthShort = (d: string | Date) =>
  fmtDate(d, { month: 'short' }).replace('.', '').toUpperCase();
/** "jue" */
export const weekdayShort = (d: string | Date) => fmtDate(d, { weekday: 'short' });

export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Días naturales de hoy a la fecha (negativo si es pasado). */
export function daysFromToday(d: string | Date): number {
  const ms = startOfDay(toDate(d)).getTime() - startOfDay(new Date()).getTime();
  return Math.round(ms / 86_400_000);
}

export function isToday(d: string | Date): boolean {
  return daysFromToday(d) === 0;
}

/** "Hoy", "Mañana", "En 5 días", "Ayer", "Hace 3 días" */
export function relativeDay(d: string | Date): string {
  const n = daysFromToday(d);
  if (n === 0) return 'Hoy';
  if (n === 1) return 'Mañana';
  if (n === -1) return 'Ayer';
  if (n > 1) return n < 14 ? `En ${n} días` : `En ${Math.round(n / 7)} semanas`;
  return -n < 14 ? `Hace ${-n} días` : `Hace ${Math.round(-n / 7)} semanas`;
}

/** "hace 5 min", "hace 2 h", "ayer", "12 oct" */
export function timeAgo(d: string | Date): string {
  const diff = (Date.now() - toDate(d).getTime()) / 1000;
  if (diff < 60) return 'ahora mismo';
  if (diff < 3600) return `hace ${Math.floor(diff / 60)} min`;
  if (diff < 86_400 && isToday(d)) return `hace ${Math.floor(diff / 3600)} h`;
  const days = -daysFromToday(d);
  if (days === 1) return 'ayer';
  if (days < 7) return `hace ${days} días`;
  return shortDate(d);
}

/** Hora para burbujas de chat: "10:32" hoy, "ayer 10:32", "12 oct 10:32" */
export function chatStamp(d: string | Date): string {
  const days = -daysFromToday(d);
  if (days === 0) return time(d);
  if (days === 1) return `ayer ${time(d)}`;
  return `${shortDate(d)} ${time(d)}`;
}

export function firstName(full?: string | null): string {
  return (full ?? '').trim().split(/\s+/)[0] ?? '';
}

export function greeting(): string {
  const h = new Date().getHours();
  if (h < 6) return 'Buenas noches';
  if (h < 14) return 'Buenos días';
  if (h < 21) return 'Buenas tardes';
  return 'Buenas noches';
}

export function initials(first?: string, last?: string): string {
  return `${(first ?? '').charAt(0)}${(last ?? '').charAt(0)}`.toUpperCase();
}
