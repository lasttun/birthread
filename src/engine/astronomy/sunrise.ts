import * as Astronomy from 'astronomy-engine';
import type { SolarDayReceipt } from '../../types/chart';

/**
 * Extracts local civil weekday (0=Sun..6=Sat) and local hour/minute
 * in the target IANA timezone using native Intl.DateTimeFormat.
 */
function getLocalCivilParts(date: Date, ianaTimezone: string): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  weekday: number;
} {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: ianaTimezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    weekday: 'short',
    hour12: false,
  });
  const parts = formatter.formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '0';
  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  return {
    year: Number(get('year')),
    month: Number(get('month')),
    day: Number(get('day')),
    hour: Number(get('hour')) % 24,
    minute: Number(get('minute')),
    weekday: weekdayMap[get('weekday')] ?? 0,
  };
}

/**
 * Computes the Siamese Solar Astrological Day (1=Sun..7=Sat, 8=Wednesday Night Rahu)
 * using True Local Sunrise & Sunset via astronomy-engine (with 06:00/18:00 polar fallback).
 */
export function computeSolarDayReceipt(
  birthUtc: Date,
  latitude: number,
  longitude: number,
  ianaTimezone: string,
  birthTimeKnown: boolean
): SolarDayReceipt {
  const local = getLocalCivilParts(birthUtc, ianaTimezone);
  const civilWeekday = local.weekday;

  // Approximate local midnight in UTC by subtracting local elapsed hours/minutes
  const approxLocalMidnightMs =
    birthUtc.getTime() - (local.hour * 60 + local.minute) * 60 * 1000;
  const searchStart = new Date(approxLocalMidnightMs - 2 * 3600 * 1000);
  const observer = new Astronomy.Observer(latitude, longitude, 0);

  const riseTime = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, +1, searchStart, 1.5);
  const setTime = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, -1, searchStart, 1.5);

  const usedPolarFallback = !riseTime || !setTime;
  const localSunriseIso = riseTime ? riseTime.date.toISOString() : null;
  const localSunsetIso = setTime ? setTime.date.toISOString() : null;

  let shiftedBeforeSunrise = false;
  let isAfterSunset = false;

  if (birthTimeKnown) {
    if (!usedPolarFallback && riseTime && setTime) {
      shiftedBeforeSunrise = birthUtc.getTime() < riseTime.date.getTime();
      isAfterSunset = birthUtc.getTime() >= setTime.date.getTime();
    } else {
      shiftedBeforeSunrise = local.hour < 6;
      isAfterSunset = local.hour >= 18;
    }
  }

  // Astrological weekday (0=Sun..6=Sat)
  const astroWeekday = shiftedBeforeSunrise ? (civilWeekday + 6) % 7 : civilWeekday;

  // Wednesday Night (Rahu = 8): Wednesday after sunset OR early Thursday before sunrise
  const isWednesdayNight =
    birthTimeKnown && astroWeekday === 3 && (isAfterSunset || shiftedBeforeSunrise);

  const solarDayIndex = (isWednesdayNight ? 8 : astroWeekday + 1) as
    | 1
    | 2
    | 3
    | 4
    | 5
    | 6
    | 7
    | 8;

  return {
    civilWeekday,
    solarDayIndex,
    localSunriseIso,
    localSunsetIso,
    usedPolarFallback,
    shiftedBeforeSunrise,
    isWednesdayNight,
  };
}
