import { Routes } from '@angular/router';
import { roleGuard } from './core/auth.guard';

export const routes: Routes = [
  // Espace public
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./pages/home/home').then((m) => m.Home),
  },

  { path: 'login', loadComponent: () => import('./pages/login/login').then((m) => m.Login) },
  {
    path: 'inscription',
    loadComponent: () => import('./pages/inscription/inscription').then((m) => m.Inscription),
  },

  // Assistant IA (accessible aux clients uniquement)
  {
    path: 'assistant',
    canActivate: [roleGuard('CLIENT')],
    loadComponent: () => import('./pages/assistant/assistant').then((m) => m.AssistantComponent),
  },

  // Espace client
  {
    path: 'client/demandes',
    canActivate: [roleGuard('CLIENT')],
    loadComponent: () =>
      import('./pages/client-demandes/client-demandes').then((m) => m.ClientDemandes),
  },
  {
    path: 'client/demandes/nouvelle',
    canActivate: [roleGuard('CLIENT')],
    loadComponent: () =>
      import('./pages/client-nouvelle-demande/client-nouvelle-demande').then(
        (m) => m.ClientNouvelleDemande,
      ),
  },
  {
    path: 'client/demandes/:id/analyse',
    canActivate: [roleGuard('CLIENT')],
    loadComponent: () =>
      import('./pages/client-analyse/client-analyse').then((m) => m.ClientAnalyse),
  },
  {
    path: 'client/demandes/:id',
    canActivate: [roleGuard('CLIENT')],
    loadComponent: () =>
      import('./pages/client-resultat/client-resultat').then((m) => m.ClientResultat),
  },
  // Nouvelle route : Profil client
  {
    path: 'client/profil',
    canActivate: [roleGuard('CLIENT')],
    loadComponent: () => import('./pages/client-profil/client-profil').then((m) => m.ClientProfil),
  },

  // Espace gestionnaire
  {
    path: 'gestionnaire/demandes',
    canActivate: [roleGuard('GESTIONNAIRE')],
    loadComponent: () =>
      import('./pages/gestionnaire-demandes/gestionnaire-demandes').then(
        (m) => m.GestionnaireDemandes,
      ),
  },
  {
    path: 'gestionnaire/demandes/:id',
    canActivate: [roleGuard('GESTIONNAIRE')],
    loadComponent: () =>
      import('./pages/gestionnaire-dossier/gestionnaire-dossier').then(
        (m) => m.GestionnaireDossier,
      ),
  },

  // Espace administrateur
  {
    path: 'admin/utilisateurs',
    canActivate: [roleGuard('ADMIN')],
    loadComponent: () =>
      import('./pages/admin-utilisateurs/admin-utilisateurs').then((m) => m.AdminUtilisateurs),
  },
  {
    path: 'admin/demandes',
    canActivate: [roleGuard('ADMIN')],
    loadComponent: () => import('./pages/admin-demandes/admin-demandes').then((m) => m.AdminDemandes),
  },
  {
    path: 'admin/parametres',
    canActivate: [roleGuard('ADMIN')],
    loadComponent: () =>
      import('./pages/admin-parametres/admin-parametres').then((m) => m.AdminParametres),
  },

  { path: '**', redirectTo: '' },
];
