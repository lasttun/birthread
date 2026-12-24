import type {
  DispositorChain,
  DispositorHop,
  HouseLordVector,
  HouseNumber,
  ParivartanaExchange,
  PlanetId,
  PlanetPlacement,
  TaksaPlanetId,
  ZodiacSignIndex,
} from '../../types/chart';

/**
 * Traditional Siamese Sign Rulerships (เจ้าเรือนเกษตร):
 * Aquarius (10) -> Rahu (๘), Capricorn (9) -> Saturn (๗)
 */
export const SIGN_LORDS: Record<ZodiacSignIndex, TaksaPlanetId> = {
  0: 'Mars',    // Aries / เมษ
  1: 'Venus',   // Taurus / พฤษภ
  2: 'Mercury', // Gemini / เมถุน
  3: 'Moon',    // Cancer / กรกฎ
  4: 'Sun',     // Leo / สิงห์
  5: 'Mercury', // Virgo / กันย์
  6: 'Venus',   // Libra / ตุลย์
  7: 'Mars',    // Scorpio / พิจิก
  8: 'Jupiter', // Sagittarius / ธนู
  9: 'Saturn',  // Capricorn / มังกร
  10: 'Rahu',   // Aquarius / กุมภ์
  11: 'Jupiter',// Pisces / มีน
};

export function computeWholeSignHouse(
  signIndex: ZodiacSignIndex,
  ascSignIndex: ZodiacSignIndex
): HouseNumber {
  return (((signIndex - ascSignIndex + 12) % 12) + 1) as HouseNumber;
}

export function computeHouseLords(
  ascSignIndex: ZodiacSignIndex,
  planets: Record<PlanetId, PlanetPlacement>
): Record<HouseNumber, HouseLordVector> {
  const result = {} as Record<HouseNumber, HouseLordVector>;

  for (let h = 1; h <= 12; h++) {
    const house = h as HouseNumber;
    const signIndex = ((ascSignIndex + h - 1) % 12) as ZodiacSignIndex;
    const lord = SIGN_LORDS[signIndex];
    const placedInHouse = planets[lord].house as HouseNumber;

    result[house] = {
      house,
      lord,
      placedInHouse,
      ruleId: `RULE_L${house}_IN_H${placedInHouse}`,
    };
  }

  return result;
}

/**
 * Detects N-way Mutual Receptions (เกษตรแลกเรือน / Parivartana):
 * 2-way, 3-way, 4-way (e.g., H7 -> H11 -> H8 -> H9 -> H7), and longer cycles.
 */
export function detectExchanges(
  houseLords: Record<HouseNumber, HouseLordVector>
): ParivartanaExchange[] {
  const exchanges: ParivartanaExchange[] = [];
  const seenKeys = new Set<string>();

  for (let start = 1; start <= 12; start++) {
    const path: HouseNumber[] = [start as HouseNumber];
    const posInPath = new Map<HouseNumber, number>([[start as HouseNumber, 0]]);
    let curr = start as HouseNumber;

    for (let step = 0; step < 12; step++) {
      const next = houseLords[curr].placedInHouse;
      if (next === curr) break; // Self-Kaset, not a multi-house exchange

      const existingIdx = posInPath.get(next);
      if (existingIdx !== undefined) {
        const cycle = path.slice(existingIdx);
        if (cycle.length >= 2) {
          const sorted = [...cycle].sort((a, b) => a - b) as HouseNumber[];
          const key = sorted.join('-');
          if (!seenKeys.has(key)) {
            seenKeys.add(key);
            const ruleId =
              sorted.length === 2
                ? `EXCHANGE_H${sorted[0]}_H${sorted[1]}`
                : `EXCHANGE_${sorted.length}WAY_H${sorted.join('_H')}`;
            exchanges.push({
              houses: sorted,
              planets: sorted.map((h) => houseLords[h].lord),
              ruleId,
            });
          }
        }
        break;
      }

      posInPath.set(next, path.length);
      path.push(next);
      curr = next;
    }
  }

  return exchanges;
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

const GROWTH_HOUSES = new Set<HouseNumber>([6, 8, 12]);

/**
 * Maps each Whole-Sign House (1..12) to the list of planets physically occupying it.
 */
export function computeHouseOccupants(
  planets: Record<PlanetId, PlanetPlacement>
): Record<HouseNumber, PlanetId[]> {
  const occupants = {} as Record<HouseNumber, PlanetId[]>;
  for (let h = 1; h <= 12; h++) {
    occupants[h as HouseNumber] = [];
  }
  for (const id of ALL_PLANETS) {
    const h = planets[id].house;
    if (h !== null) {
      occupants[h].push(id);
    }
  }
  return occupants;
}

/**
 * Traces Acharn Chian's Dispositor Chain (ตามรอยเจ้าเรือนเป็นลูกโซ่) up to 4 hops
 * from each House until it hits a Kaset self-anchor, a Parivartana loop, or settles.
 */
export function computeDispositorChains(
  houseLords: Record<HouseNumber, HouseLordVector>
): Record<HouseNumber, DispositorChain> {
  const chains = {} as Record<HouseNumber, DispositorChain>;

  for (let h = 1; h <= 12; h++) {
    const startHouse = h as HouseNumber;
    const hops: DispositorHop[] = [];
    const visited = new Set<HouseNumber>([startHouse]);
    let currHouse = startHouse;
    let terminalHouse = startHouse;
    let terminalType: DispositorChain['terminalType'] = 'PowerAnchor';

    for (let step = 0; step < 4; step++) {
      const vec = houseLords[currHouse];
      hops.push({
        fromHouse: currHouse,
        lord: vec.lord,
        toHouse: vec.placedInHouse,
      });

      if (vec.placedInHouse === currHouse) {
        terminalHouse = currHouse;
        terminalType = 'SelfKaset';
        break;
      }

      if (visited.has(vec.placedInHouse)) {
        terminalHouse = vec.placedInHouse;
        terminalType = 'ParivartanaLoop';
        break;
      }

      visited.add(vec.placedInHouse);
      currHouse = vec.placedInHouse;
      terminalHouse = currHouse;
      terminalType = GROWTH_HOUSES.has(terminalHouse) ? 'GrowthAnchor' : 'PowerAnchor';
    }

    chains[startHouse] = {
      house: startHouse,
      hops,
      terminalHouse,
      terminalType,
      ruleId: `CHAIN_H${startHouse}_TO_H${terminalHouse}_${terminalType.toUpperCase()}`,
    };
  }

  return chains;
}
