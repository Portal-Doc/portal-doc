import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { StoreService } from '../../core/store.service';
import { errorMessage } from '../../core/format';
import { IconComponent } from '../../shared/icon.component';

@Component({
  selector: 'pd-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, IconComponent],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent {
  private auth = inject(AuthService);
  private store = inject(StoreService);
  private router = inject(Router);

  email = 'elena.lopez@clinicamediterranea.es';
  password = 'demo';
  readonly showPass = signal(false);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly year = new Date().getFullYear();

  submit(): void {
    if (!this.email || !this.password) {
      this.error.set('Introduce tu email y contraseña.');
      return;
    }
    this.loading.set(true);
    this.error.set('');
    this.auth.login(this.email.trim(), this.password).subscribe({
      next: () => {
        this.store.loadMeta(true);
        this.router.navigate(['/']);
      },
      error: (e: unknown) => {
        this.loading.set(false);
        const status = (e as { status?: number }).status;
        this.error.set(status === 401 ? 'Email o contraseña incorrectos.' : errorMessage(e, 'No se ha podido iniciar sesión.'));
      },
    });
  }

  fillDemo(): void {
    this.email = 'elena.lopez@clinicamediterranea.es';
    this.password = 'demo';
  }
}
