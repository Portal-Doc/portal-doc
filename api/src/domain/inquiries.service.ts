import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { DbService } from '../store/db.service';
import { PatientsService } from './patients.service';
import { inquiryPriority } from './journey.logic';
import type { CreateInquiryDto, Inquiry, InquiryWithContext, ReplyDto } from './models';

const newId = (p: string) => `${p}-${randomUUID().slice(0, 8)}`;

@Injectable()
export class InquiriesService {
  constructor(
    private readonly db: DbService,
    private readonly patients: PatientsService,
  ) {}

  private get list() {
    return this.db.data.inquiries;
  }

  private find(id: string): Inquiry {
    const i = this.list.find((x) => x.id === id);
    if (!i) throw new NotFoundException('Consulta no encontrada');
    return i;
  }

  private sortDesc(items: Inquiry[]) {
    return [...items].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  // ------------------------------------------------------------ paciente
  forPatient(patientId: string): Inquiry[] {
    return this.sortDesc(this.list.filter((i) => i.patientId === patientId));
  }

  create(patientId: string, dto: CreateInquiryDto): Inquiry {
    const j = this.patients.journeyOfPatient(patientId);
    const now = new Date().toISOString();
    const text = dto.text.trim() || dto.reason;
    const inq: Inquiry = {
      id: newId('inq'),
      patientId,
      journeyId: j.id,
      stageKey: j.stages[j.currentStageIndex].key,
      category: dto.category,
      reason: dto.reason,
      severity: dto.category === 'symptom' ? dto.severity : undefined,
      messages: [{ id: newId('msg'), from: 'patient', text, at: now }],
      status: 'open',
      priority: 'normal',
      createdAt: now,
      updatedAt: now,
    };
    inq.priority = inquiryPriority(inq);
    this.list.unshift(inq);
    this.patients.touch(patientId);
    this.patients.log(patientId, 'inquiry_created', `Nueva consulta: ${dto.reason}${inq.priority === 'urgent' ? ' (urgente)' : ''}`);
    this.db.save();
    return inq;
  }

  patientMessage(patientId: string, inquiryId: string, text: string): Inquiry {
    const i = this.find(inquiryId);
    if (i.patientId !== patientId) throw new NotFoundException('Consulta no encontrada');
    if (i.status === 'closed') throw new BadRequestException('Esta consulta está cerrada. Abre una nueva si necesitas algo más.');
    const now = new Date().toISOString();
    i.messages.push({ id: newId('msg'), from: 'patient', text, at: now });
    i.status = 'open';
    i.updatedAt = now;
    this.patients.touch(patientId);
    this.db.save();
    return i;
  }

  // ------------------------------------------------------------ clínica
  all(status?: Inquiry['status']): InquiryWithContext[] {
    return this.sortDesc(this.list.filter((i) => !status || i.status === status)).map((i) => this.withContext(i));
  }

  reply(inquiryId: string, dto: ReplyDto, professionalId: string): InquiryWithContext {
    const i = this.find(inquiryId);
    const now = new Date().toISOString();
    i.messages.push({ id: newId('msg'), from: 'clinic', authorId: professionalId, text: dto.text, at: now });
    i.status = dto.close ? 'closed' : 'answered';
    i.assignedTo ??= professionalId;
    i.updatedAt = now;
    this.patients.log(i.patientId, 'inquiry_answered', `Consulta respondida: ${i.reason}`);
    this.db.save();
    return this.withContext(i);
  }

  update(inquiryId: string, patch: { status?: Inquiry['status']; assignedTo?: string }): InquiryWithContext {
    const i = this.find(inquiryId);
    if (patch.status) i.status = patch.status;
    if (patch.assignedTo !== undefined) i.assignedTo = patch.assignedTo || undefined;
    i.updatedAt = new Date().toISOString();
    this.db.save();
    return this.withContext(i);
  }

  withContext(i: Inquiry): InquiryWithContext {
    const p = this.db.data.patients.find((x) => x.id === i.patientId)!;
    const j = this.db.data.journeys.find((x) => x.id === i.journeyId)!;
    return {
      ...i,
      patientName: `${p.firstName} ${p.lastName}`,
      patientAvatarColor: p.avatarColor,
      journeyTitle: j.title,
      stageTitle: j.stages.find((s) => s.key === i.stageKey)?.title ?? '',
    };
  }
}
