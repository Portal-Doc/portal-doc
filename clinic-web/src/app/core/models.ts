/**
 * Portal Doc — contrato de dominio compartido entre API (NestJS) y frontends (Angular).
 * Fuente de verdad: /shared/models.ts. Se copia a cada app con `npm run sync:models` (raíz).
 */

export type ISODate = string;

export type StageStatus = 'done' | 'current' | 'upcoming';
/** Quién tiene "la pelota" ahora mismo */
export type Actor = 'clinic' | 'patient' | 'none';

export interface Clinic {
  id: string;
  name: string;
  city: string;
  phone: string;
  logoInitials: string;
}

export interface Professional {
  id: string;
  name: string;
  role: string; // "Implantóloga", "Recepción", ...
  initials: string;
  color: string; // hex para avatar
}

/** Etapa de una plantilla de journey (definida por la clínica) */
export interface StageTemplate {
  key: string;
  title: string; // "Pruebas diagnósticas"
  description: string; // lo que el paciente ve: qué ocurre en esta etapa
  typicalDays: number; // duración orientativa
  defaultHeadline: string; // "Estamos revisando tus resultados"
  defaultActor: Actor;
  patientInstructions: string[];
}

export interface JourneyTemplate {
  id: string;
  name: string; // "Implante dental unitario"
  specialty: string; // "Implantología"
  color: string;
  icon: string; // nombre de icono
  stages: StageTemplate[];
  activePatients?: number; // calculado
}

export interface JourneyStage {
  key: string;
  title: string;
  description: string;
  status: StageStatus;
  startedAt?: ISODate;
  completedAt?: ISODate;
  typicalDays: number;
}

export interface PendingAction {
  id: string;
  label: string; // "Firmar consentimiento informado"
  owner: Actor; // 'patient' => tarea del paciente, 'clinic' => lo que hace la clínica
  done: boolean;
  dueDate?: ISODate;
}

export interface Instruction {
  id: string;
  title: string;
  body: string;
  category: 'preparation' | 'aftercare' | 'medication' | 'general';
  stageKey: string;
  important?: boolean;
  createdAt: ISODate;
  readAt?: ISODate;
}

export interface PatientDocument {
  id: string;
  name: string;
  kind: 'consent' | 'report' | 'budget' | 'test' | 'prescription' | 'other';
  status: 'pending' | 'received' | 'available'; // pending = la clínica espera que el paciente lo aporte/firme; available = la clínica lo comparte
  required: boolean;
  updatedAt: ISODate;
}

export interface Appointment {
  id: string;
  date: ISODate; // fecha + hora
  durationMin: number;
  title: string; // "Cirugía de implante"
  professionalId: string;
  location: string; // "Gabinete 2"
  preparation?: string;
}

/** Lo que responde a "¿Qué está pasando?" */
export interface CurrentStatus {
  headline: string; // "El médico está revisando tus resultados"
  detail: string;
  actor: Actor; // quién debe actuar
  nextStep: string; // "Recibirás una propuesta de tratamiento"
  estimatedDate?: ISODate; // tiempo aproximado
  updatedAt: ISODate;
  updatedBy: string; // professionalId
}

export interface PatientJourney {
  id: string;
  patientId: string;
  templateId: string;
  title: string;
  specialty: string;
  color: string;
  professionalId: string;
  startedAt: ISODate;
  stages: JourneyStage[];
  currentStageIndex: number;
  status: CurrentStatus;
  actions: PendingAction[];
  instructions: Instruction[];
  documents: PatientDocument[];
  appointments: Appointment[];
  progress: number; // 0..100 calculado
}

export interface Patient {
  id: string;
  firstName: string;
  lastName: string;
  birthDate?: ISODate;
  phone: string;
  email: string;
  avatarColor: string;
  journeyId: string;
  lastActivityAt: ISODate;
  /** riesgo calculado: 'high' si hay síntoma severo o consulta urgente sin responder */
  attention: 'none' | 'low' | 'high';
}

