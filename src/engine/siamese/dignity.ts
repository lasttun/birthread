import type {
  DignityType,
  PlanetId,
  PlanetaryPairMatch,
  PlanetaryPairType,
  PlanetPlacement,
  TaksaPlanetId,
  ZodiacSignIndex,
} from '../../types/chart';

const DIGNITY_TABLE: Record<TaksaPlanetId, Record<DignityType, ZodiacSignIndex[]>> = {
  Sun: {
    Kaset: [4],
    MahaUcha: [0],
    Pra: [10],
    Nit: [6],
    Rachachok: [2],
    Mahachak: [3],
  },
  Moon: {
    Kaset: [3],
    MahaUcha: [1],
    Pra: [9],
    Nit: [7],
    Rachachok: [5],
    Mahachak: [4],
  },
  Mars: {
    Kaset: [0, 7],
    MahaUcha: [9],
    Pra: [6, 1],
    Nit: [3],
    Rachachok: [11],
    Mahachak: [8],
  },
  Mercury: {
    Kaset: [2, 5],
    MahaUcha: [5],
    Pra: [8, 11],
    Nit: [11],
    Rachachok: [4],
    Mahachak: [7],
  },
  Jupiter: {
    Kaset: [8, 11],
    MahaUcha: [3],
    Pra: [2, 5],
    Nit: [9],
    Rachachok: [0],
    Mahachak: [6],
  },
  Venus: {
    Kaset: [1, 6],
    MahaUcha: [11],
    Pra: [7, 0],
    Nit: [5],
    Rachachok: [3],
    Mahachak: [9],
  },
  Saturn: {
    Kaset: [9],
    MahaUcha: [6],
    Pra: [3],
    Nit: [0],
    Rachachok: [7],
    Mahachak: [2],
  },
  Rahu: {
    Kaset: [10],
    MahaUcha: [7],
    Pra: [4],
    Nit: [1],
    Rachachok: [10],
    Mahachak: [0],
  },
};

export function getDignities(planet: PlanetId, signIndex: ZodiacSignIndex): DignityType[] {
  if (planet === 'PhraKet' || planet === 'Uranus') return [];
  const table = DIGNITY_TABLE[planet];
  const matched: DignityType[] = [];
  for (const [dignity, signs] of Object.entries(table) as [DignityType, ZodiacSignIndex[]][]) {
    if (signs.includes(signIndex)) {
      matched.push(dignity);
    }
  }
  return matched;
}

const PAIR_DEFINITIONS: Array<{
  planets: [TaksaPlanetId, TaksaPlanetId];
  pairType: PlanetaryPairType;
}> = [
  // Allies (คู่มิตร)
  { planets: ['Sun', 'Jupiter'], pairType: 'Ally' },
  { planets: ['Moon', 'Mercury'], pairType: 'Ally' },
  { planets: ['Mars', 'Venus'], pairType: 'Ally' },
  { planets: ['Saturn', 'Rahu'], pairType: 'Ally' },
  // Elemental Resonance (คู่ธาตุ)
  { planets: ['Sun', 'Saturn'], pairType: 'Elemental' },
  { planets: ['Moon', 'Jupiter'], pairType: 'Elemental' },
  { planets: ['Mars', 'Rahu'], pairType: 'Elemental' },
  { planets: ['Mercury', 'Venus'], pairType: 'Elemental' },
  // Power Pair (คู่สมพล)
  { planets: ['Sun', 'Venus'], pairType: 'Power' },
  { planets: ['Moon', 'Rahu'], pairType: 'Power' },
  { planets: ['Mars', 'Jupiter'], pairType: 'Power' },
  { planets: ['Mercury', 'Saturn'], pairType: 'Power' },
  // Friction Pair (คู่ศัตรู: ๑-๓, ๒-๕, ๔-๘, ๖-๗ — note ๒-๕ is dual-natured with Elemental Earth)
  { planets: ['Sun', 'Mars'], pairType: 'Friction' },
  { planets: ['Moon', 'Jupiter'], pairType: 'Friction' },
  { planets: ['Mercury', 'Rahu'], pairType: 'Friction' },
  { planets: ['Venus', 'Saturn'], pairType: 'Friction' },
];

export function evaluatePairRelation(
  s1: ZodiacSignIndex,
  s2: ZodiacSignIndex
): { relation: PlanetaryPairMatch['relation']; strength: PlanetaryPairMatch['strength'] } | null {
  const diff = (s2 - s1 + 12) % 12;
  if (diff === 0) return { relation: 'Conjunction', strength: 'Primary' };
  if (diff === 6) return { relation: 'Opposition', strength: 'Primary' };
  if (diff === 4 || diff === 8) return { relation: 'Trine', strength: 'Supporting' };
  if (diff === 2 || diff === 10) return { relation: 'Yoke', strength: 'Supporting' };
  if (diff === 3 || diff === 9) return { relation: 'Square', strength: 'Supporting' };
  return null;
}

export function detectPlanetaryPairs(
  planets: Record<PlanetId, PlanetPlacement>
): PlanetaryPairMatch[] {
  const matches: PlanetaryPairMatch[] = [];

  for (const def of PAIR_DEFINITIONS) {
    const [p1, p2] = def.planets;
    const hit = evaluatePairRelation(planets[p1].signIndex, planets[p2].signIndex);
    if (hit) {
      matches.push({
        planets: [p1, p2],
        pairType: def.pairType,
        relation: hit.relation,
        strength: hit.strength,
        ruleId: `PAIR_${def.pairType.toUpperCase()}_${p1.toUpperCase()}_${p2.toUpperCase()}_${hit.relation.toUpperCase()}`,
      });
    }
  }

  return matches;
}

export interface CrossChartPairMatch {
  planetA: TaksaPlanetId;
  planetB: TaksaPlanetId;
  pairType: PlanetaryPairType;
  relation: PlanetaryPairMatch['relation'];
  strength: PlanetaryPairMatch['strength'];
}

/**
 * Matches Acharn Chian's 4 planetary pair categories symmetrically between Person A and Person B.
 */
export function findCrossChartPairs(
  planetsA: Record<PlanetId, PlanetPlacement>,
  planetsB: Record<PlanetId, PlanetPlacement>
): CrossChartPairMatch[] {
  const results: CrossChartPairMatch[] = [];

  for (const def of PAIR_DEFINITIONS) {
    const [p1, p2] = def.planets;
    const hitForward = evaluatePairRelation(planetsA[p1].signIndex, planetsB[p2].signIndex);
    if (hitForward) {
      results.push({
        planetA: p1,
        planetB: p2,
        pairType: def.pairType,
        relation: hitForward.relation,
        strength: hitForward.strength,
      });
    }
    const hitReverse = evaluatePairRelation(planetsA[p2].signIndex, planetsB[p1].signIndex);
    if (hitReverse) {
      results.push({
        planetA: p2,
        planetB: p1,
        pairType: def.pairType,
        relation: hitReverse.relation,
        strength: hitReverse.strength,
      });
    }
  }

  return results;
}

/**
 * Returns all inherent Acharn Chian pair categories (Ally, Elemental, Power, Friction)
 * shared by two planets regardless of aspect distance, or 'Same' if identical ruler.
 */
export function lookupInherentPairCategories(
  p1: TaksaPlanetId,
  p2: TaksaPlanetId
): PlanetaryPairType[] {
  if (p1 === p2) return ['Ally'];
  return PAIR_DEFINITIONS.filter(
    (d) =>
      (d.planets[0] === p1 && d.planets[1] === p2) ||
      (d.planets[0] === p2 && d.planets[1] === p1)
  ).map((d) => d.pairType);
}
