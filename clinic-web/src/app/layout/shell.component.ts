import { ChangeDetectionStrategy, Component, ElementRef, HostListener, OnDestroy, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Subject, Subscription, debounceTime, distinctUntilChanged, filter, switchMap, of, catchError } from 'rxjs';
import { ApiService } from '../core/api.service';
import { AuthService } from '../core/auth.service';
import { StoreService } from '../core/store.service';
import { PatientSummary } from '../core/models';
import { fullName, initials } from '../core/format';
import { IconComponent } from '../shared/icon.component';
import { AvatarComponent } from '../shared/avatar.component';
import { NewPatientModalComponent } from '../features/patients/new-patient-modal.component';

interface NavItem { path: string; label: string; icon: string; exact?: boolean; badge?: 'inquiries' }

@Component({
  selector: 'pd-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, IconComponent, AvatarComponent, NewPatientModalComponent],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.scss',
})
export class ShellComponent implements OnInit, OnDestroy {
  readonly store = inject(StoreService);
  private auth = inject(AuthService);
  private api = inject(ApiService);
  private router = inject(Router);

  readonly nav: NavItem[] = [
    { path: '/', label: 'Hoy', icon: 'layout-dashboard', exact: true },
    { path: '/pacientes', label: 'Pacientes', icon: 'users' },
    { path: '/consultas', label: 'Consultas', icon: 'messages-square', badge: 'inquiries' },
  ];
  /** Gestión: menos frecuente, en un grupo secundario discreto. */
  readonly navSecondary: NavItem[] = [
    { path: '/tratamientos', label: 'Tratamientos', icon: 'route' },
    { path: '/informes', label: 'Informes', icon: 'chart-column' },
  ];

  readonly collapsed = signal(false);
  readonly mobileOpen = signal(false);
  readonly userMenu = signal(false);

  readonly session = this.auth.session;
  readonly displayName = computed(() => this.store.me()?.name ?? this.session()?.displayName ?? 'Profesional');
  readonly role = computed(() => this.store.me()?.role ?? 'Equipo clínico');
  readonly myInitials = computed(() => this.store.me()?.initials ?? initials(this.displayName()));
  readonly clinicName = computed(() => this.store.clinic()?.name ?? 'Tu clínica');
  readonly clinicInitials = computed(() => this.store.clinic()?.logoInitials ?? initials(this.clinicName()));

  // Búsqueda global
  readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('searchInput');
  readonly query = signal('');
  readonly results = signal<PatientSummary[]>([]);
  readonly searching = signal(false);
  readonly searchOpen = signal(false);
  readonly activeIdx = signal(0);
  private search$ = new Subject<string>();
  private subs = new Subscription();
  private pollId?: ReturnType<typeof setInterval>;

  readonly fullName = fullName;

  ngOnInit(): void {
    this.store.loadMeta();
    this.collapsed.set(typeof window !== 'undefined' && window.innerWidth < 1180 && window.innerWidth >= 760);
    this.pollId = setInterval(() => this.store.refreshInquiries(), 60000);

    this.subs.add(
      this.search$
        .pipe(
          debounceTime(180),
          distinctUntilChanged(),
          switchMap((q) => {
            if (!q.trim()) {
              this.searching.set(false);
              return of([] as PatientSummary[]);
            }
            this.searching.set(true);
            return this.api.patients({ q: q.trim() }).pipe(catchError(() => of([] as PatientSummary[])));
          }),
        )
        .subscribe((r) => {
          this.results.set(r.slice(0, 7));
          this.activeIdx.set(0);
          this.searching.set(false);
        }),
    );

    this.subs.add(
      this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => {
        this.mobileOpen.set(false);
        this.userMenu.set(false);
      }),
    );
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
    if (this.pollId) clearInterval(this.pollId);
  }

  onSearch(v: string): void {
    this.query.set(v);
    this.searchOpen.set(true);
    this.search$.next(v);
  }

  onSearchKey(e: KeyboardEvent): void {
    const n = this.results().length;
    if (e.key === 'ArrowDown') { e.preventDefault(); this.activeIdx.set(n ? (this.activeIdx() + 1) % n : 0); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); this.activeIdx.set(n ? (this.activeIdx() - 1 + n) % n : 0); }
    else if (e.key === 'Enter') {
      const p = this.results()[this.activeIdx()];
      if (p) this.openPatient(p);
      else if (this.query().trim()) this.router.navigate(['/pacientes'], { queryParams: { q: this.query().trim() } }).then(() => this.closeSearch());
    } else if (e.key === 'Escape') {
      this.closeSearch();
      (e.target as HTMLInputElement).blur();
    }
  }

  openPatient(p: PatientSummary): void {
    this.router.navigate(['/pacientes', p.id]);
    this.closeSearch();
  }

  closeSearch(): void {
    this.searchOpen.set(false);
    this.query.set('');
    this.results.set([]);
    this.search$.next('');
  }

  onSearchBlur(): void {
    setTimeout(() => this.searchOpen.set(false), 150);
  }

  @HostListener('document:keydown', ['$event'])
  onKey(e: KeyboardEvent): void {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      this.searchInput()?.nativeElement.focus();
      this.searchOpen.set(true);
    }
  }

  toggleSidebar(): void {
    if (window.innerWidth < 760) this.mobileOpen.update((v) => !v);
    else this.collapsed.update((v) => !v);
  }

  logout(): void {
    this.auth.logout();
  }
}
