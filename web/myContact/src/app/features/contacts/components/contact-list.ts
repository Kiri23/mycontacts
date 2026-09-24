import { Component, computed, input, output, signal } from '@angular/core';
import { ContactRow } from '../contact-row.model';
import { PhoneMask } from '../phone-mask';
import { UsDateTime } from '../us-date-time';

@Component({
  selector: 'app-contact-list',
  imports: [PhoneMask, UsDateTime],
  templateUrl: './contact-list.html',
  styleUrl: './contact-list.css',
})
export class ContactList {
  readonly rows = input.required<ContactRow[]>();
  readonly view = output<number>();

  protected readonly ascending = signal(true);

  protected readonly visibleRows = computed(() => {
    if (this.ascending()) {
      return this.rows();
    }
    const reversed = this.rows().slice();
    return reversed.reverse();
  });

  protected toggleOrder(): void {
    this.ascending.set(!this.ascending());
  }
}
