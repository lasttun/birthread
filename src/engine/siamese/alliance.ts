import type {
  BirthReadChartJSON,
  HouseNumber,
  PlanetId,
  TaksaPlanetId,
} from '../../types/chart';
import { PLANETS_META, SIGNS_META } from '../../lib/glyphs';
import { computeWholeSignHouse } from './lordship';
import {
  evaluatePairRelation,
  findCrossChartPairs,
  lookupInherentPairCategories,
  type CrossChartPairMatch,
} from './dignity';
import { BEHAVIORAL_DRIVER_LABEL, PLANET_SYMPTOMS } from '../rules/planet-symptoms';
import { HOUSE_PSYCH_META } from '../rules/story-translator';
import type { IfThenRule } from '../book/monograph';

export type AllianceContext = 'cofounder' | 'partner' | 'executive' | 'client';

export interface AllianceOverlayRow {
  planetLabel: string;
  signLabel: string;
  landsInHouse: HouseNumber | null;
  landsInArena: string;
  dignity: string;
}

export interface AllianceCrossPairRow {
  pairLabel: string;
  category: string;
  aspect: string;
  behavioralMeaning: string;
}

export interface CoreRulerLinkRow {
  linkageTitle: string;
  rulers: string;
  chemistry: string;
  crossHouseNote: string;
}

export interface AllianceSection {
  id: string;
  kicker: string;
  title: string;
  paragraphs: string[];
  traceNote: string;
}

export interface AllianceRoleMatrix {
  caption: string;
  headers: [string, string, string];
  rows: Array<[string, string, string]>;
}

export interface AllianceComparisonResult {
  context: AllianceContext;
  headline: string;
  subtitle: string;
  metrics: {
    alignmentScore: number;
    executionScore: number;
    frictionResilience: number;
  };
  /** Layer 1 Secular Narrative (~800–1,050 words, zero astrology jargon) */
  sections: AllianceSection[];
  roleSplitMatrix: AllianceRoleMatrix;
  ifThenRules: IfThenRule[];
  /** Layer 2 Astronomical & Acharn Chian Provenance */
  technicalLedger: {
    overlayRows: AllianceOverlayRow[];
    reverseOverlayRows: AllianceOverlayRow[];
    crossPairRows: AllianceCrossPairRow[];
    coreRulerRows: CoreRulerLinkRow[];
    lagnaVectorNote: string;
    dualTimingNote: string;
    summaryLine: string;
  };
}

const CORE_ARENA_WEIGHTS: Record<HouseNumber, number> = {
  1: 14,
  2: 10,
  3: 6,
  4: 8,
  5: 12,
  6: -8,
  7: 16,
  8: -7,
  9: 10,
  10: 14,
  11: 14,
  12: -6,
};

const PLANET_ORDER: PlanetId[] = [
  'Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter',
  'Venus', 'Saturn', 'Rahu', 'PhraKet', 'Uranus',
];

