import * as Astronomy from 'astronomy-engine';
import type {
  EphemerisSystem,
  PlanetId,
  PlanetaryMotionState,
  PlanetaryNature,
} from '../../types/chart';
import {
  computeMeanRahuSidereal,
  computeThaiKetuSidereal,
  tropicalToSidereal,
} from './lahiri';
import { computeSuriyayatLongitudes } from './suriyayat';

export const THAI_NUMERALS: Record<
  PlanetId,
  '๑' | '๒' | '๓' | '๔' | '๕' | '๖' | '๗' | '๘' | '๙' | '๐'
> = {
  Sun: '๑',
  Moon: '๒',
  Mars: '๓',
  Mercury: '๔',
  Jupiter: '๕',
  Venus: '๖',
  Saturn: '๗',
  Rahu: '๘',
  PhraKet: '๙',
  Uranus: '๐',
};

/**
 * Traditional Siamese planetary temperament:
 * ศุภเคราะห์ (Benefics): ๒ Moon, ๔ Mercury, ๕ Jupiter, ๖ Venus
 * บาปเคราะห์ (Malefics): ๑ Sun, ๓ Mars, ๗ Saturn, ๘ Rahu, ๙ PhraKet, ๐ Uranus
 */
export const PLANETARY_NATURE: Record<PlanetId, PlanetaryNature> = {
  Sun: 'Malefic',
  Moon: 'Benefic',
  Mars: 'Malefic',
  Mercury: 'Benefic',
  Jupiter: 'Benefic',
  Venus: 'Benefic',
  Saturn: 'Malefic',
  Rahu: 'Malefic',
  PhraKet: 'Malefic',
  Uranus: 'Malefic',
};

const STATIONARY_THRESHOLD_DEG: Partial<Record<PlanetId, number>> = {
  Mars: 0.04,
  Mercury: 0.05,
  Venus: 0.04,
  Jupiter: 0.015,
  Saturn: 0.008,
  Uranus: 0.003,
};

const FAST_THRESHOLD_DEG: Partial<Record<PlanetId, number>> = {
  Mars: 0.7,
  Mercury: 1.7,
  Venus: 1.22,
  Jupiter: 0.16,
  Saturn: 0.09,
  Uranus: 0.04,
};

