import type {
  BirthReadChartJSON,
  HouseNumber,
  TaksaPlanetId,
} from '../../types/chart';
import { PLANETS_META, SIGNS_META } from '../../lib/glyphs';
import { formatDegMin } from '../../lib/render-duang-epae';
import { getHouseVectorRule } from '../rules/house-vectors';
import {
  PLANET_SYMPTOMS,
  SIGN_MODALITY,
  summarizeBehavioralAspects,
  summarizeBehavioralCluster,
  summarizeBehavioralLagnaAspects,
  summarizeConjunctionCluster,
  summarizeLagnaAspects,
  summarizeLordAspects,
  summarizeSolarBaselineDrivers,
} from '../rules/planet-symptoms';
import { HOUSE_PSYCH_META } from '../rules/story-translator';

export interface SidenoteRef {
  marker: number;
  label: string;
  detail: string;
}

export interface IfThenRule {
  trigger: string;
  action: string;
  rationale: string;
}

export interface MonographSection {
  id: string;
  kicker: string;
  heading: string;
  paragraphs: string[];
  sidenotes: SidenoteRef[];
  ifThenRule?: IfThenRule;
}

export interface MonographTable {
  caption: string;
  headers: string[];
  rows: string[][];
}

export interface MonographChapter {
  number: 1 | 2 | 3 | 4 | 5;
  slug: string;
  kicker: string;
  title: string;
  subtitle: string;
  isFreePreview: boolean;
  highlightHouse: HouseNumber | null;
  plateCaption: string;
  sections: MonographSection[];
  summaryTable?: MonographTable;
  secondaryTable?: MonographTable;
}

export interface MonographAppendix {
  title: string;
  subtitle: string;
  coordinatesLine: string;
  ephemerisRows: string[][];
  chainRows: string[][];
  exchangesSummary: string;
}

export interface BirthReadMonograph {
  title: string;
  subtitle: string;
  preparedFor: string;
  metaLine: string;
  birthTimeKnown: boolean;
  chapters: MonographChapter[];
  appendix: MonographAppendix;
}

