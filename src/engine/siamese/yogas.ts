import type {
  HouseNumber,
  ParivartanaExchange,
  PlanetId,
  PlanetPlacement,
  SiameseYogaMatch,
  ZodiacSignIndex,
} from '../../types/chart';

// Classical Ongkaken Lagna sign groupings ("นระเอกะ จตุอัมพุ กีฏะสัตตะ ปัสวะทศ")
const NARA_SIGNS = new Set<ZodiacSignIndex>([2, 5, 6, 8, 10]); // Gemini, Virgo, Libra, Sagittarius, Aquarius
const AMPHU_SIGNS = new Set<ZodiacSignIndex>([3, 9, 11]); // Cancer, Capricorn, Pisces
const KITA_SIGNS = new Set<ZodiacSignIndex>([7]); // Scorpio
const PASSAWA_SIGNS = new Set<ZodiacSignIndex>([0, 1, 4, 8]); // Aries, Taurus, Leo, Sagittarius

function isStrongDignity(p: PlanetPlacement): boolean {
  return (
    p.dignities.includes('Kaset') ||
    p.dignities.includes('MahaUcha') ||
    p.dignities.includes('Rachachok') ||
    p.isVargottama
  );
}

function isJupiterProtective(
  target: PlanetPlacement,
  jupiter: PlanetPlacement
): boolean {
  if (target.id === 'Jupiter') return false;
  const distFromJup = ((target.signIndex - jupiter.signIndex + 12) % 12) + 1;
  return distFromJup === 1 || distFromJup === 5 || distFromJup === 7 || distFromJup === 9;
}

/**
 * Detects Acharn Chian / Classical Siamese Yogas & Phinthubat Flaws:
 * - Ongkaken (องค์เกณฑ์ 4 ประเภท) + Kamutken (กมุทเกณฑ์)
 * - Patumken (ปทุมเกณฑ์)
 * - Phinthubat (พินทุบาทว์) with classical mitigation checks
 */
