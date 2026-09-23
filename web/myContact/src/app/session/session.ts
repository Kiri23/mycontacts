import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

interface UsernameResponse {
  username: string;
}

@Injectable({ providedIn: 'root' })
export class Session {
  private readonly http = inject(HttpClient);

  readonly username = signal<string | null>(null);

  async login(username: string): Promise<void> {
    const response = await firstValueFrom(
      this.http.post<UsernameResponse>('/api/login', { username }),
    );
    this.username.set(response.username);
  }

  async logout(): Promise<void> {
    try {
      await firstValueFrom(this.http.post('/api/logout', {}));
    } finally {
      this.forget();
    }
  }

  async restore(): Promise<boolean> {
    try {
      const response = await firstValueFrom(this.http.get<UsernameResponse>('/api/me'));
      this.username.set(response.username);
      return true;
    } catch {
      return false;
    }
  }

  forget(): void {
    this.username.set(null);
  }
}