export interface BuildMonographOptions {
  ownerName?: string;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function cleanActionPhrase(raw: string): string {
  const trimmed = raw.trim().replace(/\.+$/, '');
  if (!trimmed) return '';
  return trimmed.charAt(0).toLowerCase() + trimmed.slice(1);
}

function formatOwnedHouses(houses: HouseNumber[]): string {
  if (houses.length === 0) return 'external macro shifts';
  return houses
    .map((h) => `${HOUSE_PSYCH_META[h].title} (Arena ${pad2(h)})`)
    .join(' and ');
}

const WORK_ARCHETYPE_BY_LORD: Record<TaksaPlanetId, string> = {
  Sun: 'Executive ownership, visible leadership, and autonomous decision mandates',
  Moon: 'Human-centered advisory, audience intuition, and responsive service craft',
  Mars: 'High-tempo execution, technical/operational turnaround, and hands-on building',
  Mercury: 'Systems design, analytical product craft, communication, and commercial brokerage',
  Jupiter: 'Strategic advisory, teaching, institutional architecture, and principled scaling',
  Venus: 'Taste-driven design, client diplomacy, curated partnerships, and brand equity',
  Saturn: 'Long-horizon engineering, structured operations, asset stewardship, and durable craft',
  Rahu: 'Frontier technology, unconventional business models, and cross-border arbitrage',
};

const PARTNER_COMPLEMENT_BY_LORD: Record<TaksaPlanetId, string> = {
  Sun: 'Partners with independent self-respect who appreciate directness without ego rivalry',
  Moon: 'Emotionally steady allies who value responsiveness and shared domestic or creative calm',
  Mars: 'Decisive, action-oriented collaborators who prefer clear roles over endless debate',
  Mercury: 'Articulate, intellectually curious partners who thrive on transparent dialogue',
  Jupiter: 'High-integrity collaborators with long-term vision, ethical rigor, and wisdom',
  Venus: 'Diplomatic, aesthetic, and commercially balanced allies who value mutual fairness',
  Saturn: 'Patient, dependable operators who honor commitments and steady multi-year timelines',
  Rahu: 'Open-minded, adaptable partners comfortable with cross-cultural or unconventional paths',
};

function buildArenaSection(
  chart: BirthReadChartJSON,
  house: HouseNumber,
  kicker: string,
  heading: string,
  startMarker: number,
  customIfThen?: IfThenRule
): { section: MonographSection; nextMarker: number } {
  const vec = chart.houseLords![house];
  const originMeta = HOUSE_PSYCH_META[house];
  const destMeta = HOUSE_PSYCH_META[vec.placedInHouse];
  const vectorRule = getHouseVectorRule(house, vec.placedInHouse);
  const lordPlacement = chart.planets[vec.lord];
  const lordMeta = PLANETS_META[vec.lord];
  const lordSymptom = PLANET_SYMPTOMS[vec.lord];
  const chain = chart.dispositorChains?.[house];
  const occupants = chart.houseOccupants?.[house] ?? [];
  const destOccupants =
    vec.placedInHouse !== house ? chart.houseOccupants?.[vec.placedInHouse] ?? [] : [];
  const matchingExchange = chart.exchanges.find((ex) => ex.houses.includes(house));

  const hasStrongDignity =
    lordPlacement.dignities.includes('Kaset') ||
    lordPlacement.dignities.includes('MahaUcha') ||
    lordPlacement.dignities.includes('Rachachok') ||
    lordPlacement.dignities.includes('Mahachak');
  const hasUnconventional =
    lordPlacement.dignities.includes('Pra') || lordPlacement.dignities.includes('Nit');

  let marker = startMarker;
  const sidenotes: SidenoteRef[] = [];

  const m1 = marker++;
  const symptomPhrase =
    hasUnconventional || destMeta.isGrowthArena
      ? lordSymptom.frictionSymptom
      : lordSymptom.positiveSymptom;

  const p1 = `${vectorRule.coreThesis} Because this domain runs on ${lordSymptom.archetype}, it tends to show up as ${symptomPhrase} [${m1}].`;

  const chainTrace = chain
    ? chain.hops
        .map((hp) => `H${hp.fromHouse} (${PLANETS_META[hp.lord].en} ${PLANETS_META[hp.lord].thaiNumeral}) → H${hp.toHouse}`)
        .join(' · ')
    : `H${house} → H${vec.placedInHouse}`;

  sidenotes.push({
    marker: m1,
    label: `Causal Route (${vec.ruleId})`,
    detail: `${chainTrace} · ${SIGNS_META[lordPlacement.signIndex].en}${lordPlacement.dignities.length ? ` [${lordPlacement.dignities.join('/')}]` : ''}.`,
  });

  const downstreamBits: string[] = [];
  if (chain && chain.hops.length > 1) {
    const termMeta = HOUSE_PSYCH_META[chain.terminalHouse];
    if (chain.terminalType === 'ParivartanaLoop' && matchingExchange) {
      const loopNames = matchingExchange.houses
        .map((x) => `${HOUSE_PSYCH_META[x].shortName} (${pad2(x)})`)
        .join(' ↔ ');
      downstreamBits.push(
        `This path feeds into a closed ${matchingExchange.houses.length}-arena loop (${loopNames}), where moving any one area pulls the rest along.`
      );
    } else if (chain.terminalType === 'SelfKaset') {
      downstreamBits.push(
        `Tracing one step further shows why results hold up here: the whole chain anchors inside ${termMeta.title} (Arena ${pad2(chain.terminalHouse)}).`
      );
    } else if (chain.terminalHouse !== vec.placedInHouse) {
      downstreamBits.push(
        `Long-term consequences end up landing in ${termMeta.title} (Arena ${pad2(chain.terminalHouse)}), so weigh choices here by how they affect that arena.`
      );
    }
  }

  const localBeh = summarizeBehavioralCluster(
    occupants,
    chart.planets,
    chart.planetaryPairs,
    originMeta.shortName
  );
  if (localBeh) downstreamBits.push(localBeh);

  if (destOccupants.length > 1) {
    const destBeh = summarizeBehavioralCluster(
      destOccupants,
      chart.planets,
      chart.planetaryPairs,
      destMeta.title
    );
    if (destBeh) downstreamBits.push(destBeh);
  }

  const aspectBeh = summarizeBehavioralAspects(vec.lord, chart.aspects, chart.planets);
  if (aspectBeh) downstreamBits.push(aspectBeh);

  const coOwnedHouses: HouseNumber[] = [];
  for (let chIdx = 1; chIdx <= 12; chIdx++) {
    const cand = chIdx as HouseNumber;
    if (cand !== house && chart.houseLords![cand].lord === vec.lord) {
      coOwnedHouses.push(cand);
    }
  }
  if (coOwnedHouses.length > 0) {
    const coMeta = HOUSE_PSYCH_META[coOwnedHouses[0]];
    if (originMeta.isGrowthArena !== coMeta.isGrowthArena) {
      downstreamBits.push(
        `${originMeta.shortName} runs on the exact same habit as ${coMeta.shortName}—your biggest wins here arrive paired with pressure from ${coMeta.shortName}, so handle both together.`
      );
    } else {
      downstreamBits.push(
        `${originMeta.shortName} and ${coMeta.shortName} share one driver, so progress in one pulls the other forward too.`
      );
    }
  }

  const paragraphs = [p1];
  if (downstreamBits.length > 0) {
    const m2 = marker++;
    paragraphs.push(`${downstreamBits.join(' ')} [${m2}]`);

    const techNotes: string[] = [];
    if (matchingExchange) techNotes.push(`Exchange: ${matchingExchange.ruleId}`);
    const localTech = summarizeConjunctionCluster(occupants, chart.planets, chart.planetaryPairs);
    if (localTech) techNotes.push(localTech);
    if (destOccupants.length > 1) {
      const dTech = summarizeConjunctionCluster(destOccupants, chart.planets, chart.planetaryPairs);
      if (dTech) techNotes.push(`At H${vec.placedInHouse}: ${dTech}`);
    }
    const aspTech = summarizeLordAspects(vec.lord, chart.aspects, chart.planets);
    if (aspTech) techNotes.push(aspTech);
    if (coOwnedHouses.length > 0) {
      techNotes.push(
        `Co-Rulership: ${lordMeta.en} (${lordMeta.thaiNumeral}) also governs ${coOwnedHouses.map((c) => `H${c}`).join(' & ')}.`
      );
    }

    sidenotes.push({
      marker: m2,
      label: 'Cluster & Counterweights',
      detail: techNotes.join(' ') || `Vector ${vec.ruleId} governed by ${lordMeta.en} (${lordMeta.thaiNumeral}).`,
    });
  }

  const isRetro = lordPlacement.motionState === 'Retrograde' || lordPlacement.motionState === 'Stationary';
  const isFast = lordPlacement.motionState === 'Fast';
  const isSameSignCombust =
    lordPlacement.isCombust && lordPlacement.signIndex === chart.planets.Sun.signIndex;

  let tradeOff = '';
  const cadence = house % 4;
  if (hasUnconventional && isRetro) {
    tradeOff = `Standard templates rarely work in ${originMeta.title.toLowerCase()}, and early traction starts slow. Second-pass refinements of your own method consistently beat borrowed scripts.`;
  } else if (hasUnconventional) {
    tradeOff =
      cadence === 1
        ? `Textbook rules break down fast in ${originMeta.title.toLowerCase()}; patience and self-designed habits outperform copied advice.`
        : `Convention underperforms in ${originMeta.title.toLowerCase()}. Your edge comes from dropping assumptions once rigid scripts stall.`;
  } else if (hasStrongDignity && isRetro) {
    tradeOff = `Core capability runs high here, yet real breakthroughs still arrive on second drafts rather than first swings. Polish quietly before committing publicly.`;
  } else if (hasStrongDignity) {
    tradeOff =
      cadence === 2
        ? `Confidence comes easily here, so the subtle risk is skipping written steps that collaborators still need spelled out.`
        : `Because instinct carries you fast in ${originMeta.title.toLowerCase()}, others can feel blindsided unless you write expectations down.`;
  } else if (isRetro) {
    tradeOff = `Results mature on second passes rather than first launches. Tightening quality control wins over speed.`;
  } else if (isFast) {
    tradeOff = `Momentum moves quickly here, so quick reality checks keep speed from turning into rework.`;
  } else {
    tradeOff =
      cadence === 0
        ? `Steady weekly habits beat dramatic gestures here without needing high-variance bets.`
        : `Consistent follow-through compounds across months without needing sudden overhauls.`;
  }

  if (isSameSignCombust) {
    tradeOff += ` Personal urgency runs hot here; sleep on big decisions before closing the room.`;
  }

  const scenarioVariants = [
    `When things click, ${originMeta.shortName.toLowerCase()} shows up through ${lordSymptom.positiveSymptom}, funneling directly into ${destMeta.asDestination}. ${lordSymptom.failureMode}`,
    `At its best, this turns ${lordSymptom.positiveSymptom} into leverage for ${destMeta.asDestination}. ${lordSymptom.failureMode}`,
    `In smooth weeks, ${lordSymptom.positiveSymptom} widens your capacity for ${destMeta.asDestination}. ${lordSymptom.failureMode}`,
    `When pacing stays clean, ${originMeta.shortName.toLowerCase()} backs ${destMeta.asDestination} through ${lordSymptom.positiveSymptom}. ${lordSymptom.failureMode}`,
  ];
  const scenarioNote = scenarioVariants[cadence];
  paragraphs.push(tradeOff, scenarioNote);

  const rawIfThen: IfThenRule = customIfThen ?? {
    trigger: `decisions in ${originMeta.title} feel rushed or pull you away from your core focus`,
    action: vectorRule.practicalGuidance,
    rationale: `Aligns ${originMeta.shortName} (Arena ${pad2(house)}) directly with its downstream channel in ${destMeta.shortName} (Arena ${pad2(vec.placedInHouse)}).`,
  };
  const defaultIfThen: IfThenRule = {
    ...rawIfThen,
    action: cleanActionPhrase(rawIfThen.action),
  };

  return {
    section: {
      id: `arena-${house}`,
      kicker,
      heading,
      paragraphs,
      sidenotes,
      ifThenRule: defaultIfThen,
    },
    nextMarker: marker,
  };
}

function buildAppendix(chart: BirthReadChartJSON): MonographAppendix {
  const ephemerisRows = Object.values(chart.planets).map((pl) => {
    const pMeta = PLANETS_META[pl.id];
    const sMeta = SIGNS_META[pl.signIndex];
    return [
      `${pMeta.thaiNumeral} ${pMeta.en}`,
      sMeta.en,
      formatDegMin(pl.longitudeSidereal),
      pl.house ? `H${pl.house}` : '—',
      pl.motionState,
      pl.dignities.join(', ') || '—',
    ];
  });

  const chainRows: string[][] = [];
  if (chart.dispositorChains) {
    for (let h = 1; h <= 12; h++) {
      const ch = chart.dispositorChains[h as HouseNumber];
      const trace = ch.hops
        .map((hp) => `H${hp.fromHouse}(${PLANETS_META[hp.lord].thaiNumeral})→H${hp.toHouse}`)
        .join(' · ');
      chainRows.push([
        `H${pad2(h)} ${HOUSE_PSYCH_META[h as HouseNumber].shortName}`,
        trace,
        `H${pad2(ch.terminalHouse)} (${ch.terminalType})`,
      ]);
    }
  }

  return {
    title: 'Appendix A · Astronomical & Structural Audit',
    subtitle: 'Full verifiable coordinate ledger backing Chapters 01–05',
    coordinatesLine: `UTC ${chart.meta.utcTimestamp} · Lat ${chart.meta.latitude.toFixed(4)}, Lng ${chart.meta.longitude.toFixed(4)} · ${chart.meta.ayanamsa === 'Suriyayat' ? 'Thai Suriyayat Ephemeris' : 'Lahiri Ayanamsa'} -${chart.meta.ayanamsaDegrees.toFixed(4)}° · ${chart.ascendant ? `${chart.meta.lagnaMethod === 'AntoNathiSaman' ? 'Anto Nathi Lagna' : 'Sidereal Lagna'} ${SIGNS_META[chart.ascendant.signIndex].en} ${formatDegMin(chart.ascendant.longitudeSidereal)}` : 'Time Unknown'}`,
    ephemerisRows,
    chainRows,
    exchangesSummary:
      chart.exchanges.length > 0
        ? chart.exchanges.map((ex) => `${ex.ruleId} (${ex.houses.map((x) => `H${x}`).join(' ↔ ')})`).join('; ')
        : 'No closed multi-house Parivartana loops detected.',
  };
}

function buildUnknownTimeMonograph(
  chart: BirthReadChartJSON,
  preparedFor: string
): BirthReadMonograph {
  const sunSign = SIGNS_META[chart.planets.Sun.signIndex];
  const moonSign = SIGNS_META[chart.planets.Moon.signIndex];
  const sunMod = SIGN_MODALITY[chart.planets.Sun.signIndex];
  const moonMod = SIGN_MODALITY[chart.planets.Moon.signIndex];
  const solarDrivers = summarizeSolarBaselineDrivers(
    chart.planets,
    chart.planetaryPairs,
    chart.aspects
  );
  const moonDegInSign = chart.planets.Moon.longitudeSidereal % 30;
  const moonBoundaryNote =
    moonDegInSign < 6 || moonDegInSign > 24
      ? ' Because your instinctive rhythm sits close to a sector transition on that calendar date, verifying your exact birth hour is especially helpful for pinning down day-to-day emotional pacing.'
      : '';

  const jupSign = chart.transits ? SIGNS_META[chart.transits.planets.Jupiter.signIndex].en : 'Active';
  const satSign = chart.transits ? SIGNS_META[chart.transits.planets.Saturn.signIndex].en : 'Active';

  return {
    title: 'The BirthRead Operating Monograph',
    subtitle: `${sunMod.label} Drive · ${moonMod.label} Instinct (Birth Time Pending Edition)`,
    preparedFor,
    metaLine: `Prepared for ${preparedFor} · True-Sky Reference · ${chart.meta.utcTimestamp.slice(0, 10)} · Birth Time Pending`,
    birthTimeKnown: false,
    chapters: [
      {
        number: 1,
        slug: '1',
        kicker: 'Chapter 01 · Free Baseline Edition',
        title: 'Verified True-Sky Drivers & Temperament',
        subtitle: 'Honest architectural reading without guessing unverified house boundaries',
        isFreePreview: true,
        highlightHouse: null,
        plateCaption: 'True-Sky Sidereal 12-Sector Coordinate Distribution (Solar Reference)',
        sections: [
          {
            id: 'unknown-core',
            kicker: '1.1 · Core Polarity',
            heading: 'How Conscious Initiative and Instinctive Rhythm Interact',
            paragraphs: [
              `True-Sky sector routing rotates roughly every two hours around the eastern horizon. Without an exact birth time, the 12 Life Arenas cannot be anchored truthfully—and our methodology refuses to guess them [1].`,
              `What remains 100% verifiable from your date and location is your core motivational polarity: your conscious outward drive operates from a ${sunMod.label.toLowerCase()} baseline (${sunMod.temperament}), while your day-to-day instinctive processing operates from a ${moonMod.label.toLowerCase()} stance (${moonMod.temperament}).${moonBoundaryNote}`,
              `Where initiative and instinct share pacing, execution feels fluid; where one seeks immediate action while the other demands quiet calibration, separating ideation from commitment protects your judgment.`,
            ],
            sidenotes: [
              {
                marker: 1,
                label: 'Coordinate System',
                detail: `${chart.meta.ayanamsa === 'Suriyayat' ? 'Traditional Thai Suriyayat' : 'Lahiri Sidereal'} Sun: ${sunSign.en} (${formatDegMin(chart.planets.Sun.longitudeSidereal)}) · Moon: ${moonSign.en} (${formatDegMin(chart.planets.Moon.longitudeSidereal)}). Mean offset -${chart.meta.ayanamsaDegrees.toFixed(2)}°.`,
              },
            ],
            ifThenRule: {
              trigger: 'outward ambition pushes for an immediate leap while internal intuition feels unsettled',
              action: 'sleep 24 hours on major commitments and write down two concrete downside scenarios before proceeding',
              rationale: 'Reconciles conscious drive with instinctive pacing without forcing false consensus.',
            },
          },
          {
            id: 'unknown-strengths',
            kicker: '1.2 · Inherent Leverage & Custom Rules',
            heading: 'Where Stability Accumulates—and Where Borrowed Scripts Fail',
            paragraphs: [
              `${solarDrivers.strengthsSummary} [${2}]`,
              `${solarDrivers.adaptationSummary}`,
            ],
            sidenotes: [
              {
                marker: 2,
                label: 'Planetary Dignity Profile',
                detail: solarDrivers.dignityProvenance,
              },
            ],
            ifThenRule: {
              trigger: 'standard industry templates or conventional advice feel strangely brittle in your workflow',
              action: 'document your own repeatable playbook instead of forcing yourself into borrowed routines',
              rationale: 'Converts unconventional structural placements into customized operating leverage.',
            },
          },
          {
            id: 'unknown-chemistry',
            kicker: '1.3 · Cross-Driver Dynamics',
            heading: 'Internal Support Loops vs. Friction Triggers',
            paragraphs: [
              `${solarDrivers.chemistrySummary} [${3}]`,
              `In practice, supportive pairings act like internal shock absorbers—helping sound judgment steady fast ambition—whereas friction pairings highlight areas where competing priorities tempt you into either premature speed or over-analysis.`,
            ],
            sidenotes: [
              {
                marker: 3,
                label: 'Cross-Driver Chemistry',
                detail: solarDrivers.pairProvenance,
              },
            ],
            ifThenRule: {
              trigger: 'you notice competing impulses between speed and caution in the same project',
              action: 'split the work into a fast experimental sandbox phase followed by a strict verification review',
              rationale: 'Gives both halves of an internal friction pair a dedicated role rather than letting them collide.',
            },
          },
          {
            id: 'unknown-unlock',
            kicker: '1.4 · Completing the 12-Arena Map',
            heading: 'How to Verify Your Exact Birth Hour',
            paragraphs: [
              `Current long-cycle sky windows are active across ${jupSign} and ${satSign} [${4}], shaping macro expansion and structural standards globally—but mapping exactly whether those pressures land on your Career, Capital, Partnerships, or Roots requires your exact rising horizon.`,
              `To unlock Chapters 02–05, the 12-Year Operational Roadmap, and 2-Way Alliance Overlays, check your original birth certificate, hospital discharge bracelet/record, or municipal registry, then re-enter your coordinates in the Explorer.`,
            ],
            sidenotes: [
              {
                marker: 4,
                label: 'Macro Sky Context',
                detail: `Macro Transits: Jupiter in ${jupSign} · Saturn in ${satSign}.`,
              },
            ],
          },
        ],
      },
    ],
    appendix: buildAppendix(chart),
  };
}

/**
 * Generates the complete 5-chapter Pure Acharn Chian Personal Operating Monograph
 * covering all 12 Life Arenas, Work/Partner Fit matrices, 12-Year Cycle Roadmap,
 * 90-Day Protocol, 8 Gollwitzer If-Then Rules, and Appendix A Audit (Zero Runtime AI).
 */
export function buildMonograph(
  chart: BirthReadChartJSON,
  options: BuildMonographOptions = {}
): BirthReadMonograph {
  const preparedFor = options.ownerName?.trim() || 'Private Edition';

  if (!chart.meta.birthTimeKnown || !chart.ascendant || !chart.houseLords) {
    return buildUnknownTimeMonograph(chart, preparedFor);
  }

  const ascSign = SIGNS_META[chart.ascendant.signIndex];
  const ascMod = SIGN_MODALITY[chart.ascendant.signIndex];
  const selfVec = chart.houseLords[1];
  const selfDest = HOUSE_PSYCH_META[selfVec.placedInHouse];

  let marker = 1;

  // =========================================================================
  // CHAPTER 1: BASELINE OPERATING ARCHITECTURE & INNER SANCTUARY (Arenas 1, 4, 12)
  // =========================================================================
  const lagnaBeh = summarizeBehavioralLagnaAspects(chart.aspects, chart.planets);
  const lagnaTech = summarizeLagnaAspects(chart.aspects, chart.planets);
  const ch1M1 = marker++;
  const ch1M2 = marker++;
  const ascDegInSign = chart.ascendant.longitudeSidereal % 30;
  const nearAscBoundary = ascDegInSign < 1.5 || ascDegInSign > 28.5;
  const boundaryNote = nearAscBoundary
    ? ' Note: Because your timestamp sits within minutes of an underlying structural sector transition, confirming your birth record within ±10 minutes guarantees all 12 arena channels lock onto the true baseline.'
    : '';

  const ch1Baseline: MonographSection = {
    id: 'ch1-baseline',
    kicker: '1.1 · Operating Temperament',
    heading: `The ${ascMod.label} Pattern`,
    paragraphs: [
      `Every durable life strategy begins with your baseline operating style rather than isolated goals. Your coordinates establish a ${ascMod.label.toLowerCase()} foundation—meaning you are naturally ${ascMod.temperament} [${ch1M1}]. Rather than thriving in rigid, unchanging scripts, your clarity emerges when you weigh real-world variables and steer outcomes directly.`,
      `Critically, this identity does not stay locked inside self-reflection. Your core energy channels outward toward ${selfDest.asDestination} (${selfDest.title}), which acts as the primary proving ground for your confidence and momentum [${ch1M2}].${lagnaBeh ? ` ${lagnaBeh}` : ''}${boundaryNote}`,
    ],
    sidenotes: [
      {
        marker: ch1M1,
        label: 'Baseline Anchor',
        detail: `Sidereal Ascendant (Lagna): ${ascSign.en} (${ascMod.modality} · ${ascSign.element}) at ${chart.ascendant.longitudeSidereal.toFixed(2)}° ${chart.meta.ayanamsa === 'Suriyayat' ? 'Suriyayat Anto Nathi' : `Lahiri (-${chart.meta.ayanamsaDegrees.toFixed(2)}° precession offset)`}${nearAscBoundary ? ` · Cusp Sensitivity: ${ascDegInSign.toFixed(2)}° in sign (tight ±10m clock tolerance).` : '.'}`,
      },
      {
        marker: ch1M2,
        label: `Primary Vector (${selfVec.ruleId})`,
        detail: lagnaTech ?? `H1 Lord ${PLANETS_META[selfVec.lord].en} (${PLANETS_META[selfVec.lord].thaiNumeral}) placed in H${selfVec.placedInHouse} (${SIGNS_META[chart.planets[selfVec.lord].signIndex].en}).`,
      },
    ],
  };

  const selfArena = buildArenaSection(
    chart,
    1,
    '1.2 · Arena 01 · Identity',
    `How Identity Anchors in ${selfDest.shortName}`,
    marker,
    {
      trigger: 'your focus fragments across too many low-leverage obligations',
      action: `re-center your weekly calendar around ${selfDest.asDestination}`,
      rationale: `Your baseline driver (Arena 01) routes directly into Arena ${pad2(selfVec.placedInHouse)}.`,
    }
  );
  marker = selfArena.nextMarker;

  const rootsArena = buildArenaSection(
    chart,
    4,
    '1.3 · Arena 04 · Roots & Assets',
    'Home Base, Stability & Long-Term Grounding',
    marker
  );
  marker = rootsArena.nextMarker;

  const solitudeArena = buildArenaSection(
    chart,
    12,
    '1.4 · Arena 12 · Solitude & Recovery',
    'Quiet Power, Unseen Costs & Global Reach',
    marker,
    {
      trigger: 'continuous outward output leaves you mentally foggy or prone to unmonitored leaks',
      action: HOUSE_PSYCH_META[12].baseMove,
      rationale: 'Protects recovery bandwidth and behind-the-scenes strategic judgment in Arena 12.',
    }
  );
  marker = solitudeArena.nextMarker;

  const ch1: MonographChapter = {
    number: 1,
    slug: '1',
    kicker: 'Chapter 01 · Free Preview',
    title: 'Baseline Operating Architecture',
    subtitle: 'Your core temperament, foundational sanctuary, and private recharge rhythm',
    isFreePreview: true,
    highlightHouse: 1,
    plateCaption: `Geometric Model · Highlighting Baseline Sector (Arena 01 → Arena ${pad2(selfVec.placedInHouse)})`,
    sections: [ch1Baseline, selfArena.section, rootsArena.section, solitudeArena.section],
  };

  // =========================================================================
  // CHAPTER 2: CAPITAL, CRAFT & LEVERAGE ENGINE (Arenas 10, 2, 11, 5)
  // =========================================================================
  const careerArena = buildArenaSection(
    chart,
    10,
    '2.1 · Arena 10 · Career Engine',
    'Work Architecture & Public Authority',
    marker,
    {
      trigger: 'routine maintenance work crowds out signature, original craft',
      action: `protect dedicated deep-work blocks for ${HOUSE_PSYCH_META[chart.houseLords[10].placedInHouse].asDestination}`,
      rationale: `Arena 10 (Career) routes directly through Arena ${pad2(chart.houseLords[10].placedInHouse)}.`,
    }
  );
  marker = careerArena.nextMarker;

  const moneyArena = buildArenaSection(
    chart,
    2,
    '2.2 · Arena 02 · Capital Routing',
    'How Income Forms & Compounds',
    marker,
    {
      trigger: 'new income arrives faster than your financial tracking structure',
      action: HOUSE_PSYCH_META[2].baseMove,
      rationale: `Routes earnings cleanly through Arena ${pad2(chart.houseLords[2].placedInHouse)} without leakage.`,
    }
  );
  marker = moneyArena.nextMarker;

  const leverageArena = buildArenaSection(
    chart,
    11,
    '2.3 · Arena 11 · Scale & Leverage',
    'Network Upside & Long-Horizon Gains',
    marker
  );
  marker = leverageArena.nextMarker;

  const creationArena = buildArenaSection(
    chart,
    5,
    '2.4 · Arena 05 · Creation & Ventures',
    'Original Projects, Risk Calibration & Joy',
    marker,
    {
      trigger: 'a bold creative bet tempts you to skip downside sizing',
      action: 'cap initial exposure in writing while keeping one flagship original project alive every quarter',
      rationale: `Balances creative drive in Arena 05 with downstream stability in Arena ${pad2(chart.houseLords[5].placedInHouse)}.`,
    }
  );
  marker = creationArena.nextMarker;

  const careerLord = chart.houseLords[10].lord;
  const moneyLord = chart.houseLords[2].lord;
  const creationLord = chart.houseLords[5].lord;
  const leverageLord = chart.houseLords[11].lord;

  const ch2: MonographChapter = {
    number: 2,
    slug: '2',
    kicker: 'Chapter 02',
    title: 'Capital, Craft & Leverage Engine',
    subtitle: 'How career authority, income streams, original bets, and scale reinforce one another',
    isFreePreview: false,
    highlightHouse: 10,
    plateCaption: `Geometric Model · Career Routing (Arena 10 → Arena ${pad2(chart.houseLords[10].placedInHouse)})`,
    sections: [careerArena.section, moneyArena.section, leverageArena.section, creationArena.section],
    summaryTable: {
      caption: 'Work & Capital Fit Matrix (Derived from Career, Money, Creation & Leverage Drivers)',
      headers: ['Dimension', 'Optimal Fit in Your Blueprint', 'Friction / Anti-Pattern'],
      rows: [
        [
          'Work Environment',
          WORK_ARCHETYPE_BY_LORD[careerLord],
          'Rigid bureaucracy where authority is divorced from tangible craft',
        ],
        [
          'Capital Channel',
          `Income routes via ${HOUSE_PSYCH_META[chart.houseLords[2].placedInHouse].title} (${PLANET_SYMPTOMS[moneyLord].archetype})`,
          'Unstructured cash flow or undocumented financial terms',
        ],
        [
          'Creative Risk',
          `Original output anchored through ${HOUSE_PSYCH_META[chart.houseLords[5].placedInHouse].shortName} (${PLANET_SYMPTOMS[creationLord].archetype})`,
          'Impulsive speculation without clear downside limits',
        ],
        [
          'Scaling Mechanism',
          `Upside compounds via ${HOUSE_PSYCH_META[chart.houseLords[11].placedInHouse].shortName} (${PLANET_SYMPTOMS[leverageLord].archetype})`,
          'Trading hours linearly without building reusable systems or alliances',
        ],
      ],
    },
  };

  // =========================================================================
  // CHAPTER 3: ALLIES, VOICE & RESILIENCE (Arenas 7, 3, 9, 6, 8)
  // =========================================================================
  const partnerArena = buildArenaSection(
    chart,
    7,
    '3.1 · Arena 07 · Alliances & Contracts',
    'Partnerships, Clients & Mutual Expectations',
    marker,
    {
      trigger: 'a high-trust partnership or client deal accelerates quickly on enthusiasm alone',
      action: 'document deliverables, decision rights, and exit terms before committing capital',
      rationale: 'Explicit written boundaries protect your upside in Arena 07.',
    }
  );
  marker = partnerArena.nextMarker;

  const voiceArena = buildArenaSection(
    chart,
    3,
    '3.2 · Arena 03 · Voice & Peer Network',
    'Communication Cadence & Collaborators',
    marker
  );
  marker = voiceArena.nextMarker;

  const purposeArena = buildArenaSection(
    chart,
    9,
    '3.3 · Arena 09 · Purpose & Mentors',
    'Worldview, Advisory Counsel & Long Horizons',
    marker
  );
  marker = purposeArena.nextMarker;

  const masteryArena = buildArenaSection(
    chart,
    6,
    '3.4 · Arena 06 · Mastery & Friction',
    'Problem-Solving Under Operational Pressure',
    marker,
    {
      trigger: 'stubborn operational friction or competing demands threaten daily focus',
      action: 'convert the recurring bottleneck into a repeatable checklist or workflow audit',
      rationale: `Turns friction in Arena 06 into reliable competence via Arena ${pad2(chart.houseLords[6].placedInHouse)}.`,
    }
  );
  marker = masteryArena.nextMarker;

  const reinventionArena = buildArenaSection(
    chart,
    8,
    '3.5 · Arena 08 · Reinvention & Strategy',
    'Navigating Deep Transitions & Shared Stakes',
    marker
  );
  marker = reinventionArena.nextMarker;

  const partnerLord = chart.houseLords[7].lord;
  const voiceLord = chart.houseLords[3].lord;
  const masteryLord = chart.houseLords[6].lord;

  const ch3: MonographChapter = {
    number: 3,
    slug: '3',
    kicker: 'Chapter 03',
    title: 'Allies, Voice & Structural Resilience',
    subtitle: 'Co-founder and partner fit, communication habits, and converting friction into edge',
    isFreePreview: false,
    highlightHouse: 7,
    plateCaption: `Geometric Model · Alliance Sector (Arena 07 → Arena ${pad2(chart.houseLords[7].placedInHouse)})`,
    sections: [
      partnerArena.section,
      voiceArena.section,
      purposeArena.section,
      masteryArena.section,
      reinventionArena.section,
    ],
    summaryTable: {
      caption: 'Alliance & Conflict Profile (Derived from Partnerships, Voice & Mastery Drivers)',
      headers: ['Relational Axis', 'High-Fit Pattern', 'Protective Guardrail'],
      rows: [
        [
          'Partner Archetype',
          PARTNER_COMPLEMENT_BY_LORD[partnerLord],
          'Put equity, scope, and conflict resolution rules in writing upfront',
        ],
        [
          'Communication Mode',
          `Strongest via ${HOUSE_PSYCH_META[chart.houseLords[3].placedInHouse].shortName} (${PLANET_SYMPTOMS[voiceLord].archetype})`,
          'Pause before replying when tense; verify key assumptions in writing',
        ],
        [
          'Under Stress',
          `Pressure expresses through ${PLANET_SYMPTOMS[masteryLord].frictionSymptom}`,
          'Treat recurring friction as a system-design bug rather than personal failure',
        ],
      ],
    },
  };

  // =========================================================================
  // CHAPTER 4: COMPLETE 12-YEAR CYCLE & LIVE TIMING WINDOWS
  // =========================================================================
  const wai = chart.waiJorn!;
  const waiMeta = HOUSE_PSYCH_META[wai.activeHouse];
  const waiVec = chart.houseLords[wai.activeHouse];
  const waiDest = HOUSE_PSYCH_META[waiVec.placedInHouse];
  const waiLordPlacement = chart.planets[wai.activatedLord];
  const waiChain = chart.dispositorChains?.[wai.activeHouse];
  const ch4M1 = marker++;
  const ch4M2 = marker++;
  const ch4M3 = marker++;

  const jup = chart.transits?.planets.Jupiter;
  const sat = chart.transits?.planets.Saturn;
  const rahu = chart.transits?.planets.Rahu;
  const uranus = chart.transits?.planets.Uranus;

  const transitParagraphs: string[] = [];
  if (jup?.natalHouse) {
    const jMeta = HOUSE_PSYCH_META[jup.natalHouse];
    transitParagraphs.push(
      `Expansion Tailwind: Long-cycle growth resources governing ${formatOwnedHouses(jup.ownsNatalHouses)} are currently moving through ${jMeta.title} (Arena ${pad2(jup.natalHouse)})${jup.hitsWaiJornHouse ? `, overlapping directly with your active Year ${wai.activeHouse} cycle` : ''}. Opportunities this year compound fastest when you lean deliberately into ${jMeta.asDestination} [${ch4M2}].`
    );
  }
  if (sat?.natalHouse) {
    const sMeta = HOUSE_PSYCH_META[sat.natalHouse];
    transitParagraphs.push(
      `Structural Accountability Test: Patience and enforcement pressures tied to ${formatOwnedHouses(sat.ownsNatalHouses)} are testing ${sMeta.title} (Arena ${pad2(sat.natalHouse)})${sat.hitsNatalLagna ? ' while challenging your core personal pacing directly' : ''}. Rather than fighting delays here, standardize checklists, written expectations, and realistic timelines.`
    );
  }
  if (rahu?.natalHouse || uranus?.natalHouse) {
    const accelParts: string[] = [];
    if (rahu?.natalHouse) {
      accelParts.push(
        `bold, unconventional experimentation linked to ${formatOwnedHouses(rahu.ownsNatalHouses)} accelerating ${HOUSE_PSYCH_META[rahu.natalHouse].title} (Arena ${pad2(rahu.natalHouse)})`
      );
    }
    if (uranus?.natalHouse) {
      accelParts.push(
        `sudden structural pivots touching ${HOUSE_PSYCH_META[uranus.natalHouse].title} (Arena ${pad2(uranus.natalHouse)})`
      );
    }
    transitParagraphs.push(
      `Volatility & Innovation Axis: Simultaneously, ${accelParts.join('; ')}. Keep experiments small, reversible, and measured by cash or feedback milestones instead of ego bets.`
    );
  }

  // Full 12-Year Forward Operational Roadmap (all 12 years of the cycle) + Peak/Caution ranking
  const cycleRows: string[][] = [];
  const scoredYears: Array<{ countingAge: number; activeH: HouseNumber; destH: HouseNumber; score: number }> = [];

  for (let offset = 0; offset < 12; offset++) {
    const cAge = wai.countingAge + offset;
    const activeH = (((cAge - 1) % 12) + 1) as HouseNumber;
    const hMeta = HOUSE_PSYCH_META[activeH];
    const vec = chart.houseLords[activeH];
    const destH = vec.placedInHouse;
    const destHMeta = HOUSE_PSYCH_META[destH];
    const lordP = chart.planets[vec.lord];
    const chain = chart.dispositorChains?.[activeH];

    let yrScore = 50;
    if (destH === 1 || destH === 2 || destH === 5 || destH === 7 || destH === 9 || destH === 10 || destH === 11) {
      yrScore += 18;
    } else if (destH === 6 || destH === 8 || destH === 12) {
      yrScore -= 14;
    }
    if (activeH === 6 || activeH === 8 || activeH === 12) yrScore -= 8;
    if (lordP.dignities.includes('Kaset') || lordP.dignities.includes('MahaUcha') || lordP.dignities.includes('Rachachok')) yrScore += 14;
    if (lordP.dignities.includes('Pra') || lordP.dignities.includes('Nit')) yrScore -= 9;
    if (chain?.terminalType === 'ParivartanaLoop' || chain?.terminalType === 'SelfKaset') yrScore += 12;

    scoredYears.push({ countingAge: cAge, activeH, destH, score: yrScore });
    cycleRows.push([
      `Year ${cAge}${offset === 0 ? ' (Now)' : ''}`,
      `${pad2(activeH)} · ${hMeta.shortName}`,
      `${pad2(destH)} · ${destHMeta.shortName}`,
      hMeta.baseMove,
    ]);
  }

  const byScoreDesc = [...scoredYears].sort((a, b) => b.score - a.score);
  const peakYears = byScoreDesc.slice(0, 2);
  const consolidationYears = [...scoredYears].sort((a, b) => a.score - b.score).slice(0, 2);

  const ch4: MonographChapter = {
    number: 4,
    slug: '4',
    kicker: 'Chapter 04',
    title: 'The 12-Year Cycle & Live Timing Windows',
    subtitle: 'Your full 12-year forward roadmap, macro timing pressures, and multi-year sequencing',
    isFreePreview: false,
    highlightHouse: wai.activeHouse,
    plateCaption: `Geometric Model · Active Cycle Phase ${pad2(wai.activeHouse)} (${waiMeta.shortName})`,
    sections: [
      {
        id: 'ch4-waijorn',
        kicker: '4.1 · Active 12-Year Phase',
        heading: `Phase ${pad2(wai.activeHouse)} of 12: ${waiMeta.title}`,
        paragraphs: [
          `Timing in this architecture follows a disciplined 12-year operational rhythm rather than random luck. At counting year ${wai.countingAge} (completed age ${wai.ageYears}), primary focus rotates into ${waiMeta.title} (Arena ${pad2(wai.activeHouse)}), bringing ${waiMeta.asOrigin} directly to the center of your calendar [${ch4M1}].`,
          `Because the driver of this year's active arena channels into ${waiDest.title} (Arena ${pad2(waiVec.placedInHouse)}), real progress during Year ${wai.countingAge} hinges on ${waiDest.asDestination}. ${
            waiLordPlacement.motionState === 'Retrograde'
              ? 'Because this year’s governing driver operates in a reflective rhythm, iterative revision and consolidating existing relationships outperform rushed cold launches.'
              : 'Operating momentum moves best when paired with clean execution benchmarks rather than waiting passively for permission.'
          }`,
          `${
            waiChain && waiChain.terminalHouse !== waiVec.placedInHouse
              ? `Tracing one hop further, the downstream harvest of this year settles in ${HOUSE_PSYCH_META[waiChain.terminalHouse].title} (Arena ${pad2(waiChain.terminalHouse)}), meaning any initiative launched now should be judged by its cumulative value there.`
              : `This year's energy terminates tightly inside ${waiDest.shortName}, giving you unusually direct feedback between effort invested and outcomes realized.`
          }`,
        ],
        sidenotes: [
          {
            marker: ch4M1,
            label: `Cycle Rule (${wai.ruleId})`,
            detail: `Counting year ${wai.countingAge} maps to H${wai.activeHouse}; ruler ${PLANETS_META[wai.activatedLord].en} (${PLANETS_META[wai.activatedLord].thaiNumeral}) sits in H${waiVec.placedInHouse} [${waiLordPlacement.motionState}].`,
          },
        ],
        ifThenRule: {
          trigger: `external noise pulls you into reactive busywork during Phase ${pad2(wai.activeHouse)}`,
          action: cleanActionPhrase(waiMeta.baseMove),
          rationale: `Keeps this year's decisions aligned with Arena ${pad2(wai.activeHouse)} → Arena ${pad2(waiVec.placedInHouse)}.`,
        },
      },
      {
        id: 'ch4-transits',
        kicker: '4.2 · Macro Timing Windows',
        heading: 'Where Expansion Meets Restructuring',
        paragraphs:
          transitParagraphs.length > 0
            ? transitParagraphs
            : ['Long-cycle forces currently favor steady consolidation across your core pillars without acute external turbulence.'],
        sidenotes: [
          {
            marker: ch4M2,
            label: 'Live Transit Coordinates',
            detail: chart.transits
              ? Object.values(chart.transits.planets)
                  .map(
                    (tp) =>
                      `${PLANETS_META[tp.id].en} (${PLANETS_META[tp.id].thaiNumeral}) in H${tp.natalHouse ?? '—'} [${tp.motionState}]`
                  )
                  .join(' · ')
              : 'No transit snapshot attached.',
          },
        ],
        ifThenRule: {
          trigger: 'you feel torn between rapid expansion and structural caution this quarter',
          action: `invest growth energy in ${jup?.natalHouse ? HOUSE_PSYCH_META[jup.natalHouse].title.toLowerCase() : 'your active cycle arena'} while enforcing strict checklists in ${sat?.natalHouse ? HOUSE_PSYCH_META[sat.natalHouse].title.toLowerCase() : 'high-pressure commitments'}`,
          rationale: 'Separates long-cycle tailwinds from zones requiring structural discipline.',
        },
      },
      {
        id: 'ch4-horizon',
        kicker: '4.3 · Multi-Year Horizon Strategy',
        heading: 'Peak Expansion Years vs. Quiet Foundation Years',
        paragraphs: [
          `Looking across the full 12-year forward roadmap in Table 4.1, not every year is designed for the same strategic posture. Your highest-leverage expansion windows arrive in Years ${peakYears.map((y) => `${y.countingAge} (Arena ${pad2(y.activeH)}: ${HOUSE_PSYCH_META[y.activeH].shortName})`).join(' and ')}, when your cycle activates strong downstream compounding pathways [${ch4M3}]. Reserve bold public launches, major promotions, and external scaling for these high-leverage phases.`,
          `Conversely, Years ${consolidationYears.map((y) => `${y.countingAge} (Arena ${pad2(y.activeH)}: ${HOUSE_PSYCH_META[y.activeH].shortName})`).join(' and ')} operate as deliberate restructuring and calibration seasons. People who try to force constant external expansion during consolidation years burn cash and patience; those who treat them as R&D, debt-cleanup, and system-building phases emerge with disproportionate leverage when the cycle rotates upward.`,
        ],
        sidenotes: [
          {
            marker: ch4M3,
            label: 'Horizon Ranking Logic',
            detail: `Peak cycles weighted by destination house quality, ruler dignity (${peakYears.map((y) => `Yr ${y.countingAge}→H${y.destH}`).join(', ')}), and closed exchange/self-anchor terminals.`,
          },
        ],
        ifThenRule: {
          trigger: `entering a lower-visibility consolidation cycle such as Year ${consolidationYears[0].countingAge}`,
          action: 'shift focus from external optics to tightening unit economics, technical skills, and backend systems',
          rationale: 'Prevents burnout during inward cycles and primes high returns for upcoming expansion windows.',
        },
      },
      {
        id: 'ch4-quarterly',
        kicker: '4.4 · Quarterly Cadence',
        heading: 'Translating the Annual Map Into 90-Day Sprints',
        paragraphs: [
          `Operational execution works best in quarterly horizons rather than daily emotional reaction. Anchor your next two quarters primarily around ${waiMeta.title} (Phase ${pad2(wai.activeHouse)}), assigning 70% of strategic effort to ${waiDest.shortName.toLowerCase()} and 30% to defending existing stability.`,
          `Before committing to any multi-month project or large expense this year, ask two clarifying questions: Does this advance ${waiDest.asDestination}, and have I built written safeguards around ${sat?.natalHouse ? HOUSE_PSYCH_META[sat.natalHouse].title.toLowerCase() : 'high-pressure commitments'}? When both answers are yes, timing works in your favor.`,
        ],
        sidenotes: [],
      },
    ],
    summaryTable: {
      caption: 'Table 4.1 · Complete 12-Year Forward Operational Roadmap',
      headers: ['Cycle Year', 'Active Arena', 'Routes Through', 'Strategic Priority'],
      rows: cycleRows,
    },
  };

