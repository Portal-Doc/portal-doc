import type {
  Appointment,
  CheckIn,
  Clinic,
  Inquiry,
  InquiryCategory,
  Instruction,
  JourneyTemplate,
  Patient,
  PatientDocument,
  PatientJourney,
  PendingAction,
  Professional,
  ActivityEvent,
} from '../domain/models';
import { buildStages, computeProgress, inquiryPriority, instructionTitle, isFlagged } from '../domain/journey.logic';

export interface Database {
  version: number;
  seededAt: string;
  clinic: Clinic;
  professionals: (Professional & { email: string; password: string })[];
  templates: JourneyTemplate[];
  patients: (Patient & { loginCode: string })[];
  journeys: PatientJourney[];
  inquiries: Inquiry[];
  checkins: CheckIn[];
  activity: ActivityEvent[];
  /** Línea base histórica (consultas telefónicas) para comparar con el portal */
  phoneBaseline: { week: string; phone: number }[];
}

const DAY = 86_400_000;
const now = () => Date.now();
const daysAgo = (d: number, hour = 10, min = 0) => {
  const t = new Date(now() - d * DAY);
  t.setHours(hour, min, 0, 0);
  return t.toISOString();
};
const inDays = (d: number, hour = 10, min = 0) => daysAgo(-d, hour, min);

let seq = 0;
const id = (p: string) => `${p}-${(++seq).toString(36).padStart(4, '0')}`;

// ---------------------------------------------------------------- catálogo
const clinic: Clinic = {
  id: 'clinic-1',
  name: 'Clínica Mediterránea',
  city: 'Valencia',
  phone: '+34 961 234 567',
  logoInitials: 'CM',
};

const professionals: Database['professionals'] = [
  { id: 'pro-1', name: 'Dra. Elena López', role: 'Implantóloga', initials: 'EL', color: '#0F766E', email: 'elena.lopez@clinicamediterranea.es', password: 'demo' },
  { id: 'pro-2', name: 'Dr. Javier Martín', role: 'Traumatólogo', initials: 'JM', color: '#4F46E5', email: 'javier.martin@clinicamediterranea.es', password: 'demo' },
  { id: 'pro-3', name: 'Dra. Lucía Ferrer', role: 'Ortodoncista', initials: 'LF', color: '#DB2777', email: 'lucia.ferrer@clinicamediterranea.es', password: 'demo' },
  { id: 'pro-4', name: 'Carmen Ruiz', role: 'Coordinadora de pacientes', initials: 'CR', color: '#D97706', email: 'carmen.ruiz@clinicamediterranea.es', password: 'demo' },
];

