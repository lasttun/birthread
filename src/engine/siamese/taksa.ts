import type {
  HouseLordVector,
  HouseNumber,
  TaksaPlanetId,
  TaksaRole,
  TaksaState,
  WaiJornState,
} from '../../types/chart';

/**
 * Clockwise 8-Direction Taksa Ring (ทักษา 8 ทิศ):
 * ๑(Sun) -> ๒(Moon) -> ๓(Mars) -> ๔(Mercury) -> ๗(Saturn) -> ๕(Jupiter) -> ๘(Rahu) -> ๖(Venus)
 */
export const TAKSA_RING: TaksaPlanetId[] = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Saturn',
  'Jupiter',
  'Rahu',
  'Venus',
];

export const TAKSA_ROLES_ORDER: TaksaRole[] = [
  'Borivan',
  'Ayu',
  'Dech',
  'Sri',
  'Mula',
  'Utsaha',
  'Montri',
  'Kalakini',
];

const SOLAR_DAY_TO_PLANET: Record<1 | 2 | 3 | 4 | 5 | 6 | 7 | 8, TaksaPlanetId> = {
  1: 'Sun',
  2: 'Moon',
  3: 'Mars',
  4: 'Mercury',
  5: 'Jupiter',
  6: 'Venus',
  7: 'Saturn',
  8: 'Rahu', // Wednesday Night
};

function buildTaksaState(startRingIndex: number): TaksaState {
  const roles = {} as Record<TaksaRole, TaksaPlanetId>;
  const planetToRole = {} as Record<TaksaPlanetId, TaksaRole>;

  for (let i = 0; i < 8; i++) {
    const role = TAKSA_ROLES_ORDER[i];
    const planet = TAKSA_RING[(startRingIndex + i) % 8];
    roles[role] = planet;
    planetToRole[planet] = role;
  }

  return {
    ruler: TAKSA_RING[startRingIndex % 8],
    roles,
    planetToRole,
  };
}

export function computeNatalTaksa(solarDayIndex: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8): TaksaState {
  const birthPlanet = SOLAR_DAY_TO_PLANET[solarDayIndex];
  const startIdx = TAKSA_RING.indexOf(birthPlanet);
  return buildTaksaState(startIdx);
}

/**
 * Converts completed age in whole years (อายุเต็ม) to Thai counting age (อายุย่าง):
 * 0 completed years (newborn) = countingAge 1 (Borivan / House 1 Tanu)
 * 1 completed year = countingAge 2 (Ayu / House 2 Kadumpha)
 */
export function toThaiCountingAge(completedAgeYears: number): number {
  return Math.max(0, Math.floor(completedAgeYears)) + 1;
}

/**
 * Yearly Taksa (ทักษาจรประจำปี):
 * Counts by Thai counting age (อายุย่าง = completedAge + 1), stepping 1 position clockwise per year
 * starting with countingAge 1 = Borivan (step 0).
 */
export function computeYearlyTaksa(
  solarDayIndex: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8,
  completedAgeYears: number
): TaksaState {
  const birthPlanet = SOLAR_DAY_TO_PLANET[solarDayIndex];
  const startIdx = TAKSA_RING.indexOf(birthPlanet);
  const countingAge = toThaiCountingAge(completedAgeYears);
  const steps = countingAge - 1;
  return buildTaksaState((startIdx + steps) % 8);
}

/**
 * 12-Year House Activation (วัยจร 12 ปี — Acharn Chian Signature Timing):
 * Uses Thai counting age (อายุย่าง) advancing clockwise through houses 1 -> 12 for all natives:
 * countingAge 1 -> H1 (Tanu), countingAge 2 -> H2 (Kadumpha), ..., countingAge 13 -> H1 (Tanu).
 */
export function computeWaiJorn(
  completedAgeYears: number,
  houseLords: Record<HouseNumber, HouseLordVector>
): WaiJornState {
  const safeAge = Math.max(0, Math.floor(completedAgeYears));
  const countingAge = toThaiCountingAge(safeAge);
  const activeHouse = (((countingAge - 1) % 12) + 1) as HouseNumber;
  const activatedLord = houseLords[activeHouse].lord;

  return {
    ageYears: safeAge,
    countingAge,
    activeHouse,
    activatedLord,
    ruleId: `WAIJORN_H${activeHouse}_LORD_${activatedLord.toUpperCase()}`,
  };
}
