import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { DbService } from '../store/db.service';
import type {
  ActivityEvent,
  Actor,
  CheckIn,
  CreateActionDto,
  CreateAppointmentDto,
  CreateCheckInDto,
  CreateInstructionDto,
  CreatePatientDto,
  Patient,
  PatientJourney,
  PatientSummary,
  UpdateStatusDto,
} from './models';
import { buildStages, computeProgress, daysBetween, instructionTitle, isFlagged } from './journey.logic';

const newId = (p: string) => `${p}-${randomUUID().slice(0, 8)}`;
const AVATAR_COLORS = ['#0F766E', '#4F46E5', '#DB2777', '#0891B2', '#7C3AED', '#EA580C', '#059669', '#2563EB'];

export interface PatientFilter {
  q?: string;
  actor?: Actor;
  attention?: Patient['attention'];
  templateId?: string;
}

@Injectable()
export class PatientsService {
  constructor(private readonly db: DbService) {}

  private get d() {
    return this.db.data;
  }

  // ------------------------------------------------------------ lectura
  patient(id: string): Patient {
    const p = this.d.patients.find((x) => x.id === id);
    if (!p) throw new NotFoundException('Paciente no encontrado');
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { loginCode, ...pub } = p;
    return { ...pub, attention: this.attentionOf(p.id) };
  }

  journey(id: string): PatientJourney {
    const j = this.d.journeys.find((x) => x.id === id);
    if (!j) throw new NotFoundException('Tratamiento no encontrado');
    j.progress = computeProgress(j);
    return j;
  }

  journeyOfPatient(patientId: string): PatientJourney {
    const p = this.patient(patientId);
    return this.journey(p.journeyId);
  }

  summaries(f: PatientFilter = {}): PatientSummary[] {
    const q = f.q?.trim().toLowerCase();
    return this.d.patients
      .map((p) => this.summary(p.id))
      .filter((s) => !q || `${s.firstName} ${s.lastName} ${s.email} ${s.phone}`.toLowerCase().includes(q))
      .filter((s) => !f.actor || s.actor === f.actor)
      .filter((s) => !f.attention || s.attention === f.attention)
      .filter((s) => !f.templateId || this.journey(s.journeyId).templateId === f.templateId)
      .sort((a, b) => rankAttention(b.attention) - rankAttention(a.attention) || b.lastActivityAt.localeCompare(a.lastActivityAt));
  }

  summary(patientId: string): PatientSummary {
    const p = this.patient(patientId);
    const j = this.journey(p.journeyId);
    const cur = j.stages[j.currentStageIndex];
    const nowIso = new Date().toISOString();
    return {
      ...p,
      journeyTitle: j.title,
      journeyColor: j.color,
      currentStage: cur.title,
      currentStageIndex: j.currentStageIndex,
      totalStages: j.stages.length,
      progress: j.progress,
      actor: j.status.actor,
      nextAppointment: j.appointments.find((a) => a.date >= nowIso),
      openInquiries: this.d.inquiries.filter((i) => i.patientId === p.id && i.status === 'open').length,
      pendingPatientActions: j.actions.filter((a) => a.owner === 'patient' && !a.done).length,
      daysInStage: daysBetween(cur.startedAt),
    };
  }

  /** high: síntoma/consulta urgente sin atender; low: consulta abierta o etapa estancada */
  attentionOf(patientId: string): Patient['attention'] {
    const open = this.d.inquiries.filter((i) => i.patientId === patientId && i.status === 'open');
    const recentFlag = this.d.checkins.some((c) => c.patientId === patientId && c.flagged && daysBetween(c.date) <= 2);
    if (recentFlag || open.some((i) => i.priority === 'urgent')) return 'high';
    const p = this.d.patients.find((x) => x.id === patientId)!;
    const j = this.d.journeys.find((x) => x.id === p.journeyId)!;
    const cur = j.stages[j.currentStageIndex];
    const stalled = daysBetween(cur.startedAt) > cur.typicalDays * 1.5 && cur.typicalDays < 60;
    return open.length || stalled ? 'low' : 'none';
  }

