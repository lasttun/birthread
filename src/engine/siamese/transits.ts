import type {
  EphemerisSystem,
  HouseLordVector,
  HouseNumber,
  PlanetId,
  PlanetPlacement,
  TransitPlanetState,
  TransitSnapshot,
  WaiJornState,
  ZodiacSignIndex,
} from '../../types/chart';
import {
  computePlanetaryDynamics,
  computeSiderealLongitudes,
  THAI_NUMERALS,
} from '../astronomy/ephemeris';
import { longitudeToSignIndex } from '../astronomy/lahiri';
import { computeWholeSignHouse } from './lordship';

type MajorTransitId = 'Jupiter' | 'Saturn' | 'Rahu' | 'Uranus';
const MAJOR_TRANSIT_PLANETS: MajorTransitId[] = ['Jupiter', 'Saturn', 'Rahu', 'Uranus'];

const PLANET_DISPLAY: Record<MajorTransitId, string> = {
  Jupiter: 'Jupiter (๕)',
  Saturn: 'Saturn (๗)',
  Rahu: 'Rahu (๘)',
  Uranus: 'Uranus (๐)',
};

function houseDistance(fromHouse: HouseNumber, toHouse: HouseNumber): number {
  return ((toHouse - fromHouse + 12) % 12) + 1;
}

/**
 * Computes Acharn Chian's live Major Transits ("เทคนิคการพยากรณ์จร ฉบับทางด่วน"):
 * Tracks Jupiter (๕), Saturn (๗), Rahu (๘), and Uranus (๐) together with each planet's
 * Natal House Ownership (เป็นเจ้าเรือนภพอะไรในดวงเดิม) and Natal Strength against
 * Natal Lagna, active Wai Jorn House (ลัคนาวัย), and key Natal House Lords.
 */
