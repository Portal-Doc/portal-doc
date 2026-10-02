import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'tabs/inicio' },
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/login/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'tabs',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/tabs/tabs.page').then((m) => m.TabsPage),
    children: [
      {
        path: 'inicio',
        loadComponent: () => import('./pages/home/home.page').then((m) => m.HomePage),
      },
      {
        path: 'tratamiento',
        loadComponent: () =>
          import('./pages/treatment/treatment.page').then((m) => m.TreatmentPage),
      },
      {
        path: 'consultas',
        loadComponent: () =>
          import('./pages/inquiries/inquiries.page').then((m) => m.InquiriesPage),
      },
      { path: 'diario', redirectTo: '/diario' },
      { path: '', pathMatch: 'full', redirectTo: 'inicio' },
    ],
  },
  {
    path: 'consultas/nueva',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/inquiry-new/inquiry-new.page').then((m) => m.InquiryNewPage),
  },
  {
    path: 'consultas/:id',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/inquiry-detail/inquiry-detail.page').then((m) => m.InquiryDetailPage),
  },
  {
    path: 'diario',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/diary/diary.page').then((m) => m.DiaryPage),
  },
  {
    path: 'perfil',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/profile/profile.page').then((m) => m.ProfilePage),
  },
  { path: '**', redirectTo: 'tabs/inicio' },
];
