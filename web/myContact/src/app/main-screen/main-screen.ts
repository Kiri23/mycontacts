import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Session } from '../session/session';

@Component({
  selector: 'app-main-screen',
  templateUrl: './main-screen.html',
  styleUrl: './main-screen.css',
})
export class MainScreen {
  protected readonly session = inject(Session);
  private readonly router = inject(Router);

  protected async exit(): Promise<void> {
    await this.session.logout();
    await this.router.navigate(['/login']);
  }
}