  // =========================================================================
  // CHAPTER 5: EXECUTIVE PLAYBOOK, 90-DAY PROTOCOL & 12-ARENA INDEX
  // =========================================================================
  const rulesSummaryRows: string[][] = [
    ['01 · Core Focus', selfArena.section.ifThenRule!.trigger, selfArena.section.ifThenRule!.action],
    ['02 · Capital', moneyArena.section.ifThenRule!.trigger, moneyArena.section.ifThenRule!.action],
    ['03 · Career Craft', careerArena.section.ifThenRule!.trigger, careerArena.section.ifThenRule!.action],
    ['04 · Creation & Bets', creationArena.section.ifThenRule!.trigger, creationArena.section.ifThenRule!.action],
    ['05 · Partnerships', partnerArena.section.ifThenRule!.trigger, partnerArena.section.ifThenRule!.action],
    ['06 · Friction & Craft', masteryArena.section.ifThenRule!.trigger, masteryArena.section.ifThenRule!.action],
    ['07 · Recovery', solitudeArena.section.ifThenRule!.trigger, solitudeArena.section.ifThenRule!.action],
    ['08 · Current Cycle', ch4.sections[0].ifThenRule!.trigger, ch4.sections[0].ifThenRule!.action],
  ];

  const allArenasRows: string[][] = [];
  for (let h = 1; h <= 12; h++) {
    const hn = h as HouseNumber;
    const vec = chart.houseLords[hn];
    const origin = HOUSE_PSYCH_META[hn];
    const dest = HOUSE_PSYCH_META[vec.placedInHouse];
    const rule = getHouseVectorRule(hn, vec.placedInHouse);
    allArenasRows.push([
      `${pad2(hn)} · ${origin.shortName}`,
      `${pad2(vec.placedInHouse)} · ${dest.shortName}`,
      rule.headline,
      rule.practicalGuidance,
    ]);
  }

