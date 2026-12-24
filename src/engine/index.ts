import type {
  BirthReadChartJSON,
  EphemerisSystem,
  MethodologyMode,
  PlanetId,
  PlanetPlacement,
} from '../types/chart';
import { computeAscendantSidereal } from './astronomy/ascendant';
import {
  computePlanetaryDynamics,
  computeSiderealLongitudes,
  PLANETARY_NATURE,
  THAI_NUMERALS,
} from './astronomy/ephemeris';
import {
  getLahiriAyanamsa,
  longitudeToNavamsaSignIndex,
  longitudeToSignIndex,
} from './astronomy/lahiri';
import { getSuriyayatAyanamsaOffset } from './astronomy/suriyayat';
import { computeSolarDayReceipt } from './astronomy/sunrise';
import { computeSiameseAspects } from './siamese/aspects';
import { detectPlanetaryPairs, getDignities } from './siamese/dignity';
import {
  computeDispositorChains,
  computeHouseLords,
  computeHouseOccupants,
  computeWholeSignHouse,
  detectExchanges,
} from './siamese/lordship';
import {
  computeNatalTaksa,
  computeWaiJorn,
  computeYearlyTaksa,
  toThaiCountingAge,
} from './siamese/taksa';
import { computeAcharnChianTransits } from './siamese/transits';
import { detectSiameseYogas } from './siamese/yogas';
import { computeSynthesisSignals } from './rules/synthesis';

export interface BirthInput {
  utcIso: string; // Converted from local birth time + IANA timezone
  ianaTimezone: string;
  latitude: number;
  longitude: number;
  birthTimeKnown: boolean;
  ageYears?: number; // Completed age in years; defaults to current date
  transitDateIso?: string; // Target date for live transits; defaults to current date
  methodology?: MethodologyMode; // Defaults to 'pure-chian'
  ephemeris?: EphemerisSystem; // Defaults to 'suriyayat' (Traditional Thai Khamphi Suriyayat)
}

function computeAgeYears(birthDate: Date, refDate = new Date()): number {
  let age = refDate.getUTCFullYear() - birthDate.getUTCFullYear();
  const m = refDate.getUTCMonth() - birthDate.getUTCMonth();
  if (m < 0 || (m === 0 && refDate.getUTCDate() < birthDate.getUTCDate())) {
    age--;
  }
  return Math.max(0, age);
}

/**
 * Master Deterministic Entrypoint:
 * Computes the complete BirthReadChartJSON (v1.1.0), defaulting to
 * Pure Acharn Chian Bangbon methodology (Duang E-Pae, House-Lordship,
 * Dispositor Chains, Siamese Aspects, Wai Jorn 12-Year Activation, and Major Transits).
 */
