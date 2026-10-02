import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    title: 'Acceso · Portal Doc',
    loadComponent: () => import('./features/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/shell.component').then((m) => m.ShellComponent),
    children: [
      { path: '', pathMatch: 'full', title: 'Hoy · Portal Doc', loadComponent: () => import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent) },
      { path: 'pacientes', title: 'Pacientes · Portal Doc', loadComponent: () => import('./features/patients/patients.component').then((m) => m.PatientsComponent) },
      { path: 'pacientes/:id', title: 'Paciente · Portal Doc', loadComponent: () => import('./features/patient-detail/patient-detail.component').then((m) => m.PatientDetailComponent) },
      { path: 'consultas', title: 'Consultas · Portal Doc', loadComponent: () => import('./features/inquiries/inquiries.component').then((m) => m.InquiriesComponent) },
      { path: 'tratamientos', title: 'Tratamientos · Portal Doc', loadComponent: () => import('./features/journeys/journeys.component').then((m) => m.JourneysComponent) },
      { path: 'tratamientos/:id', title: 'Editar tratamiento · Portal Doc', loadComponent: () => import('./features/journeys/journey-editor.component').then((m) => m.JourneyEditorComponent) },
      { path: 'informes', title: 'Informes · Portal Doc', loadComponent: () => import('./features/analytics/analytics.component').then((m) => m.AnalyticsComponent) },
      // Rutas antiguas
      { path: 'journeys', redirectTo: 'tratamientos' },
      { path: 'journeys/:id', redirectTo: 'tratamientos/:id' },
      { path: 'analytics', redirectTo: 'informes' },
    ],
  },
  { path: '**', redirectTo: '' },
];