function signedAngleDelta(toDeg: number, fromDeg: number): number {
  let d = (toDeg - fromDeg) % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

/**
 * Computes True Geocentric Tropical Ecliptic Longitude of Date (ECT),
 * corrected for both precession and nutation via Astronomy.Rotation_EQJ_ECT.
 */
function getGeocentricTropicalLongitude(body: Astronomy.Body, date: Date): number {
  if (body === Astronomy.Body.Sun) {
    return Astronomy.SunPosition(date).elon;
  }
  if (body === Astronomy.Body.Moon) {
    return Astronomy.EclipticGeoMoon(date).lon;
  }
  const geoVec = Astronomy.GeoVector(body, date, true);
  const rot = Astronomy.Rotation_EQJ_ECT(date);
  const ectVec = Astronomy.RotateVector(rot, geoVec);
  const deg = (Math.atan2(ectVec.y, ectVec.x) * 180) / Math.PI;
  return deg < 0 ? deg + 360 : deg;
}

/**
 * Computes Sidereal longitudes (0..360°) for all 10 Siamese Astrological Points.
 * Defaults to Traditional Thai Suriyayat ('suriyayat'), with 'lahiri' available as an option.
 */
export function computeSiderealLongitudes(
  date: Date,
  ephemeris: EphemerisSystem = 'suriyayat'
): Record<PlanetId, number> {
  if (ephemeris === 'suriyayat') {
    return computeSuriyayatLongitudes(date);
  }
  return {
    Sun: tropicalToSidereal(getGeocentricTropicalLongitude(Astronomy.Body.Sun, date), date),
    Moon: tropicalToSidereal(getGeocentricTropicalLongitude(Astronomy.Body.Moon, date), date),
    Mars: tropicalToSidereal(getGeocentricTropicalLongitude(Astronomy.Body.Mars, date), date),
    Mercury: tropicalToSidereal(
      getGeocentricTropicalLongitude(Astronomy.Body.Mercury, date),
      date
    ),
    Jupiter: tropicalToSidereal(
      getGeocentricTropicalLongitude(Astronomy.Body.Jupiter, date),
      date
    ),
    Venus: tropicalToSidereal(getGeocentricTropicalLongitude(Astronomy.Body.Venus, date), date),
    Saturn: tropicalToSidereal(
      getGeocentricTropicalLongitude(Astronomy.Body.Saturn, date),
      date
    ),
    Rahu: computeMeanRahuSidereal(date),
    PhraKet: computeThaiKetuSidereal(date),
    Uranus: tropicalToSidereal(
      getGeocentricTropicalLongitude(Astronomy.Body.Uranus, date),
      date
    ),
  };
}

export interface PlanetaryDynamics {
  dailyMotionDeg: number;
  motionState: PlanetaryMotionState;
  isCombust: boolean;
}

/**
 * Computes daily sidereal velocity (degrees/day), Siamese motion state
 * (Direct / Retrograde พักร์ / Stationary มนท์ / Fast เสริด), and solar combustion (ดาวดับ).
 */
export function computePlanetaryDynamics(
  date: Date,
  longitudes: Record<PlanetId, number>,
  ephemeris: EphemerisSystem = 'suriyayat'
): Record<PlanetId, PlanetaryDynamics> {
  const halfDayMs = 12 * 3600 * 1000;
  const tMinus = new Date(date.getTime() - halfDayMs);
  const tPlus = new Date(date.getTime() + halfDayMs);

  const lonsMinus = computeSiderealLongitudes(tMinus, ephemeris);
  const lonsPlus = computeSiderealLongitudes(tPlus, ephemeris);
  const sunLon = longitudes.Sun;

  const result = {} as Record<PlanetId, PlanetaryDynamics>;

  for (const id of Object.keys(longitudes) as PlanetId[]) {
    if (id === 'Rahu' || id === 'PhraKet') {
      result[id] = {
        dailyMotionDeg: Number(signedAngleDelta(lonsPlus[id], lonsMinus[id]).toFixed(4)),
        motionState: 'Retrograde',
        isCombust: false,
      };
      continue;
    }

    const dailyMotionDeg = Number(signedAngleDelta(lonsPlus[id], lonsMinus[id]).toFixed(4));
    let motionState: PlanetaryMotionState = 'Direct';

    if (id !== 'Sun' && id !== 'Moon') {
      const statThresh = STATIONARY_THRESHOLD_DEG[id] ?? 0.02;
      const fastThresh = FAST_THRESHOLD_DEG[id] ?? 99;
      if (Math.abs(dailyMotionDeg) <= statThresh) {
        motionState = 'Stationary';
      } else if (dailyMotionDeg < -statThresh) {
        motionState = 'Retrograde';
      } else if (dailyMotionDeg >= fastThresh) {
        motionState = 'Fast';
      }
    }

    const sunDist = Math.abs(signedAngleDelta(longitudes[id], sunLon));
    const isRetro = motionState === 'Retrograde';
    let combustOrb = 0;
    if (id === 'Moon') combustOrb = 12;
    else if (id === 'Mars') combustOrb = 17;
    else if (id === 'Mercury') combustOrb = isRetro ? 12 : 14;
    else if (id === 'Jupiter') combustOrb = 11;
    else if (id === 'Venus') combustOrb = isRetro ? 8 : 10;
    else if (id === 'Saturn') combustOrb = 15;

    result[id] = {
      dailyMotionDeg,
      motionState,
      isCombust: id !== 'Sun' && id !== 'Uranus' && sunDist <= combustOrb,
    };
  }

  return result;
}