  // ------------------------------------------------------------ alta
  /** Alta de paciente. Si no se indica profesional, queda asignado al de la sesión (`currentUserId`). */
  create(dto: CreatePatientDto, currentUserId?: string): PatientSummary {
    const tpl = this.d.templates.find((t) => t.id === dto.templateId);
    if (!tpl) throw new BadRequestException('Plantilla de tratamiento no válida');
    const professionalId = dto.professionalId || currentUserId;
    if (!professionalId || !this.d.professionals.some((p) => p.id === professionalId)) throw new BadRequestException('Profesional no válido');
    if (this.d.patients.some((p) => p.email.toLowerCase() === dto.email.toLowerCase())) throw new BadRequestException('Ya existe un paciente con ese email');

    const pid = newId('pat');
    const jid = newId('jr');
    const now = new Date().toISOString();
    const first = tpl.stages[0];
    const stages = buildStages(tpl.stages, 0);
    stages[0].startedAt = now;
    const journey: PatientJourney = {
      id: jid,
      patientId: pid,
      templateId: tpl.id,
      title: tpl.name,
      specialty: tpl.specialty,
      color: tpl.color,
      professionalId,
      startedAt: now,
      stages,
      currentStageIndex: 0,
      status: {
        headline: first.defaultHeadline,
        detail: first.description,
        actor: first.defaultActor,
        nextStep: tpl.stages[1] ? `Siguiente etapa: ${tpl.stages[1].title.toLowerCase()}.` : '',
        updatedAt: now,
        updatedBy: professionalId,
      },
      actions: [{ id: newId('act'), label: 'Completar el cuestionario de salud', owner: 'patient', done: false }],
      instructions: first.patientInstructions.map((body) => ({ id: newId('ins'), title: instructionTitle(body), body, category: 'general', stageKey: first.key, important: true, createdAt: now })),
      documents: [{ id: newId('doc'), name: 'Cuestionario de salud', kind: 'other', status: 'pending', required: true, updatedAt: now }],
      appointments: [],
      progress: 0,
    };
    this.d.journeys.push(journey);
    this.d.patients.push({
      id: pid,
      firstName: dto.firstName.trim(),
      lastName: dto.lastName.trim(),
      birthDate: dto.birthDate?.slice(0, 10),
      phone: dto.phone,
      email: dto.email.toLowerCase(),
      avatarColor: AVATAR_COLORS[this.d.patients.length % AVATAR_COLORS.length],
      journeyId: jid,
      lastActivityAt: now,
      attention: 'none',
      loginCode: '123456',
    });
    this.log(pid, 'status_updated', `Alta en Portal Doc · ${tpl.name}`);
    this.db.save();
    return this.summary(pid);
  }

  // ------------------------------------------------------------ journey (clínica)
  move(journeyId: string, delta: 1 | -1, by: string): PatientJourney {
    const j = this.journey(journeyId);
    const target = j.currentStageIndex + delta;
    if (target < 0 || target >= j.stages.length) throw new BadRequestException(delta > 0 ? 'El tratamiento ya está en su última etapa' : 'El tratamiento ya está en su primera etapa');
    const now = new Date().toISOString();
    const tpl = this.d.templates.find((t) => t.id === j.templateId);

    if (delta > 0) {
      j.stages[j.currentStageIndex].status = 'done';
      j.stages[j.currentStageIndex].completedAt = now;
    } else {
      j.stages[j.currentStageIndex].status = 'upcoming';
      j.stages[j.currentStageIndex].startedAt = undefined;
      j.stages[target].completedAt = undefined;
    }
    j.currentStageIndex = target;
    const cur = j.stages[target];
    cur.status = 'current';
    if (delta > 0 || !cur.startedAt) cur.startedAt = now;

    const st = tpl?.stages.find((s) => s.key === cur.key);
    const next = j.stages[target + 1];
    j.status = {
      headline: st?.defaultHeadline ?? cur.title,
      detail: cur.description,
      actor: st?.defaultActor ?? 'clinic',
      nextStep: next ? `Siguiente etapa: ${next.title.toLowerCase()}.` : 'Último paso de tu tratamiento.',
      estimatedDate: next ? new Date(Date.now() + cur.typicalDays * 86_400_000).toISOString() : undefined,
      updatedAt: now,
      updatedBy: by,
    };
    // instrucciones por defecto de la nueva etapa
    if (delta > 0 && st) {
      for (const body of st.patientInstructions) {
        if (j.instructions.some((i) => i.body === body)) continue;
        j.instructions.unshift({
          id: newId('ins'),
          title: instructionTitle(body),
          body,
          category: /seguimiento|rehabilitacion|retencion/.test(cur.key) ? 'aftercare' : /tratamiento|cirugia/.test(cur.key) ? 'preparation' : 'general',
          stageKey: cur.key,
          important: true,
          createdAt: now,
        });
      }
    }
    this.touch(j.patientId);
    this.log(j.patientId, 'stage_advanced', delta > 0 ? `Avanzó a la etapa «${cur.title}»` : `Volvió a la etapa «${cur.title}»`);
    this.db.save();
    return this.journey(journeyId);
  }