function clampScore(val: number): number {
  return Math.max(18, Math.min(96, Math.round(val)));
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function pairBehavioralSummary(match: CrossChartPairMatch): string {
  switch (match.pairType) {
    case 'Ally':
      return match.strength === 'Primary'
        ? 'Natural mutual trust and instinctive alignment under decision pressure.'
        : 'Supportive harmonic temperament that smooths handoffs and communication.';
    case 'Power':
      return match.strength === 'Primary'
        ? 'High-output complementary force; turns rough drafts into durable execution.'
        : 'Constructive push-pull that builds momentum when roles are clearly split.';
    case 'Elemental':
      return 'Shared structural pace and problem-solving rhythm across similar challenges.';
    case 'Friction':
      return match.strength === 'Primary'
        ? 'Competing instincts or misaligned pacing; demands explicit written rules.'
        : 'Periodic friction on priorities unless decision ownership is separated cleanly.';
  }
}

function describeCrossDriverDynamic(match: CrossChartPairMatch, labelA: string, labelB: string): string {
  const dA = BEHAVIORAL_DRIVER_LABEL[match.planetA];
  const dB = BEHAVIORAL_DRIVER_LABEL[match.planetB];
  const symA = PLANET_SYMPTOMS[match.planetA];
  const symB = PLANET_SYMPTOMS[match.planetB];

  if (match.pairType === 'Ally') {
    return `${labelA}'s ${dA} naturally reinforces ${labelB}'s ${dB}—pairing ${symA.positiveSymptom} with ${symB.positiveSymptom}, which builds baseline trust rapidly without heavy micromanagement.`;
  }
  if (match.pairType === 'Power') {
    return `${labelA}'s ${dA} interlocks powerfully with ${labelB}'s ${dB}, transforming abstract intent into durable momentum where ${symA.positiveSymptom} pushes alongside ${symB.positiveSymptom}.`;
  }
  if (match.pairType === 'Elemental') {
    return `Shared tempo between ${labelA}'s ${dA} and ${labelB}'s ${dB} keeps problem-solving cadence natural, allowing both partners to adapt calmly when priorities shift.`;
  }
  return `Friction sparks directly between ${labelA}'s ${dA} and ${labelB}'s ${dB}: under deadline fatigue, ${symA.frictionSymptom} collides with ${symB.frictionSymptom} unless expectations are separated cleanly in advance.`;
}

function contextLabel(ctx: AllianceContext): string {
  switch (ctx) {
    case 'cofounder':
      return 'Co-Founder / Venture Alliance';
    case 'partner':
      return 'Life & Personal Partnership';
    case 'executive':
      return 'Executive / Manager-Direct Pairing';
    case 'client':
      return 'Key Client / Advisory Engagement';
  }
}

interface OneWayEval {
  rows: AllianceOverlayRow[];
  houseHits: Record<HouseNumber, number>;
  executionDelta: number;
  frictionCount: number;
  topArena: HouseNumber;
  secondArena: HouseNumber | null;
  lowestFrictionOrChallengeArena: HouseNumber | null;
}

function evaluateOneWayOverlay(
  targetChart: BirthReadChartJSON,
  incomingChart: BirthReadChartJSON
): OneWayEval {
  const rows: AllianceOverlayRow[] = [];
  const houseHits: Record<HouseNumber, number> = {
    1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0,
    7: 0, 8: 0, 9: 0, 10: 0, 11: 0, 12: 0,
  };

  let executionDelta = 0;
  let frictionCount = 0;

  for (const pId of PLANET_ORDER) {
    const pIn = incomingChart.planets[pId];
    const pMeta = PLANETS_META[pId];
    const sMeta = SIGNS_META[pIn.signIndex];
    const landsIn =
      targetChart.ascendant !== null
        ? computeWholeSignHouse(pIn.signIndex, targetChart.ascendant.signIndex)
        : null;

    if (landsIn) {
      houseHits[landsIn] += 1;
      const isBenefic = pIn.nature === 'Benefic';
      const baseW = CORE_ARENA_WEIGHTS[landsIn];
      if (landsIn === 6 || landsIn === 8 || landsIn === 12) {
        frictionCount += isBenefic ? 0.5 : 1.2;
        executionDelta += isBenefic ? 1 : -4;
      } else {
        executionDelta += Math.round(baseW * (isBenefic ? 0.85 : 0.45));
      }
    }

    rows.push({
      planetLabel: `${pMeta.thaiNumeral} ${pMeta.en}`,
      signLabel: sMeta.en,
      landsInHouse: landsIn,
      landsInArena: landsIn
        ? `Arena ${pad2(landsIn)} · ${HOUSE_PSYCH_META[landsIn].shortName}`
        : `Solar Sector S${pad2(pIn.signIndex + 1)}`,
      dignity: pIn.dignities.length > 0 ? pIn.dignities.join(', ') : 'Standard',
    });
  }

  const sorted = (Object.entries(houseHits) as Array<[string, number]>)
    .map(([h, c]) => ({ house: Number(h) as HouseNumber, count: c }))
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count);

  const challengeHit = sorted.find((x) => x.house === 6 || x.house === 8 || x.house === 12);

  return {
    rows,
    houseHits,
    executionDelta,
    frictionCount,
    topArena: sorted[0]?.house ?? 7,
    secondArena: sorted[1]?.house ?? null,
    lowestFrictionOrChallengeArena: challengeHit?.house ?? null,
  };
}

interface CoreRulerEval {
  row: CoreRulerLinkRow;
  scoreDelta: number;
  isSupportive: boolean;
  isFriction: boolean;
  behavioralSummary: string;
}

