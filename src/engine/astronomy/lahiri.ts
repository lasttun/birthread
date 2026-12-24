import type { ZodiacSignIndex } from '../../types/chart';

const J2000_JD = 2451545.0;
const DAYS_PER_JULIAN_CENTURY = 36525.0;

/**
 * Lahiri (Chitra Paksha) Ayanamsa at J2000.0 (2000-01-01 12:00 TT):
 * 23° 51' 11.76" = 23.85326667°
 */
const LAHIRI_J2000_DEG = 23.85326667;

/**
 * Siamese Phra Ket (เกตุไทย ๙) retrograde cycle:
 * Period = 679.348 days per 360° (~1/10th of Rahu's nodal period).
 * Calibrated directly against verified MyHora benchmark:
 * 1991-02-20T12:58:00Z (JD 2448308.040277778) -> Capricorn 03° 09' (273.15°).
 */
export const THAI_KETU_PERIOD_DAYS = 679.348;
export const THAI_KETU_EPOCH_JD = 2448308.040277778;
export const THAI_KETU_EPOCH_LON = 273.15;

export function normalizeDegrees(deg: number): number {
  const mod = deg % 360;
  return mod < 0 ? mod + 360 : mod;
}

export function dateToJulianDay(date: Date): number {
  return date.getTime() / 86400000.0 + 2440587.5;
}

export function getLahiriAyanamsa(date: Date): number {
  const jd = dateToJulianDay(date);
  const T = (jd - J2000_JD) / DAYS_PER_JULIAN_CENTURY;
  const precessionDeg = 1.39697128 * T + 0.0003086 * T * T;
  return LAHIRI_J2000_DEG + precessionDeg;
}

export function tropicalToSidereal(tropicalDeg: number, date: Date): number {
  return normalizeDegrees(tropicalDeg - getLahiriAyanamsa(date));
}

export function longitudeToSignIndex(siderealLon: number): ZodiacSignIndex {
  return (Math.floor(normalizeDegrees(siderealLon) / 30) % 12) as ZodiacSignIndex;
}

export function longitudeToNavamsaSignIndex(siderealLon: number): ZodiacSignIndex {
  const partIndex = Math.floor(normalizeDegrees(siderealLon) / (10 / 3));
  return (partIndex % 12) as ZodiacSignIndex;
}

export function computeMeanRahuSidereal(date: Date): number {
  const jd = dateToJulianDay(date);
  const T = (jd - J2000_JD) / DAYS_PER_JULIAN_CENTURY;
  const meanNodeTropical =
    125.0445479 -
    1934.1362891 * T +
    0.0020754 * T * T +
    (T * T * T) / 467441.0 -
    (T * T * T * T) / 60616000.0;
  return tropicalToSidereal(meanNodeTropical, date);
}

export function computeThaiKetuSidereal(date: Date): number {
  const jd = dateToJulianDay(date);
  const deltaDays = jd - THAI_KETU_EPOCH_JD;
  const degPerDay = 360.0 / THAI_KETU_PERIOD_DAYS;
  return normalizeDegrees(THAI_KETU_EPOCH_LON - deltaDays * degPerDay);
}