const templates: JourneyTemplate[] = [
  {
    id: 'tpl-implant',
    name: 'Implante dental',
    specialty: 'Implantología',
    color: '#0F766E',
    icon: 'tooth',
    stages: [
      {
        key: 'consulta',
        title: 'Consulta inicial',
        description: 'Valoramos tu caso, revisamos tu historial y te explicamos las opciones.',
        typicalDays: 2,
        defaultHeadline: 'Te esperamos en tu primera consulta',
        defaultActor: 'patient',
        patientInstructions: ['Trae tu informe médico y la lista de medicación que tomas.'],
      },
      {
        key: 'pruebas',
        title: 'Pruebas',
        description: 'Realizamos un TAC 3D y fotografías intraorales para planificar con precisión.',
        typicalDays: 5,
        defaultHeadline: 'Estamos realizando tus pruebas diagnósticas',
        defaultActor: 'clinic',
        patientInstructions: ['No necesitas ir en ayunas para el TAC.', 'Retira pendientes, piercings y prótesis removibles antes de la prueba.'],
      },
      {
        key: 'diagnostico',
        title: 'Diagnóstico',
        description: 'El equipo médico analiza las pruebas y define el plan de tratamiento más adecuado para ti.',
        typicalDays: 4,
        defaultHeadline: 'El médico está revisando tus resultados',
        defaultActor: 'clinic',
        patientInstructions: ['Si tienes dolor, puedes tomar paracetamol 1 g cada 8 horas.'],
      },
      {
        key: 'presupuesto',
        title: 'Presupuesto',
        description: 'Te presentamos el plan, el presupuesto detallado y las opciones de financiación.',
        typicalDays: 7,
        defaultHeadline: 'Tu propuesta de tratamiento está lista',
        defaultActor: 'patient',
        patientInstructions: ['Revisa el presupuesto y consúltanos cualquier duda antes de aceptarlo.'],
      },
      {
        key: 'tratamiento',
        title: 'Tratamiento',
        description: 'Colocamos el implante en una intervención ambulatoria con anestesia local.',
        typicalDays: 3,
        defaultHeadline: 'Tu cirugía está programada',
        defaultActor: 'patient',
        patientInstructions: ['Come algo ligero antes de venir: no es necesario el ayuno.', 'Empieza el antibiótico pautado 24 h antes de la cirugía.'],
      },
      {
        key: 'seguimiento',
        title: 'Seguimiento',
        description: 'Controlamos la cicatrización y la osteointegración hasta colocar la corona definitiva.',
        typicalDays: 90,
        defaultHeadline: 'Estamos siguiendo tu recuperación',
        defaultActor: 'none',
        patientInstructions: ['Aplica frío local 10 min cada hora durante las primeras 48 h.', 'Es normal sentir inflamación las primeras 72 h.', 'Evita alimentos duros y calientes durante una semana.'],
      },
    ],
  },
  {
    id: 'tpl-knee',
    name: 'Artroscopia de rodilla',
    specialty: 'Traumatología',
    color: '#4F46E5',
    icon: 'bone',
    stages: [
      { key: 'consulta', title: 'Consulta', description: 'Exploración de la rodilla y valoración de síntomas.', typicalDays: 2, defaultHeadline: 'Te esperamos en tu consulta de traumatología', defaultActor: 'patient', patientInstructions: ['Ven con ropa cómoda que permita explorar la rodilla.'] },
      { key: 'resonancia', title: 'Resonancia', description: 'Resonancia magnética para ver el estado de meniscos y ligamentos.', typicalDays: 7, defaultHeadline: 'Tu resonancia está pendiente de cita', defaultActor: 'clinic', patientInstructions: ['Informa si llevas marcapasos o implantes metálicos.'] },
      { key: 'diagnostico', title: 'Diagnóstico', description: 'El traumatólogo revisa la resonancia y decide si es necesaria la cirugía.', typicalDays: 5, defaultHeadline: 'El traumatólogo está revisando tu resonancia', defaultActor: 'clinic', patientInstructions: [] },
      { key: 'preoperatorio', title: 'Preoperatorio', description: 'Analítica, electrocardiograma y valoración de anestesia.', typicalDays: 10, defaultHeadline: 'Tienes pendientes las pruebas preoperatorias', defaultActor: 'patient', patientInstructions: ['Para la analítica, acude en ayunas de 8 horas.'] },
      { key: 'cirugia', title: 'Cirugía', description: 'Artroscopia ambulatoria: normalmente vuelves a casa el mismo día.', typicalDays: 2, defaultHeadline: 'Tu cirugía está programada', defaultActor: 'patient', patientInstructions: ['Ayuno de 8 horas antes de la cirugía.', 'Ven acompañado: no podrás conducir de vuelta.'] },
      { key: 'rehabilitacion', title: 'Rehabilitación', description: 'Sesiones de fisioterapia para recuperar movilidad y fuerza.', typicalDays: 42, defaultHeadline: 'Estás en fase de rehabilitación', defaultActor: 'patient', patientInstructions: ['Haz los ejercicios pautados dos veces al día.', 'Aplica hielo 15 minutos tras cada sesión.'] },
      { key: 'alta', title: 'Alta', description: 'Revisión final y alta médica.', typicalDays: 7, defaultHeadline: 'Preparando tu alta médica', defaultActor: 'none', patientInstructions: [] },
    ],
  },
  {
    id: 'tpl-ortho',
    name: 'Ortodoncia invisible',
    specialty: 'Ortodoncia',
    color: '#DB2777',
    icon: 'smile',
    stages: [
      { key: 'estudio', title: 'Estudio', description: 'Fotografías, radiografías y valoración de tu sonrisa.', typicalDays: 3, defaultHeadline: 'Estamos preparando tu estudio de ortodoncia', defaultActor: 'clinic', patientInstructions: [] },
      { key: 'escaneo', title: 'Escaneo 3D', description: 'Escaneamos tu boca para diseñar los alineadores a medida.', typicalDays: 3, defaultHeadline: 'Tu escaneo 3D está pendiente', defaultActor: 'patient', patientInstructions: ['Cepíllate los dientes antes de venir al escaneo.'] },
      { key: 'plan', title: 'Plan de tratamiento', description: 'Diseñamos la simulación de tu sonrisa final paso a paso.', typicalDays: 10, defaultHeadline: 'Estamos diseñando tu plan de tratamiento', defaultActor: 'clinic', patientInstructions: [] },
      { key: 'presupuesto', title: 'Presupuesto', description: 'Te presentamos la simulación, la duración y el presupuesto.', typicalDays: 7, defaultHeadline: 'Tu simulación y presupuesto están listos', defaultActor: 'patient', patientInstructions: [] },
      { key: 'alineadores', title: 'Alineadores', description: 'Llevas tus alineadores 22 h al día y los cambias según el plan.', typicalDays: 240, defaultHeadline: 'Estás en tratamiento con alineadores', defaultActor: 'patient', patientInstructions: ['Lleva los alineadores al menos 22 horas al día.', 'Quítatelos para comer y beber cualquier cosa que no sea agua.'] },
      { key: 'retencion', title: 'Retención', description: 'Retenedores para mantener el resultado.', typicalDays: 60, defaultHeadline: 'Fase de retención', defaultActor: 'none', patientInstructions: ['Usa el retenedor todas las noches.'] },
    ],
  },
];

