import type {
  HouseNumber,
  PlanetId,
  PlanetPlacement,
  SiameseAspectMatch,
  SiameseAspectType,
  ZodiacSignIndex,
} from '../../types/chart';

const PLANET_ORDER: PlanetId[] = [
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

function wholeSignDistance(fromSign: ZodiacSignIndex, toSign: ZodiacSignIndex): number {
  return ((toSign - fromSign + 12) % 12) + 1;
}

function classifyAspect(
  fromPlanet: PlanetId,
  dist: number
): { aspectType: SiameseAspectType; isSpecialDrishti: boolean } | null {
  switch (dist) {
    case 1:
      return { aspectType: 'Conjunction', isSpecialDrishti: false };
    case 3:
      return { aspectType: 'Yoke3', isSpecialDrishti: fromPlanet === 'Saturn' };
    case 4:
      return { aspectType: 'Square4', isSpecialDrishti: fromPlanet === 'Mars' };
    case 5:
      return { aspectType: 'Trine5', isSpecialDrishti: fromPlanet === 'Jupiter' };
    case 7:
      return { aspectType: 'Opposition7', isSpecialDrishti: false };
    case 8:
      return fromPlanet === 'Mars'
        ? { aspectType: 'MarsSpecial8', isSpecialDrishti: true }
        : null;
    case 9:
      return { aspectType: 'Trine9', isSpecialDrishti: fromPlanet === 'Jupiter' };
    case 10:
      return { aspectType: 'Square10', isSpecialDrishti: fromPlanet === 'Saturn' };
    case 11:
      return { aspectType: 'Yoke11', isSpecialDrishti: false };
    default:
      return null;
  }
}

/**
 * Computes Whole-Sign Siamese Aspects (กุม / เล็ง / โยค 3-11 / จตุโกณ 4-10 / ตรีโกณ 5-9 / เกณฑ์พิเศษอังคาร 8)
 * both between planets and onto the Ascendant (H1).
 */
export function computeSiameseAspects(
  planets: Record<PlanetId, PlanetPlacement>,
  ascendantSignIndex: ZodiacSignIndex | null
): SiameseAspectMatch[] {
  const matches: SiameseAspectMatch[] = [];

  // 1. Planet -> Lagna (H1) aspects
  if (ascendantSignIndex !== null) {
    for (const pId of PLANET_ORDER) {
      const dist = wholeSignDistance(planets[pId].signIndex, ascendantSignIndex);
      const classified = classifyAspect(pId, dist);
      if (classified) {
        matches.push({
          fromPlanet: pId,
          toHouse: 1 as HouseNumber,
          aspectType: classified.aspectType,
          houseDistance: dist,
          isSpecialDrishti: classified.isSpecialDrishti,
          ruleId: `ASPECT_${pId.toUpperCase()}_TO_H1_${classified.aspectType.toUpperCase()}`,
        });
      }
    }
  }

  // 2. Planet -> Planet aspects (symmetric geometries emitted once; Mars 8th emitted asymmetrically)
  for (let i = 0; i < PLANET_ORDER.length; i++) {
    for (let j = i + 1; j < PLANET_ORDER.length; j++) {
      const p1 = PLANET_ORDER[i];
      const p2 = PLANET_ORDER[j];
      const dist12 = wholeSignDistance(planets[p1].signIndex, planets[p2].signIndex);
      const c12 = classifyAspect(p1, dist12);

      if (c12) {
        matches.push({
          fromPlanet: p1,
          toPlanet: p2,
          aspectType: c12.aspectType,
          houseDistance: dist12,
          isSpecialDrishti: c12.isSpecialDrishti || classifyAspect(p2, wholeSignDistance(planets[p2].signIndex, planets[p1].signIndex))?.isSpecialDrishti === true,
          ruleId: `ASPECT_${p1.toUpperCase()}_${p2.toUpperCase()}_${c12.aspectType.toUpperCase()}`,
        });
      }

      // Asymmetric Mars 8th-house drishti when Mars is p2
      if (p2 === 'Mars') {
        const dist21 = wholeSignDistance(planets.Mars.signIndex, planets[p1].signIndex);
        if (dist21 === 8) {
          matches.push({
            fromPlanet: 'Mars',
            toPlanet: p1,
            aspectType: 'MarsSpecial8',
            houseDistance: 8,
            isSpecialDrishti: true,
            ruleId: `ASPECT_MARS_${p1.toUpperCase()}_MARSSPECIAL8`,
          });
        }
      }
    }
  }

  return matches;
}
