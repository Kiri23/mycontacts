import { Pipe, PipeTransform } from '@angular/core';
import { formatPhone } from './format';

@Pipe({ name: 'phoneMask' })
export class PhoneMask implements PipeTransform {
  transform(raw: string | null): string {
    return formatPhone(raw);
  }
}
