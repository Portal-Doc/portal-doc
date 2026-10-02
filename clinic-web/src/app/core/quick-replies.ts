import { InquiryCategory } from './models';

export interface QuickReply {
  label: string;
  text: string;
  categories?: InquiryCategory[]; // si se omite, aplica a todas
}

/** Respuestas rápidas predefinidas para la bandeja de consultas. {nombre} se sustituye por el nombre del paciente. */
export const QUICK_REPLIES: QuickReply[] = [
  {
    label: 'Síntoma normal',
    text: 'Hola {nombre}, lo que describes es normal en esta fase del tratamiento. Sigue las indicaciones de cuidados y, si en 48 horas no mejora o aumenta, escríbenos de nuevo por aquí.',
    categories: ['symptom'],
  },
  {
    label: 'Venir a revisión',
    text: 'Hola {nombre}, preferimos verte para valorarlo. Te hemos reservado un hueco de revisión; lo verás en el apartado de citas de tu portal. Si no te viene bien, dínoslo por aquí.',
    categories: ['symptom', 'treatment'],
  },
  {
    label: 'Analgesia pautada',
    text: 'Hola {nombre}, puedes tomar la medicación que te indicamos (paracetamol 1 g cada 8 horas). Aplica frío local 10 minutos cada hora. Si el dolor supera 7/10 o aparece fiebre, llámanos.',
    categories: ['symptom'],
  },
  {
    label: 'Cita cambiada',
    text: 'Hola {nombre}, hemos cambiado tu cita. Ya tienes la nueva fecha en tu portal. ¡Gracias por avisarnos con tiempo!',
    categories: ['appointment'],
  },
  {
    label: 'Documento recibido',
    text: 'Hola {nombre}, hemos recibido tu documento correctamente. No tienes que hacer nada más por ahora.',
    categories: ['documents'],
  },
  {
    label: 'Financiación',
    text: 'Hola {nombre}, puedes fraccionar el pago sin intereses hasta en 12 meses. En la sección de documentos tienes el desglose del presupuesto. Si quieres, lo vemos juntos en tu próxima cita.',
    categories: ['billing'],
  },
  {
    label: 'Lo revisamos',
    text: 'Hola {nombre}, gracias por escribirnos. Lo estamos revisando con el equipo y te respondemos hoy mismo por aquí.',
  },
];
