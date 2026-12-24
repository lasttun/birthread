import type {
  DignityType,
  DispositorChain,
  DomainSynthesisSignal,
  HouseLordVector,
  HouseNumber,
  MethodologyMode,
  ParivartanaExchange,
  PlanetId,
  PlanetaryPairMatch,
  PlanetPlacement,
  SiameseAspectMatch,
  TaksaState,
} from '../../types/chart';

const CHALLENGING_HOUSES = new Set<HouseNumber>([6, 8, 12]);
const POWER_HOUSES = new Set<HouseNumber>([1, 4, 5, 7, 9, 10, 11]);

function scoreDignities(dignities: DignityType[]): number {
  let score = 0;
  for (const d of dignities) {
    if (d === 'Kaset' || d === 'MahaUcha') score += 25;
    else if (d === 'Rachachok' || d === 'Mahachak') score += 15;
    else if (d === 'Pra' || d === 'Nit') score -= 20;
  }
  return score;
}

function scoreTaksaRole(role: string, hasTopDignity: boolean): number {
  if (role === 'Sri') return 25;
  if (role === 'Dech' || role === 'Montri') return 15;
  if (role === 'Kalakini') return hasTopDignity ? -10 : -25;
  return 0;
}

const DOMAIN_HOUSES: Record<DomainSynthesisSignal['domain'], HouseNumber[]> = {
  Self: [1],
  Wealth: [2, 11],
  Career: [10],
  Relationships: [7],
};

export interface SynthesisContextOptions {
  methodology?: MethodologyMode;
  houseOccupants?: Record<HouseNumber, PlanetId[]> | null;
  dispositorChains?: Record<HouseNumber, DispositorChain> | null;
  aspects?: SiameseAspectMatch[];
  planetaryPairs?: PlanetaryPairMatch[];
}

