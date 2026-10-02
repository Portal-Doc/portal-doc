import { Actor, ActivityEvent, Inquiry, InquiryCategory, Instruction, Patient, PatientDocument } from './models';

const LOCALE = 'es-ES';

export function fullName(p: Pick<Patient, 'firstName' | 'lastName'>): string {
  return `${p.firstName} ${p.lastName}`.trim();
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');
}

function d(iso?: string | Date | null): Date | null {
  if (!iso) return null;
  const x = iso instanceof Date ? iso : new Date(iso);
  return isNaN(x.getTime()) ? null : x;
}

export function fmtDate(iso?: string | null, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }): string {
  const x = d(iso);
  return x ? new Intl.DateTimeFormat(LOCALE, opts).format(x).replace('.', '') : '—';
}

export function fmtLongDate(iso?: string | null): string {
  return fmtDate(iso, { weekday: 'long', day: 'numeric', month: 'long' });
}

export function fmtTime(iso?: string | null): string {
  return fmtDate(iso, { hour: '2-digit', minute: '2-digit' });
}

export function fmtDateTime(iso?: string | null): string {
  const x = d(iso);
  if (!x) return '—';
  return `${fmtDate(iso, { day: 'numeric', month: 'short' })} · ${fmtTime(iso)}`;
}

export function startOfDay(x: Date): Date {
  const r = new Date(x);
  r.setHours(0, 0, 0, 0);
  return r;
}

export function dayDiff(a: Date, b: Date): number {
  return Math.round((startOfDay(a).getTime() - startOfDay(b).getTime()) / 86400000);
}

/** "Hoy", "Mañana", "jue 12 oct" */
export function fmtRelativeDay(iso?: string | null): string {
  const x = d(iso);
  if (!x) return '—';
  const diff = dayDiff(x, new Date());
  if (diff === 0) return 'Hoy';
  if (diff === 1) return 'Mañana';
  if (diff === -1) return 'Ayer';
  return fmtDate(iso, { weekday: 'short', day: 'numeric', month: 'short' });
}

/** "hace 5 min", "hace 3 h", "ayer", "hace 4 días" */
export function timeAgo(iso?: string | null): string {
  const x = d(iso);
  if (!x) return '—';
  const s = Math.round((Date.now() - x.getTime()) / 1000);
  if (s < 0) return 'ahora';
  if (s < 60) return 'ahora mismo';
  const m = Math.round(s / 60);
  if (m < 60) return `hace ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `hace ${h} h`;
  const days = Math.round(h / 24);
  if (days === 1) return 'ayer';
  if (days < 30) return `hace ${days} días`;
  const months = Math.round(days / 30);
  return months === 1 ? 'hace 1 mes' : `hace ${months} meses`;
}

export function age(birth?: string | null): number | null {
  const x = d(birth);
  if (!x) return null;
  const now = new Date();
  let a = now.getFullYear() - x.getFullYear();
  if (now.getMonth() < x.getMonth() || (now.getMonth() === x.getMonth() && now.getDate() < x.getDate())) a--;
  return a;
}

export function greeting(now = new Date()): string {
  const h = now.getHours();
  if (h < 13) return 'Buenos días';
  if (h < 21) return 'Buenas tardes';
  return 'Buenas noches';
}

export function fmtNumber(n: number | null | undefined, digits = 0): string {
  if (n == null || isNaN(n)) return '—';
  return new Intl.NumberFormat(LOCALE, { maximumFractionDigits: digits, minimumFractionDigits: 0 }).format(n);
}

/** Convierte ISO a valor para <input type="date"> */
export function toDateInput(iso?: string | null): string {
  const x = d(iso);
  if (!x) return '';
  const p = (n: number) => String(n).padStart(2, '0');
  return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}`;
}

export function toDateTimeInput(iso?: string | null): string {
  const x = d(iso);
  if (!x) return '';
  const p = (n: number) => String(n).padStart(2, '0');
  return `${toDateInput(iso)}T${p(x.getHours())}:${p(x.getMinutes())}`;
}

