import { Component, DestroyRef, effect, inject, input, output, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { CdkDrag, CdkDragHandle } from '@angular/cdk/drag-drop';
import { FormField, disabled, form, maxLength, pattern, required, submit } from '@angular/forms/signals';
import { ValidationFailure } from '../../../core/http/validation-failure';
import { ContactsData } from '../contacts-data';
import { PhoneInput } from './phone-input';
import { ContactDetail } from '../models/contact-detail.model';
import { ContactInput } from '../models/contact-input.model';

const TEN_DIGITS = /^[0-9]{10}$/;
const EMAIL = /^(?=.{1,254}$)(?=.{1,64}@)[a-zA-Z0-9!#$%&'*+\/=?^_`{|}~-]+(?:\.[a-zA-Z0-9!#$%&'*+\/=?^_`{|}~-]+)*@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

const CLOSE_DELAY_MS = 1500;

interface FormMessage {
  kind: 'success' | 'error';
  text: string;
}

function readErrorText(error: unknown): string {
  if (error instanceof ValidationFailure) {
    return error.problems[0].message;
  }
  if (error instanceof HttpErrorResponse && typeof error.error?.detail === 'string') {
    return error.error.detail;
  }
  return 'Could not save the contact.';
}

function emptyContact(): ContactInput {
  return { name: '', phone: '', fax: '', email: '', notes: '' };
}

function toContactInput(detail: ContactDetail): ContactInput {
  return {
    name: detail.name,
    phone: detail.phone,
    fax: detail.fax ?? '',
    email: detail.email ?? '',
    notes: detail.notes ?? '',
  };
}

@Component({
  selector: 'app-contact-form',
  imports: [FormField, CdkDrag, CdkDragHandle, PhoneInput],
  templateUrl: './contact-form.html',
  styleUrl: './contact-form.css',
})
export class ContactForm {
  private readonly contactsData = inject(ContactsData);
  private readonly destroyRef = inject(DestroyRef);

  readonly contactId = input.required<number | 'new'>();
  readonly closed = output<void>();

  protected readonly model = signal<ContactInput>(emptyContact());
  protected readonly message = signal<FormMessage | null>(null);

  protected readonly contactForm = form(this.model, (path) => {
    disabled(path, { when: () => this.isSaved() });

    required(path.name, { message: 'Name is Required!' });
    maxLength(path.name, 50, { message: 'Name must be 50 characters or less.' });

    required(path.phone, { message: 'Phone is Required!' });
    pattern(path.phone, TEN_DIGITS, { message: 'Phone must be 10 digits.' });

    pattern(path.fax, TEN_DIGITS, { message: 'Fax must be 10 digits.' });

    maxLength(path.email, 50, { message: 'Email must be 50 characters or less.' });
    pattern(path.email, EMAIL, { message: 'Email is not valid.' });
  });

  constructor() {
    effect(() => {
      const id = this.contactId();
      this.loadContact(id);
    });
  }

  protected save(): void {
    submit(this.contactForm, async () => {
      const id = this.contactId();
      const input = this.model();
      try {
        if (id === 'new') {
          await this.contactsData.create(input);
        } else {
          await this.contactsData.update(id, input);
        }
      } catch (error) {
        this.message.set({ kind: 'error', text: readErrorText(error) });
        return;
      }
      let successText = 'Contact successfully updated';
      if (id === 'new') {
        successText = 'Contact successfully added';
      }
      this.message.set({ kind: 'success', text: successText });
      this.closeAfterDelay();
    });
  }

  protected isSaved(): boolean {
    const current = this.message();
    return current !== null && current.kind === 'success';
  }

  private closeAfterDelay(): void {
    const timer = setTimeout(() => this.closed.emit(), CLOSE_DELAY_MS);
    this.destroyRef.onDestroy(() => clearTimeout(timer));
  }

  protected cancel(): void {
    this.closed.emit();
  }

  private async loadContact(id: number | 'new'): Promise<void> {
    this.message.set(null);
    if (id === 'new') {
      this.model.set(emptyContact());
      return;
    }
    const detail = await this.contactsData.get(id);
    this.model.set(toContactInput(detail));
  }
}
