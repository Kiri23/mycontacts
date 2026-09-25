import { Service, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { ContactRow } from './models/contact-row.model';
import { ContactDetail } from './models/contact-detail.model';
import { ContactInput } from './models/contact-input.model';
import { ImportResult } from './models/import-result.model';

@Service()
export class ContactsData {
  private readonly http = inject(HttpClient);

  async list(filter: string): Promise<ContactRow[]> {
    const params = new HttpParams().set('filter', filter);
    return firstValueFrom(this.http.get<ContactRow[]>('/api/contacts', { params }));
  }

  async get(id: number): Promise<ContactDetail> {
    return firstValueFrom(this.http.get<ContactDetail>(`/api/contacts/${id}`));
  }

  async create(input: ContactInput): Promise<ContactDetail> {
    return firstValueFrom(this.http.post<ContactDetail>('/api/contacts', input));
  }

  async update(id: number, input: ContactInput): Promise<ContactDetail> {
    return firstValueFrom(this.http.put<ContactDetail>(`/api/contacts/${id}`, input));
  }

  async importCsv(file: File): Promise<ImportResult> {
    const body = new FormData();
    body.append('file', file);
    return firstValueFrom(this.http.post<ImportResult>('/api/contacts/import', body));
  }
}