/** Vista resumida para listados de clínica */
export interface PatientSummary extends Patient {
  journeyTitle: string;
  journeyColor: string;
  currentStage: string;
  currentStageIndex: number;
  totalStages: number;
  progress: number;
  actor: Actor;
  nextAppointment?: Appointment;
  openInquiries: number;
  pendingPatientActions: number;
  daysInStage: number;
}

export type InquiryCategory = 'symptom' | 'appointment' | 'documents' | 'treatment' | 'billing' | 'other';

export interface InquiryMessage {
  id: string;
  from: 'patient' | 'clinic';
  authorId?: string; // professionalId si from=clinic
  text: string;
  at: ISODate;
}

/** Consulta estructurada: categoría + motivo + (opcional) intensidad, en vez de "Hola, quería preguntar..." */
export interface Inquiry {
  id: string;
  patientId: string;
  journeyId: string;
  stageKey: string;
  category: InquiryCategory;
  reason: string; // "Dolor o molestias", "Cambiar cita", ...
  severity?: number; // 0..10 para síntomas
  messages: InquiryMessage[];
  status: 'open' | 'answered' | 'closed';
  priority: 'low' | 'normal' | 'urgent'; // calculada
  createdAt: ISODate;
  updatedAt: ISODate;
  assignedTo?: string;
}

/** Registro del diario de seguimiento post-tratamiento */
export interface CheckIn {
  id: string;
  patientId: string;
  date: ISODate;
  pain: number; // 0..10
  wellbeing?: number; // 1..5 (opcional: la app del paciente ya no lo pide)
  symptoms: string[]; // ["Inflamación", "Sangrado leve"]
  note?: string;
  flagged: boolean; // calculado (dolor >= 7 o síntoma de alarma)
}

export interface AnalyticsOverview {
  kpis: {
    activePatients: number;
    openInquiries: number;
    urgentInquiries: number;
    avgResponseHours: number;
    callsAvoided30d: number; // consultas resueltas por portal que habrían sido llamadas
    adminHoursSaved30d: number;
    patientsWaitingOnClinic: number;
    satisfaction: number; // 0..5
  };
  inquiriesByStage: { stage: string; count: number }[];
  inquiriesByCategory: { category: InquiryCategory; count: number }[];
  stageDurations: { stage: string; typicalDays: number; actualDays: number }[];
  weeklyInquiries: { week: string; portal: number; phone: number }[];
  frictionPoints: { stage: string; journey: string; score: number; insight: string }[];
}

export interface AuthSession {
  token: string;
  role: 'patient' | 'clinic';
  userId: string; // patientId o professionalId
  displayName: string;
}

// ---- DTOs ----
export interface CreateInquiryDto {
  category: InquiryCategory;
  reason: string;
  severity?: number;
  text: string;
}
export interface ReplyDto {
  text: string;
  close?: boolean;
}
export interface CreateCheckInDto {
  pain: number;
  wellbeing?: number;
  symptoms: string[];
  note?: string;
}
export interface UpdateStatusDto {
  headline?: string;
  detail?: string;
  actor?: Actor;
  nextStep?: string;
  estimatedDate?: ISODate;
}
export interface CreatePatientDto {
  firstName: string;
  lastName: string;
  birthDate?: ISODate;
  phone: string;
  email: string;
  templateId: string;
  /** Opcional: si falta, la API asigna el profesional de la sesión */
  professionalId?: string;
}
export interface CreateInstructionDto {
  title: string;
  body: string;
  category: Instruction['category'];
  important?: boolean;
}

/** Consulta enriquecida para la bandeja de la clínica */
export interface InquiryWithContext extends Inquiry {
  patientName: string;
  patientAvatarColor: string;
  journeyTitle: string;
  stageTitle: string;
}

export interface ActivityEvent {
  id: string;
  at: ISODate;
  patientId: string;
  patientName: string;
  type: 'stage_advanced' | 'inquiry_created' | 'inquiry_answered' | 'checkin_flagged' | 'checkin' | 'action_done' | 'document_received' | 'status_updated';
  text: string;
}
export interface CreateActionDto {
  label: string;
  owner: Actor;
  dueDate?: ISODate;
}
export interface CreateAppointmentDto {
  date: ISODate;
  durationMin: number;
  title: string;
  professionalId: string;
  location: string;
  preparation?: string;
}