export function fromDateInput(v: string): string | undefined {
  if (!v) return undefined;
  const x = new Date(v.length === 10 ? `${v}T12:00:00` : v);
  return isNaN(x.getTime()) ? undefined : x.toISOString();
}

/* ---------- Etiquetas de dominio ---------- */

export const ACTOR_LABEL: Record<Actor, string> = {
  clinic: 'Clínica',
  patient: 'Paciente',
  none: 'Nadie',
};

export const ACTOR_LONG: Record<Actor, string> = {
  clinic: 'Actúa la clínica',
  patient: 'Actúa el paciente',
  none: 'Sin acción pendiente',
};

/** Cómo lo lee el paciente en su app */
export const ACTOR_PATIENT_VIEW: Record<Actor, string> = {
  clinic: 'Lo tiene la clínica',
  patient: 'Te toca a ti',
  none: 'No tienes que hacer nada',
};

export const ATTENTION_LABEL: Record<Patient['attention'], string> = {
  high: 'Atención alta',
  low: 'Seguimiento',
  none: 'Sin alertas',
};

export const CATEGORY_LABEL: Record<InquiryCategory, string> = {
  symptom: 'Síntoma',
  appointment: 'Citas',
  documents: 'Documentos',
  treatment: 'Tratamiento',
  billing: 'Facturación',
  other: 'Otro',
};

export const CATEGORY_ICON: Record<InquiryCategory, string> = {
  symptom: 'thermometer',
  appointment: 'calendar',
  documents: 'file-text',
  treatment: 'stethoscope',
  billing: 'credit-card',
  other: 'message-circle',
};

export const PRIORITY_LABEL: Record<Inquiry['priority'], string> = {
  urgent: 'Urgente',
  normal: 'Normal',
  low: 'Baja',
};

export const STATUS_LABEL: Record<Inquiry['status'], string> = {
  open: 'Abierta',
  answered: 'Respondida',
  closed: 'Cerrada',
};

export const INSTRUCTION_CATEGORY_LABEL: Record<Instruction['category'], string> = {
  preparation: 'Preparación',
  aftercare: 'Cuidados posteriores',
  medication: 'Medicación',
  general: 'General',
};

export const INSTRUCTION_CATEGORY_ICON: Record<Instruction['category'], string> = {
  preparation: 'clipboard-list',
  aftercare: 'heart-pulse',
  medication: 'pill',
  general: 'info',
};

export const DOC_KIND_LABEL: Record<PatientDocument['kind'], string> = {
  consent: 'Consentimiento',
  report: 'Informe',
  budget: 'Presupuesto',
  test: 'Prueba',
  prescription: 'Receta',
  other: 'Otro',
};

export const DOC_STATUS_LABEL: Record<PatientDocument['status'], string> = {
  pending: 'Pendiente del paciente',
  received: 'Recibido',
  available: 'Compartido',
};

export const ACTIVITY_ICON: Record<ActivityEvent['type'], string> = {
  stage_advanced: 'arrow-right',
  inquiry_created: 'message-square',
  inquiry_answered: 'reply',
  checkin_flagged: 'triangle-alert',
  checkin: 'activity',
  action_done: 'circle-check',
  document_received: 'file-check',
  status_updated: 'pencil',
};

export function pluralize(n: number, one: string, many: string): string {
  return `${fmtNumber(n)} ${n === 1 ? one : many}`;
}

/** Mensaje legible de un error HTTP de la API ({ statusCode, message }). */
export function errorMessage(e: unknown, fallback: string): string {
  const err = e as { status?: number; error?: { message?: unknown } };
  if (err?.status === 0) return 'No hay conexión con el servidor. Comprueba que la API está en marcha.';
  const m = err?.error?.message;
  if (Array.isArray(m)) return m.join('. ');
  if (typeof m === 'string' && m) return m;
  return fallback;
}
