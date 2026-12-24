import type {
  BirthReadChartJSON,
  DignityType,
  EphemerisSystem,
  HouseNumber,
  PlanetId,
  PlanetaryMotionState,
  TaksaPlanetId,
  ZodiacSignIndex,
} from '../../types/chart';
import { HOUSE_LABELS, PLANETS_META, SIGNS_META } from '../../lib/glyphs';
import {
  computePlanetaryDynamics,
  computeSiderealLongitudes,
  PLANETARY_NATURE,
} from '../astronomy/ephemeris';
import { longitudeToSignIndex } from '../astronomy/lahiri';
import { HOUSE_VECTORS } from '../rules/house-vectors';
import { HOUSE_PSYCH_META } from '../rules/story-translator';
import { evaluatePairRelation, lookupInherentPairCategories } from './dignity';
import { computeWholeSignHouse } from './lordship';

export type DailyArenaTone = 'tailwind' | 'active' | 'friction' | 'baseline';

export interface DailyTransitVisitor {
  planetId: PlanetId;
  thaiNumeral: string;
  nature: 'Benefic' | 'Malefic';
  motionState: PlanetaryMotionState;
  isCombust: boolean;
  ownsNatalHouses: HouseNumber[];
  natalDignities: DignityType[];
}

export interface DailyHouseForecast {
  house: HouseNumber;
  arenaTitle: string;
  arenaShort: string;
  lord: TaksaPlanetId;
  lordTransitHouse: HouseNumber;
  lordMotion: PlanetaryMotionState;
  lordCombust: boolean;
  visitors: DailyTransitVisitor[];
  aspectHits: string[];
  isWaiJornFocus: boolean;
  tone: DailyArenaTone;
  score: number;
  headline: string;
  forecast: string;
  actionCue: string;
  traceProof: string;
}

export interface DailySkyPlanetRow {
  planetId: PlanetId;
  thaiNumeral: string;
  signIndex: ZodiacSignIndex;
  degInSign: number;
  motionState: PlanetaryMotionState;
  isCombust: boolean;
  natalHouse: HouseNumber | null;
  ownsNatalHouses: HouseNumber[];
}

export interface Daily12HouseSnapshot {
  dateIso: string;
  ephemeris: EphemerisSystem;
  hasHouses: boolean;
  activatedCount: number;
  tailwindCount: number;
  frictionCount: number;
  houses: DailyHouseForecast[];
  skyPlanets: DailySkyPlanetRow[];
}

const ALL_PLANETS: PlanetId[] = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
  'Rahu',
  'PhraKet',
  'Uranus',
];

const SUPPORTIVE_DESTINATIONS = new Set<HouseNumber>([1, 2, 4, 5, 7, 9, 10, 11]);
const TESTING_DESTINATIONS = new Set<HouseNumber>([6, 8, 12]);

function ownershipListForPlanet(
  houseLords: BirthReadChartJSON['houseLords'],
  planetId: PlanetId
): HouseNumber[] {
  if (!houseLords || planetId === 'PhraKet' || planetId === 'Uranus') return [];
  const owned: HouseNumber[] = [];
  for (let h = 1; h <= 12; h++) {
    const hn = h as HouseNumber;
    if (houseLords[hn].lord === planetId) owned.push(hn);
  }
  return owned;
}

function summarizeOwnershipSecular(ownedHouses: HouseNumber[]): string {
  if (ownedHouses.length === 0) return 'external momentum';
  return ownedHouses.map((h) => HOUSE_PSYCH_META[h].shortName.toLowerCase()).join(' & ');
}

function motionBehaviorPhrase(motion: PlanetaryMotionState, isCombust: boolean): string {
  if (isCombust) return 'quietly eclipsed, favoring behind-the-scenes work over public fanfare';
  if (motion === 'Retrograde') return 'in review mode, asking for follow-ups, revisions, or second looks';
  if (motion === 'Stationary') return 'at a pause point, rewarding patience before changing course';
  if (motion === 'Fast') return 'moving quickly, compressing feedback loops and turnaround times';
  return 'moving steadily forward without sudden bottlenecks';
}