// ---------------------------------------------------------------- pacientes
interface PatientSeed {
  first: string;
  last: string;
  tpl: string;
  stage: number;
  daysInStage: number;
  pro: string;
  color: string;
  attention?: 'none' | 'low' | 'high';
  actorOverride?: 'clinic' | 'patient' | 'none';
}

const seeds: PatientSeed[] = [
  { first: 'María', last: 'García Sánchez', tpl: 'tpl-implant', stage: 2, daysInStage: 3, pro: 'pro-1', color: '#0F766E' },
  { first: 'Antonio', last: 'Navarro Gil', tpl: 'tpl-knee', stage: 5, daysInStage: 4, pro: 'pro-2', color: '#4F46E5', attention: 'high' },
  { first: 'Laura', last: 'Martínez Ortega', tpl: 'tpl-ortho', stage: 4, daysInStage: 60, pro: 'pro-3', color: '#DB2777' },
  { first: 'José Luis', last: 'Pérez Romero', tpl: 'tpl-implant', stage: 3, daysInStage: 12, pro: 'pro-1', color: '#0891B2', attention: 'low' },
  { first: 'Carmen', last: 'Fernández Vidal', tpl: 'tpl-implant', stage: 5, daysInStage: 2, pro: 'pro-1', color: '#7C3AED', attention: 'high' },
  { first: 'David', last: 'Moreno Castillo', tpl: 'tpl-knee', stage: 1, daysInStage: 9, pro: 'pro-2', color: '#EA580C', attention: 'low' },
  { first: 'Lucía', last: 'Jiménez Marín', tpl: 'tpl-ortho', stage: 2, daysInStage: 4, pro: 'pro-3', color: '#059669' },
  { first: 'Javier', last: 'Ruiz Herrera', tpl: 'tpl-implant', stage: 1, daysInStage: 2, pro: 'pro-1', color: '#2563EB' },
  { first: 'Elena', last: 'Serrano Blasco', tpl: 'tpl-knee', stage: 3, daysInStage: 6, pro: 'pro-2', color: '#BE185D' },
  { first: 'Pablo', last: 'Alonso Ibáñez', tpl: 'tpl-ortho', stage: 3, daysInStage: 9, pro: 'pro-3', color: '#0D9488', attention: 'low' },
  { first: 'Isabel', last: 'Domínguez Rey', tpl: 'tpl-implant', stage: 4, daysInStage: 1, pro: 'pro-1', color: '#9333EA' },
  { first: 'Sergio', last: 'Vázquez Prieto', tpl: 'tpl-knee', stage: 2, daysInStage: 8, pro: 'pro-2', color: '#CA8A04', attention: 'low' },
  { first: 'Marta', last: 'Ramos Cano', tpl: 'tpl-ortho', stage: 1, daysInStage: 1, pro: 'pro-3', color: '#E11D48' },
  { first: 'Raúl', last: 'Gómez Lozano', tpl: 'tpl-implant', stage: 0, daysInStage: 1, pro: 'pro-1', color: '#0284C7' },
  { first: 'Nuria', last: 'Castro Molina', tpl: 'tpl-knee', stage: 6, daysInStage: 3, pro: 'pro-2', color: '#16A34A' },
  { first: 'Andrés', last: 'Iglesias Peña', tpl: 'tpl-ortho', stage: 5, daysInStage: 20, pro: 'pro-3', color: '#475569' },
];

const slug = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z]+/g, '.')
    .replace(/^\.|\.$/g, '');

/** Mensajes de estado personalizados para algunos pacientes concretos */
const statusOverrides: Record<string, Partial<PatientJourney['status']>> = {
  'María': {
    headline: 'El médico está revisando tus resultados',
    detail: 'La Dra. López está analizando tu TAC 3D junto al equipo para definir el plan de tratamiento más adecuado.',
    actor: 'clinic',
    nextStep: 'Recibirás una propuesta de tratamiento con el presupuesto detallado.',
  },
  'Antonio': {
    headline: 'Estás en fase de rehabilitación',
    detail: 'Llevas 4 días de rehabilitación. Hemos visto que has registrado dolor alto: el Dr. Martín revisará tu evolución hoy.',
    actor: 'clinic',
    nextStep: 'Sesión de fisioterapia y revisión de la herida.',
  },
  'Carmen': {
    headline: 'Estamos siguiendo tu recuperación',
    detail: 'Tu implante se colocó hace 2 días. Durante esta semana revisaremos la cicatrización.',
    actor: 'none',
    nextStep: 'Revisión de puntos en 7 días.',
  },
  'José Luis': {
    headline: 'Tu propuesta de tratamiento está lista',
    detail: 'Tienes disponible el presupuesto en Documentos. Cuando lo revises, confírmanos si quieres continuar.',
    actor: 'patient',
    nextStep: 'Aceptar el presupuesto para programar la cirugía.',
  },
};

