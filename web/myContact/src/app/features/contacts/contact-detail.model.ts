import { ContactRow } from './contact-row.model';

export interface ContactDetail extends ContactRow {
  notes: string | null;
  lastUpdateUserName: string;
}
