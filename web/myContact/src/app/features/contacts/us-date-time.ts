import { Pipe, PipeTransform } from '@angular/core';
import { formatDate } from './format';

@Pipe({ name: 'usDateTime' })
export class UsDateTime implements PipeTransform {
  transform(text: string): string {
    return formatDate(text);
  }
}
