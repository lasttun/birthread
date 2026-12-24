import type { BirthReadChartJSON, HouseNumber } from '../types/chart';
import type { BirthReadMonograph, MonographChapter } from '../engine/book/monograph';
import { HOUSE_PSYCH_META } from '../engine/rules/story-translator';
import type { PurchaseTier } from './access-token';

export type DynamicCtaTier = PurchaseTier | null;

export interface ExplorerArenaBridge {
  text: string;
  transitsHref: string;
  transitsLabel: string;
  bookHref: string;
  bookLabel: string;
}

export interface ExplorerConversionCta {
  kicker: string;
  title: string;
  subtitle: string;
  proofChips: string[];
  primaryHref: string;
  primaryLabel: string;
  secondaryHref: string;
  secondaryLabel: string;
  contrastLine: string;
  arenaBridge: ExplorerArenaBridge;
}

export interface ChapterInventoryBadge {
  number: 1 | 2 | 3 | 4 | 5;
  wordCount: number;
  sectionCount: number;
  tableCount: number;
  personalizedHook: string;
  statusLabel: string;
}

export interface BookConversionSummary {
  totalWords: number;
  totalSections: number;
  totalTables: number;
  endowmentKicker: string;
  endowmentTitle: string;
  endowmentSub: string;
  showPricingContrast: boolean;
  guestCardTitle: string;
  guestCardSub: string;
  memberCardTitle: string;
  memberCardSub: string;
  chapters: Record<number, ChapterInventoryBadge>;
  appendixHook: string;
}

export interface ChapterPaywallProof {
  eyebrow: string;
  compiledNotice: string;
  bulletHighlights: string[];
  guestLabel: string;
  memberUpsellNote: string;
}