function natalStrengthScore(dignities: DignityType[]): number {
  let s = 0;
  if (dignities.includes('Kaset')) s += 8;
  if (dignities.includes('MahaUcha')) s += 8;
  if (dignities.includes('Rachachok') || dignities.includes('Mahachak')) s += 5;
  if (dignities.includes('Pra')) s -= 5;
  if (dignities.includes('Nit')) s -= 7;
  return s;
}

function transitAspectTargets(
  planetId: PlanetId,
  transitHouse: HouseNumber
): Array<{ targetHouse: HouseNumber; label: string }> {
  const step = (offset: number): HouseNumber =>
    ((((transitHouse - 1 + (offset - 1)) % 12) + 1) as HouseNumber);
  const res: Array<{ targetHouse: HouseNumber; label: string }> = [
    { targetHouse: step(7), label: '7th opposition' },
  ];
  if (planetId === 'Jupiter' || planetId === 'Rahu') {
    res.push({ targetHouse: step(5), label: '5th trine' });
    res.push({ targetHouse: step(9), label: '9th trine' });
  } else if (planetId === 'Saturn') {
    res.push({ targetHouse: step(3), label: '3rd special drishti' });
    res.push({ targetHouse: step(10), label: '10th special drishti' });
  } else if (planetId === 'Mars') {
    res.push({ targetHouse: step(4), label: '4th special drishti' });
    res.push({ targetHouse: step(8), label: '8th special drishti' });
  }
  return res;
}

/**
 * Computes Acharn Chian's live 12-House Daily Transit Forecast for a specific date:
 * 1) Where each house's Natal Lord is transiting today (temp routing + natal dignity + motion)
 * 2) Every live planet visiting that house today + what natal houses each visitor owns
 * 3) Live Transit-to-Natal Planetary Pairs (Ally/Elemental/Power vs Friction)
 * 4) Special Siamese Transit Aspects (Drishti) & Wai Jorn Annual Cycle activation
 */
