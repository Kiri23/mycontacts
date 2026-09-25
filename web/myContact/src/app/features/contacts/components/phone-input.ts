import { Component, input, model, output } from '@angular/core';
import { FormValueControl, transformedValue } from '@angular/forms/signals';
import { cursorAfterDigits, digitsOf, formatPhoneAsTyped } from '../formatting/format';

@Component({
  selector: 'app-phone-input',
  template: `<input
    #box
    type="tel"
    [id]="inputId()"
    [value]="rawValue()"
    [disabled]="disabled()"
    (input)="onInput(box)"
    (blur)="touch.emit()"
  />`,
  styles: `
    :host {
      display: block;
    }
    input {
      box-sizing: border-box;
      width: 100%;
      padding: 5px 6px;
      font: inherit;
      background: #f3f3f3;
      border: 1px solid #dddddd;
      border-radius: 2px;
    }
  `,
})
export class PhoneInput implements FormValueControl<string> {
  readonly value = model.required<string>();
  readonly touch = output<void>();
  readonly disabled = input(false);
  readonly inputId = input('');

  protected readonly rawValue = transformedValue(this.value, {
    parse: (text: string) => ({ value: digitsOf(text) }),
    format: (digits: string) => formatPhoneAsTyped(digits),
  });

  protected onInput(box: HTMLInputElement): void {
    const typed = box.value;
    const cursor = box.selectionStart ?? typed.length;
    const digitsBeforeCursor = digitsOf(typed.slice(0, cursor)).length;

    const formatted = formatPhoneAsTyped(digitsOf(typed));
    this.rawValue.set(formatted);

    box.value = formatted;
    const newCursor = cursorAfterDigits(formatted, digitsBeforeCursor);
    box.setSelectionRange(newCursor, newCursor);
  }
}
