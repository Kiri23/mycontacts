import { Service, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { ContactRow } from './contact-row.model';

@Service()
export class ContactsData {
  private readonly http = inject(HttpClient);

  async list(filter: string): Promise<ContactRow[]> {
    const params = new HttpParams().set('filter', filter);
    return firstValueFrom(this.http.get<ContactRow[]>('/api/contacts', { params }));
  }
}
