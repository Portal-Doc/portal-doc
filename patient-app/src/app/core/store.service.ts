import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom, forkJoin } from 'rxjs';
import { ApiService } from './api.service';
import { isToday } from './format';
import {
  Appointment,
  CheckIn,
  Clinic,
  CreateCheckInDto,
  CreateInquiryDto,
  Inquiry,
  Patient,
  PatientJourney,
  Professional,
} from './models';

export type LoadState = 'idle' | 'loading' | 'ready' | 'error';

/** Estado de la app del paciente (signals). Una sola fuente de verdad para todas las pestañas. */
@Injectable({ providedIn: 'root' })
export class PatientStore {
  private api = inject(ApiService);

  readonly clinic = signal<Clinic | null>(null);
  readonly professionals = signal<Professional[]>([]);
  readonly patient = signal<Patient | null>(null);
  readonly journey = signal<PatientJourney | null>(null);
  readonly inquiries = signal<Inquiry[]>([]);
  readonly checkins = signal<CheckIn[]>([]);

  readonly state = signal<LoadState>('idle');
  readonly inquiriesState = signal<LoadState>('idle');
  readonly checkinsState = signal<LoadState>('idle');

  readonly currentStage = computed(() => {
    const j = this.journey();
    return j ? (j.stages[j.currentStageIndex] ?? null) : null;
  });
  readonly patientActions = computed(() =>
    (this.journey()?.actions ?? []).filter((a) => a.owner === 'patient'),
  );
  readonly clinicActions = computed(() =>
    (this.journey()?.actions ?? []).filter((a) => a.owner === 'clinic'),
  );
  readonly pendingPatientActions = computed(() => this.patientActions().filter((a) => !a.done));
  readonly unreadImportant = computed(() =>
    (this.journey()?.instructions ?? []).filter((i) => i.important && !i.readAt),
  );
  readonly unreadInstructions = computed(
    () => (this.journey()?.instructions ?? []).filter((i) => !i.readAt).length,
  );
  readonly pendingDocuments = computed(
    () => (this.journey()?.documents ?? []).filter((d) => d.status === 'pending').length,
  );
  readonly sortedAppointments = computed(() =>
    [...(this.journey()?.appointments ?? [])].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
    ),
  );
  readonly nextAppointment = computed<Appointment | null>(() => {
    const now = Date.now() - 60 * 60 * 1000;
    return this.sortedAppointments().find((a) => new Date(a.date).getTime() >= now) ?? null;
  });
  /** Último registro del diario hecho hoy (o null). */
  readonly todayCheckin = computed<CheckIn | null>(() => {
    const list = this.checkins();
    for (let i = list.length - 1; i >= 0; i--) if (isToday(list[i].date)) return list[i];
    return null;
  });
  readonly answeredInquiries = computed(
    () => this.inquiries().filter((i) => i.status === 'answered').length,
  );

  professional(id?: string): Professional | undefined {
    return id ? this.professionals().find((p) => p.id === id) : undefined;
  }

  /** Carga inicial: clínica, profesionales, paciente y journey. */
  async load(force = false): Promise<void> {
    if (!force && this.state() === 'ready') return;
    if (!this.journey()) this.state.set('loading');
    try {
      const res = await firstValueFrom(
        forkJoin({
          clinic: this.api.clinic(),
          professionals: this.api.professionals(),
          patient: this.api.me(),
          journey: this.api.journey(),
        }),
      );
      this.clinic.set(res.clinic);
      this.professionals.set(res.professionals);
      this.patient.set(res.patient);
      this.journey.set(res.journey);
      this.state.set('ready');
    } catch (e) {
      if (!this.journey()) this.state.set('error');
      throw e;
    }
  }

  async loadClinic(): Promise<Clinic | null> {
    if (this.clinic()) return this.clinic();
    try {
      const c = await firstValueFrom(this.api.clinic());
      this.clinic.set(c);
      return c;
    } catch {
      return null;
    }
  }

  async loadInquiries(): Promise<void> {
    if (!this.inquiries().length) this.inquiriesState.set('loading');
    try {
      this.inquiries.set(await firstValueFrom(this.api.inquiries()));
      this.inquiriesState.set('ready');
    } catch (e) {
      if (!this.inquiries().length) this.inquiriesState.set('error');
      throw e;
    }
  }

  async loadCheckins(): Promise<void> {
    if (!this.checkins().length) this.checkinsState.set('loading');
    try {
      this.checkins.set(await firstValueFrom(this.api.checkins()));
      this.checkinsState.set('ready');
    } catch (e) {
      if (!this.checkins().length) this.checkinsState.set('error');
      throw e;
    }
  }

  async toggleAction(id: string, done: boolean): Promise<void> {
    const prev = this.journey();
    if (prev) {
      this.journey.set({
        ...prev,
        actions: prev.actions.map((a) => (a.id === id ? { ...a, done } : a)),
      });
    }
    try {
      this.journey.set(await firstValueFrom(this.api.setAction(id, done)));
    } catch (e) {
      this.journey.set(prev);
      throw e;
    }
  }

  async markInstructionRead(id: string): Promise<void> {
    const prev = this.journey();
    const ins = prev?.instructions.find((i) => i.id === id);
    if (!prev || !ins || ins.readAt) return;
    this.journey.set({
      ...prev,
      instructions: prev.instructions.map((i) =>
        i.id === id ? { ...i, readAt: new Date().toISOString() } : i,
      ),
    });
    try {
      this.journey.set(await firstValueFrom(this.api.readInstruction(id)));
    } catch {
      /* no es crítico: se reintentará la próxima vez que lo abra */
    }
  }

  async createInquiry(dto: CreateInquiryDto): Promise<Inquiry> {
    const inq = await firstValueFrom(this.api.createInquiry(dto));
    this.inquiries.set([inq, ...this.inquiries().filter((i) => i.id !== inq.id)]);
    return inq;
  }

  async sendMessage(id: string, text: string): Promise<Inquiry> {
    const inq = await firstValueFrom(this.api.sendMessage(id, text));
    this.upsertInquiry(inq);
    return inq;
  }

  upsertInquiry(inq: Inquiry): void {
    const list = this.inquiries();
    const exists = list.some((i) => i.id === inq.id);
    this.inquiries.set(exists ? list.map((i) => (i.id === inq.id ? inq : i)) : [inq, ...list]);
  }

  async createCheckin(dto: CreateCheckInDto): Promise<CheckIn> {
    const c = await firstValueFrom(this.api.createCheckin(dto));
    this.checkins.set([...this.checkins(), c]);
    return c;
  }

  reset(): void {
    this.patient.set(null);
    this.journey.set(null);
    this.inquiries.set([]);
    this.checkins.set([]);
    this.state.set('idle');
    this.inquiriesState.set('idle');
    this.checkinsState.set('idle');
  }
}