export function computeAcharnChianTransits(
  targetDate: Date,
  ascendantSignIndex: ZodiacSignIndex | null,
  natalPlanets: Record<PlanetId, PlanetPlacement>,
  houseLords: Record<HouseNumber, HouseLordVector> | null,
  waiJorn: WaiJornState | null,
  ephemeris: EphemerisSystem = 'suriyayat'
): TransitSnapshot {
  const lons = computeSiderealLongitudes(targetDate, ephemeris);
  const dyns = computePlanetaryDynamics(targetDate, lons, ephemeris);

  const planets = {} as Record<MajorTransitId, TransitPlanetState>;
  const highlights: string[] = [];

  for (const id of MAJOR_TRANSIT_PLANETS) {
    const lon = Number(lons[id].toFixed(4));
    const signIndex = longitudeToSignIndex(lon);
    const motionState = dyns[id].motionState;
    const natalHouse =
      ascendantSignIndex !== null
        ? computeWholeSignHouse(signIndex, ascendantSignIndex)
        : null;

    const ownsNatalHouses: HouseNumber[] = [];
    if (houseLords && id !== 'Uranus') {
      for (let h = 1; h <= 12; h++) {
        const hn = h as HouseNumber;
        if (houseLords[hn].lord === id) {
          ownsNatalHouses.push(hn);
        }
      }
    }

    const natalPlacement = natalPlanets[id];
    const natalPlacementHouse = natalPlacement.house;
    const natalDignities = natalPlacement.dignities;
    const natalRoleTag =
      ownsNatalHouses.length > 0
        ? ` (natal lord of ${ownsNatalHouses.map((h) => `H${h}`).join(' & ')})`
        : '';

    const hitSummary: string[] = [];
    let hitsNatalLagna = false;
    let hitsWaiJornHouse = false;

    if (natalHouse !== null) {
      hitSummary.push(`Transiting H${natalHouse}${natalRoleTag}`);

      // 1. Check Natal Lagna (H1) hits
      if (natalHouse === 1) {
        hitsNatalLagna = true;
        hitSummary.push('Conjunct Natal Lagna (H1)');
        highlights.push(
          `${PLANET_DISPLAY[id]}${natalRoleTag} is transiting directly over your H1 Self (Lagna).`
        );
      } else if (natalHouse === 7) {
        hitsNatalLagna = true;
        hitSummary.push('Opposing Natal Lagna from H7');
        highlights.push(
          `${PLANET_DISPLAY[id]}${natalRoleTag} in H7 directly opposes your Natal Lagna.`
        );
      } else if (id === 'Jupiter' && (natalHouse === 5 || natalHouse === 9)) {
        hitsNatalLagna = true;
        hitSummary.push(`Jupiter trine to Natal Lagna from H${natalHouse}`);
        highlights.push(
          `Jupiter (๕)${natalRoleTag} casts a supportive trine to your Lagna from H${natalHouse}.`
        );
      } else if (id === 'Rahu' && (natalHouse === 5 || natalHouse === 9)) {
        hitsNatalLagna = true;
        hitSummary.push(`Rahu trine onto Natal Lagna from H${natalHouse}`);
        highlights.push(
          `Rahu (๘)${natalRoleTag} amplifies ambition onto your Lagna from H${natalHouse}.`
        );
      } else if (id === 'Saturn' && (natalHouse === 11 || natalHouse === 4)) {
        hitsNatalLagna = true;
        hitSummary.push(`Saturn special drishti onto Natal Lagna from H${natalHouse}`);
      }

      // 2. Check Wai Jorn House (ลัคนาวัย) hits (1/7 + Special Drishti 3/10, 5/9)
      if (waiJorn) {
        const distToWai = houseDistance(natalHouse, waiJorn.activeHouse);
        if (distToWai === 1) {
          hitsWaiJornHouse = true;
          hitSummary.push(`Conjunct active Wai Jorn H${waiJorn.activeHouse}`);
          highlights.push(
            `${PLANET_DISPLAY[id]}${natalRoleTag} activates your current Wai Jorn chapter directly inside H${waiJorn.activeHouse}.`
          );
        } else if (distToWai === 7) {
          hitsWaiJornHouse = true;
          hitSummary.push(`Opposing active Wai Jorn H${waiJorn.activeHouse}`);
          highlights.push(
            `${PLANET_DISPLAY[id]}${natalRoleTag} opposes your current Wai Jorn focus (H${waiJorn.activeHouse}) from H${natalHouse}.`
          );
        } else if ((id === 'Jupiter' || id === 'Rahu') && (distToWai === 5 || distToWai === 9)) {
          hitsWaiJornHouse = true;
          hitSummary.push(`${id} ${distToWai}th trine onto active Wai Jorn H${waiJorn.activeHouse}`);
          highlights.push(
            `${PLANET_DISPLAY[id]}${natalRoleTag} casts a ${distToWai}th drishti onto your active Wai Jorn H${waiJorn.activeHouse} from H${natalHouse}.`
          );
        } else if (id === 'Saturn' && (distToWai === 3 || distToWai === 10)) {
          hitsWaiJornHouse = true;
          hitSummary.push(`Saturn ${distToWai}th special drishti onto active Wai Jorn H${waiJorn.activeHouse}`);
          highlights.push(
            `Saturn (๗)${natalRoleTag} presses a ${distToWai}th special drishti onto your active Wai Jorn H${waiJorn.activeHouse} from H${natalHouse}.`
          );
        }

        const waiLordSign = natalPlanets[waiJorn.activatedLord].signIndex;
        const distToWaiLord = ((waiLordSign - signIndex + 12) % 12) + 1;
        if (distToWaiLord === 1) {
          hitsWaiJornHouse = true;
          hitSummary.push(`Conjunct Wai Jorn Lord ${waiJorn.activatedLord}`);
          highlights.push(
            `${PLANET_DISPLAY[id]}${natalRoleTag} sits over your Wai Jorn ruler (${waiJorn.activatedLord}) in H${natalHouse}.`
          );
        } else if (distToWaiLord === 7) {
          hitsWaiJornHouse = true;
          hitSummary.push(`Opposing Wai Jorn Lord ${waiJorn.activatedLord}`);
        } else if ((id === 'Jupiter' || id === 'Rahu') && (distToWaiLord === 5 || distToWaiLord === 9)) {
          hitsWaiJornHouse = true;
          hitSummary.push(`${id} ${distToWaiLord}th drishti onto Wai Jorn Lord ${waiJorn.activatedLord}`);
        } else if (id === 'Saturn' && (distToWaiLord === 3 || distToWaiLord === 10)) {
          hitsWaiJornHouse = true;
          hitSummary.push(`Saturn ${distToWaiLord}th drishti onto Wai Jorn Lord ${waiJorn.activatedLord}`);
        }
      }

      // 3. Check key Natal Lords (Self L1, Wealth L2, Career L10)
      if (houseLords) {
        const keyLords: Array<{ label: string; lord: PlanetId }> = [
          { label: 'L1 Self', lord: houseLords[1].lord },
          { label: 'L2 Wealth', lord: houseLords[2].lord },
          { label: 'L10 Career', lord: houseLords[10].lord },
        ];
        for (const item of keyLords) {
          const natalSign = natalPlanets[item.lord].signIndex;
          if (signIndex === natalSign) {
            hitSummary.push(`Conjunct natal ${item.label} (${item.lord})`);
          } else if ((signIndex - natalSign + 12) % 12 === 6) {
            hitSummary.push(`Opposing natal ${item.label} (${item.lord})`);
          }
        }
      }
    }

    planets[id] = {
      id,
      thaiNumeral: THAI_NUMERALS[id] as '๕' | '๗' | '๘' | '๐',
      longitudeSidereal: lon,
      signIndex,
      motionState,
      natalHouse,
      ownsNatalHouses,
      natalPlacementHouse,
      natalDignities,
      hitsNatalLagna,
      hitsWaiJornHouse,
      hitSummary,
    };
  }

  return {
    targetUtcIso: targetDate.toISOString(),
    planets,
    highlights: [...new Set(highlights)],
  };
}

export interface UpcomingTransitShift {
  planetId: Exclude<PlanetId, 'Moon' | 'PhraKet'>;
  thaiNumeral: string;
  dateIso: string;
  daysFromNow: number;
  fromSignIndex: ZodiacSignIndex;
  toSignIndex: ZodiacSignIndex;
  fromHouse: HouseNumber | null;
  toHouse: HouseNumber | null;
  ownsNatalHouses: HouseNumber[];
  hitsWaiJorn: boolean;
  isMajor: boolean;
}