  const exchangeNotes =
    chart.exchanges.length > 0
      ? `Your blueprint also contains ${chart.exchanges.length} closed feedback loop${chart.exchanges.length > 1 ? 's' : ''} (${chart.exchanges.map((ex) => ex.houses.map((x) => HOUSE_PSYCH_META[x].shortName).join(' ↔ ')).join('; ')}), meaning improvements in any single node compound across the rest.`
      : 'Because your arenas route linearly without closed loops, progress depends on consciously strengthening the downstream anchor of each priority.';

  const rankedSignals = [...chart.synthesisSignals].sort((a, b) => b.netScore - a.netScore);
  const strongestDomain = rankedSignals[0];
  const frictionDomain = rankedSignals[rankedSignals.length - 1];

  const ch5M1 = marker++;
  const ch5M2 = marker++;

  const ch5: MonographChapter = {
    number: 5,
    slug: '5',
    kicker: 'Chapter 05',
    title: 'The Decision Playbook',
    subtitle: 'Operating thesis, personalized 90-day protocol, 8 If–Then rules, and complete 12-arena index',
    isFreePreview: false,
    highlightHouse: chart.houseLords[10].placedInHouse,
    plateCaption: `Geometric Model · Primary Execution Node (Arena ${pad2(chart.houseLords[10].placedInHouse)})`,
    sections: [
      {
        id: 'ch5-synthesis',
        kicker: '5.1 · Operating Thesis',
        heading: 'Using Your Highest Asset to Fund Your Hardest Challenge',
        paragraphs: [
          `A structural map does not dictate fixed outcomes; it reveals where leverage compounds naturally and where friction reliably repeats. Across your blueprint, peak structural leverage sits in ${strongestDomain?.domain ?? 'your core craft'} (net signal ${strongestDomain?.netScore ?? 0}), while deliberate boundary design matters most in ${frictionDomain?.domain ?? 'high-pressure partnerships'} (net signal ${frictionDomain?.netScore ?? 0}) [${ch5M1}].`,
          `The core operating mistake most high-agency people make is trying to "fix" their friction domain through sheer willpower alone while neglecting their natural engine. Instead, treat ${strongestDomain?.domain ?? 'your primary leverage'} as your economic and psychological flywheel—then route part of those gains into hiring, systems, or written structure that buffer ${frictionDomain?.domain ?? 'operational friction'}. ${exchangeNotes}`,
          `Behavioral research shows that broad intentions fail under stress, whereas pre-committed If–Then rules double follow-through by linking concrete situational cues directly to pre-decided moves.`,
        ],
        sidenotes: [
          {
            marker: ch5M1,
            label: 'Full Structural Signal',
            detail: chart.synthesisSignals
              .map((s) => `${s.domain}: ${s.netScore >= 50 ? 'High Leverage' : s.netScore >= 20 ? 'Balanced' : 'Friction'} (${s.netScore})`)
              .join(' · '),
          },
        ],
        ifThenRule: {
          trigger: `you feel tempted to abandon your strongest leverage area to obsessively micro-manage ${frictionDomain?.domain ?? 'a friction zone'}`,
          action: 'protect 60% of weekly deep work for your top compounding engine and solve the friction zone via checklists or delegation',
          rationale: 'Preserves upside momentum while systematizing recurring weak spots.',
        },
      },
      {
        id: 'ch5-90day',
        kicker: '5.2 · Personalized 90-Day Protocol',
        heading: 'Sequencing Real Behavioral Change Across One Quarter',
        paragraphs: [
          `Days 1–30 (Baseline Observation Without Overhauling): Track every moment when major decisions pull you into ${HOUSE_PSYCH_META[chart.houseLords[1].placedInHouse].title.toLowerCase()}, and log where stress matches Chapters 2 and 3 [${ch5M2}]. Gather concrete real-world evidence across four weeks before making sweeping lifestyle changes.`,
          `Days 31–60 (Install Your Two Core Guardrails): Select strictly two If–Then rules from Table 5.1—one protecting ${strongestDomain?.domain ?? 'your main leverage domain'} and one defending ${frictionDomain?.domain ?? 'your friction domain'}—and paste them directly onto your weekly review checklist or contract template.`,
          `Days 61–90 (Synchronize With Year ${wai.countingAge} · Phase ${pad2(wai.activeHouse)}): Audit your calendar against ${waiMeta.title} and your ${jup?.natalHouse ? HOUSE_PSYCH_META[jup.natalHouse].title.toLowerCase() : 'active expansion zone'}. Cut two recurring low-leverage obligations and allocate that recovered bandwidth into high-signal compounding moves before starting next quarter.`,
        ],
        sidenotes: [
          {
            marker: ch5M2,
            label: 'Implementation Design',
            detail: `Calibrated to ${ascMod.modality} Lagna, Cycle Year ${wai.countingAge} (H${wai.activeHouse}), and top signal gap (${strongestDomain?.netScore ?? 0} vs ${frictionDomain?.netScore ?? 0}).`,
          },
        ],
      },
      {
        id: 'ch5-audit',
        kicker: '5.3 · Pre-Commitment Diagnostic',
        heading: 'Three Verification Checks Before Signing, Launching, or Pivoting',
        paragraphs: [
          `Filter 1 — Baseline Fit (${ascMod.label}): Does this commitment honor your natural ${ascMod.temperament} operating pace, or are you borrowing an ill-fitting script out of urgency?`,
          `Filter 2 — Partner & Terms Audit (${HOUSE_PSYCH_META[chart.houseLords[7].placedInHouse].shortName}): Have expectations around accountability, exit terms, and equity/pricing been written down unambiguously before relying on trust alone?`,
          `Filter 3 — Capital Chain Check (${HOUSE_PSYCH_META[chart.houseLords[2].placedInHouse].shortName}): Does revenue or value created here flow cleanly into sustainable savings and autonomy, or does hidden maintenance overhead erode upside?`,
        ],
        sidenotes: [],
        ifThenRule: {
          trigger: 'any of the three pre-commitment filters returns an ambiguous "maybe"',
          action: 'delay final signature by 48 hours and resolve the ambiguity in writing before proceeding',
          rationale: 'Eliminates unforced errors created by premature speed or social pressure.',
        },
      },
    ],
    summaryTable: {
      caption: 'Table 5.1 · Eight Personalized Implementation Intentions (If–Then Operating Rules)',
      headers: ['Domain', 'If (Situational Cue)', 'Then (Pre-Committed Move)'],
      rows: rulesSummaryRows,
    },
    secondaryTable: {
      caption: 'Table 5.2 · Complete 12-Arena Quick-Reference Index',
      headers: ['Arena', 'Routes To', 'Core Pattern', 'Practical Rule'],
      rows: allArenasRows,
    },
  };

