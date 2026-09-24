import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { Session } from '../../core/session/session';

const USERNAME_MAX_LENGTH = 20;

@Component({
  selector: 'app-login',
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private readonly session = inject(Session);
  private readonly router = inject(Router);

  protected readonly username = signal('');
  protected readonly error = signal<string | null>(null);

  protected updateUsername(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.username.set(input.value);
  }

  protected async enter(event: Event): Promise<void> {
    event.preventDefault();

    const trimmed = this.username().trim();
    if (trimmed.length === 0) {
      this.error.set('Username is Required!');
      return;
    }
    if (trimmed.length > USERNAME_MAX_LENGTH) {
      this.error.set(`Username must be ${USERNAME_MAX_LENGTH} characters or less.`);
      return;
    }

    this.error.set(null);
    try {
      await this.session.login(trimmed);
      await this.router.navigate(['/contacts']);
    } catch (failure) {
      const isValidationError = failure instanceof HttpErrorResponse && failure.status === 400;
      if (isValidationError) {
        this.error.set(failure.error.error);
      } else {
        this.error.set('Could not log in. Please try again.');
      }
    }
  }
}