const SHIFT_TRACKED_PLANETS: Array<Exclude<PlanetId, 'Moon' | 'PhraKet'>> = [
  'Sun',
  'Mars',
  'Mercury',
  'Venus',
  'Jupiter',
  'Saturn',
  'Rahu',
  'Uranus',
];

const MAJOR_SET = new Set<string>(['Jupiter', 'Saturn', 'Rahu', 'Uranus']);

function ownedHousesOf(
  houseLords: Record<HouseNumber, HouseLordVector> | null,
  planetId: PlanetId
): HouseNumber[] {
  if (!houseLords || planetId === 'Uranus' || planetId === 'PhraKet') return [];
  const res: HouseNumber[] = [];
  for (let h = 1; h <= 12; h++) {
    const hn = h as HouseNumber;
    if (houseLords[hn].lord === planetId) res.push(hn);
  }
  return res;
}

/**
 * Pure Acharn Chian Ingress Scanner:
 * Detects every upcoming sign/house shift over the next `daysAhead` days (excluding Moon noise),
 * always paired with the planet's Natal House Ownership (`ownsNatalHouses`) and destination house.
 */
export function computeUpcomingTransitShifts(
  ascendantSignIndex: ZodiacSignIndex | null,
  houseLords: Record<HouseNumber, HouseLordVector> | null,
  waiJornActiveHouse: HouseNumber | null,
  fromDate: Date,
  daysAhead = 30,
  ephemeris: EphemerisSystem = 'suriyayat'
): UpcomingTransitShift[] {
  const startUtc = new Date(
    Date.UTC(fromDate.getUTCFullYear(), fromDate.getUTCMonth(), fromDate.getUTCDate(), 12, 0, 0)
  );
  const prevSigns = {} as Record<Exclude<PlanetId, 'Moon' | 'PhraKet'>, ZodiacSignIndex>;
  const startLons = computeSiderealLongitudes(startUtc, ephemeris);
  for (const id of SHIFT_TRACKED_PLANETS) {
    prevSigns[id] = longitudeToSignIndex(startLons[id]);
  }

  const shifts: UpcomingTransitShift[] = [];
  for (let d = 1; d <= daysAhead; d++) {
    const curDate = new Date(startUtc.getTime() + d * 86400_000);
    const lons = computeSiderealLongitudes(curDate, ephemeris);
    for (const id of SHIFT_TRACKED_PLANETS) {
      const nextSign = longitudeToSignIndex(lons[id]);
      if (nextSign !== prevSigns[id]) {
        const fromSign = prevSigns[id];
        const fromHouse =
          ascendantSignIndex !== null ? computeWholeSignHouse(fromSign, ascendantSignIndex) : null;
        const toHouse =
          ascendantSignIndex !== null ? computeWholeSignHouse(nextSign, ascendantSignIndex) : null;
        shifts.push({
          planetId: id,
          thaiNumeral: THAI_NUMERALS[id],
          dateIso: curDate.toISOString().slice(0, 10),
          daysFromNow: d,
          fromSignIndex: fromSign,
          toSignIndex: nextSign,
          fromHouse,
          toHouse,
          ownsNatalHouses: ownedHousesOf(houseLords, id),
          hitsWaiJorn: toHouse !== null && waiJornActiveHouse === toHouse,
          isMajor: MAJOR_SET.has(id),
        });
        prevSigns[id] = nextSign;
      }
    }
  }

  return shifts;
}

/**
 * Finds the next exact sign-ingress date for a slow outer planet (up to `maxDays`, coarse-to-fine).
 */
export function findNextMajorIngressDate(
  planetId: MajorTransitId,
  fromDate: Date,
  ephemeris: EphemerisSystem = 'suriyayat',
  maxDays = 400
): { dateIso: string; toSignIndex: ZodiacSignIndex } | null {
  const startUtc = new Date(
    Date.UTC(fromDate.getUTCFullYear(), fromDate.getUTCMonth(), fromDate.getUTCDate(), 12, 0, 0)
  );
  const startSign = longitudeToSignIndex(computeSiderealLongitudes(startUtc, ephemeris)[planetId]);

  for (let d = 5; d <= maxDays; d += 5) {
    const checkDate = new Date(startUtc.getTime() + d * 86400_000);
    const s = longitudeToSignIndex(computeSiderealLongitudes(checkDate, ephemeris)[planetId]);
    if (s !== startSign) {
      // Refine exact day within [d-4 .. d]
      for (let sub = d - 4; sub <= d; sub++) {
        const subDate = new Date(startUtc.getTime() + sub * 86400_000);
        const subSign = longitudeToSignIndex(computeSiderealLongitudes(subDate, ephemeris)[planetId]);
        if (subSign !== startSign) {
          return { dateIso: subDate.toISOString().slice(0, 10), toSignIndex: subSign };
        }
      }
    }
  }
  return null;
}