function classifyRulerLink(
  title: string,
  secularAxisName: string,
  lordA: TaksaPlanetId,
  lordB: TaksaPlanetId,
  chartA: BirthReadChartJSON,
  chartB: BirthReadChartJSON,
  labelA: string,
  labelB: string
): CoreRulerEval {
  const pA = chartA.planets[lordA];
  const pB = chartB.planets[lordB];
  const cats = lookupInherentPairCategories(lordA, lordB);
  const aspect = evaluatePairRelation(pA.signIndex, pB.signIndex);
  const metaA = PLANETS_META[lordA];
  const metaB = PLANETS_META[lordB];

  const hasAllyOrPower = cats.includes('Ally') || cats.includes('Power') || cats.includes('Elemental');
  const hasFriction = cats.includes('Friction') && !cats.includes('Ally');

  let chemText = 'Neutral baseline temperament';
  if (lordA === lordB) {
    chemText = `Shared Driver (${metaA.en}) — instinctive similarity`;
  } else if (cats.length > 0) {
    chemText = cats
      .map((c) =>
        c === 'Ally'
          ? 'Allies (คู่มิตร)'
          : c === 'Power'
          ? 'Power Pair (คู่สมพล)'
          : c === 'Elemental'
          ? 'Elemental (คู่ธาตุ)'
          : 'Friction (คู่ศัตรู)'
      )
      .join(' + ');
  }
  if (aspect) {
    chemText += ` · ${aspect.relation}`;
  }

  const aInB = chartB.ascendant ? computeWholeSignHouse(pA.signIndex, chartB.ascendant.signIndex) : null;
  const bInA = chartA.ascendant ? computeWholeSignHouse(pB.signIndex, chartA.ascendant.signIndex) : null;
  const crossHouseNote = `${labelA}'s driver in ${aInB ? `B's H${aInB}` : 'B chart'} / ${labelB}'s driver in ${bInA ? `A's H${bInA}` : 'A chart'}`;

  let scoreDelta = 0;
  if (hasAllyOrPower) scoreDelta += aspect?.strength === 'Primary' ? 9 : 5;
  if (hasFriction) scoreDelta -= aspect?.strength === 'Primary' ? 9 : 4;

  const dLabelA = BEHAVIORAL_DRIVER_LABEL[lordA];
  const dLabelB = BEHAVIORAL_DRIVER_LABEL[lordB];
  const behavioralSummary =
    lordA === lordB
      ? `On ${secularAxisName}, both of you instinctively lean on ${dLabelA}, creating immediate shorthand—provided you don't amplify the same blind spots.`
      : hasAllyOrPower
      ? `On ${secularAxisName}, ${labelA}'s ${dLabelA} pairs smoothly with ${labelB}'s ${dLabelB}${aspect ? ' with strong directional resonance' : ''}, helping decisions lock in cleanly.`
      : hasFriction
      ? `On ${secularAxisName}, ${labelA}'s ${dLabelA} pulls against ${labelB}'s ${dLabelB}, which creates tactical disagreement over speed versus safeguards unless ownership is divided early.`
      : `On ${secularAxisName}, ${labelA}'s ${dLabelA} and ${labelB}'s ${dLabelB} operate neutrally—neither fighting each other nor auto-aligning without explicit conversation.`;

  return {
    row: {
      linkageTitle: title,
      rulers: `${metaA.en} (${metaA.thaiNumeral}) ↔ ${metaB.en} (${metaB.thaiNumeral})`,
      chemistry: chemText,
      crossHouseNote,
    },
    scoreDelta,
    isSupportive: hasAllyOrPower || lordA === lordB,
    isFriction: hasFriction,
    behavioralSummary,
  };
}

/**
 * Complete 2-Person Pure Acharn Chian Overlay (~800–1,050 words Layer 1 + Role Matrix + Full Layer 2 Ledger).
 */
