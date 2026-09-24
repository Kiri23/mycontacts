export function formatPhone(raw: string | null): string {
  if (raw === null || raw.length !== 10) {
    return raw ?? '';
  }
  const area = raw.slice(0, 3);
  const prefix = raw.slice(3, 6);
  const line = raw.slice(6, 10);
  return `(${area}) ${prefix}-${line}`;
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
