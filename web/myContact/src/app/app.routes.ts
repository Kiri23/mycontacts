import { Routes } from '@angular/router';
import { Login } from './login/login';
import { MainScreen } from './main-screen/main-screen';
import { sessionGuard } from './session/session-guard';

export const routes: Routes = [
  { path: 'login', component: Login },
  { path: 'contacts', component: MainScreen, canActivate: [sessionGuard] },
  { path: '', redirectTo: 'contacts', pathMatch: 'full' },
  { path: '**', redirectTo: 'contacts' },
];