export function computeAllianceOverlay(
  chartA: BirthReadChartJSON,
  chartB: BirthReadChartJSON,
  options: {
    labelA?: string;
    labelB?: string;
    context?: AllianceContext;
  } = {}
): AllianceComparisonResult {
  const labelA = options.labelA?.trim() || 'Primary Profile';
  const labelB = options.labelB?.trim() || 'Counterpart Profile';
  const context = options.context ?? 'cofounder';

  // 1. Symmetrical 2-way Whole-Sign overlay
  const evalBtoA = evaluateOneWayOverlay(chartA, chartB);
  const evalAtoB = evaluateOneWayOverlay(chartB, chartA);

  // 2. Lagna-to-Lagna vector
  let lagnaDist: number | null = null;
  let lagnaDelta = 0;
  let lagnaVectorNote = 'Lagna-to-Lagna: Birth time required on both profiles for angular sync.';
  let lagnaBehavioral = 'Both baselines interact through core temperament without a verified mutual horizon axis.';

  if (chartA.ascendant && chartB.ascendant) {
    lagnaDist = computeWholeSignHouse(chartB.ascendant.signIndex, chartA.ascendant.signIndex);
    const sigA = SIGNS_META[chartA.ascendant.signIndex].en;
    const sigB = SIGNS_META[chartB.ascendant.signIndex].en;
    lagnaVectorNote = `${labelA} (${sigA}) ↔ ${labelB} (${sigB}): Partner baseline sits in Arena H${lagnaDist} (House distance ${lagnaDist}).`;

    if (lagnaDist === 1) {
      lagnaDelta = 10;
      lagnaBehavioral = 'You share an identical foundational cadence and worldview, making spontaneous coordination intuitive (watch out only for mirroring the exact same blind spot when stressed).';
    } else if (lagnaDist === 7) {
      lagnaDelta = 9;
      lagnaBehavioral = 'Your core temperaments form a direct 180-degree complement: each instinctively covers what the other overlooks, creating strong magnetic pull and mutual counterbalance.';
    } else if (lagnaDist === 5 || lagnaDist === 9) {
      lagnaDelta = 11;
      lagnaBehavioral = 'Your foundational philosophies share natural harmonic resonance—long-term direction aligns smoothly without constant negotiation over basic values.';
    } else if (lagnaDist === 3 || lagnaDist === 11) {
      lagnaDelta = 7;
      lagnaBehavioral = 'Your collaboration functions best through active momentum, peer communication, and shared networks rather than rigid top-down hierarchy.';
    } else if (lagnaDist === 4 || lagnaDist === 10) {
      lagnaDelta = 2;
      lagnaBehavioral = 'Your operating styles meet at a structural right angle—highly productive for building tangible external output, provided authority boundaries are written down early.';
    } else {
      lagnaDelta = -6;
      lagnaBehavioral = 'Your default problem-solving rhythms do not match automatically (an asymmetry gap), meaning effortless rapport requires deliberate patience and clear handoff protocols rather than assuming telepathy.';
    }
  }

  // 3. Core Ruler Linkages (H1, H7, H10, H2)
  const coreRulerRows: CoreRulerLinkRow[] = [];
  const coreBehavioralNotes: string[] = [];
  let rulerScoreDelta = 0;
  let coreFrictionCount = 0;
  let coreSupportCount = 0;

  if (chartA.houseLords && chartB.houseLords) {
    const links = [
      classifyRulerLink('Identity Sync (H1 ↔ H1)', 'core decision-making', chartA.houseLords[1].lord, chartB.houseLords[1].lord, chartA, chartB, labelA, labelB),
      classifyRulerLink('Agreement Axis (A.H7 ↔ B.H1)', 'mutual agreements and trust', chartA.houseLords[7].lord, chartB.houseLords[1].lord, chartA, chartB, labelA, labelB),
      classifyRulerLink('Agreement Axis (A.H1 ↔ B.H7)', 'how expectations land day-to-day', chartA.houseLords[1].lord, chartB.houseLords[7].lord, chartA, chartB, labelA, labelB),
      classifyRulerLink('Execution Craft (H10 ↔ H10)', 'work ethic and public execution', chartA.houseLords[10].lord, chartB.houseLords[10].lord, chartA, chartB, labelA, labelB),
      classifyRulerLink('Capital Alignment (H2 ↔ H2)', 'money, pricing, and resource habits', chartA.houseLords[2].lord, chartB.houseLords[2].lord, chartA, chartB, labelA, labelB),
    ];
    for (const l of links) {
      coreRulerRows.push(l.row);
      coreBehavioralNotes.push(l.behavioralSummary);
      rulerScoreDelta += l.scoreDelta;
      if (l.isSupportive) coreSupportCount++;
      if (l.isFriction) coreFrictionCount++;
    }
  }

  // 4. Dual Wai Jorn + Cross-Timing Synergy (Acharn Chian Cycle Overlap)
  let dualTimingNote = 'Cycle timing requires exact birth times on both profiles.';
  let timingParagraph1 = 'Without both exact birth hours, phase timing defaults to quarterly milestone reviews rather than synced cycle windows.';
  let timingParagraph2 = 'Use clear recurring checkpoints to ensure neither side overcommits during ambiguous transitions.';
  let waiSynergyBonus = 0;
  let waiFrictionPenalty = 0;

  if (chartA.waiJorn && chartB.waiJorn) {
    const wA = chartA.waiJorn.activeHouse;
    const wB = chartB.waiJorn.activeHouse;
    const mA = HOUSE_PSYCH_META[wA];
    const mB = HOUSE_PSYCH_META[wB];
    const isInternal = (h: HouseNumber) => h === 4 || h === 6 || h === 8 || h === 12;
    const bothOutward = !isInternal(wA) && !isInternal(wB);
    const bothConsolidating = isInternal(wA) && isInternal(wB);

    const bHitsAWai = chartA.ascendant
      ? PLANET_ORDER.filter((id) => computeWholeSignHouse(chartB.planets[id].signIndex, chartA.ascendant!.signIndex) === wA)
      : [];
    const aHitsBWai = chartB.ascendant
      ? PLANET_ORDER.filter((id) => computeWholeSignHouse(chartA.planets[id].signIndex, chartB.ascendant!.signIndex) === wB)
      : [];

    const waiLordCats = lookupInherentPairCategories(chartA.waiJorn.activatedLord, chartB.waiJorn.activatedLord);
    const waiLordAspect = evaluatePairRelation(
      chartA.planets[chartA.waiJorn.activatedLord].signIndex,
      chartB.planets[chartB.waiJorn.activatedLord].signIndex
    );

    if (bHitsAWai.some((id) => chartB.planets[id].nature === 'Benefic')) waiSynergyBonus += 4;
    if (aHitsBWai.some((id) => chartA.planets[id].nature === 'Benefic')) waiSynergyBonus += 4;
    if (waiLordAspect && (waiLordCats.includes('Ally') || waiLordCats.includes('Power'))) waiSynergyBonus += 5;
    if (waiLordAspect && waiLordCats.includes('Friction')) waiFrictionPenalty += 5;

    const satHitA = chartA.transits?.planets.Saturn.natalHouse === 7 || chartA.transits?.planets.Saturn.natalHouse === 1;
    const satHitB = chartB.transits?.planets.Saturn.natalHouse === 7 || chartB.transits?.planets.Saturn.natalHouse === 1;

    const overlapBits: string[] = [];
    if (bHitsAWai.length > 0) overlapBits.push(`${labelB} occupies ${labelA}'s Wai Jorn H${wA}`);
    if (aHitsBWai.length > 0) overlapBits.push(`${labelA} occupies ${labelB}'s Wai Jorn H${wB}`);
    if (waiLordAspect && waiLordCats.length > 0) overlapBits.push(`Wai Jorn rulers form ${waiLordCats[0]} (${waiLordAspect.relation})`);

    dualTimingNote = `${labelA}: Age ${chartA.waiJorn.countingAge} in H${wA} (${mA.shortName}) · ${labelB}: Age ${chartB.waiJorn.countingAge} in H${wB} (${mB.shortName})${overlapBits.length ? ` · ${overlapBits.join(' & ')}` : ''}${satHitA || satHitB ? ' · Saturn testing H1/H7 axis' : ''}.`;

    const crossCyclePhrase =
      bHitsAWai.length > 0 || aHitsBWai.length > 0
        ? ` Even more practically, your counterpart's core instincts land directly inside the very life chapter you are actively prioritizing this year, making this partnership unusually timely.`
        : '';

    timingParagraph1 = bothOutward
      ? `In your current operational cycles, both ${labelA} (focused on ${mA.title.toLowerCase()}) and ${labelB} (focused on ${mB.title.toLowerCase()}) are operating in outward expansion seasons. That creates rare forward velocity for launching joint work, pitching clients, or scaling shared visibility—as long as deliverables stay anchored to written dates.${crossCyclePhrase}`
      : bothConsolidating
      ? `Currently both ${labelA} (prioritizing ${mA.title.toLowerCase()}) and ${labelB} (prioritizing ${mB.title.toLowerCase()}) are passing through inward consolidation cycles. Treat this season as prime territory for building backend architecture, repairing operations, and deep research together rather than chasing flashy high-variance bets.${crossCyclePhrase}`
      : `Your current timing seasons are staggered: ${labelA}'s attention centers on ${mA.title.toLowerCase()}, whereas ${labelB} is actively steering ${mB.title.toLowerCase()}. Rather than viewing this difference as disengagement, divide responsibilities so each partner leads the initiatives matching their active season.${crossCyclePhrase}`;

    timingParagraph2 = satHitA || satHitB
      ? 'Additionally, long-cycle accountability pressure is currently testing your direct commitment axis. Ambiguous verbal promises tend to fracture under this weather; putting milestones, equity vests, or household budgets into plain written clauses protects trust.'
      : 'Because neither profile faces acute long-cycle pressure on direct partnership boundaries right now, steady weekly habits compound smoothly without artificial drama.';
  }

  // 5. Cross-chart Planetary Pairs (Top Harmony & Top Friction Extraction)
  const crossPairs = findCrossChartPairs(chartA.planets, chartB.planets);
  const crossPairRows: AllianceCrossPairRow[] = crossPairs.map((m) => ({
    pairLabel: `A:${PLANETS_META[m.planetA].en} (${PLANETS_META[m.planetA].thaiNumeral}) ↔ B:${PLANETS_META[m.planetB].en} (${PLANETS_META[m.planetB].thaiNumeral})`,
    category:
      m.pairType === 'Ally'
        ? 'Allies (คู่มิตร)'
        : m.pairType === 'Power'
        ? 'Power Pair (คู่สมพล)'
        : m.pairType === 'Elemental'
        ? 'Elemental (คู่ธาตุ)'
        : 'Friction Pair (คู่ศัตรู)',
    aspect: m.relation,
    behavioralMeaning: pairBehavioralSummary(m),
  }));

  const positivePairs = crossPairs
    .filter((p) => p.pairType !== 'Friction')
    .sort((a, b) => (a.strength === 'Primary' ? 0 : 1) - (b.strength === 'Primary' ? 0 : 1));
  const frictionPairs = crossPairs
    .filter((p) => p.pairType === 'Friction')
    .sort((a, b) => (a.strength === 'Primary' ? 0 : 1) - (b.strength === 'Primary' ? 0 : 1));

  const allyCount = crossPairs.filter((p) => p.pairType === 'Ally').length;
  const powerCount = crossPairs.filter((p) => p.pairType === 'Power').length;
  const elementalCount = crossPairs.filter((p) => p.pairType === 'Elemental').length;
  const enemyPrimary = frictionPairs.filter((p) => p.strength === 'Primary').length;
  const enemySupporting = frictionPairs.filter((p) => p.strength === 'Supporting').length;

  const avgDelta =
    chartB.ascendant !== null
      ? (evalBtoA.executionDelta + evalAtoB.executionDelta) / 2
      : evalBtoA.executionDelta;
  const totalFriction =
    chartB.ascendant !== null
      ? (evalBtoA.frictionCount + evalAtoB.frictionCount) / 2
      : evalBtoA.frictionCount;

  const alignmentScore = clampScore(
    52 + allyCount * 8 + elementalCount * 5 + lagnaDelta + rulerScoreDelta + waiSynergyBonus - enemyPrimary * 9 - enemySupporting * 3 - waiFrictionPenalty
  );
  const executionScore = clampScore(
    48 + avgDelta + powerCount * 9 + allyCount * 4 + (coreSupportCount - coreFrictionCount) * 4 + Math.round(waiSynergyBonus * 0.5)
  );
  const frictionResilience = clampScore(
    76 - enemyPrimary * 13 - enemySupporting * 5 - totalFriction * 6 - coreFrictionCount * 5 - waiFrictionPenalty + allyCount * 5
  );

  const topMetaA = HOUSE_PSYCH_META[evalBtoA.topArena];
  const secondMetaA = evalBtoA.secondArena ? HOUSE_PSYCH_META[evalBtoA.secondArena] : null;
  const topMetaB = HOUSE_PSYCH_META[evalAtoB.topArena];
  const secondMetaB = evalAtoB.secondArena ? HOUSE_PSYCH_META[evalAtoB.secondArena] : null;
  const challengeMetaA = evalBtoA.lowestFrictionOrChallengeArena
    ? HOUSE_PSYCH_META[evalBtoA.lowestFrictionOrChallengeArena]
    : null;

  const aSecondPhrase = secondMetaA ? ` and ${secondMetaA.shortName.toLowerCase()}` : '';
  const bSecondPhrase = secondMetaB ? ` and ${secondMetaB.shortName.toLowerCase()}` : '';

  const netDiff = evalBtoA.executionDelta - evalAtoB.executionDelta;
  const reciprocityText =
    chartA.ascendant && chartB.ascendant
      ? Math.abs(netDiff) >= 16
        ? netDiff > 0
          ? `However, the directional flow carries noticeable asymmetry: ${labelB} supplies abundant tailwinds to ${labelA}'s ${topMetaA.shortName.toLowerCase()}, while ${labelA} pulls heavier operational scrutiny inside ${labelB}'s ${topMetaB.shortName.toLowerCase()} zone. To prevent quiet resentment, ${labelA} should consciously shoulder visible execution or administrative weight.`
          : `Directionally, ${labelA} pours strong uplifting fuel into ${labelB}'s ${topMetaB.shortName.toLowerCase()}, whereas ${labelB} challenges ${labelA} to sharpen discipline inside ${topMetaA.shortName.toLowerCase()}. Naming clear upside-sharing upfront prevents one partner from feeling unappreciated.`
        : `Crucially, the directional exchange is genuinely reciprocal: while ${labelB} activates ${labelA}'s ${topMetaA.shortName.toLowerCase()}${aSecondPhrase}, ${labelA} stimulates ${labelB}'s ${topMetaB.shortName.toLowerCase()}${bSecondPhrase}—giving both sides tangible reasons to stay invested.`
      : '';

  const contextFocusText: Record<AllianceContext, string> = {
    cofounder: `Inside a venture or co-founder setting, never structure ownership as vague "50/50 co-CEOs of everything." Instead, separate product/external mandate from financial/operations governance, write vesting and deadlock-breaking clauses early, and treat friction as complementary defense rather than betrayal.`,
    partner: `Inside a close personal partnership, daily peace depends on distinguishing emotional venting from actionable problem-solving. Protect recurring recovery time for each person, keep shared finances transparent through clear monthly check-ins, and remember that pacing differences do not equal lack of care.`,
    executive: `In a manager–direct or executive pairing, clarity of scope decides performance. Define non-negotiable outcome metrics upfront while giving autonomy over method—especially where your natural work tempos differ—and run brief 15-minute alignment syncs before major deliverables.`,
    client: `In a client or advisory engagement, scope boundaries and payment milestones are your primary safeguard. Put revision limits, response-time SLAs, and deliverable sign-off gates in writing at kickoff so strong interpersonal chemistry never blurs into unpaid scope creep.`,
  };

  const headline =
    alignmentScore >= 72 && executionScore >= 72
      ? 'High-Synergy Structural Alliance'
      : executionScore >= 68 && frictionResilience < 60
      ? 'High-Output, High-Friction Pairing'
      : alignmentScore >= 65
      ? 'Balanced Complementary Collaboration'
      : 'Selective-Scope Working Alliance';

  const subtitle = `${contextLabel(context)} · ${labelA} paired with ${labelB}`;

  const aTwoHighlight = secondMetaA
    ? `${labelA}'s ${topMetaA.title} (Arena ${pad2(evalBtoA.topArena)}) and ${secondMetaA.title} (Arena ${pad2(evalBtoA.secondArena!)})`
    : `${labelA}'s ${topMetaA.title} (Arena ${pad2(evalBtoA.topArena)}) exclusively`;
  const aDestSentence = secondMetaA
    ? `pulling ${labelA} toward ${topMetaA.asDestination} alongside ${secondMetaA.asDestination}`
    : `concentrating momentum cleanly around ${topMetaA.asDestination}`;
  const bTwoHighlight = secondMetaB
    ? `${labelB}'s ${topMetaB.title} (Arena ${pad2(evalAtoB.topArena)}) and ${secondMetaB.title} (Arena ${pad2(evalAtoB.secondArena!)})`
    : `${labelB}'s ${topMetaB.title} (Arena ${pad2(evalAtoB.topArena)}) exclusively`;

  const sec1Trace = `B→A activates H${evalBtoA.topArena}${evalBtoA.secondArena ? ` & H${evalBtoA.secondArena}` : ''} (score ${evalBtoA.executionDelta}) | A→B activates H${evalAtoB.topArena}${evalAtoB.secondArena ? ` & H${evalAtoB.secondArena}` : ''} (score ${evalAtoB.executionDelta}).`;

  // Build 4 Deep Sections (~800–1,050 words total)
  const sections: AllianceSection[] = [
    {
      id: 'al-sec-1',
      kicker: 'Part 01 · Directional Activation',
      title: '2-Way Behavioral Activation & Reciprocity',
      paragraphs: [
        chartA.ascendant
          ? `When you combine two operating styles, each person immediately lights up specific arenas in the other's life. Here, ${labelB}'s strongest behavioral footprint lands inside ${aTwoHighlight}—practically ${aDestSentence}.`
          : `Because one or both profiles omit an exact birth hour, directional house activation stays unanchored; instead, compatibility is driven by cross-driver temperament intersections across ${crossPairs.length} total pairings.`,
        chartB.ascendant && chartA.ascendant
          ? `Looking in the reverse direction reveals how ${labelB} experiences the relationship: ${labelA}'s primary energy channels straight into ${bTwoHighlight}. ${reciprocityText}`
          : `To gauge reciprocity cleanly once your counterpart locates their exact birth hour, update their coordinates above so both directions of activation can be audited symmetrically.`,
        challengeMetaA && evalBtoA.lowestFrictionOrChallengeArena
          ? `Where friction tests the pairing daily, stress concentrates around ${challengeMetaA.title.toLowerCase()} (Arena ${pad2(evalBtoA.lowestFrictionOrChallengeArena)}), showing where minor ambiguities multiply fastest if left unspoken.`
          : `Notably, ${labelB} triggers zero direct pressure points inside your high-friction testing arenas—making shared complacency or unexamined consensus the primary blind spot to watch instead of open conflict.`,
      ],
      traceNote: sec1Trace,
    },
    {
      id: 'al-sec-2',
      kicker: 'Part 02 · Structural Drivers',
      title: 'Core Decision, Agreement & Capital Dynamics',
      paragraphs: [
        `${lagnaBehavioral} Across your core behavioral drivers, ${coreSupportCount} axis link(s) generate natural cooperation while ${coreFrictionCount} axis link(s) introduce creative tension.`,
        coreBehavioralNotes.length >= 3
          ? `${coreBehavioralNotes[0]} ${coreBehavioralNotes[1]} ${coreBehavioralNotes[2]}`
          : `Core horizon alignment remains open until both profiles include exact birth times; prioritize explicit written communication around roles and shared timelines.`,
        coreBehavioralNotes.length >= 5
          ? `${coreBehavioralNotes[3]} ${coreBehavioralNotes[4]}`
          : `Documenting decision rights and financial accountability early keeps goodwill intact when external pressure rises.`,
      ],
      traceNote: `${lagnaVectorNote} | ${coreRulerRows.map((r) => `${r.linkageTitle}: ${r.chemistry}`).join(' · ') || 'Solar baseline'}`,
    },
    {
      id: 'al-sec-3',
      kicker: 'Part 03 · Synergy vs. Conflict Script',
      title: 'Where Chemistry Ignites—and How Arguments Start',
      paragraphs: [
        positivePairs.length > 0
          ? `Your strongest mutual chemistry arises from ${allyCount + elementalCount} trust/harmonic connection(s) and ${powerCount} high-output multiplier pairing(s). Specifically: ${describeCrossDriverDynamic(positivePairs[0], labelA, labelB)}${positivePairs[1] ? ` Furthermore, ${describeCrossDriverDynamic(positivePairs[1], labelA, labelB)}` : ''}`
          : `Rather than relying on effortless instinctive chemistry, your productivity comes from deliberate alignment around concrete tasks and clearly defined goals.`,
        frictionPairs.length > 0
          ? `Conversely, your primary recurring friction script does not stem from bad intentions—it emerges from pacing and risk polarity (${frictionPairs.length} total tension intersections). ${describeCrossDriverDynamic(frictionPairs[0], labelA, labelB)}${frictionPairs[1] ? ` In parallel, ${describeCrossDriverDynamic(frictionPairs[1], labelA, labelB)}` : ''}`
          : `Direct driver-to-driver conflict volatility is remarkably low here—making your primary blind spot complacency, where polite agreement masks unexamined risks.`,
      ],
      traceNote:
        crossPairRows
          .slice(0, 5)
          .map((r) => `${r.pairLabel} [${r.category} · ${r.aspect}]`)
          .join(' | ') || 'No direct cross-chart planetary pairs detected.',
    },
    {
      id: 'al-sec-4',
      kicker: `Part 04 · ${contextLabel(context)}`,
      title: 'Operating Blueprint & Active Cycle Sync',
      paragraphs: [
        `${timingParagraph1} ${timingParagraph2}`,
        contextFocusText[context],
      ],
      traceNote: dualTimingNote,
    },
  ];

  const roleSplitMatrix: AllianceRoleMatrix = {
    caption: `Role & Operating Division Matrix (${contextLabel(context)})`,
    headers: ['Operational Domain', 'Natural Structural Lead', 'Protective Guardrail'],
    rows: [
      [
        context === 'partner' ? 'Vision & Long-Term Direction' : 'Primary Growth / Strategy',
        `${labelB} activates ${labelA}'s ${topMetaA.shortName} (${topMetaA.tagline.toLowerCase()})`,
        'Review quarterly priorities in writing rather than pivoting mid-sprint',
      ],
      [
        context === 'partner' ? 'Daily Grounding & Support' : 'Execution & Delivery',
        `${labelA} anchors ${labelB}'s ${topMetaB.shortName} (${topMetaB.tagline.toLowerCase()})`,
        'Assign a single decision owner per deliverable to avoid deadlocks',
      ],
      [
        'Agreements & Commitment Terms',
        coreSupportCount >= coreFrictionCount ? 'High natural trust—formalize cleanly' : 'High-scrutiny axis—explicit terms required',
        'Use a 24-hour review buffer and written scope before irreversible commitments',
      ],
      [
        'Friction & Stress Calibration',
        challengeMetaA
          ? `Pressure concentrates around ${challengeMetaA.shortName} (${challengeMetaA.tagline.toLowerCase()})`
          : 'Zero direct testing-arena hits—guard against polite consensus skipping review',
        'Separate urgent troubleshooting from blame with checklist post-mortems',
      ],
    ],
  };

  const contextRule3: IfThenRule =
    context === 'cofounder'
      ? {
          trigger: 'equity, hiring authority, or roadmap control becomes an unspoken tug-of-war',
          action: 'pull out the Role & Operating Division Matrix and assign tie-breaking authority strictly by domain',
          rationale: 'Prevents founder deadlocks when high execution energy meets competing instincts.',
        }
      : context === 'partner'
      ? {
          trigger: 'fatigue turns a practical disagreement into personal criticism or silent withdrawal',
          action: 'pause the discussion for 2 hours, name the shared goal first, and revisit logistics calmly',
          rationale: 'Protects emotional trust across differing internal pacing cycles.',
        }
      : context === 'executive'
      ? {
          trigger: 'delegated work comes back off-spec or communication feels overly terse',
          action: 'restate the three measurable acceptance criteria upfront and give full autonomy on the path',
          rationale: 'Balances structural accountability with personal operating freedom.',
        }
      : {
          trigger: 'a client request expands beyond initial deliverables mid-project',
          action: 'reference the baseline scope checklist calmly and price the added sprint as a separate phase',
          rationale: 'Preserves warm client rapport without sacrificing margin or delivery quality.',
        };

  const ifThenRules: IfThenRule[] = [
    {
      trigger: `debates over ${topMetaA.title.toLowerCase()} stall or feel asymmetrical between ${labelA} and ${labelB}`,
      action: `assign final decision authority to one owner for a 30-day sprint and audit workload reciprocity openly`,
      rationale: `Balances 2-way activation across ${labelA}'s Arena ${pad2(evalBtoA.topArena)} and ${labelB}'s Arena ${pad2(evalAtoB.topArena)}.`,
    },
    {
      trigger:
        enemyPrimary + coreFrictionCount > 0
          ? 'pacing differences turn into unspoken pressure or rushed promises'
          : 'high mutual consensus skips adversarial stress-testing',
      action: 'pause 24 hours and verify both partners agree on the written downside risks before committing',
      rationale: `Buffers ${coreFrictionCount + enemyPrimary} primary driver/temperament friction point(s).`,
    },
    contextRule3,
  ];

  return {
    context,
    headline,
    subtitle,
    metrics: {
      alignmentScore,
      executionScore,
      frictionResilience,
    },
    sections,
    roleSplitMatrix,
    ifThenRules,
    technicalLedger: {
      overlayRows: evalBtoA.rows,
      reverseOverlayRows: chartB.ascendant ? evalAtoB.rows : [],
      crossPairRows,
      coreRulerRows,
      lagnaVectorNote,
      dualTimingNote,
      summaryLine: `${labelA} (${chartA.ascendant ? `${SIGNS_META[chartA.ascendant.signIndex].en} Lagna` : 'Solar'}) × ${labelB} (${chartB.ascendant ? `${SIGNS_META[chartB.ascendant.signIndex].en} Lagna` : 'Solar'}) · 2-Way Overlay & ${crossPairRows.length} Cross Pairs`,
    },
  };
}