function buildPatientsAndJourneys() {
  const patients: Database['patients'] = [];
  const journeys: PatientJourney[] = [];

  for (const s of seeds) {
    const tpl = templates.find((t) => t.id === s.tpl)!;
    const pid = `pat-${slug(s.first)}`;
    const jid = `jr-${slug(s.first)}`;

    // fechas de etapas hacia atrás desde hoy
    const stageStarts: number[] = [];
    let cursor = s.daysInStage;
    stageStarts[s.stage] = cursor;
    for (let i = s.stage - 1; i >= 0; i--) {
      const slow = ['presupuesto', 'resonancia', 'plan'].includes(tpl.stages[i].key) ? 1.6 : 1; // cuellos de botella reales
      cursor += Math.max(1, Math.round(tpl.stages[i].typicalDays * slow * (0.8 + ((i * 7 + s.first.length) % 5) / 10)));
      stageStarts[i] = cursor;
    }
    const stages = buildStages(tpl.stages, s.stage).map((st, i) => ({
      ...st,
      startedAt: i <= s.stage ? daysAgo(stageStarts[i], 9 + (i % 3)) : undefined,
      completedAt: i < s.stage ? daysAgo(stageStarts[i + 1], 9 + ((i + 1) % 3)) : undefined,
    }));
    const current = tpl.stages[s.stage];
    const next = tpl.stages[s.stage + 1];

    const instructions: Instruction[] = [];
    tpl.stages.slice(0, s.stage + 1).forEach((st, i) => {
      st.patientInstructions.forEach((text, k) => {
                instructions.push({
          id: id('ins'),
          title: instructionTitle(text),
          body: text,
          category: st.key === 'seguimiento' || st.key === 'rehabilitacion' ? 'aftercare' : st.key === 'tratamiento' || st.key === 'cirugia' ? 'preparation' : k === 0 && /paracetamol|antibi/i.test(text) ? 'medication' : 'general',
          stageKey: st.key,
          important: i === s.stage,
          createdAt: daysAgo(stageStarts[i], 11),
          readAt: i < s.stage ? daysAgo(stageStarts[i] - 0.2, 18) : undefined,
        });
      });
    });

    const actions: PendingAction[] = [];
    const documents: PatientDocument[] = [
      { id: id('doc'), name: 'Cuestionario de salud', kind: 'other', status: 'received', required: true, updatedAt: daysAgo(stageStarts[0], 12) },
    ];
    const appointments: Appointment[] = [];

    if (tpl.id === 'tpl-implant') {
      if (s.stage >= 1) documents.push({ id: id('doc'), name: 'Informe TAC 3D', kind: 'test', status: s.stage >= 2 ? 'available' : 'pending', required: false, updatedAt: daysAgo(stageStarts[Math.min(2, s.stage)], 13) });
      if (s.stage >= 3) documents.push({ id: id('doc'), name: 'Presupuesto y plan de tratamiento', kind: 'budget', status: 'available', required: false, updatedAt: daysAgo(stageStarts[3], 12) });
      if (s.stage >= 3) documents.push({ id: id('doc'), name: 'Consentimiento informado de cirugía', kind: 'consent', status: s.stage >= 4 ? 'received' : 'pending', required: true, updatedAt: daysAgo(stageStarts[3], 12) });
      if (s.stage === 3) {
        actions.push({ id: id('act'), label: 'Revisar y aceptar el presupuesto', owner: 'patient', done: false, dueDate: inDays(4) });
        actions.push({ id: id('act'), label: 'Firmar el consentimiento informado', owner: 'patient', done: false, dueDate: inDays(4) });
      }
      if (s.stage === 4) actions.push({ id: id('act'), label: 'Empezar antibiótico 24 h antes', owner: 'patient', done: false, dueDate: inDays(1) });
    }
    if (tpl.id === 'tpl-knee') {
      if (s.stage >= 2) documents.push({ id: id('doc'), name: 'Informe de resonancia magnética', kind: 'test', status: 'available', required: false, updatedAt: daysAgo(stageStarts[2], 12) });
      if (s.stage === 3) {
        actions.push({ id: id('act'), label: 'Hacerte la analítica preoperatoria', owner: 'patient', done: true });
        actions.push({ id: id('act'), label: 'Pedir cita con anestesia', owner: 'patient', done: false, dueDate: inDays(3) });
      }
      if (s.stage === 5) actions.push({ id: id('act'), label: 'Ejercicios de movilidad (mañana y tarde)', owner: 'patient', done: false });
    }
    if (tpl.id === 'tpl-ortho' && s.stage >= 3) {
      documents.push({ id: id('doc'), name: 'Simulación 3D de tu sonrisa', kind: 'report', status: 'available', required: false, updatedAt: daysAgo(stageStarts[3], 12) });
      if (s.stage === 3) actions.push({ id: id('act'), label: 'Ver la simulación y confirmar el plan', owner: 'patient', done: false, dueDate: inDays(5) });
    }

    // tareas que realiza la clínica en la etapa actual
    const clinicTask: Record<string, string> = {
      pruebas: 'Realizar TAC 3D y fotografías',
      diagnostico: 'Revisión del TAC por el equipo médico',
      resonancia: 'Gestionar cita de resonancia con el centro de imagen',
      plan: 'Diseñar la simulación de tratamiento',
      estudio: 'Preparar estudio fotográfico y radiográfico',
      seguimiento: 'Control de cicatrización',
      rehabilitacion: 'Seguimiento de la evolución con fisioterapia',
    };
    if (clinicTask[current.key]) actions.push({ id: id('act'), label: clinicTask[current.key], owner: 'clinic', done: false });

    // María: lo exacto del pitch
    if (s.first === 'María') {
      actions.push({ id: id('act'), label: 'Completar el cuestionario de salud', owner: 'patient', done: true });
      actions.push({ id: id('act'), label: 'Hacerte el TAC 3D', owner: 'patient', done: true });
      appointments.push({ id: id('apt'), date: inDays(16, 10, 30), durationMin: 30, title: 'Presentación del plan de tratamiento', professionalId: 'pro-1', location: 'Consulta 2 · Planta 1', preparation: 'Si quieres, ven acompañado para decidir juntos.' });
    }

    // próxima cita genérica
    if (s.first !== 'María' && s.stage < tpl.stages.length - 1) {
      const d = 1 + ((s.first.length * 3 + s.stage) % 12);
      const titles: Record<string, string> = {
        consulta: 'Primera consulta',
        pruebas: 'TAC 3D',
        diagnostico: 'Resultados y diagnóstico',
        presupuesto: 'Revisión de presupuesto',
        tratamiento: 'Cirugía de implante',
        seguimiento: 'Revisión post-operatoria',
        resonancia: 'Resonancia magnética',
        preoperatorio: 'Valoración de anestesia',
        cirugia: 'Artroscopia',
        rehabilitacion: 'Sesión de fisioterapia',
        estudio: 'Estudio de ortodoncia',
        escaneo: 'Escaneo 3D',
        plan: 'Presentación de la simulación',
        alineadores: 'Revisión de alineadores',
      };
      appointments.push({
        id: id('apt'),
        date: inDays(d, 9 + ((s.first.length + s.stage) % 9), [0, 15, 30, 45][s.stage % 4]),
        durationMin: 30,
        title: titles[current.key] ?? 'Revisión',
        professionalId: s.pro,
        location: `Gabinete ${1 + (s.first.length % 4)}`,
      });
    }
    // citas pasadas
    appointments.push({ id: id('apt'), date: daysAgo(stageStarts[0], 10), durationMin: 45, title: tpl.stages[0].title, professionalId: s.pro, location: 'Consulta 2 · Planta 1' });

    const override = statusOverrides[s.first] ?? {};
    const journey: PatientJourney = {
      id: jid,
      patientId: pid,
      templateId: tpl.id,
      title: tpl.name,
      specialty: tpl.specialty,
      color: tpl.color,
      professionalId: s.pro,
      startedAt: daysAgo(stageStarts[0], 9),
      stages,
      currentStageIndex: s.stage,
      status: {
        headline: current.defaultHeadline,
        detail: current.description,
        actor: s.actorOverride ?? current.defaultActor,
        nextStep: next ? `Siguiente etapa: ${next.title.toLowerCase()}.` : 'Último paso de tu tratamiento.',
        estimatedDate: next ? inDays(Math.max(1, current.typicalDays - s.daysInStage)) : undefined,
        updatedAt: daysAgo(Math.min(s.daysInStage, 2), 16, 20),
        updatedBy: s.pro,
        ...override,
      },
      actions,
      instructions,
      documents,
      appointments: appointments.sort((a, b) => a.date.localeCompare(b.date)),
      progress: 0,
    };
    journey.progress = computeProgress(journey);
    journeys.push(journey);

    patients.push({
      id: pid,
      firstName: s.first,
      lastName: s.last,
      birthDate: new Date(1960 + ((s.first.length * 7 + s.last.length * 3) % 40), (s.last.length * 5) % 12, 1 + (s.first.length * 3) % 27).toISOString().slice(0, 10),
      phone: (() => {
        const n = (10_000_000 + (s.first.length * 7_654_321 + s.last.length * 1_234_567 + s.color.charCodeAt(2) * 98_765) % 89_999_999).toString().slice(0, 8);
        return `+34 6${n.slice(0, 2)} ${n.slice(2, 5)} ${n.slice(5, 8)}`;
      })(),
      email: s.first === 'María' ? 'maria.garcia@email.com' : `${slug(s.first)}.${slug(s.last.split(' ')[0])}@email.com`,
      avatarColor: s.color,
      journeyId: jid,
      lastActivityAt: daysAgo(Math.min(s.daysInStage, (s.first.length % 3) + 0.2), 8 + (s.first.length % 10), 12),
      attention: s.attention ?? 'none',
      loginCode: '123456',
    });
  }
  return { patients, journeys };
}

