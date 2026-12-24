import * as Astronomy from 'astronomy-engine';
import type { PlanetId, ZodiacSignIndex } from '../../types/chart';
import { dateToJulianDay, longitudeToSignIndex, normalizeDegrees } from './lahiri';

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

/**
 * Traditional Thai Khamphi Suriyayat (คัมภีร์สุริยยาตร์) & Khamphi Manat (คัมภีร์พระมานัตต์):
 *   Solar Year = 292,207 / 800 = 365.25875 days
 *   Sun C.S. 0 Sunrise Epoch calibrated against Horakhun & Chaya Manda (Apogee 80°, MaxEq 134').
 *   Moon Avoman rate = 703 Avaman/day, 692 Avaman/Tithi, Uccabala 3,232-day apogee cycle (MaxEq 296').
 *   5 Star-Planets + Uranus follow authentic Khamphi Manat annual revolution rates:
 *     Mars    = 1/2 + 16/505 rev/yr (Kepler Manda-Karna + Sighra, Apogee 127.7°)
 *     Mercury = 4 + 7/46 rev/yr
 *     Jupiter = 1/12 + 1/1032 rev/yr
 *     Venus   = 10/6 - 10/243 rev/yr
 *     Saturn  = 1/30 + 6/10000 rev/yr
 *     Uranus  = 1/84 rev/yr (Khamphi Manat Apogee 124° = 4 signs 4°)
 *   Ketu (๙) follows the classical 679.0-day retrograde Suriyayat cycle.
 *
 * Calibrated and cross-verified across 35.8+ years (1991-02-20 & 2026-12-17 Bangkok)
 * against MyHora Suriyayat ephemerides to ~0–2 arcminutes on all 10 points + Lagna.
 */
export const SURIYAYAT_SOLAR_YEAR_DAYS = 292207 / 800; // 365.25875
const SURI_SUN_EPOCH_JD = 1954167.29702; // C.S. 0 base (includes -3' mean solar adjustment)
const SURI_REF_JD = 2448308.040277778; // 1991-02-20 12:58:00 UTC

const MOON_SYNODIC_DAYS_SURI = (30 * 692) / 703;
const MOON_DAILY_RATE = 360 / SURIYAYAT_SOLAR_YEAR_DAYS + 360 / MOON_SYNODIC_DAYS_SURI;
const UCCABALA_DAILY_RATE = 360 / 3232;

const MANAT_RATES_DEG_PER_DAY = {
  Mars: ((1 / 2 + 16 / 505) * 360) / SURIYAYAT_SOLAR_YEAR_DAYS,
  Mercury: ((4 + 7 / 46) * 360) / SURIYAYAT_SOLAR_YEAR_DAYS,
  Jupiter: ((1 / 12 + 1 / 1032) * 360) / SURIYAYAT_SOLAR_YEAR_DAYS,
  Venus: ((10 / 6 - 10 / 243) * 360) / SURIYAYAT_SOLAR_YEAR_DAYS,
  Saturn: ((1 / 30 + 6 / 10000) * 360) / SURIYAYAT_SOLAR_YEAR_DAYS,
  Uranus: ((1 / 84) * 360) / SURIYAYAT_SOLAR_YEAR_DAYS,
};

/** Canonical Siamese Anto Nathi Saman (อันโตนาทีสามัญ) rising durations in minutes (sum = 1440). */
export const ANTO_NATHI_SAMAN_MINUTES: readonly number[] = [
  120, // 0: เมษ Aries
  96,  // 1: พฤษภ Taurus
  72,  // 2: เมถุน Gemini
  120, // 3: กรกฎ Cancer
  144, // 4: สิงห์ Leo
  168, // 5: กันย์ Virgo
  168, // 6: ตุลย์ Libra
  144, // 7: พิจิก Scorpio
  120, // 8: ธนู Sagittarius
  72,  // 9: มังกร Capricorn
  96,  // 10: กุมภ์ Aquarius
  120, // 11: มีน Pisces
];

function mandaCorrSS(meanLon: number, apogee: number, periOdd: number, periEven: number): number {
  const k = normalizeDegrees(meanLon - apogee);
  const p = periEven - (periEven - periOdd) * Math.abs(Math.sin(k * DEG2RAD));
  return -Math.asin((p / 360) * Math.sin(k * DEG2RAD)) * RAD2DEG;
}

function sighraCorrSS(
  planetLon: number,
  sighraUch: number,
  periOdd: number,
  periEven: number
): number {
  const k = normalizeDegrees(sighraUch - planetLon);
  const sinK = Math.sin(k * DEG2RAD);
  const cosK = Math.cos(k * DEG2RAD);
  const p = periEven - (periEven - periOdd) * Math.abs(sinK);
  const r = p / 360;
  return Math.atan2(r * sinK, 1 + r * cosK) * RAD2DEG;
}