export function computeSynthesisSignals(
  planets: Record<PlanetId, PlanetPlacement>,
  houseLords: Record<HouseNumber, HouseLordVector> | null,
  exchanges: ParivartanaExchange[],
  natalTaksa: TaksaState,
  options: SynthesisContextOptions = {}
): DomainSynthesisSignal[] {
  if (!houseLords) return [];

  const {
    methodology = 'pure-chian',
    houseOccupants = null,
    dispositorChains = null,
    aspects = [],
    planetaryPairs = [],
  } = options;

  const isPureChian = methodology === 'pure-chian';

  const domains: DomainSynthesisSignal['domain'][] = [
    'Self',
    'Wealth',
    'Career',
    'Relationships',
  ];

  return domains.map((domain) => {
    const targetHouses = DOMAIN_HOUSES[domain];
    let houseRaw = 0;
    let taksaRaw = 0;
    const tensionTags: string[] = [];

    for (const h of targetHouses) {
      const vec = houseLords[h];
      const placement = planets[vec.lord];
      const natalRole = natalTaksa.planetToRole[vec.lord];
      const hasTopDignity =
        placement.dignities.includes('Kaset') || placement.dignities.includes('MahaUcha');

      const housePosScore = POWER_HOUSES.has(vec.placedInHouse)
        ? 25
        : CHALLENGING_HOUSES.has(vec.placedInHouse)
        ? -25
        : 5;

      const natalDig = scoreDignities(placement.dignities);
      const navamsaDig = isPureChian ? 0 : scoreDignities(placement.navamsaDignities);
      const taksaScore = isPureChian ? 0 : scoreTaksaRole(natalRole, hasTopDignity);

      houseRaw += housePosScore + natalDig + Math.round(navamsaDig * 0.5);
      taksaRaw += taksaScore;

      // In Pure Acharn Chian (Whole-Sign Duang E-Pae), combustion applies only in the same sign as Sun
      const sameSignAsSun = placement.signIndex === planets.Sun.signIndex;
      if (placement.isCombust && (!isPureChian || sameSignAsSun)) {
        houseRaw -= sameSignAsSun ? 10 : 4;
        tensionTags.push(`${domain.toUpperCase()}_LORD_COMBUST`);
      }
      if (placement.motionState === 'Retrograde') {
        tensionTags.push(`${domain.toUpperCase()}_LORD_RETROGRADE`);
      }

      // Dispositor chain terminal anchor (2-4 hop Acharn Chian trace)
      const chain = dispositorChains?.[h];
      if (chain && chain.hops.length > 1) {
        if (chain.terminalType === 'SelfKaset' || chain.terminalType === 'ParivartanaLoop') {
          houseRaw += 10;
          tensionTags.push(`${domain.toUpperCase()}_CHAIN_STRONG_ANCHOR`);
        } else if (
          chain.terminalType === 'GrowthAnchor' &&
          !CHALLENGING_HOUSES.has(vec.placedInHouse)
        ) {
          houseRaw -= 10;
          tensionTags.push(`${domain.toUpperCase()}_CHAIN_HIDDEN_LEAKAGE`);
        }
      }

      // Physical tenants sitting inside this domain house
      const tenants = houseOccupants?.[h] ?? [];
      for (const tId of tenants) {
        const tenant = planets[tId];
        const tenantTopDig =
          tenant.dignities.includes('Kaset') || tenant.dignities.includes('MahaUcha');

        if (!isPureChian) {
          const tenantRole =
            tId !== 'PhraKet' && tId !== 'Uranus' ? natalTaksa.planetToRole[tId] : null;
          if (tenantRole === 'Kalakini' && !tenantTopDig) {
            taksaRaw -= 10;
            tensionTags.push(`${domain.toUpperCase()}_KALAKINI_TENANT`);
          } else if (tenantRole === 'Sri' || (tenant.nature === 'Benefic' && tenantTopDig)) {
            taksaRaw += 10;
            if (tenantRole === 'Sri') tensionTags.push(`${domain.toUpperCase()}_SRI_TENANT`);
          }
        } else if (tenant.nature === 'Benefic' && tenantTopDig) {
          houseRaw += 15;
          tensionTags.push(`${domain.toUpperCase()}_BENEFIC_ANCHOR_TENANT`);
        }

        if (tenant.nature === 'Malefic' && tId !== vec.lord && !tenantTopDig) {
          houseRaw -= 5;
        }
      }

      // Siamese Aspects hitting the domain lord (especially 7th opposition and 5/9 trines)
      for (const asp of aspects) {
        if (asp.toHouse || asp.aspectType === 'Conjunction') continue;
        if (asp.fromPlanet !== vec.lord && asp.toPlanet !== vec.lord) continue;
        const otherId = asp.fromPlanet === vec.lord ? asp.toPlanet! : asp.fromPlanet;
        const other = planets[otherId];
        const isMajorGeometry =
          asp.aspectType === 'Opposition7' ||
          asp.aspectType === 'Trine5' ||
          asp.aspectType === 'Trine9';
        if (!isMajorGeometry) continue;

        if (otherId === 'Jupiter' || otherId === 'Venus') {
          houseRaw += 8;
          tensionTags.push(`${domain.toUpperCase()}_BENEFIC_ASPECT_SUPPORT`);
        } else if (other.nature === 'Malefic' && asp.aspectType === 'Opposition7') {
          houseRaw -= 5;
          tensionTags.push(`${domain.toUpperCase()}_MALEFIC_PRESSURE`);
        }
      }

      // Primary Planetary Pairs involving the domain lord
      for (const pr of planetaryPairs) {
        if (pr.strength !== 'Primary') continue;
        if (!pr.planets.includes(vec.lord)) continue;
        if (pr.pairType === 'Ally' || pr.pairType === 'Power' || pr.pairType === 'Elemental') {
          houseRaw += 6;
          tensionTags.push(`${domain.toUpperCase()}_PAIR_SUPPORT`);
        } else if (pr.pairType === 'Friction') {
          houseRaw -= 6;
          tensionTags.push(`${domain.toUpperCase()}_PAIR_FRICTION`);
        }
      }

      if (!isPureChian) {
        if (housePosScore > 0 && natalRole === 'Kalakini') {
          tensionTags.push(`${domain.toUpperCase()}_STRONG_HOUSE_KALAKINI_FRICTION`);
        }
        if (natalDig > 0 && navamsaDig < 0) {
          tensionTags.push(`${domain.toUpperCase()}_STRONG_OUTSIDE_WEAK_NAVAMSA`);
        }
        if (natalDig < 0 && navamsaDig > 0) {
          tensionTags.push(`${domain.toUpperCase()}_HIDDEN_NAVAMSA_RESILIENCE`);
        }
      }
    }

    const hasExchange = exchanges.some((ex) =>
      ex.houses.some((eh) => targetHouses.includes(eh))
    );
    if (hasExchange) {
      houseRaw += 20;
      tensionTags.push(`${domain.toUpperCase()}_PARIVARTANA_AMPLIFIED`);
    }

    const houseScore = isPureChian ? houseRaw : Math.round(houseRaw * 0.7);
    const taksaModifier = isPureChian ? 0 : Math.round(taksaRaw * 0.3);

    return {
      domain,
      houseScore,
      taksaModifier,
      netScore: houseScore + taksaModifier,
      tensionTags: [...new Set(tensionTags)],
    };
  });
}