export function computeBirthReadChart(input: BirthInput): BirthReadChartJSON {
  const birthDate = new Date(input.utcIso);
  if (Number.isNaN(birthDate.getTime())) {
    throw new Error(`Invalid utcIso timestamp: ${input.utcIso}`);
  }

  const methodology: MethodologyMode = input.methodology ?? 'pure-chian';
  const ephemeris: EphemerisSystem = input.ephemeris ?? 'suriyayat';
  const transitDate = input.transitDateIso ? new Date(input.transitDateIso) : new Date();
  if (Number.isNaN(transitDate.getTime())) {
    throw new Error(`Invalid transitDateIso timestamp: ${input.transitDateIso}`);
  }

  const ayanamsaDegrees =
    ephemeris === 'suriyayat' ? getSuriyayatAyanamsaOffset(birthDate) : getLahiriAyanamsa(birthDate);
  const solarDayReceipt = computeSolarDayReceipt(
    birthDate,
    input.latitude,
    input.longitude,
    input.ianaTimezone,
    input.birthTimeKnown
  );

  const longitudes = computeSiderealLongitudes(birthDate, ephemeris);
  const ascendant = input.birthTimeKnown
    ? computeAscendantSidereal(
        birthDate,
        input.latitude,
        input.longitude,
        ephemeris,
        input.ianaTimezone,
        longitudes.Sun
      )
    : null;

  const dynamics = computePlanetaryDynamics(birthDate, longitudes, ephemeris);
  const planets = {} as Record<PlanetId, PlanetPlacement>;

  for (const id of Object.keys(longitudes) as PlanetId[]) {
    const lon = longitudes[id];
    const dyn = dynamics[id];
    const signIndex = longitudeToSignIndex(lon);
    const navamsaSignIndex = longitudeToNavamsaSignIndex(lon);
    const house = ascendant ? computeWholeSignHouse(signIndex, ascendant.signIndex) : null;

    planets[id] = {
      id,
      thaiNumeral: THAI_NUMERALS[id],
      nature: PLANETARY_NATURE[id],
      longitudeSidereal: Number(lon.toFixed(4)),
      dailyMotionDeg: dyn.dailyMotionDeg,
      motionState: dyn.motionState,
      isCombust: dyn.isCombust,
      signIndex,
      house,
      dignities: getDignities(id, signIndex),
      navamsaSignIndex,
      isVargottama: navamsaSignIndex === signIndex,
      navamsaDignities: getDignities(id, navamsaSignIndex),
    };
  }

  const houseLords = ascendant ? computeHouseLords(ascendant.signIndex, planets) : null;
  const houseOccupants = ascendant ? computeHouseOccupants(planets) : null;
  const dispositorChains = houseLords ? computeDispositorChains(houseLords) : null;
  const exchanges = houseLords ? detectExchanges(houseLords) : [];
  const planetaryPairs = detectPlanetaryPairs(planets);
  const aspects = computeSiameseAspects(planets, ascendant?.signIndex ?? null);
  const yogas =
    methodology === 'hybrid'
      ? detectSiameseYogas(planets, ascendant?.signIndex ?? null, exchanges)
      : [];

  const ageYears = input.ageYears ?? computeAgeYears(birthDate, transitDate);
  const countingAge = toThaiCountingAge(ageYears);
  const natalTaksa = computeNatalTaksa(solarDayReceipt.solarDayIndex);
  const yearlyTaksa = computeYearlyTaksa(solarDayReceipt.solarDayIndex, ageYears);
  const waiJorn = houseLords ? computeWaiJorn(ageYears, houseLords) : null;
  const transits = computeAcharnChianTransits(
    transitDate,
    ascendant?.signIndex ?? null,
    planets,
    houseLords,
    waiJorn,
    ephemeris
  );

  const synthesisSignals = computeSynthesisSignals(
    planets,
    houseLords,
    exchanges,
    natalTaksa,
    { methodology, houseOccupants, dispositorChains, aspects, planetaryPairs }
  );

  // Collect deterministic rule IDs
  const triggeredRuleIds: string[] = [];
  if (houseLords) {
    for (let h = 1; h <= 12; h++) {
      triggeredRuleIds.push(houseLords[h as keyof typeof houseLords].ruleId);
    }
  }
  if (dispositorChains) {
    for (let h = 1; h <= 12; h++) {
      triggeredRuleIds.push(dispositorChains[h as keyof typeof dispositorChains].ruleId);
    }
  }
  for (const ex of exchanges) triggeredRuleIds.push(ex.ruleId);
  for (const pair of planetaryPairs) triggeredRuleIds.push(pair.ruleId);
  for (const asp of aspects) triggeredRuleIds.push(asp.ruleId);
  for (const yoga of yogas) triggeredRuleIds.push(yoga.ruleId);
  if (waiJorn) triggeredRuleIds.push(waiJorn.ruleId);
  for (const sig of synthesisSignals) {
    for (const tag of sig.tensionTags) triggeredRuleIds.push(tag);
  }

  return {
    meta: {
      version: '1.1.0',
      methodology,
      ephemeris,
      ayanamsa: ephemeris === 'suriyayat' ? 'Suriyayat' : 'Lahiri',
      ayanamsaDegrees: Number(ayanamsaDegrees.toFixed(4)),
      lagnaMethod: ephemeris === 'suriyayat' ? 'AntoNathiSaman' : 'TrueHorizon',
      utcTimestamp: birthDate.toISOString(),
      ianaTimezone: input.ianaTimezone,
      latitude: input.latitude,
      longitude: input.longitude,
      birthTimeKnown: input.birthTimeKnown,
    },
    solarDayReceipt,
    ascendant: ascendant
      ? {
          signIndex: ascendant.signIndex,
          longitudeSidereal: Number(ascendant.longitudeSidereal.toFixed(4)),
        }
      : null,
    planets,
    houseLords,
    houseOccupants,
    dispositorChains,
    exchanges,
    planetaryPairs,
    aspects,
    yogas,
    taksa: {
      countingAge,
      natal: natalTaksa,
      yearly: yearlyTaksa,
    },
    waiJorn,
    transits,
    synthesisSignals,
    triggeredRuleIds,
  };
}