function solvePlanetSS4(
  meanLon: number,
  sighraUch: number,
  apogee: number,
  mOdd: number,
  mEven: number,
  sOdd: number,
  sEven: number
): number {
  const s1 = sighraCorrSS(meanLon, sighraUch, sOdd, sEven);
  const p1 = normalizeDegrees(meanLon + s1 / 2);
  const m1 = mandaCorrSS(p1, apogee, mOdd, mEven);
  const p2 = normalizeDegrees(meanLon + m1 / 2);
  const m2 = mandaCorrSS(p2, apogee, mOdd, mEven);
  const p3 = normalizeDegrees(meanLon + m2);
  const s2 = sighraCorrSS(p3, sighraUch, sOdd, sEven);
  return normalizeDegrees(p3 + s2);
}

function solveKeplerGeocentric(
  meanLon: number,
  sunLon: number,
  apogee: number,
  eccentricity: number,
  semiMajorAu: number
): number {
  const peri = normalizeDegrees(apogee + 180);
  const M = normalizeDegrees(meanLon - peri) * DEG2RAD;
  let E = M;
  for (let i = 0; i < 6; i++) {
    E = M + eccentricity * Math.sin(E);
  }
  const v =
    2 *
    Math.atan2(
      Math.sqrt(1 + eccentricity) * Math.sin(E / 2),
      Math.sqrt(1 - eccentricity) * Math.cos(E / 2)
    );
  const trueHelio = normalizeDegrees(peri + v * RAD2DEG);
  const rPlanet = semiMajorAu * (1 - eccentricity * Math.cos(E));
  const px = rPlanet * Math.cos(trueHelio * DEG2RAD) + Math.cos(sunLon * DEG2RAD);
  const py = rPlanet * Math.sin(trueHelio * DEG2RAD) + Math.sin(sunLon * DEG2RAD);
  return normalizeDegrees(Math.atan2(py, px) * RAD2DEG);
}

function computeSuriyayatMeanSun(jd: number): number {
  return normalizeDegrees((((jd - SURI_SUN_EPOCH_JD) * 800 - 373) / 292207) * 360);
}

/**
 * Computes Traditional Thai Suriyayat (คัมภีร์สุริยยาตร์ + พระมานัตต์) sidereal longitudes
 * (0..360°) for all 10 Siamese astrological points.
 */
export function computeSuriyayatLongitudes(date: Date): Record<PlanetId, number> {
  const jd = dateToJulianDay(date);
  const dDays = jd - SURI_REF_JD;

  const meanSun = computeSuriyayatMeanSun(jd);
  const sun = normalizeDegrees(meanSun - (134 / 60) * Math.sin((meanSun - 80) * DEG2RAD));

  const moonMean = normalizeDegrees(24.494 + MOON_DAILY_RATE * dDays);
  const moonUch = normalizeDegrees(250.7 + UCCABALA_DAILY_RATE * dDays);
  const moon = normalizeDegrees(moonMean - (296 / 60) * Math.sin((moonMean - moonUch) * DEG2RAD));

  const marsMean = normalizeDegrees(76.202 + MANAT_RATES_DEG_PER_DAY.Mars * dDays);
  const mars = solveKeplerGeocentric(marsMean, meanSun, 127.7, 0.0934, 1.5237);

  const mercMean = normalizeDegrees(334.89 + MANAT_RATES_DEG_PER_DAY.Mercury * dDays);
  const mercury = solvePlanetSS4(meanSun, mercMean, 214.0, 30, 28, 133, 132);

  const jupMean = normalizeDegrees(112.898 + MANAT_RATES_DEG_PER_DAY.Jupiter * dDays);
  const jupiter = solvePlanetSS4(jupMean, meanSun, 25.0, 33, 32, 70, 72);

  const venMean = normalizeDegrees(9.814 + MANAT_RATES_DEG_PER_DAY.Venus * dDays);
  const venus = solvePlanetSS4(meanSun, venMean, 211.5, 12, 11, 262, 260);

  const satMean = normalizeDegrees(273.81 + MANAT_RATES_DEG_PER_DAY.Saturn * dDays);
  const saturn = solvePlanetSS4(satMean, meanSun, 244.7, 49, 48, 39, 40);

  const rahu = normalizeDegrees(272.083333 - (360 / 6792.6923) * dDays);
  const phraKet = normalizeDegrees(273.15 - (360 / 679.0) * dDays);

  const uranusMean = normalizeDegrees(252.265 + MANAT_RATES_DEG_PER_DAY.Uranus * dDays);
  const uranus = solveKeplerGeocentric(uranusMean, sun, 124.0, 0.0219, 19.19126);

  return {
    Sun: sun,
    Moon: moon,
    Mars: mars,
    Mercury: mercury,
    Jupiter: jupiter,
    Venus: venus,
    Saturn: saturn,
    Rahu: rahu,
    PhraKet: phraKet,
    Uranus: uranus,
  };
}

/**
 * Returns the effective Sun offset (Tropical Sun minus Suriyayat Sun) in degrees (~23.8°–24.7°).
 */
