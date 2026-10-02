import { Injectable, computed, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { ApiService } from './api.service';
import { AuthService } from './auth.service';
import { Clinic, InquiryWithContext, JourneyTemplate, Professional } from './models';

/** Estado compartido de la sesión de clínica: metadatos, profesionales y contador de consultas. */
@Injectable({ providedIn: 'root' })
export class StoreService {
  private api = inject(ApiService);
  private auth = inject(AuthService);

  readonly clinic = signal<Clinic | null>(null);
  readonly professionals = signal<Professional[]>([]);
  readonly templates = signal<JourneyTemplate[]>([]);
  readonly openInquiries = signal<InquiryWithContext[]>([]);

  readonly me = computed(() => {
    const s = this.auth.session();
    return this.professionals().find((p) => p.id === s?.userId) ?? null;
  });
  readonly openCount = computed(() => this.openInquiries().length);
  readonly urgentCount = computed(() => this.openInquiries().filter((i) => i.priority === 'urgent').length);

  /** Abre el modal de "Nuevo paciente" desde cualquier pantalla. */
  readonly newPatientOpen = signal(false);
  /** Incrementa cuando se crea un paciente, para que los listados recarguen. */
  readonly patientsVersion = signal(0);

  private loaded = false;

  loadMeta(force = false): void {
    if (this.loaded && !force) return;
    this.loaded = true;
    forkJoin({ clinic: this.api.clinic(), pros: this.api.professionals() }).subscribe({
      next: ({ clinic, pros }) => {
        this.clinic.set(clinic);
        this.professionals.set(pros);
      },
      error: () => (this.loaded = false),
    });
    this.refreshTemplates();
    this.refreshInquiries();
  }

  refreshTemplates(): void {
    this.api.templates().subscribe({ next: (t) => this.templates.set(t), error: () => {} });
  }

  refreshInquiries(): void {
    this.api.inquiries('open').subscribe({ next: (list) => this.openInquiries.set(list), error: () => {} });
  }

  professional(id?: string): Professional | undefined {
    return this.professionals().find((p) => p.id === id);
  }
}
