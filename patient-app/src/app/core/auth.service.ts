import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthSession } from './models';

const KEY = 'portaldoc.patient.session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private router = inject(Router);
  private _session = signal<AuthSession | null>(this.restore());

  readonly session = this._session.asReadonly();
  readonly isLoggedIn = computed(() => !!this._session()?.token);

  get token(): string | null {
    return this._session()?.token ?? null;
  }

  setSession(session: AuthSession): void {
    try {
      localStorage.setItem(KEY, JSON.stringify(session));
    } catch {
      /* almacenamiento no disponible: la sesión vive en memoria */
    }
    this._session.set(session);
  }

  logout(redirect = true): void {
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* noop */
    }
    this._session.set(null);
    if (redirect) this.router.navigateByUrl('/login', { replaceUrl: true });
  }

  private restore(): AuthSession | null {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return null;
      const s = JSON.parse(raw) as AuthSession;
      return s?.token && s.role === 'patient' ? s : null;
    } catch {
      return null;
    }
  }
}
