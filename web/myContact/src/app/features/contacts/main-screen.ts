import { Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Session } from '../../core/session/session';
import { ContactRow } from './models/contact-row.model';
import { ContactsData } from './contacts-data';
import { ImportResult } from './models/import-result.model';
import { ContactList } from './components/contact-list';
import { ContactForm } from './components/contact-form';

@Component({
  selector: 'app-main-screen',
  imports: [ContactList, ContactForm],
  templateUrl: './main-screen.html',
  styleUrl: './main-screen.css',
})
export class MainScreen implements OnInit {
  protected readonly session = inject(Session);
  private readonly router = inject(Router);
  private readonly contactsData = inject(ContactsData);

  protected readonly rows = signal<ContactRow[]>([]);
  protected readonly formFor = signal<number | 'new' | null>(null);
  protected readonly appliedFilter = signal('');
  protected readonly importResult = signal<ImportResult | null>(null);
  protected readonly exportNotice = signal(false);

  private exportNoticeTimer: ReturnType<typeof setTimeout> | undefined;

  async ngOnInit(): Promise<void> {
    await this.load('');
  }

  protected async search(event: Event, filter: string): Promise<void> {
    event.preventDefault();
    this.appliedFilter.set(filter);
    await this.load(filter);
  }

  protected addNew(): void {
    this.formFor.set('new');
  }

  protected edit(id: number): void {
    this.formFor.set(id);
  }

  protected exportStarted(): void {
    clearTimeout(this.exportNoticeTimer);
    this.exportNotice.set(true);

    this.exportNoticeTimer = setTimeout(() => {
      this.exportNotice.set(false);
    }, 2000);
  }

  protected async importFile(fileInput: HTMLInputElement): Promise<void> {
    const files = fileInput.files;
    if (files === null || files.length === 0) {
      return;
    }

    const file = files[0];
    fileInput.value = '';
    this.importResult.set(null);

    const result = await this.contactsData.importCsv(file);
    this.importResult.set(result);
    await this.load(this.appliedFilter());
  }

  protected dismissImportResult(): void {
    this.importResult.set(null);
  }

  protected async onFormClosed(): Promise<void> {
    this.formFor.set(null);
    await this.load(this.appliedFilter());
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