  updateStatus(journeyId: string, dto: UpdateStatusDto, by: string): PatientJourney {
    const j = this.journey(journeyId);
    j.status = { ...j.status, ...dto, updatedAt: new Date().toISOString(), updatedBy: by };
    this.log(j.patientId, 'status_updated', `Estado actualizado: «${j.status.headline}»`);
    this.db.save();
    return j;
  }

  addInstruction(journeyId: string, dto: CreateInstructionDto): PatientJourney {
    const j = this.journey(journeyId);
    j.instructions.unshift({ id: newId('ins'), ...dto, stageKey: j.stages[j.currentStageIndex].key, createdAt: new Date().toISOString() });
    this.log(j.patientId, 'status_updated', `Nueva instrucción enviada: «${dto.title}»`);
    this.db.save();
    return j;
  }

  addAction(journeyId: string, dto: CreateActionDto): PatientJourney {
    const j = this.journey(journeyId);
    j.actions.push({ id: newId('act'), ...dto, done: false });
    this.db.save();
    return j;
  }

  toggleAction(journeyId: string, actionId: string, done: boolean, byPatient = false): PatientJourney {
    const j = this.journey(journeyId);
    const a = j.actions.find((x) => x.id === actionId);
    if (!a) throw new NotFoundException('Tarea no encontrada');
    if (byPatient && a.owner !== 'patient') throw new BadRequestException('Esta tarea la gestiona la clínica');
    a.done = done;
    if (byPatient) {
      this.touch(j.patientId);
      if (done) this.log(j.patientId, 'action_done', `Completó: ${a.label}`);
    }
    this.db.save();
    return j;
  }

  markInstructionRead(journeyId: string, instructionId: string): PatientJourney {
    const j = this.journey(journeyId);
    const i = j.instructions.find((x) => x.id === instructionId);
    if (!i) throw new NotFoundException('Instrucción no encontrada');
    i.readAt ??= new Date().toISOString();
    this.db.save();
    return j;
  }

  addAppointment(journeyId: string, dto: CreateAppointmentDto): PatientJourney {
    const j = this.journey(journeyId);
    j.appointments.push({ id: newId('apt'), ...dto });
    j.appointments.sort((a, b) => a.date.localeCompare(b.date));
    this.log(j.patientId, 'status_updated', `Nueva cita: ${dto.title}`);
    this.db.save();
    return j;
  }

  // ------------------------------------------------------------ diario
  checkins(patientId: string): CheckIn[] {
    this.patient(patientId);
    return this.d.checkins.filter((c) => c.patientId === patientId).sort((a, b) => a.date.localeCompare(b.date));
  }

  addCheckin(patientId: string, dto: CreateCheckInDto): CheckIn {
    this.patient(patientId);
    const c: CheckIn = { id: newId('chk'), patientId, date: new Date().toISOString(), ...dto, flagged: false };
    c.flagged = isFlagged(c);
    this.d.checkins.push(c);
    this.touch(patientId);
    this.log(patientId, c.flagged ? 'checkin_flagged' : 'checkin', c.flagged ? `Registró dolor ${c.pain}/10 en su diario` : `Registro en el diario · dolor ${c.pain}/10`);
    this.db.save();
    return c;
  }

  // ------------------------------------------------------------ actividad
  activity(limit = 20): ActivityEvent[] {
    return this.d.activity.slice(0, Math.min(Math.max(limit, 1), 100));
  }

  log(patientId: string, type: ActivityEvent['type'], text: string) {
    const p = this.d.patients.find((x) => x.id === patientId);
    if (!p) return;
    this.d.activity.unshift({ id: newId('ev'), at: new Date().toISOString(), patientId, patientName: `${p.firstName} ${p.lastName.split(' ')[0]}`, type, text });
    this.d.activity.length = Math.min(this.d.activity.length, 500);
  }

  touch(patientId: string) {
    const p = this.d.patients.find((x) => x.id === patientId);
    if (p) p.lastActivityAt = new Date().toISOString();
  }
}

function rankAttention(a: Patient['attention']) {
  return a === 'high' ? 2 : a === 'low' ? 1 : 0;
}