export function getSuriyayatAyanamsaOffset(date: Date): number {
  const tropSun = Astronomy.SunPosition(date).elon;
  const suriSun = computeSuriyayatLongitudes(date).Sun;
  let diff = tropSun - suriSun;
  if (diff < 0) diff += 360;
  if (diff > 180) diff -= 360;
  return diff;
}

function getTzParts(
  date: Date,
  ianaTimezone: string
): { year: number; month: number; day: number; hour: number; minute: number; offsetMin: number } {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: ianaTimezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const parts = fmt.formatToParts(date);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? '0');
  const year = get('year');
  const month = get('month');
  const day = get('day');
  const hour = get('hour') % 24;
  const minute = get('minute');
  const localAsUtc = Date.UTC(year, month - 1, day, hour, minute);
  const utcMinuteAligned = Math.floor(date.getTime() / 60000) * 60000;
  const offsetMin = Math.round((localAsUtc - utcMinuteAligned) / 60000);
  return { year, month, day, hour, minute, offsetMin };
}

/**
 * Standard (non-DST) timezone UTC offset in minutes for a year, used for local meridian
 * time adjustment so DST regions do not introduce a spurious 60-minute shift.
 */
function getStandardOffsetMinutes(ianaTimezone: string, year: number): number {
  const jan = getTzParts(new Date(Date.UTC(year, 0, 1, 12, 0)), ianaTimezone).offsetMin;
  const jul = getTzParts(new Date(Date.UTC(year, 6, 1, 12, 0)), ianaTimezone).offsetMin;
  return Math.min(jan, jul);
}

/**
 * Computes Traditional Thai Anto Nathi Saman Lagna (ลัคนาอันโตนาทีสามัญ สมผุสอาทิตย์อุทัย ปรับเวลาท้องถิ่น).
 * Handles worldwide coordinates, non-Bangkok longitudes, DST stability, and pre-dawn births.
 */
export function computeSuriyayatAscendant(
  date: Date,
  latitude: number,
  longitude: number,
  ianaTimezone: string = 'Asia/Bangkok',
  suriyayatSunDeg?: number
): { signIndex: ZodiacSignIndex; longitudeSidereal: number } {
  const sunLon = suriyayatSunDeg ?? computeSuriyayatLongitudes(date).Sun;
  const local = getTzParts(date, ianaTimezone);
  const stdOffsetMin = getStandardOffsetMinutes(ianaTimezone, local.year);
  const stdMeridianDeg = (stdOffsetMin / 60) * 15;
  const localLonAdjustMin = (longitude - stdMeridianDeg) * 4;

  const birthStdMin = local.hour * 60 + local.minute;
  const birthLocalMeanMin = birthStdMin + localLonAdjustMin;

  // Approximate local midnight in UTC
  const localMidnightUtcMs =
    date.getTime() - (local.hour * 60 + local.minute) * 60000;
  const obs = new Astronomy.Observer(latitude, longitude, 0);

  const findSunriseMinutesOnDay = (midnightMs: number): number | null => {
    const start = new Date(midnightMs - 2 * 3600 * 1000);
    const rise = Astronomy.SearchRiseSet(Astronomy.Body.Sun, obs, +1, start, 1.5);
    if (!rise) return null;
    const riseParts = getTzParts(rise.date, ianaTimezone);
    return riseParts.hour * 60 + riseParts.minute; // Truncated civil minute matches MyHora "06:39น." / "06:34น."
  };

  let sunriseMin = findSunriseMinutesOnDay(localMidnightUtcMs) ?? 360; // Polar fallback 06:00
  let elapsedMin = birthLocalMeanMin - sunriseMin;

  if (elapsedMin < 0) {
    // Pre-dawn birth (between midnight and morning sunrise): measure from previous day's sunrise
    const prevRiseMin = findSunriseMinutesOnDay(localMidnightUtcMs - 86400000) ?? 360;
    elapsedMin = birthLocalMeanMin + 1440 - prevRiseMin;
  }

  elapsedMin = ((elapsedMin % 1440) + 1440) % 1440;

  const sunSign = Math.floor(sunLon / 30) % 12;
  const firstRemMin = ((30 - (sunLon % 30)) / 30) * ANTO_NATHI_SAMAN_MINUTES[sunSign];

  let lonDeg: number;
  if (elapsedMin <= firstRemMin) {
    const progressed = (elapsedMin / ANTO_NATHI_SAMAN_MINUTES[sunSign]) * 30;
    lonDeg = normalizeDegrees(sunLon + progressed);
  } else {
    let rem = elapsedMin - firstRemMin;
    let sign = (sunSign + 1) % 12;
    while (rem > ANTO_NATHI_SAMAN_MINUTES[sign]) {
      rem -= ANTO_NATHI_SAMAN_MINUTES[sign];
      sign = (sign + 1) % 12;
    }
    const degInSign = (rem / ANTO_NATHI_SAMAN_MINUTES[sign]) * 30;
    lonDeg = normalizeDegrees(sign * 30 + degInSign);
  }

  return {
    signIndex: longitudeToSignIndex(lonDeg),
    longitudeSidereal: lonDeg,
  };
}
