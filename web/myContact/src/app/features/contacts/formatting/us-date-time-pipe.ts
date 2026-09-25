import { Pipe, PipeTransform } from '@angular/core';
import { formatDate } from './format';

@Pipe({ name: 'usDateTime' })
export class UsDateTimePipe implements PipeTransform {
  transform(text: string): string {
    return formatDate(text);
  }
}
