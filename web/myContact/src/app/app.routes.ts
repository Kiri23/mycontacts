import { Routes } from '@angular/router';
import { Login } from './features/login/login';
import { MainScreen } from './features/contacts/main-screen';
import { sessionGuard } from './core/session/session-guard';

export const routes: Routes = [
  { path: 'login', component: Login },
  { path: 'contacts', component: MainScreen, canActivate: [sessionGuard] },
  { path: '', redirectTo: 'contacts', pathMatch: 'full' },
  { path: '**', redirectTo: 'contacts' },
];