  return {
    title: 'The BirthRead Operating Monograph',
    subtitle: `${ascMod.label} Architecture · Driven by ${selfDest.shortName}`,
    preparedFor,
    metaLine: `Prepared for ${preparedFor} · Deterministic 12-Sector Blueprint · Birth ${chart.meta.utcTimestamp.slice(0, 10)} · Cycle Year ${wai.countingAge}`,
    birthTimeKnown: true,
    chapters: [ch1, ch2, ch3, ch4, ch5],
    appendix: buildAppendix(chart),
  };
}

/**
 * Exports any BirthRead Monograph into clean Notion / Obsidian-compatible Markdown (Zero AI).
 */
export function monographToMarkdown(monograph: BirthReadMonograph): string {
  const lines: string[] = [
    `# ${monograph.title}`,
    `**${monograph.subtitle}**`,
    `_${monograph.metaLine}_`,
    '',
  ];

  for (const ch of monograph.chapters) {
    lines.push(`---`, `## ${ch.kicker}: ${ch.title}`, `_${ch.subtitle}_`, '');
    for (const sec of ch.sections) {
      lines.push(`### ${sec.kicker} — ${sec.heading}`, '');
      for (const p of sec.paragraphs) {
        lines.push(p, '');
      }
      if (sec.ifThenRule) {
        lines.push(
          `> **If–Then Operating Rule:** **If** ${sec.ifThenRule.trigger}, **then** ${sec.ifThenRule.action}. _(${sec.ifThenRule.rationale})_`,
          ''
        );
      }
      if (sec.sidenotes.length > 0) {
        for (const n of sec.sidenotes) {
          lines.push(`- **[${n.marker}] ${n.label}:** ${n.detail}`);
        }
        lines.push('');
      }
    }

    const renderTbl = (tbl?: MonographTable) => {
      if (!tbl) return;
      lines.push(`#### ${tbl.caption}`, '');
      lines.push(`| ${tbl.headers.join(' | ')} |`);
      lines.push(`| ${tbl.headers.map(() => '---').join(' | ')} |`);
      for (const r of tbl.rows) {
        lines.push(`| ${r.join(' | ')} |`);
      }
      lines.push('');
    };
    renderTbl(ch.summaryTable);
    renderTbl(ch.secondaryTable);
  }

  lines.push(
    `---`,
    `## ${monograph.appendix.title}`,
    monograph.appendix.coordinatesLine,
    `Exchange Loops: ${monograph.appendix.exchangesSummary}`,
    ''
  );
  return lines.join('\n');
}