// ---------------------------------------------------------------- consultas
const reasonsByCategory: Record<InquiryCategory, string[]> = {
  symptom: ['Dolor o molestias', 'Inflamación', 'Sangrado', 'Fiebre'],
  appointment: ['Cambiar cita', '¿Cuándo es mi próxima cita?', 'Confirmar cita'],
  documents: ['No encuentro un documento', 'Necesito un justificante', 'Enviar documentación'],
  treatment: ['¿Cuánto tarda esta fase?', '¿Es normal lo que siento?', 'Duda sobre las instrucciones'],
  billing: ['Financiación', 'Duda sobre el presupuesto', 'Factura'],
  other: ['Otra consulta'],
};

const historicalTexts: Record<InquiryCategory, [string, string][]> = {
  symptom: [
    ['Me duele un poco la zona, ¿es normal?', 'Es normal durante los primeros días. Sigue con la medicación pautada y aplica frío. Si aumenta, avísanos.'],
    ['Tengo algo de inflamación desde ayer.', 'La inflamación es esperable hasta 72 h. Si a partir del tercer día aumenta, te vemos en consulta.'],
  ],
  appointment: [
    ['¿Podría cambiar la cita al jueves por la tarde?', 'Hecho, te hemos movido al jueves a las 17:30. Lo verás actualizado en la app.'],
    ['¿Cuándo me toca la siguiente revisión?', 'Tu próxima revisión ya aparece en Inicio. Te enviaremos un recordatorio el día anterior.'],
  ],
  documents: [
    ['Necesito un justificante para el trabajo.', 'Te lo hemos dejado disponible en Documentos.'],
    ['No encuentro el informe de la prueba.', 'Ya está disponible en Documentos → Informes.'],
  ],
  treatment: [
    ['¿Cuánto tarda en estar el diagnóstico?', 'Normalmente entre 3 y 5 días laborables. Te avisaremos en cuanto esté listo.'],
    ['¿Tengo que hacer algo mientras tanto?', 'Ahora mismo no necesitas hacer nada. Te avisaremos en el siguiente paso.'],
  ],
  billing: [
    ['¿Se puede pagar a plazos?', 'Sí, ofrecemos financiación hasta 24 meses sin intereses. Tienes el detalle en el presupuesto.'],
    ['¿El presupuesto incluye la corona?', 'Sí, incluye implante, pilar y corona definitiva.'],
  ],
  other: [['¿Hay parking cerca de la clínica?', 'Sí, hay un parking público a 50 m en la calle Colón.']],
};

