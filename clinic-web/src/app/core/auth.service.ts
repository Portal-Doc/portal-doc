import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthSession } from './models';

const KEY = 'pd_clinic_session';

function readSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as AuthSession;
    return s?.token && s.role === 'clinic' ? s : null;
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  readonly session = signal<AuthSession | null>(readSession());
  readonly isLoggedIn = computed(() => !!this.session());
  readonly token = computed(() => this.session()?.token ?? null);

  login(email: string, password: string): Observable<AuthSession> {
    return this.http
      .post<AuthSession>(`${environment.apiUrl}/auth/clinic/login`, { email, password })
      .pipe(
        tap((s) => {
          localStorage.setItem(KEY, JSON.stringify(s));
          this.session.set(s);
        }),
      );
  }

  logout(redirect = true): void {
    localStorage.removeItem(KEY);
    this.session.set(null);
    if (redirect) this.router.navigate(['/login']);
  }
}