function countWords(chunks: string[]): number {
  return chunks
    .join(' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

function computeChapterStats(ch: MonographChapter): {
  wordCount: number;
  sectionCount: number;
  tableCount: number;
} {
  const texts: string[] = [ch.title, ch.subtitle, ch.plateCaption];
  for (const s of ch.sections) {
    texts.push(s.heading, ...s.paragraphs);
    if (s.ifThenRule) {
      texts.push(s.ifThenRule.trigger, s.ifThenRule.action, s.ifThenRule.rationale);
    }
  }
  let tableCount = 0;
  if (ch.summaryTable) {
    tableCount += 1;
    texts.push(ch.summaryTable.caption, ...ch.summaryTable.headers, ...ch.summaryTable.rows.flat());
  }
  if (ch.secondaryTable) {
    tableCount += 1;
    texts.push(ch.secondaryTable.caption, ...ch.secondaryTable.headers, ...ch.secondaryTable.rows.flat());
  }
  return {
    wordCount: countWords(texts),
    sectionCount: ch.sections.length,
    tableCount,
  };
}

function formatSecularDomain(domain: string): string {
  if (domain === 'Relationships') return 'Partnership';
  return domain;
}

function getChapterHrefForArena(house: HouseNumber): { href: string; label: string } {
  if (house === 1) {
    return { href: '/book/1', label: 'Read full identity blueprint (Free Ch.01) →' };
  }
  if (house === 2 || house === 6 || house === 10 || house === 11) {
    return { href: '/book/2', label: 'Trace full work & capital chain (Ch.02) →' };
  }
  if (house === 7) {
    return { href: '/book/3', label: 'Inspect partner trade-off matrix (Ch.03) →' };
  }
  if (house === 3 || house === 4 || house === 5) {
    return { href: '/book/5', label: 'See tailored operating rules (Ch.05) →' };
  }
  return { href: '/book/4', label: 'See 12-year timing horizon (Ch.04) →' };
}

/**
 * Generates secular Mirror + Contextual Gap + Contrast CTAs for `/app`.
 */
export function buildExplorerConversionCta(
  chart: BirthReadChartJSON,
  activeHouse: HouseNumber,
  tier: DynamicCtaTier = null
): ExplorerConversionCta {
  const birthTimeKnown = chart.meta.birthTimeKnown && Boolean(chart.houseLords);

  if (!birthTimeKnown) {
    return {
      kicker: 'Solar Baseline Active · Add Birth Hour for 12-Arena Edition',
      title: 'Your core baseline is ready—add a verified birth time to unlock full 12-arena synthesis.',
      subtitle:
        'Chapters 02–05 require exact hour coordinates to map capital chains, partner dynamics, and your 12-year cycle table. Read Chapter 01 free now, or return with your birth hour before ordering.',
      proofChips: [
        'Chapter 01: Open Preview',
        'No account needed for $39 Guest Edition',
        '365-day live sky index available today',
      ],
      primaryHref: '/book/1',
      primaryLabel: 'Read Chapter 01 (Free) →',
      secondaryHref: '/app/transits',
      secondaryLabel: 'Open Live Sky Calendar',
      contrastLine:
        'Guest Webbook ($39 one-time, zero login) · or Full Member Pass ($49/yr, includes 365-day forecast + unlimited compatibility).',
      arenaBridge: {
        text: 'Want daily environmental pacing from today’s live planetary positions?',
        transitsHref: '/app/transits',
        transitsLabel: 'Check today’s 10-point calendar →',
        bookHref: '/book/1',
        bookLabel: 'Read Solar Baseline (Ch.01 Free) →',
      },
    };
  }

  const signals = [...chart.synthesisSignals].sort((a, b) => b.netScore - a.netScore);
  const topDomain = formatSecularDomain(signals[0]?.domain ?? 'Career');
  const lowestSig = [...chart.synthesisSignals].sort((a, b) => a.netScore - b.netScore)[0];
  const tensionDomain = lowestSig && lowestSig.netScore < 40 ? formatSecularDomain(lowestSig.domain) : 'Timing';

  const idDestHouse = chart.houseLords![1].placedInHouse;
  const careerDestHouse = chart.houseLords![10].placedInHouse;
  const idDestName = HOUSE_PSYCH_META[idDestHouse].shortName;
  const careerDestName = HOUSE_PSYCH_META[careerDestHouse].shortName;

  const countingAge = chart.waiJorn?.countingAge ?? 1;
  const horizonEnd = countingAge + 11;
  const exchangeCount = chart.exchanges.length;
  const loopText =
    exchangeCount > 0
      ? `${exchangeCount} two-way reinforcement ${exchangeCount === 1 ? 'loop' : 'loops'}`
      : `direct ${HOUSE_PSYCH_META[1].shortName}-to-${idDestName} routing`;

  const activeMeta = HOUSE_PSYCH_META[activeHouse];
  const arenaBookLink = getChapterHrefForArena(activeHouse);
  const activeArenaRoute = chart.houseLords![activeHouse].placedInHouse;
  const activeRouteName = HOUSE_PSYCH_META[activeArenaRoute].shortName;

  if (tier === 'annual_pass') {
    return {
      kicker: `Annual Workspace Active · Cycle Years ${countingAge}–${horizonEnd}`,
      title: `Your ${topDomain} engine and ${loopText} are unlocked across both Monograph & Calendar.`,
      subtitle: `Explore your full 5-chapter Operating Manual (Identity routes via ${idDestName}; Career feeds ${careerDestName}) alongside all 12 daily timing arenas.`,
      proofChips: [
        `Years ${countingAge}–${horizonEnd} Horizon Unlocked`,
        'Unlimited Alliance & 365-Day Calendar Active',
        'Print-Ready PDF Ready',
      ],
      primaryHref: '/book/full',
      primaryLabel: 'Open Complete Print Edition →',
      secondaryHref: '/app/transits',
      secondaryLabel: '365-Day 12-Arena Calendar',
      contrastLine: 'Full Member Pass active — all 5 chapters, Appendix A ledger, and daily 12-arena timing are open.',
      arenaBridge: {
        text: `Your ${activeMeta.shortName} habits pull directly on ${activeRouteName} day to day.`,
        transitsHref: '/app/transits',
        transitsLabel: `Track ${activeMeta.shortName} across 365 days →`,
        bookHref: arenaBookLink.href,
        bookLabel: arenaBookLink.label,
      },
    };
  }

  if (tier === 'monograph') {
    return {
      kicker: `Monograph Edition Unlocked · Cycle Years ${countingAge}–${horizonEnd}`,
      title: `Your full blueprint manual is open—add live daily timing across all 12 arenas for +$49/yr.`,
      subtitle: `You already own Chapters 01–05 (${loopText} mapped from Cycle Year ${countingAge} to ${horizonEnd}). Upgrade to Member Pass when you want daily go/caution pacing across all 12 arenas and unlimited partner matrices.`,
      proofChips: [
        'Chapters 01–05 & PDF Unlocked',
        'Available Upgrade: 365-Day 12-Arena Calendar',
        'Unlimited Alliance Comparisons',
      ],
      primaryHref: '/book/full',
      primaryLabel: 'Open Your Complete PDF Edition →',
      secondaryHref: '/pricing',
      secondaryLabel: 'Add Calendar & Alliance ($49/yr)',
      contrastLine: 'Monograph Guest access verified on this device. Optional Member Pass adds live daily timing & partner syncing.',
      arenaBridge: {
        text: `Your ${activeMeta.shortName} habits pull directly on ${activeRouteName} day to day.`,
        transitsHref: '/app/transits',
        transitsLabel: `Preview ${activeMeta.shortName} in Daily Calendar →`,
        bookHref: arenaBookLink.href,
        bookLabel: arenaBookLink.label,
      },
    };
  }

  return {
    kicker: `Compiled From Your Chart · Cycle Years ${countingAge}–${horizonEnd} · $39 Guest (No Account Required)`,
    title:
      exchangeCount > 0
        ? `Your ${topDomain} leverage and ${tensionDomain} trade-off center on ${loopText}—unlock the complete playbook.`
        : `Your blueprint routes ${HOUSE_PSYCH_META[1].shortName} via ${idDestName} and ${HOUSE_PSYCH_META[10].shortName} via ${careerDestName}—get all 5 chapters.`,
    subtitle: `Go beyond single-arena notes: unlock your full ${countingAge}–${horizonEnd} timing table, partner fit matrix, 8 personalized If–Then execution rules, and print-ready PDF—without creating an account.`,
    proofChips: [
      `Top Leverage: ${topDomain}`,
      `Cycle Window: Years ${countingAge}–${horizonEnd}`,
      'Guest Checkout: Zero Login ($39)',
    ],
    primaryHref: '/book',
    primaryLabel: 'Inspect Your Monograph ($39) →',
    secondaryHref: '/pricing',
    secondaryLabel: 'Compare Guest ($39) vs Pass ($49/yr)',
    contrastLine:
      'One-Time Guest ($39): Full 5-chapter Webbook + PDF, instant private link · Member Pass ($49/yr): Adds 365-day 12-arena calendar + unlimited compatibility + email sync.',
    arenaBridge: {
      text: `Your ${activeMeta.shortName} habits tie directly into ${activeRouteName} day to day.`,
      transitsHref: '/app/transits',
      transitsLabel: `See ${activeMeta.shortName} across today’s 12 arenas →`,
      bookHref: arenaBookLink.href,
      bookLabel: arenaBookLink.label,
    },
  };
}

/**
 * Generates Zeigarnik inventory metrics + $39 Guest vs $49/yr Member contrast for `/book`.
 */
export function buildBookConversionSummary(
  chart: BirthReadChartJSON,
  monograph: BirthReadMonograph,
  tier: DynamicCtaTier = null
): BookConversionSummary {
  const birthTimeKnown = chart.meta.birthTimeKnown && Boolean(chart.houseLords);
  const countingAge = chart.waiJorn?.countingAge ?? 1;
  const horizonEnd = countingAge + 11;
  const exchangeCount = chart.exchanges.length;

  const chMap: Record<number, ChapterInventoryBadge> = {};
  let totalWords = 0;
  let totalSections = 0;
  let totalTables = 0;

  for (const ch of monograph.chapters) {
    const stats = computeChapterStats(ch);
    totalWords += stats.wordCount;
    totalSections += stats.sectionCount;
    totalTables += stats.tableCount;

    let personalizedHook = '';
    if (ch.number === 1) {
      personalizedHook = birthTimeKnown
        ? `Includes core operating drive + ${stats.sectionCount} identity & pressure sections`
        : `Open on your baseline coordinates (${stats.wordCount.toLocaleString()} words)`;
    } else if (ch.number === 2) {
      personalizedHook = birthTimeKnown
        ? `${exchangeCount > 0 ? `${exchangeCount} multi-arena feedback loop${exchangeCount > 1 ? 's' : ''} + ` : ''}Work & Capital matrices (${stats.wordCount.toLocaleString()} words)`
        : `Multi-hop work & capital chains (requires birth hour)`;
    } else if (ch.number === 3) {
      personalizedHook = birthTimeKnown
        ? `Partner synergy & trade-off matrix compiled (${stats.tableCount} ${stats.tableCount === 1 ? 'table' : 'tables'} · ${stats.wordCount.toLocaleString()} words)`
        : `Partnership trade-off rules (requires birth hour)`;
    } else if (ch.number === 4) {
      personalizedHook = birthTimeKnown
        ? `Years ${countingAge}–${horizonEnd} timing table & 90-day playbook (${stats.wordCount.toLocaleString()} words)`
        : `12-year forward roadmap (requires birth hour)`;
    } else {
      personalizedHook = `${stats.sectionCount} decision architecture sections · 8 bespoke If–Then protocols`;
    }

    const statusLabel = ch.isFreePreview
      ? 'Open Free Preview →'
      : tier !== null
      ? `Unlocked (${stats.wordCount.toLocaleString()}w) →`
      : `Locked · ${stats.wordCount.toLocaleString()} words ready →`;

    chMap[ch.number] = {
      number: ch.number,
      wordCount: stats.wordCount,
      sectionCount: stats.sectionCount,
      tableCount: stats.tableCount,
      personalizedHook,
      statusLabel,
    };
  }

  const appendixRowsCount =
    monograph.appendix.ephemerisRows.length + monograph.appendix.chainRows.length;

  const isGuest = tier === null;
  const isMonoOnly = tier === 'monograph';

  return {
    totalWords,
    totalSections,
    totalTables,
    endowmentKicker: isGuest
      ? 'Your Personalized Edition Is Already Compiled'
      : tier === 'annual_pass'
      ? 'Full Annual Member Access Active'
      : 'Full Guest Monograph Active',
    endowmentTitle: isGuest
      ? `${totalWords.toLocaleString()} words across 5 chapters (${totalSections} tailored sections, ${totalTables} matrices) are built from your coordinates.`
      : `All ${totalWords.toLocaleString()} words, ${totalTables} decision matrices, and your full print edition PDF are unlocked on this chart.`,
    endowmentSub: isGuest
      ? `Chapter 01 is open to read right now. Unlock Chapters 02–05 instantly as a Guest—no account or password needed.`
      : isMonoOnly
      ? `Want daily go/caution forecasts across all 12 arenas plus unlimited partner comparisons? Add the Annual Pass anytime.`
      : `Every chapter, Appendix A ledger, 365-day 12-arena timing calendar, and compatibility workspace are unlocked.`,
    showPricingContrast: tier !== 'annual_pass',
    guestCardTitle: isMonoOnly ? 'Monograph Unlocked ($39 Guest)' : '$39 One-Time · Guest Webbook + PDF',
    guestCardSub: isMonoOnly
      ? 'Already active on this browser · Save your private cross-device recovery link above.'
      : 'No account required. Instant access to Chapters 02–05, Appendix A ledger & clean PDF export with a private recovery link.',
    memberCardTitle: isMonoOnly
      ? '$49/yr Member Pass · Add Daily Timing & Alliance'
      : 'Or +$10/yr ($49/yr Pass) · Everything + Live Daily Timing',
    memberCardSub:
      'Includes the full $39 Monograph + 365-day 12-arena timing calendar + unlimited partner comparisons + email cloud recovery.',
    chapters: chMap,
    appendixHook: `${appendixRowsCount} verifiable coordinate & routing audit rows compiled for your chart`,
  };
}

/**
 * Generates Moment-of-Need personal inventory text inside locked `/book/[chapter]` gates.
 */
export function buildChapterPaywallProof(
  chart: BirthReadChartJSON,
  monograph: BirthReadMonograph,
  chapterNumber: number
): ChapterPaywallProof {
  const ch = monograph.chapters.find((c) => c.number === chapterNumber) ?? monograph.chapters[1];
  const stats = computeChapterStats(ch);
  const countingAge = chart.waiJorn?.countingAge ?? 1;
  const horizonEnd = countingAge + 11;
  const birthTimeKnown = chart.meta.birthTimeKnown && Boolean(chart.houseLords);

  const bulletHighlights: string[] = [
    `${stats.wordCount.toLocaleString()} bespoke words across ${stats.sectionCount} sections${stats.tableCount > 0 ? ` + ${stats.tableCount} decision ${stats.tableCount === 1 ? 'table' : 'tables'}` : ''} already compiled for your birth coordinates.`,
  ];

  if (!birthTimeKnown) {
    bulletHighlights.push(
      'Note: Exact birth hour is currently unset—add it in Explorer for accurate Chapters 02–05 routing before purchasing.'
    );
  } else if (ch.number === 2) {
    const workDest = HOUSE_PSYCH_META[chart.houseLords![10].placedInHouse].shortName;
    const capDest = HOUSE_PSYCH_META[chart.houseLords![2].placedInHouse].shortName;
    bulletHighlights.push(
      `Covers how your Career channel routes via ${workDest} and your Money channel builds via ${capDest}.`
    );
  } else if (ch.number === 3) {
    const partnerDest = HOUSE_PSYCH_META[chart.houseLords![7].placedInHouse].shortName;
    bulletHighlights.push(
      `Maps how Partnership commitments link directly to ${partnerDest}, with specific high-friction trade-offs.`
    );
  } else if (ch.number === 4) {
    bulletHighlights.push(
      `Maps Cycle Years ${countingAge} through ${horizonEnd} alongside your immediate 90-day focus window.`
    );
  } else {
    bulletHighlights.push(
      'Delivers 8 concrete If–Then decision rules calibrated to your exact structural leverage and blind spots.'
    );
  }

  return {
    eyebrow: `Ready Inside Chapter 0${ch.number} · ${stats.wordCount.toLocaleString()} Words Compiled · No Account Required`,
    compiledNotice: `Chapter 01 is free to read above your baseline. Unlock your full 5-chapter Monograph as a Guest ($39 one-time) with zero login required—or step up by +$10 to the $49/yr Member Pass for 365-day 12-arena timing and unlimited partner analyses.`,
    bulletHighlights,
    guestLabel: 'Unlock Full Monograph ($39 Guest) →',
    memberUpsellNote: 'Or get everything + 365-Day 12-Arena Calendar & Unlimited Alliance ($49/yr) →',
  };
}