/**
 * Exports the complete 2-person Alliance report as clean Notion/Obsidian Markdown (Zero AI).
 */
export function allianceToMarkdown(result: AllianceComparisonResult): string {
  const lines: string[] = [
    `# ${result.headline}`,
    `**${result.subtitle}**`,
    `- Strategic Alignment: **${result.metrics.alignmentScore}/100** | Execution Synergy: **${result.metrics.executionScore}/100** | Friction Resilience: **${result.metrics.frictionResilience}/100**`,
    '',
  ];

  for (const sec of result.sections) {
    lines.push(`## ${sec.kicker} — ${sec.title}`, '');
    for (const p of sec.paragraphs) {
      lines.push(p, '');
    }
    lines.push(`_Trace: ${sec.traceNote}_`, '');
  }

  lines.push(`### ${result.roleSplitMatrix.caption}`, '');
  lines.push(`| ${result.roleSplitMatrix.headers.join(' | ')} |`);
  lines.push(`| ${result.roleSplitMatrix.headers.map(() => '---').join(' | ')} |`);
  for (const row of result.roleSplitMatrix.rows) {
    lines.push(`| ${row.join(' | ')} |`);
  }
  lines.push('', `### Joint Operating Guardrails (If–Then Rules)`, '');
  for (const r of result.ifThenRules) {
    lines.push(`- **If** ${r.trigger}, **then** ${r.action}. _(${r.rationale})_`);
  }
  lines.push('', `---`, `Ledger: ${result.technicalLedger.summaryLine}`, '');
  return lines.join('\n');
}