export function detectSiameseYogas(
  planets: Record<PlanetId, PlanetPlacement>,
  ascendantSignIndex: ZodiacSignIndex | null,
  exchanges: ParivartanaExchange[]
): SiameseYogaMatch[] {
  const yogas: SiameseYogaMatch[] = [];

  // Moon 11th from Rahu (จันทร์เป็นสิบเอ็ดแก่ราหู) works even without birth time
  const moonFromRahu = ((planets.Moon.signIndex - planets.Rahu.signIndex + 12) % 12) + 1;
  if (moonFromRahu === 11) {
    const jupProt = isJupiterProtective(planets.Moon, planets.Jupiter);
    const strong = isStrongDignity(planets.Moon);
    yogas.push({
      category: 'Phinthubat',
      name: 'Phinthubat (Moon 11th from Rahu)',
      thaiName: 'พินทุบาทว์ จันทร์เป็น ๑๑ แก่ราหู',
      planets: ['Moon', 'Rahu'],
      houses: planets.Moon.house && planets.Rahu.house ? [planets.Moon.house, planets.Rahu.house] : [],
      mitigated: jupProt || strong,
      mitigationNote: jupProt
        ? 'Softened by Jupiter aspecting the Moon.'
        : strong
        ? 'Softened by the Moon holding strong natal/Vargottama dignity.'
        : undefined,
      ruleId: 'YOGA_PHINTHUBAT_MOON_11_RAHU',
    });
  }

  if (ascendantSignIndex === null) {
    return yogas;
  }

  const ongkakenPlanets = new Set<PlanetId>();

  // 1. Ongkaken (องค์เกณฑ์)
  if (NARA_SIGNS.has(ascendantSignIndex)) {
    for (const pId of ['Sun', 'Jupiter', 'Saturn'] as PlanetId[]) {
      if (planets[pId].house === 1) {
        ongkakenPlanets.add(pId);
        yogas.push({
          category: 'Ongkaken',
          name: `Nara Ongkaken (${pId} in H1)`,
          thaiName: `นระองค์เกณฑ์ (${pId})`,
          planets: [pId],
          houses: [1],
          mitigated: false,
          ruleId: `YOGA_ONGKAKEN_NARA_${pId.toUpperCase()}`,
        });
        if (pId === 'Jupiter') {
          yogas.push({
            category: 'Kamutken',
            name: 'Kamutken (Jupiter in Nara H1)',
            thaiName: 'กมุทเกณฑ์ (พฤหัสกุมลัคน์นระราศี)',
            planets: ['Jupiter'],
            houses: [1],
            mitigated: false,
            ruleId: 'YOGA_KAMUTKEN_JUPITER_H1',
          });
        }
      }
    }
  }

  if (AMPHU_SIGNS.has(ascendantSignIndex)) {
    for (const pId of ['Moon', 'Mercury', 'Jupiter', 'Venus'] as PlanetId[]) {
      if (planets[pId].house === 4) {
        ongkakenPlanets.add(pId);
        yogas.push({
          category: 'Ongkaken',
          name: `Amphu Ongkaken (${pId} in H4)`,
          thaiName: `อัมพุองค์เกณฑ์ (${pId})`,
          planets: [pId],
          houses: [4],
          mitigated: false,
          ruleId: `YOGA_ONGKAKEN_AMPHU_${pId.toUpperCase()}`,
        });
      }
    }
  }

  if (KITA_SIGNS.has(ascendantSignIndex)) {
    for (const pId of ['Mars', 'Rahu'] as PlanetId[]) {
      if (planets[pId].house === 7) {
        ongkakenPlanets.add(pId);
        yogas.push({
          category: 'Ongkaken',
          name: `Kita Ongkaken (${pId} in H7)`,
          thaiName: `กีฏะองค์เกณฑ์ (${pId})`,
          planets: [pId],
          houses: [7],
          mitigated: false,
          ruleId: `YOGA_ONGKAKEN_KITA_${pId.toUpperCase()}`,
        });
      }
    }
  }

  if (PASSAWA_SIGNS.has(ascendantSignIndex)) {
    for (const pId of ['Sun', 'Moon', 'Mars', 'Jupiter'] as PlanetId[]) {
      if (planets[pId].house === 10) {
        ongkakenPlanets.add(pId);
        yogas.push({
          category: 'Ongkaken',
          name: `Passawa Ongkaken (${pId} in H10)`,
          thaiName: `ปัสวะองค์เกณฑ์ (${pId})`,
          planets: [pId],
          houses: [10],
          mitigated: false,
          ruleId: `YOGA_ONGKAKEN_PASSAWA_${pId.toUpperCase()}`,
        });
      }
    }
  }

  // 2. Patumken (ปทุมเกณฑ์: ๒ ใน ๑๑, ๕ ใน ๔, ๖ ใน ๓)
  const patumHits: Array<{ planet: PlanetId; house: HouseNumber }> = [];
  if (planets.Moon.house === 11) patumHits.push({ planet: 'Moon', house: 11 });
  if (planets.Jupiter.house === 4) patumHits.push({ planet: 'Jupiter', house: 4 });
  if (planets.Venus.house === 3) patumHits.push({ planet: 'Venus', house: 3 });

  if (patumHits.length === 3) {
    yogas.push({
      category: 'Patumken',
      name: 'Full Patumken (Moon H11 · Jupiter H4 · Venus H3)',
      thaiName: 'มหาปทุมเกณฑ์สมบูรณ์',
      planets: ['Moon', 'Jupiter', 'Venus'],
      houses: [3, 4, 11],
      mitigated: false,
      ruleId: 'YOGA_PATUMKEN_FULL',
    });
  } else {
    for (const hit of patumHits) {
      yogas.push({
        category: 'Patumken',
        name: `Partial Patumken (${hit.planet} in H${hit.house})`,
        thaiName: `ปทุมเกณฑ์ (${hit.planet} ภพ ${hit.house})`,
        planets: [hit.planet],
        houses: [hit.house],
        mitigated: false,
        ruleId: `YOGA_PATUMKEN_${hit.planet.toUpperCase()}_H${hit.house}`,
      });
    }
  }

  // 3. Phinthubat (พินทุบาทว์ตามกลอนและโคลงมาตรฐาน)
  const phinthuSpecs: Array<{ planet: PlanetId; house: HouseNumber; thai: string }> = [
    { planet: 'Sun', house: 5, thai: 'อาทิตย์ (๑) เป็น ๕ แก่ลัคน์' },
    { planet: 'Mars', house: 5, thai: 'อังคาร (๓) เป็น ๕ แก่ลัคน์' },
    { planet: 'Saturn', house: 5, thai: 'เสาร์ (๗) เป็น ๕ แก่ลัคน์' },
    { planet: 'Mercury', house: 9, thai: 'พุธ (๔) เป็น ๙ แก่ลัคน์' },
    { planet: 'Moon', house: 8, thai: 'จันทร์ (๒) เป็น ๘ แก่ลัคน์' },
    { planet: 'Jupiter', house: 8, thai: 'พฤหัส (๕) เป็น ๘ แก่ลัคน์' },
    { planet: 'Venus', house: 7, thai: 'ศุกร์ (๖) เล็งลัคน์' },
    { planet: 'Saturn', house: 7, thai: 'เสาร์ (๗) เล็งลัคน์' },
    { planet: 'Rahu', house: 7, thai: 'ราหู (๘) เล็งลัคน์' },
    { planet: 'Mars', house: 8, thai: 'อังคาร (๓) เป็น ๘ แก่ลัคน์' },
  ];

  for (const spec of phinthuSpecs) {
    const placement = planets[spec.planet];
    if (placement.house !== spec.house) continue;

    const reasons: string[] = [];
    if (ongkakenPlanets.has(spec.planet)) {
      reasons.push('elevated by Ongkaken');
    }
    if (isStrongDignity(placement)) {
      reasons.push('supported by strong natal/Vargottama dignity');
    }
    if (exchanges.some((ex) => ex.houses.includes(spec.house))) {
      reasons.push('stabilized by a Parivartana house exchange');
    }
    if (isJupiterProtective(placement, planets.Jupiter)) {
      reasons.push('buffered by Jupiter aspect');
    }

    yogas.push({
      category: 'Phinthubat',
      name: `Phinthubat (${spec.planet} in H${spec.house})`,
      thaiName: `พินทุบาทว์: ${spec.thai}`,
      planets: [spec.planet],
      houses: [spec.house],
      mitigated: reasons.length > 0,
      mitigationNote: reasons.length > 0 ? `Mitigated because it is ${reasons.join(', ')}.` : undefined,
      ruleId: `YOGA_PHINTHUBAT_${spec.planet.toUpperCase()}_H${spec.house}`,
    });
  }

  return yogas;
}