function buildInquiries(patients: Database['patients'], journeys: PatientJourney[]) {
  const list: Inquiry[] = [];
  const pj = (first: string) => {
    const p = patients.find((x) => x.firstName === first)!;
    return { p, j: journeys.find((x) => x.patientId === p.id)! };
  };
  const add = (
    first: string,
    category: InquiryCategory,
    reason: string,
    msgs: { from: 'patient' | 'clinic'; text: string; hoursAgo: number; authorId?: string }[],
    status: Inquiry['status'],
    severity?: number,
    stageKey?: string,
  ) => {
    const { p, j } = pj(first);
    const created = new Date(now() - msgs[0].hoursAgo * 3_600_000).toISOString();
    const updated = new Date(now() - msgs[msgs.length - 1].hoursAgo * 3_600_000).toISOString();
    const inq: Inquiry = {
      id: id('inq'),
      patientId: p.id,
      journeyId: j.id,
      stageKey: stageKey ?? j.stages[j.currentStageIndex].key,
      category,
      reason,
      severity,
      messages: msgs.map((m) => ({ id: id('msg'), from: m.from, authorId: m.authorId, text: m.text, at: new Date(now() - m.hoursAgo * 3_600_000).toISOString() })),
      status,
      priority: 'normal',
      createdAt: created,
      updatedAt: updated,
      assignedTo: msgs.find((m) => m.authorId)?.authorId,
    };
    inq.priority = inquiryPriority(inq);
    list.push(inq);
  };

  // --- abiertas, con contexto realista
  add('Antonio', 'symptom', 'Dolor o molestias', [{ from: 'patient', text: 'Desde esta mañana me duele bastante la rodilla al doblarla, más que los días anteriores. ¿Es normal?', hoursAgo: 2 }], 'open', 8);
  add('Carmen', 'symptom', 'Sangrado', [{ from: 'patient', text: 'Tengo un poco de sangrado en la zona del implante cuando me cepillo. ¿Tengo que preocuparme?', hoursAgo: 5 }], 'open', 6);
  add('José Luis', 'billing', 'Financiación', [{ from: 'patient', text: 'He visto el presupuesto. ¿Se podría financiar en 12 meses?', hoursAgo: 20 }], 'open');
  add('David', 'treatment', '¿Cuánto tarda esta fase?', [{ from: 'patient', text: 'Llevo más de una semana esperando la cita de la resonancia. ¿Sabéis algo?', hoursAgo: 26 }], 'open');
  add('Sergio', 'treatment', '¿Cuánto tarda esta fase?', [{ from: 'patient', text: '¿Hay ya resultados de la resonancia?', hoursAgo: 30 }], 'open');
  add('Pablo', 'billing', 'Duda sobre el presupuesto', [{ from: 'patient', text: '¿El presupuesto incluye los retenedores del final?', hoursAgo: 9 }], 'open');
  add('Isabel', 'appointment', 'Cambiar cita', [{ from: 'patient', text: 'Me ha surgido un viaje de trabajo, ¿podríamos mover la cirugía a la semana siguiente?', hoursAgo: 3 }], 'open');
  add('Elena', 'documents', 'Enviar documentación', [{ from: 'patient', text: 'Ya tengo los resultados de la analítica, ¿cómo os los hago llegar?', hoursAgo: 14 }], 'open');

  // --- respondidas recientes
  add(
    'María',
    'treatment',
    '¿Cuánto tarda esta fase?',
    [
      { from: 'patient', text: 'Hola, ¿cuánto suele tardar el diagnóstico después del TAC?', hoursAgo: 46 },
      { from: 'clinic', authorId: 'pro-4', text: 'Hola María. Normalmente entre 3 y 5 días laborables. La Dra. López ya está revisando tu TAC y te avisaremos por aquí en cuanto tengamos la propuesta. 😊', hoursAgo: 44 },
    ],
    'answered',
  );
  add(
    'María',
    'symptom',
    'Dolor o molestias',
    [
      { from: 'patient', text: 'Sigo con algo de dolor en la muela, ¿puedo tomar algo?', hoursAgo: 120 },
      { from: 'clinic', authorId: 'pro-1', text: 'Puedes tomar paracetamol 1 g cada 8 horas. Te he dejado la indicación en Instrucciones. Si el dolor va a más, escríbenos.', hoursAgo: 118 },
      { from: 'patient', text: '¡Muchas gracias!', hoursAgo: 117 },
    ],
    'closed',
    4,
    'pruebas',
  );
  add('Laura', 'appointment', '¿Cuándo es mi próxima cita?', [
    { from: 'patient', text: '¿Cuándo tengo que ir a por el siguiente juego de alineadores?', hoursAgo: 50 },
    { from: 'clinic', authorId: 'pro-3', text: 'Tu próxima revisión ya aparece en Inicio. Lleva puestos los alineadores actuales hasta entonces.', hoursAgo: 47 },
  ], 'answered');
  add('Nuria', 'documents', 'Necesito un justificante', [
    { from: 'patient', text: 'Necesito el informe de alta para la mutua.', hoursAgo: 70 },
    { from: 'clinic', authorId: 'pro-4', text: 'Lo tendrás disponible en Documentos en cuanto el Dr. Martín firme el alta.', hoursAgo: 65 },
  ], 'answered');

  // --- histórico cerrado (12 semanas) para analytics
  const cats: InquiryCategory[] = ['treatment', 'treatment', 'appointment', 'appointment', 'symptom', 'symptom', 'billing', 'documents', 'documents', 'other', 'treatment', 'billing'];
  for (let k = 0; k < 74; k++) {
    const p = patients[(k * 5) % patients.length];
    const j = journeys.find((x) => x.patientId === p.id)!;
    const cat = cats[k % cats.length];
    const pair = historicalTexts[cat][k % historicalTexts[cat].length];
    const doneStages = j.stages.slice(0, j.currentStageIndex + 1);
    // sesgo deliberado: más consultas en "diagnóstico"/"presupuesto"/"resonancia" → puntos de fricción
    const biased = doneStages.filter((s) => ['diagnostico', 'presupuesto', 'resonancia', 'plan'].includes(s.key));
    const stage = (k % 3 !== 0 && biased.length ? biased : doneStages)[k % (k % 3 !== 0 && biased.length ? biased.length : doneStages.length)];
    const u = ((k * 37) % 80) / 80; // más volumen reciente: adopción creciente del portal
    const h = Math.round(24 * (7 + 77 * Math.pow(u, 1.3))) + (k % 9);
    const ageH = (now() - Date.parse(j.startedAt)) / 3_600_000;
    const hh = Math.min(h, Math.max(12, ageH - 10 - (k % 7) * 4));
    const responseH = 0.5 + ((k * 13) % 9) / 2;
    add(
      p.firstName,
      cat,
      reasonsByCategory[cat][k % reasonsByCategory[cat].length],
      [
        { from: 'patient', text: pair[0], hoursAgo: hh },
        { from: 'clinic', authorId: k % 3 === 0 ? 'pro-4' : j.professionalId, text: pair[1], hoursAgo: hh - responseH },
      ],
      'closed',
      cat === 'symptom' ? 2 + (k % 5) : undefined,
      stage.key,
    );
  }
  return list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

// ---------------------------------------------------------------- check-ins
function buildCheckins(patients: Database['patients']) {
  const out: CheckIn[] = [];
  const series: Record<string, { pain: number; well: number; sym: string[]; note?: string }[]> = {
    María: [
      { pain: 6, well: 2, sym: ['Dolor al masticar'], note: 'Me molesta sobre todo por la noche.' },
      { pain: 5, well: 3, sym: ['Dolor al masticar'] },
      { pain: 5, well: 3, sym: ['Sensibilidad al frío'] },
      { pain: 4, well: 3, sym: ['Sensibilidad al frío'] },
      { pain: 4, well: 3, sym: [] },
      { pain: 3, well: 4, sym: [], note: 'Con el paracetamol mucho mejor.' },
      { pain: 3, well: 4, sym: [] },
      { pain: 2, well: 4, sym: [] },
    ],
    Antonio: [
      { pain: 7, well: 2, sym: ['Inflamación'], note: 'Primer día en casa.' },
      { pain: 6, well: 2, sym: ['Inflamación'] },
      { pain: 5, well: 3, sym: ['Inflamación', 'Rigidez'] },
      { pain: 8, well: 2, sym: ['Inflamación', 'Calor en la zona'], note: 'Hoy me duele más al doblar la rodilla.' },
    ],
    Carmen: [
      { pain: 6, well: 3, sym: ['Inflamación'], note: 'Día de la cirugía, todo bien.' },
      { pain: 5, well: 3, sym: ['Inflamación', 'Sangrado leve'] },
    ],
    Laura: [
      { pain: 2, well: 4, sym: ['Presión en los dientes'], note: 'Nuevo juego de alineadores.' },
      { pain: 1, well: 5, sym: [] },
      { pain: 1, well: 5, sym: [] },
    ],
    Nuria: [
      { pain: 3, well: 4, sym: ['Rigidez'] },
      { pain: 2, well: 4, sym: [] },
      { pain: 1, well: 5, sym: [], note: 'Ya subo escaleras sin problema.' },
    ],
  };
  for (const [first, rows] of Object.entries(series)) {
    const p = patients.find((x) => x.firstName === first)!;
    rows.forEach((r, i) => {
      const c: CheckIn = {
        id: id('chk'),
        patientId: p.id,
        date: new Date(Math.min(Date.parse(daysAgo(rows.length - 1 - i, 20, 15 + i)), now() - (rows.length - i) * 1_800_000)).toISOString(),
        pain: r.pain,
        wellbeing: r.well,
        symptoms: r.sym,
        note: r.note,
        flagged: false,
      };
      c.flagged = isFlagged(c);
      out.push(c);
    });
  }
  return out;
}

// ---------------------------------------------------------------- actividad
function buildActivity(patients: Database['patients'], journeys: PatientJourney[], inquiries: Inquiry[], checkins: CheckIn[]) {
  const name = (pid: string) => {
    const p = patients.find((x) => x.id === pid)!;
    return `${p.firstName} ${p.lastName.split(' ')[0]}`;
  };
  const ev: ActivityEvent[] = [];
  for (const i of inquiries.filter((x) => x.status !== 'closed')) {
    ev.push({ id: id('ev'), at: i.createdAt, patientId: i.patientId, patientName: name(i.patientId), type: 'inquiry_created', text: `Nueva consulta: ${i.reason}` });
    if (i.status === 'answered') ev.push({ id: id('ev'), at: i.updatedAt, patientId: i.patientId, patientName: name(i.patientId), type: 'inquiry_answered', text: `Consulta respondida: ${i.reason}` });
  }
  for (const c of checkins.filter((x) => x.flagged)) ev.push({ id: id('ev'), at: c.date, patientId: c.patientId, patientName: name(c.patientId), type: 'checkin_flagged', text: `Registró dolor ${c.pain}/10 en su diario` });
  for (const j of journeys) {
    const st = j.stages[j.currentStageIndex];
    if (st.startedAt && now() - Date.parse(st.startedAt) < 6 * DAY) ev.push({ id: id('ev'), at: st.startedAt, patientId: j.patientId, patientName: name(j.patientId), type: 'stage_advanced', text: `Avanzó a la etapa «${st.title}»` });
  }
  return ev.sort((a, b) => b.at.localeCompare(a.at));
}

function buildPhoneBaseline() {
  // llamadas a recepción por semana: desciende a medida que se adopta el portal
  const rows: { week: string; phone: number }[] = [];
  for (let w = 11; w >= 0; w--) {
    const d = new Date(now() - w * 7 * DAY);
    rows.push({ week: d.toISOString().slice(0, 10), phone: Math.round(58 - (11 - w) * 3.4 + ((w * 7) % 5)) });
  }
  return rows;
}

export function createSeed(): Database {
  seq = 0;
  const { patients, journeys } = buildPatientsAndJourneys();
  const inquiries = buildInquiries(patients, journeys);
  const checkins = buildCheckins(patients);
  const activity = buildActivity(patients, journeys, inquiries, checkins);
  return {
    version: 1,
    seededAt: new Date().toISOString(),
    clinic,
    professionals,
    templates,
    patients,
    journeys,
    inquiries,
    checkins,
    activity,
    phoneBaseline: buildPhoneBaseline(),
  };
}
