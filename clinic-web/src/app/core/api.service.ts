import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  ActivityEvent, Actor, AnalyticsOverview, CheckIn, Clinic, CreateActionDto, CreateAppointmentDto,
  CreateInstructionDto, CreatePatientDto, Inquiry, InquiryWithContext, JourneyTemplate, Patient,
  PatientJourney, PatientSummary, Professional, ReplyDto, UpdateStatusDto,
} from './models';

export interface PatientFilters {
  q?: string;
  actor?: Actor | '';
  attention?: Patient['attention'] | '';
  templateId?: string;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private base = environment.apiUrl;

  // Meta
  clinic(): Observable<Clinic> { return this.http.get<Clinic>(`${this.base}/clinic`); }
  professionals(): Observable<Professional[]> { return this.http.get<Professional[]>(`${this.base}/professionals`); }

  // Pacientes
  patients(f: PatientFilters = {}): Observable<PatientSummary[]> {
    let params = new HttpParams();
    for (const [k, v] of Object.entries(f)) if (v) params = params.set(k, String(v));
    return this.http.get<PatientSummary[]>(`${this.base}/patients`, { params });
  }
  createPatient(dto: CreatePatientDto): Observable<PatientSummary> { return this.http.post<PatientSummary>(`${this.base}/patients`, dto); }
  patient(id: string): Observable<Patient> { return this.http.get<Patient>(`${this.base}/patients/${id}`); }
  patientJourney(id: string): Observable<PatientJourney> { return this.http.get<PatientJourney>(`${this.base}/patients/${id}/journey`); }
  patientCheckins(id: string): Observable<CheckIn[]> { return this.http.get<CheckIn[]>(`${this.base}/patients/${id}/checkins`); }
  patientInquiries(id: string): Observable<Inquiry[]> { return this.http.get<Inquiry[]>(`${this.base}/patients/${id}/inquiries`); }

  // Journeys de paciente
  advance(journeyId: string): Observable<PatientJourney> { return this.http.post<PatientJourney>(`${this.base}/journeys/${journeyId}/advance`, {}); }
  back(journeyId: string): Observable<PatientJourney> { return this.http.post<PatientJourney>(`${this.base}/journeys/${journeyId}/back`, {}); }
  updateStatus(journeyId: string, dto: UpdateStatusDto): Observable<PatientJourney> { return this.http.patch<PatientJourney>(`${this.base}/journeys/${journeyId}/status`, dto); }
  addInstruction(journeyId: string, dto: CreateInstructionDto): Observable<PatientJourney> { return this.http.post<PatientJourney>(`${this.base}/journeys/${journeyId}/instructions`, dto); }
  addAction(journeyId: string, dto: CreateActionDto): Observable<PatientJourney> { return this.http.post<PatientJourney>(`${this.base}/journeys/${journeyId}/actions`, dto); }
  toggleAction(journeyId: string, actionId: string, done: boolean): Observable<PatientJourney> { return this.http.patch<PatientJourney>(`${this.base}/journeys/${journeyId}/actions/${actionId}`, { done }); }
  addAppointment(journeyId: string, dto: CreateAppointmentDto): Observable<PatientJourney> { return this.http.post<PatientJourney>(`${this.base}/journeys/${journeyId}/appointments`, dto); }

  // Consultas
  inquiries(status?: Inquiry['status']): Observable<InquiryWithContext[]> {
    const params = status ? new HttpParams().set('status', status) : undefined;
    return this.http.get<InquiryWithContext[]>(`${this.base}/inquiries`, { params });
  }
  reply(id: string, dto: ReplyDto): Observable<InquiryWithContext> { return this.http.post<InquiryWithContext>(`${this.base}/inquiries/${id}/reply`, dto); }
  updateInquiry(id: string, dto: { status?: Inquiry['status']; assignedTo?: string }): Observable<InquiryWithContext> { return this.http.patch<InquiryWithContext>(`${this.base}/inquiries/${id}`, dto); }

  // Plantillas
  templates(): Observable<JourneyTemplate[]> { return this.http.get<JourneyTemplate[]>(`${this.base}/templates`); }
  template(id: string): Observable<JourneyTemplate> { return this.http.get<JourneyTemplate>(`${this.base}/templates/${id}`); }
  createTemplate(t: Omit<JourneyTemplate, 'id'>): Observable<JourneyTemplate> { return this.http.post<JourneyTemplate>(`${this.base}/templates`, t); }
  saveTemplate(t: JourneyTemplate): Observable<JourneyTemplate> { return this.http.put<JourneyTemplate>(`${this.base}/templates/${t.id}`, t); }

  // Analytics / actividad
  analytics(): Observable<AnalyticsOverview> { return this.http.get<AnalyticsOverview>(`${this.base}/analytics/overview`); }
  activity(limit = 20): Observable<ActivityEvent[]> { return this.http.get<ActivityEvent[]>(`${this.base}/activity`, { params: { limit } }); }
}
