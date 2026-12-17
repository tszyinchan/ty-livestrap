/** Panel numbers and dates. The overlay clock keeps its own format. */
export function formatNumber(value: number, lang: string): string {
  return new Intl.NumberFormat(lang).format(value);
}

/** A wall-clock instant, in the active language. `timeZone` empty means the viewer zone. */
export function formatDateTime(value: Date, lang: string, timeZone?: string): string {
  return new Intl.DateTimeFormat(lang, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    timeZone: timeZone && timeZone.length > 0 ? timeZone : undefined,
  }).format(value);
}
