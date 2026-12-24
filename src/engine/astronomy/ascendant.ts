import * as Astronomy from 'astronomy-engine';
import type { EphemerisSystem, ZodiacSignIndex } from '../../types/chart';
import {
  dateToJulianDay,
  longitudeToSignIndex,
  normalizeDegrees,
  tropicalToSidereal,
} from './lahiri';
import { computeSuriyayatAscendant } from './suriyayat';

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

/**
 * Computes true obliquity of the ecliptic (degrees) for a given UTC Date.
 */
function getObliquityDegrees(date: Date): number {
  const T = (dateToJulianDay(date) - 2451545.0) / 36525.0;
  return 23.4392911 - 0.013004167 * T - 1.63889e-7 * T * T + 5.03611e-7 * T * T * T;
}

/**
 * Computes the Sidereal Ascendant (Lagna / ลัคนา):
 *   - 'suriyayat' (default): Traditional Thai Anto Nathi Saman (อันโตนาทีสามัญ สมผุสอาทิตย์อุทัย ปรับเวลาท้องถิ่น)
 *   - 'lahiri': True-Horizon astronomical Lagna under Lahiri Sidereal ayanamsa
 */
export function computeAscendantSidereal(
  date: Date,
  latitude: number,
  longitude: number,
  ephemeris: EphemerisSystem = 'suriyayat',
  ianaTimezone: string = 'Asia/Bangkok',
  suriyayatSunDeg?: number
): { signIndex: ZodiacSignIndex; longitudeSidereal: number } {
  if (ephemeris === 'suriyayat') {
    return computeSuriyayatAscendant(date, latitude, longitude, ianaTimezone, suriyayatSunDeg);
  }

  const gmstHours = Astronomy.SiderealTime(date);
  const lstDeg = normalizeDegrees(gmstHours * 15 + longitude);
  const lstRad = lstDeg * DEG2RAD;
  const latRad = latitude * DEG2RAD;
  const epsRad = getObliquityDegrees(date) * DEG2RAD;

  // Spherical trigonometry for Eastern Horizon (Ascendant)
  const y = Math.cos(lstRad);
  const x = -(Math.sin(epsRad) * Math.tan(latRad) + Math.cos(epsRad) * Math.sin(lstRad));
  const ascTropical = normalizeDegrees(Math.atan2(y, x) * RAD2DEG);

  const longitudeSidereal = tropicalToSidereal(ascTropical, date);
  const signIndex = longitudeToSignIndex(longitudeSidereal);

  return { signIndex, longitudeSidereal };
}
