import { Actor, InquiryCategory, Instruction, Inquiry, PatientDocument } from './models';

export interface ActorMeta {
  label: string;
  short: string;
  icon: string;
  tone: 'clinic' | 'patient' | 'none';
}

export const ACTOR: Record<Actor, ActorMeta> = {
  clinic: {
    label: 'La clínica se está ocupando',
    short: 'Clínica',
    icon: 'medkit',
    tone: 'clinic',
  },
  patient: {
    label: 'Necesitamos algo de ti',
    short: 'Tú',
    icon: 'hand-left',
    tone: 'patient',
  },
  none: {
    label: 'No necesitas realizar ninguna acción ahora',
    short: 'Nada pendiente',
    icon: 'checkmark-circle',
    tone: 'none',
  },
};

export interface CategoryMeta {
  key: InquiryCategory;
  title: string;
  subtitle: string;
  icon: string;
  reasons: string[];
}

export const INQUIRY_CATEGORIES: CategoryMeta[] = [
  {
    key: 'symptom',
    title: 'Síntoma o molestia',
    subtitle: 'Dolor, inflamación, sangrado…',
    icon: 'pulse',
    reasons: ['Dolor', 'Inflamación', 'Sangrado', 'Fiebre', 'Reacción a la medicación', 'Otro'],
  },
  {
    key: 'appointment',
    title: 'Citas',
    subtitle: 'Cambiar, cancelar o confirmar',
    icon: 'calendar',
    reasons: ['Cambiar mi cita', 'Cancelar mi cita', 'Confirmar asistencia', 'Llegaré tarde', 'Otro'],
  },
  {
    key: 'documents',
    title: 'Documentos',
    subtitle: 'Informes, consentimientos…',
    icon: 'document-text',
    reasons: [
      'Enviar un documento',
      'Solicitar un informe',
      'Duda sobre el consentimiento',
      'Justificante de asistencia',
      'Otro',
    ],
  },
  {
    key: 'treatment',
    title: 'Mi tratamiento',
    subtitle: 'Pasos, cuidados, medicación',
    icon: 'medical',
    reasons: [
      'Duda sobre el siguiente paso',
      'Duda sobre la medicación',
      'Cuidados en casa',
      'Plazos del tratamiento',
      'Otro',
    ],
  },
  {
    key: 'billing',
    title: 'Facturación',
    subtitle: 'Presupuesto, pagos, facturas',
    icon: 'card',
    reasons: [
      'Duda sobre el presupuesto',
      'Formas de pago',
      'Financiación',
      'Solicitar factura',
      'Otro',
    ],
  },
  {
    key: 'other',
    title: 'Otro',
    subtitle: 'Cualquier otra cuestión',
    icon: 'chatbubble-ellipses',
    reasons: ['Sugerencia', 'Datos personales', 'Otro motivo'],
  },
];

export const categoryMeta = (key: InquiryCategory): CategoryMeta =>
  INQUIRY_CATEGORIES.find((c) => c.key === key) ?? INQUIRY_CATEGORIES[5];

export const INQUIRY_STATUS: Record<Inquiry['status'], { label: string; tone: string; icon: string }> = {
  open: { label: 'Abierta', tone: 'patient', icon: 'time' },
  answered: { label: 'Respondida', tone: 'clinic', icon: 'chatbubble' },
  closed: { label: 'Cerrada', tone: 'muted', icon: 'checkmark-done' },
};

export const INSTRUCTION_CATEGORY: Record<
  Instruction['category'],
  { label: string; icon: string; order: number }
> = {
  preparation: { label: 'Preparación', icon: 'clipboard', order: 0 },
  aftercare: { label: 'Cuidados posteriores', icon: 'bandage', order: 1 },
  medication: { label: 'Medicación', icon: 'medkit', order: 2 },
  general: { label: 'Información general', icon: 'information-circle', order: 3 },
};

export const DOCUMENT_KIND: Record<PatientDocument['kind'], { label: string; icon: string }> = {
  consent: { label: 'Consentimiento', icon: 'create' },
  report: { label: 'Informe', icon: 'document-text' },
  budget: { label: 'Presupuesto', icon: 'wallet' },
  test: { label: 'Prueba', icon: 'flask' },
  prescription: { label: 'Receta', icon: 'medkit' },
  other: { label: 'Documento', icon: 'document' },
};

export const DOCUMENT_STATUS: Record<
  PatientDocument['status'],
  { label: string; tone: string; icon: string }
> = {
  pending: { label: 'Pendiente', tone: 'patient', icon: 'time' },
  received: { label: 'Recibido', tone: 'none', icon: 'checkmark-circle' },
  available: { label: 'Disponible', tone: 'clinic', icon: 'cloud-download' },
};

export const SYMPTOMS = [
  'Inflamación',
  'Sangrado leve',
  'Hematoma',
  'Sensibilidad',
  'Dificultad para masticar',
  'Mal sabor',
  'Fiebre',
  'Náuseas',
];

/** Escala de dolor 0-10 con color asociado (verde → ámbar → rojo). */
export function painMeta(v: number): { label: string; color: string; soft: string } {
  if (v <= 0) return { label: 'Sin dolor', color: '#16A34A', soft: '#DCFCE7' };
  if (v <= 3) return { label: 'Leve', color: '#65A30D', soft: '#ECFCCB' };
  if (v <= 5) return { label: 'Moderado', color: '#F59E0B', soft: '#FEF3C7' };
  if (v <= 7) return { label: 'Intenso', color: '#EA580C', soft: '#FFEDD5' };
  return { label: 'Muy intenso', color: '#DC2626', soft: '#FEE2E2' };
}

export const WELLBEING = [
  { value: 1, label: 'Muy mal' },
  { value: 2, label: 'Mal' },
  { value: 3, label: 'Regular' },
  { value: 4, label: 'Bien' },
  { value: 5, label: 'Muy bien' },
];

export function wellbeingColor(v: number): string {
  return ['#DC2626', '#EA580C', '#F59E0B', '#65A30D', '#16A34A'][Math.max(0, Math.min(4, v - 1))];
}

/** Título limpio de una indicación: si la clínica no puso título (viene truncado del cuerpo), usa el cuerpo. */
export function instructionTitle(i: Instruction): string {
  const t = i.title.trim();
  if (t.endsWith('…') && i.body.startsWith(t.slice(0, -1).trim())) return i.body.trim();
  return t;
}

/** Vista previa del cuerpo, vacía si repite el título. */
export function instructionPreview(i: Instruction): string {
  const title = instructionTitle(i);
  const body = i.body.trim();
  return body === title ? '' : body;
}
