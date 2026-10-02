import { HttpErrorResponse } from '@angular/common/http';
import { Component, ElementRef, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonButton, IonContent, IonIcon, IonSpinner, NavController } from '@ionic/angular/standalone';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { Clinic } from '../../core/models';
import { PatientStore } from '../../core/store.service';
import { UiService } from '../../shared/ui.service';

type Step = 'email' | 'code';

@Component({
  selector: 'pd-login',
  imports: [FormsModule, IonContent, IonButton, IonIcon, IonSpinner],
  templateUrl: './login.page.html',
  styleUrl: './login.page.scss',
})
export class LoginPage implements OnInit {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private store = inject(PatientStore);
  private nav = inject(NavController);
  private ui = inject(UiService);

  readonly demo = environment.demo;
  readonly step = signal<Step>('email');
  readonly email = signal(environment.demo.email);
  readonly code = signal('');
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly shake = signal(false);
  readonly clinic = signal<Clinic | null>(null);
  readonly clinicLoading = signal(true);
  readonly codeFocused = signal(false);

  readonly codeInput = viewChild<ElementRef<HTMLInputElement>>('codeInput');
  readonly digits = computed(() => Array.from({ length: 6 }, (_, i) => this.code()[i] ?? ''));
  readonly emailValid = computed(() => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(this.email().trim()));
  readonly maskedEmail = computed(() => {
    const [user, domain] = this.email().trim().split('@');
    if (!domain) return this.email();
    return `${user.slice(0, 1)}${'•'.repeat(Math.max(2, Math.min(6, user.length - 1)))}@${domain}`;
  });

  async ngOnInit(): Promise<void> {
    this.clinic.set(await this.store.loadClinic());
    this.clinicLoading.set(false);
  }

  ionViewWillEnter(): void {
    document.documentElement.classList.add('pd-status-light');
  }
  ionViewWillLeave(): void {
    document.documentElement.classList.remove('pd-status-light');
  }

  continue(): void {
    if (!this.emailValid()) {
      this.error.set('Introduce un email válido.');
      return;
    }
    this.error.set(null);
    this.step.set('code');
    setTimeout(() => this.codeInput()?.nativeElement.focus(), 350);
  }

  back(): void {
    this.step.set('email');
    this.code.set('');
    this.error.set(null);
  }

  onCodeInput(value: string): void {
    const clean = value.replace(/\D/g, '').slice(0, 6);
    this.code.set(clean);
    const el = this.codeInput()?.nativeElement;
    if (el && el.value !== clean) el.value = clean;
    this.error.set(null);
    if (clean.length === 6) void this.submit();
  }

  focusCode(): void {
    this.codeInput()?.nativeElement.focus();
  }

  fillDemo(): void {
    this.email.set(this.demo.email);
    if (this.step() === 'email') this.step.set('code');
    setTimeout(() => this.onCodeInput(this.demo.code), 250);
  }

  async resend(): Promise<void> {
    await this.ui.toast(`Te hemos reenviado el código a ${this.maskedEmail()}`, 'mail');
  }

  async submit(): Promise<void> {
    if (this.loading() || this.code().length !== 6) return;
    this.loading.set(true);
    this.error.set(null);
    try {
      const session = await firstValueFrom(this.api.login(this.email().trim(), this.code()));
      this.auth.setSession(session);
      this.store.reset();
      await this.nav.navigateRoot('/tabs/inicio', { animationDirection: 'forward' });
    } catch (e) {
      const status = e instanceof HttpErrorResponse ? e.status : 0;
      this.error.set(
        status === 0
          ? 'No hemos podido conectar con la clínica. Comprueba tu conexión.'
          : 'El código no es correcto. Revísalo e inténtalo de nuevo.',
      );
      this.shake.set(true);
      setTimeout(() => this.shake.set(false), 500);
      this.code.set('');
      const el = this.codeInput()?.nativeElement;
      if (el) {
        el.value = '';
        el.focus();
      }
    } finally {
      this.loading.set(false);
    }
  }
}