export function buildDaily12HouseForecast(
  chart: BirthReadChartJSON,
  targetDate: Date
): Daily12HouseSnapshot {
  const ephemeris = chart.meta.ephemeris ?? 'suriyayat';
  const dateIso = targetDate.toISOString().slice(0, 10);
  const lons = computeSiderealLongitudes(targetDate, ephemeris);
  const dyns = computePlanetaryDynamics(targetDate, lons, ephemeris);
  const ascSign = chart.ascendant?.signIndex ?? null;

  const skyPlanets: DailySkyPlanetRow[] = ALL_PLANETS.map((planetId) => {
    const lon = lons[planetId];
    const signIndex = longitudeToSignIndex(lon);
    const natalHouse = ascSign !== null ? computeWholeSignHouse(signIndex, ascSign) : null;
    return {
      planetId,
      thaiNumeral: PLANETS_META[planetId].thaiNumeral,
      signIndex,
      degInSign: Number((lon % 30).toFixed(2)),
      motionState: dyns[planetId].motionState,
      isCombust: dyns[planetId].isCombust,
      natalHouse,
      ownsNatalHouses: ownershipListForPlanet(chart.houseLords, planetId),
    };
  });

  if (!chart.meta.birthTimeKnown || ascSign === null || !chart.houseLords) {
    return {
      dateIso,
      ephemeris,
      hasHouses: false,
      activatedCount: 0,
      tailwindCount: 0,
      frictionCount: 0,
      houses: [],
      skyPlanets,
    };
  }

  // Index visiting planets & transit aspects by natal house 1..12
  const visitorsByHouse: Record<HouseNumber, DailyTransitVisitor[]> = {
    1: [], 2: [], 3: [], 4: [], 5: [], 6: [],
    7: [], 8: [], 9: [], 10: [], 11: [], 12: [],
  };
  const aspectNotesByHouse: Record<HouseNumber, string[]> = {
    1: [], 2: [], 3: [], 4: [], 5: [], 6: [],
    7: [], 8: [], 9: [], 10: [], 11: [], 12: [],
  };
  const planetTransitHouseMap = {} as Record<PlanetId, HouseNumber>;
  const planetTransitSignMap = {} as Record<PlanetId, ZodiacSignIndex>;

  for (const row of skyPlanets) {
    planetTransitSignMap[row.planetId] = row.signIndex;
    const tHouse = row.natalHouse!;
    planetTransitHouseMap[row.planetId] = tHouse;

    visitorsByHouse[tHouse].push({
      planetId: row.planetId,
      thaiNumeral: row.thaiNumeral,
      nature: PLANETARY_NATURE[row.planetId],
      motionState: row.motionState,
      isCombust: row.isCombust,
      ownsNatalHouses: row.ownsNatalHouses,
      natalDignities: chart.planets[row.planetId].dignities,
    });

    if (['Mars', 'Jupiter', 'Saturn', 'Rahu'].includes(row.planetId)) {
      const ownsTag =
        row.ownsNatalHouses.length > 0
          ? ` (L${row.ownsNatalHouses.join('/L')})`
          : '';
      for (const asp of transitAspectTargets(row.planetId, tHouse)) {
        aspectNotesByHouse[asp.targetHouse].push(
          `${PLANETS_META[row.planetId].en} (${row.thaiNumeral}${ownsTag}) ${asp.label} from H${tHouse}`
        );
      }
    }
  }

  const houses: DailyHouseForecast[] = [];
  let activatedCount = 0;
  let tailwindCount = 0;
  let frictionCount = 0;

  for (let h = 1; h <= 12; h++) {
    const house = h as HouseNumber;
    const arenaMeta = HOUSE_PSYCH_META[house];
    const lord: TaksaPlanetId = chart.houseLords[house].lord;
    const lordTransitHouse = planetTransitHouseMap[lord];
    const lordDyn = dyns[lord];
    const lordNatalPlacement = chart.planets[lord];
    const visitors = visitorsByHouse[house];
    const aspectHits = aspectNotesByHouse[house];
    const isWaiJornFocus = chart.waiJorn?.activeHouse === house;

    let score = 58;
    const vectorRule = HOUSE_VECTORS[`RULE_L${house}_IN_H${lordTransitHouse}`];
    const destMeta = HOUSE_PSYCH_META[lordTransitHouse];

    // 1. Score lord's temporary transit destination & motion + natal baseline strength
    if (SUPPORTIVE_DESTINATIONS.has(lordTransitHouse)) score += 6;
    if (TESTING_DESTINATIONS.has(lordTransitHouse)) score -= 6;
    score += Math.round(natalStrengthScore(lordNatalPlacement.dignities) * 0.6);

    if (lordDyn.motionState === 'Retrograde') score -= 6;
    else if (lordDyn.motionState === 'Stationary') score -= 4;
    else if (lordDyn.motionState === 'Fast') score += 4;
    if (lordDyn.isCombust) score -= 4;

    if (isWaiJornFocus) score += 6;

    // 2. Score visiting transit planets & evaluate Transit-to-Natal Pairs against:
    //    (a) this house's Natal Lord, and
    //    (b) any Natal Resident Planets (houseOccupants) sitting in this house
    const pairProofs: string[] = [];
    const residentOccupants = chart.houseOccupants?.[house] ?? [];
    let beneficVisitors = 0;
    let maleficVisitors = 0;
    let allyPairCount = 0;
    let frictionPairCount = 0;

    for (const v of visitors) {
      const weight =
        v.planetId === 'Jupiter' || v.planetId === 'Saturn' || v.planetId === 'Rahu'
          ? 7
          : v.planetId === 'Moon' || v.planetId === 'Sun'
          ? 5
          : 4;
      if (v.nature === 'Benefic') {
        beneficVisitors++;
        score += weight + Math.round(natalStrengthScore(v.natalDignities) * 0.3);
      } else {
        maleficVisitors++;
        // Malefic with strong natal dignity softens slightly, weak amplifies
        score -= weight - Math.max(0, Math.round(natalStrengthScore(v.natalDignities) * 0.25));
      }

      if (v.planetId !== 'PhraKet' && v.planetId !== 'Uranus') {
        const vLordId = v.planetId as TaksaPlanetId;
        const cats = lookupInherentPairCategories(vLordId, lord);
        const rel = evaluatePairRelation(planetTransitSignMap[v.planetId], lordNatalPlacement.signIndex);
        if (cats.length > 0 && rel) {
          if (cats.includes('Friction')) {
            frictionPairCount++;
            score -= 6;
            pairProofs.push(`${v.thaiNumeral}×${PLANETS_META[lord].thaiNumeral} Friction (${rel.relation})`);
          } else {
            allyPairCount++;
            score += 6;
            pairProofs.push(`${v.thaiNumeral}×${PLANETS_META[lord].thaiNumeral} ${cats[0]} (${rel.relation})`);
          }
        }

        // Check Transit Visitor directly conjuncting Natal Resident Planets in this house
        for (const natId of residentOccupants) {
          if (natId === lord || natId === 'PhraKet' || natId === 'Uranus') continue;
          const resCats = lookupInherentPairCategories(vLordId, natId as TaksaPlanetId);
          if (resCats.length === 0) continue;
          if (resCats.includes('Friction')) {
            frictionPairCount++;
            score -= 5;
            pairProofs.push(`${v.thaiNumeral}×Natal ${PLANETS_META[natId].thaiNumeral} Friction (Resident H${house})`);
          } else {
            allyPairCount++;
            score += 4;
            pairProofs.push(`${v.thaiNumeral}×Natal ${PLANETS_META[natId].thaiNumeral} ${resCats[0]} (Resident H${house})`);
          }
        }
      }
    }

    // Also score Jupiter / Saturn / Rahu / Mars aspect hits (with Natal Ownership / Strength sensitivity)
    const lordNatalHouse = chart.planets[lord].house;
    const hitsWaiJornLordSign =
      chart.waiJorn !== null &&
      visitors.some((v) => planetTransitSignMap[v.planetId] === chart.planets[chart.waiJorn!.activatedLord].signIndex);
    if (aspectHits.some((a) => a.startsWith('Jupiter'))) score += 5;
    if (aspectHits.some((a) => a.startsWith('Saturn'))) score -= 4;
    if (aspectHits.some((a) => a.startsWith('Rahu'))) {
      const rahuStrong =
        chart.planets.Rahu.dignities.includes('Kaset') ||
        chart.planets.Rahu.dignities.includes('MahaUcha') ||
        chart.planets.Rahu.dignities.includes('Mahachak');
      score += rahuStrong && house !== 6 && house !== 8 ? 2 : -3;
    }
    if (aspectHits.some((a) => a.startsWith('Mars'))) score -= 3;
    if (hitsWaiJornLordSign || (chart.waiJorn !== null && lordNatalHouse === house)) score += 2;

    score = Math.max(20, Math.min(96, score));

    const hasDirectActivity = visitors.length > 0 || isWaiJornFocus || aspectHits.length > 0;
    let tone: DailyArenaTone = 'baseline';
    if (score >= 70) tone = 'tailwind';
    else if (score < 54 || frictionPairCount > allyPairCount && maleficVisitors > beneficVisitors) tone = 'friction';
    else if (hasDirectActivity) tone = 'active';

    if (tone === 'tailwind') tailwindCount++;
    if (tone === 'friction') frictionCount++;
    if (tone !== 'baseline') activatedCount++;

    // 3. Layer 1 Secular Behavioral Narrative (zero astrological jargon, varied cadence across 12 arenas)
    const lordMotionText = motionBehaviorPhrase(lordDyn.motionState, lordDyn.isCombust);
    const visitorLead = visitors[0];
    const cadenceIdx = (house + targetDate.getUTCDate()) % 4;

    const visitorClause =
      visitors.length > 0
        ? visitors.length === 1
          ? cadenceIdx % 2 === 0
            ? `External traffic enters directly via ${summarizeOwnershipSecular(visitorLead.ownsNatalHouses)}${
                visitorLead.motionState === 'Retrograde' ? ' (revisiting an unfinished thread)' : ''
              }.`
            : `Today brings a direct visit tied to ${summarizeOwnershipSecular(visitorLead.ownsNatalHouses)}${
                visitorLead.motionState === 'Retrograde' ? ', prompting second-pass follow-through' : ''
              }.`
          : `${visitors.length} distinct currents converge here today, led by ${summarizeOwnershipSecular(
              visitorLead.ownsNatalHouses
            )} alongside ${summarizeOwnershipSecular(visitors[1].ownsNatalHouses)}.`
        : aspectHits.length > 0
        ? `No outside drivers occupy this arena directly, though long-range pressure still tests its edges.`
        : `Without outside traffic intersecting this zone today, it runs cleanly on your baseline cadence.`;

    const chemistryClause =
      allyPairCount > frictionPairCount
        ? ' Supporting chemistry between incoming demands and your natural ruler clears extra runway.'
        : frictionPairCount > allyPairCount
        ? ' Competing tempos between incoming pressure and your core habit call for slower, written replies.'
        : '';

    const cycleNote = isWaiJornFocus
      ? ' Because this arena anchors your active annual chapter, moves made here carry outsized multi-month weight.'
      : '';

    const headline =
      tone === 'tailwind'
        ? `Strong Tailwind → ${destMeta.shortName}`
        : tone === 'friction'
        ? `Load & Calibration → ${destMeta.shortName}`
        : tone === 'active'
        ? `Live Routing → ${destMeta.shortName}`
        : `Steady Baseline · ${destMeta.shortName}`;

    const routingVariants = [
      vectorRule
        ? `${arenaMeta.shortName} channels toward ${destMeta.asDestination} (${vectorRule.headline.toLowerCase()}), ${lordMotionText}.`
        : `${arenaMeta.shortName} routes directly into ${destMeta.asDestination}, ${lordMotionText}.`,
      `Your ${arenaMeta.shortName.toLowerCase()} focus today leans toward ${destMeta.asDestination}, ${lordMotionText}.`,
      `Energy around ${arenaMeta.shortName.toLowerCase()} feeds into ${destMeta.asDestination}—currently ${lordMotionText}.`,
      `In ${arenaMeta.shortName.toLowerCase()}, momentum aims at ${destMeta.asDestination} while operating ${lordMotionText}.`,
    ];
    const routingSentence = routingVariants[cadenceIdx];

    const forecast = `${routingSentence} ${visitorClause}${chemistryClause}${cycleNote}`.trim();

    const actionCue =
      tone === 'friction'
        ? cadenceIdx % 2 === 0
          ? `Guardrail: slow down reactive commitments around ${destMeta.shortName.toLowerCase()} and put assumptions in writing.`
          : `Stabilize: verify terms and avoid rushed pivots around ${destMeta.shortName.toLowerCase()} until expectations settle.`
        : tone === 'tailwind' && vectorRule
        ? `Press Advantage: ${vectorRule.practicalGuidance}`
        : vectorRule
        ? `Move: ${vectorRule.practicalGuidance}`
        : `Move: anchor priorities cleanly in ${destMeta.asDestination}.`;

    // 4. Layer 2 Authentic Acharn Chian Derivation Proof
    const lordSign = SIGNS_META[planetTransitSignMap[lord]].short;
    const lordDigTag =
      lordNatalPlacement.dignities.length > 0
        ? `, natal ${lordNatalPlacement.dignities.join('/')}`
        : '';
    const visitorSummary =
      visitors.length > 0
        ? visitors
            .map(
              (v) =>
                `${PLANETS_META[v.planetId].en} (${v.thaiNumeral}${
                  v.ownsNatalHouses.length ? ` · L${v.ownsNatalHouses.join('/L')}` : ''
                } · ${v.motionState}${v.isCombust ? ' Combust' : ''})`
            )
            .join(', ')
        : 'None';

    const traceBits = [
      `H${house} ${HOUSE_LABELS[house].siamese} Lord ${PLANETS_META[lord].en} (${PLANETS_META[lord].thaiNumeral}${lordDigTag}, ${lordDyn.motionState}${lordDyn.isCombust ? ' Combust' : ''}) transits H${lordTransitHouse} (${lordSign})`,
      `Visitors: ${visitorSummary}`,
    ];
    if (pairProofs.length > 0) traceBits.push(`Pairs: ${pairProofs.join('; ')}`);
    if (aspectHits.length > 0) traceBits.push(`Aspects: ${aspectHits.slice(0, 2).join('; ')}`);
    if (isWaiJornFocus) traceBits.push(`Wai Jorn: Active Annual House (H${house})`);

    houses.push({
      house,
      arenaTitle: arenaMeta.title,
      arenaShort: arenaMeta.shortName,
      lord,
      lordTransitHouse,
      lordMotion: lordDyn.motionState,
      lordCombust: lordDyn.isCombust,
      visitors,
      aspectHits,
      isWaiJornFocus,
      tone,
      score,
      headline,
      forecast,
      actionCue,
      traceProof: traceBits.join(' · '),
    });
  }

  return {
    dateIso,
    ephemeris,
    hasHouses: true,
    activatedCount,
    tailwindCount,
    frictionCount,
    houses,
    skyPlanets,
  };
}
