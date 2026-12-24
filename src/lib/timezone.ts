/**
 * Converts local wall-clock birth date + time in an IANA timezone to exact UTC ISO,
 * accurately respecting historical Daylight Saving Time (DST) via Intl.DateTimeFormat.
 */
export function localTimeToUtcIso(
  dateStr: string,
  timeStr: string,
  timeZone: string
): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = timeStr.split(':').map(Number);
  const guessMs = Date.UTC(y, m - 1, d, hh, mm, 0);

  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const getOffsetMs = (ms: number): number => {
    const parts = fmt.formatToParts(new Date(ms));
    const v = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
    const tzWallMs = Date.UTC(
      v('year'),
      v('month') - 1,
      v('day'),
      v('hour') % 24,
      v('minute'),
      v('second')
    );
    return tzWallMs - ms;
  };

  const offset1 = getOffsetMs(guessMs);
  const refined = guessMs - offset1;
  const offset2 = getOffsetMs(refined);
  return new Date(guessMs - offset2).toISOString();
}

export function formatUtcInTimezone(utcIso: string | null, timeZone: string): string {
  if (!utcIso) return 'N/A';
  return new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(utcIso));
}
