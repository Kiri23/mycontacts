import { Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Session } from '../../core/session/session';
import { ContactRow } from './contact-row.model';
import { ContactsData } from './contacts-data';
import { ContactList } from './components/contact-list';

@Component({
  selector: 'app-main-screen',
  imports: [ContactList],
  templateUrl: './main-screen.html',
  styleUrl: './main-screen.css',
})
export class MainScreen implements OnInit {
  protected readonly session = inject(Session);
  private readonly router = inject(Router);
  private readonly contactsData = inject(ContactsData);

  protected readonly rows = signal<ContactRow[]>([]);

  async ngOnInit(): Promise<void> {
    await this.load('');
  }

  protected async search(event: Event, filter: string): Promise<void> {
    event.preventDefault();
    await this.load(filter);
  }

  protected async exit(): Promise<void> {
    await this.session.logout();
    await this.router.navigate(['/login']);
  }

  private async load(filter: string): Promise<void> {
    const rows = await this.contactsData.list(filter);
    this.rows.set(rows);
  }
}
