import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  AuthSession,
  CheckIn,
  Clinic,
  CreateCheckInDto,
  CreateInquiryDto,
  Inquiry,
  Patient,
  PatientJourney,
  Professional,
} from './models';

export const API_URL =
  Capacitor.getPlatform() === 'android' ? environment.androidApiUrl : environment.apiUrl;

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private url = (path: string) => `${API_URL}${path}`;

  login(email: string, code: string): Observable<AuthSession> {
    return this.http.post<AuthSession>(this.url('/auth/patient/login'), { email, code });
  }
  clinic(): Observable<Clinic> {
    return this.http.get<Clinic>(this.url('/clinic'));
  }
  professionals(): Observable<Professional[]> {
    return this.http.get<Professional[]>(this.url('/professionals'));
  }
  me(): Observable<Patient> {
    return this.http.get<Patient>(this.url('/me'));
  }
  journey(): Observable<PatientJourney> {
    return this.http.get<PatientJourney>(this.url('/me/journey'));
  }
  setAction(actionId: string, done: boolean): Observable<PatientJourney> {
    return this.http.patch<PatientJourney>(this.url(`/me/actions/${actionId}`), { done });
  }
  readInstruction(id: string): Observable<PatientJourney> {
    return this.http.post<PatientJourney>(this.url(`/me/instructions/${id}/read`), {});
  }
  inquiries(): Observable<Inquiry[]> {
    return this.http.get<Inquiry[]>(this.url('/me/inquiries'));
  }
  createInquiry(dto: CreateInquiryDto): Observable<Inquiry> {
    return this.http.post<Inquiry>(this.url('/me/inquiries'), dto);
  }
  sendMessage(id: string, text: string): Observable<Inquiry> {
    return this.http.post<Inquiry>(this.url(`/me/inquiries/${id}/messages`), { text });
  }
  checkins(): Observable<CheckIn[]> {
    return this.http.get<CheckIn[]>(this.url('/me/checkins'));
  }
  createCheckin(dto: CreateCheckInDto): Observable<CheckIn> {
    return this.http.post<CheckIn>(this.url('/me/checkins'), dto);
  }
}
