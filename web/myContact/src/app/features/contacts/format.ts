export function formatPhone(raw: string | null): string {
  if (raw === null || raw.length !== 10) {
    return raw ?? '';
  }
  const area = raw.slice(0, 3);
  const prefix = raw.slice(3, 6);
  const line = raw.slice(6, 10);
  return `(${area}) ${prefix}-${line}`;
}

export function digitsOf(text: string): string {
  const digits = text.replace(/[^0-9]/g, '');
  return digits.slice(0, 10);
}

export function formatPhoneAsTyped(digits: string): string {
  if (digits.length === 0) {
    return '';
  }
  const area = digits.slice(0, 3);
  const prefix = digits.slice(3, 6);
  const line = digits.slice(6, 10);
  if (digits.length <= 3) {
    return `(${area}`;
  }
  if (digits.length <= 6) {
    return `(${area}) ${prefix}`;
  }
  return `(${area}) ${prefix}-${line}`;
}

export function cursorAfterDigits(text: string, digitCount: number): number {
  if (digitCount === 0) {
    return 0;
  }
  let seen = 0;
  for (let position = 0; position < text.length; position++) {
    if (text[position] >= '0' && text[position] <= '9') {
      seen++;
      if (seen === digitCount) {
        return position + 1;
      }
    }
  }
  return text.length;
}

export function formatDate(text: string): string {
  const year = text.slice(0, 4);
  const month = text.slice(5, 7);
  const day = text.slice(8, 10);
  const hour24 = Number(text.slice(11, 13));
  const minute = text.slice(14, 16);

  const suffix = hour24 < 12 ? 'am' : 'pm';
  let hour12 = hour24 % 12;
  if (hour12 === 0) {
    hour12 = 12;
  }
  const hour = String(hour12).padStart(2, '0');

  return `${month}/${day}/${year} ${hour}:${minute} ${suffix}`;
}
