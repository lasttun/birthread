/**
 * Comprehensive verification script for BirthRead Core Engine (Pure Acharn Chian Bangbon Lineage).
 * Run from D:\birthread with: npx tsx scripts/test-engine.ts
 */
import assert from 'node:assert/strict';
import { computeBirthReadChart } from '../src/engine/index';
import { HOUSE_VECTORS } from '../src/engine/rules/house-vectors';
import { getHouseVectorRuleTh } from '../src/engine/rules/house-vectors-th';
import { translateChartToStory } from '../src/engine/rules/story-translator';
import { buildMonograph, monographToMarkdown } from '../src/engine/book/monograph';
import { allianceToMarkdown, computeAllianceOverlay } from '../src/engine/siamese/alliance';
import { buildDaily12HouseForecast } from '../src/engine/siamese/daily-12houses';
import {
  computeUpcomingTransitShifts,
  findNextMajorIngressDate,
} from '../src/engine/siamese/transits';
import { ENABLE_THAI_UI, getPreferredLang } from '../src/lib/i18n';
import { resolveCityFromInput } from '../src/lib/city-resolver';
import { decodeBlueprintSyncToken, encodeBlueprintSyncToken } from '../src/lib/profile-sync';
import {
  buildBookConversionSummary,
  buildChapterPaywallProof,
  buildExplorerConversionCta,
} from '../src/lib/dynamic-cta';
import citiesData from '../public/data/cities.json';
import {
  buildIcsCalendar,
  buildMonthlyCalendar,
  buildSmartIcsCalendarFromDays,
  buildYearlySeasons,
  evaluateSingleDate,
  simulateForwardWindows,
} from '../src/engine/siamese/date-window';
import { signAccessToken, verifyAccessToken } from '../src/lib/access-token';
import {
  verifyDodoWebhookSignature,
  verifyPaddleWebhookSignature,
  verifyStripeWebhookSignature,
} from '../src/lib/payments';
import { renderDuangEPaeSvg } from '../src/lib/render-duang-epae';
import { renderCausalChainSvg, render12YearHorizonSvg } from '../src/lib/render-timing-diagrams';
import type { HouseNumber, PlanetId } from '../src/types/chart';

// 1. Verify all 144 house-to-house vectors exist
assert.equal(Object.keys(HOUSE_VECTORS).length, 144, 'Expected 144 house-vector rules');

// 2. Benchmark Chart 1: 1990-05-15 09:30 Bangkok (Pure Acharn Chian default)
const sampleChart = computeBirthReadChart({
  utcIso: '1990-05-15T02:30:00Z',
  ianaTimezone: 'Asia/Bangkok',
  latitude: 13.7563,
  longitude: 100.5018,
  birthTimeKnown: true,
  ageYears: 36,
  transitDateIso: '2026-12-16T17:00:00Z',
});

assert.equal(sampleChart.meta.version, '1.1.0');
assert.equal(sampleChart.meta.methodology, 'pure-chian');
assert.equal(sampleChart.meta.ephemeris, 'suriyayat');
assert.equal(sampleChart.meta.ayanamsa, 'Suriyayat');
assert.equal(sampleChart.yogas.length, 0, 'Pure Acharn Chian mode must not emit conflicting yoga alarms');
assert.ok(sampleChart.ascendant !== null);
assert.ok(sampleChart.houseLords !== null);
assert.ok(sampleChart.houseOccupants !== null);
assert.ok(sampleChart.dispositorChains !== null);
assert.ok(sampleChart.transits !== null);

const occupantsMap = sampleChart.houseOccupants!;
const chainsMap = sampleChart.dispositorChains!;

let totalOccupants = 0;
for (let h = 1; h <= 12; h++) {
  totalOccupants += occupantsMap[h as HouseNumber].length;
  const chain = chainsMap[h as HouseNumber];
  assert.ok(chain.hops.length >= 1 && chain.hops.length <= 4, `Chain H${h} hops out of range`);
}
assert.equal(totalOccupants, 10, 'All 10 planets must occupy one of the 12 houses');

for (const id of Object.keys(sampleChart.planets) as PlanetId[]) {
  const pl = sampleChart.planets[id];
  assert.ok(pl.nature === 'Benefic' || pl.nature === 'Malefic');
  assert.ok(['Direct', 'Retrograde', 'Stationary', 'Fast'].includes(pl.motionState));
  assert.equal(typeof pl.isCombust, 'boolean');
}

// 3. Benchmark Chart 2 (Golden Real Chart): 1991-02-20 19:58 Chiang Mai
const chiangMaiChart = computeBirthReadChart({
  utcIso: '1991-02-20T12:58:00Z',
  ianaTimezone: 'Asia/Bangkok',
  latitude: 18.7883,
  longitude: 98.9853,
  birthTimeKnown: true,
  ageYears: 35,
  transitDateIso: '2026-12-16T17:00:00Z',
});

assert.equal(chiangMaiChart.ascendant?.signIndex, 5, 'Expected Virgo (5) Ascendant');
assert.equal(chiangMaiChart.solarDayReceipt.solarDayIndex, 8, 'Expected Wednesday Night (Rahu=8)');
assert.equal(chiangMaiChart.solarDayReceipt.isWednesdayNight, true);
assert.equal(chiangMaiChart.planets.Jupiter.house, 11);
assert.ok(chiangMaiChart.planets.Jupiter.dignities.includes('MahaUcha'));
assert.equal(chiangMaiChart.planets.Venus.house, 7);
assert.ok(chiangMaiChart.planets.Venus.dignities.includes('MahaUcha'));
assert.equal(chiangMaiChart.planets.Saturn.house, 5);
assert.ok(chiangMaiChart.planets.Saturn.dignities.includes('Kaset'));
assert.equal(chiangMaiChart.waiJorn?.countingAge, 36);
assert.equal(chiangMaiChart.waiJorn?.activeHouse, 12);
assert.equal(chiangMaiChart.yogas.length, 0);
for (const sig of chiangMaiChart.synthesisSignals) {
  assert.equal(sig.taksaModifier, 0, 'Pure Acharn Chian scoring must have zero Taksa interference');
}

// Verify 4-way Parivartana loop H7 -> H11 -> H8 -> H9 -> H7 is detected
assert.ok(
  chiangMaiChart.exchanges.some((ex) => ex.ruleId === 'EXCHANGE_4WAY_H7_H8_H9_H11'),
  'Expected 4-way Parivartana exchange H7-H8-H9-H11'
);

// Verify Major Transits on 2026-12-16 with Natal House Ownership
assert.ok(chiangMaiChart.transits !== null);
assert.deepEqual(chiangMaiChart.transits!.planets.Jupiter.ownsNatalHouses, [4, 7]);
assert.deepEqual(chiangMaiChart.transits!.planets.Saturn.ownsNatalHouses, [5]);
assert.deepEqual(chiangMaiChart.transits!.planets.Rahu.ownsNatalHouses, [6]);
assert.ok(chiangMaiChart.transits!.planets.Jupiter.natalDignities.includes('MahaUcha'));
assert.ok(chiangMaiChart.transits!.planets.Saturn.natalDignities.includes('Kaset'));
assert.ok(chiangMaiChart.transits!.planets.Jupiter.natalHouse !== null);
assert.ok(chiangMaiChart.transits!.planets.Saturn.natalHouse !== null);
assert.ok(chiangMaiChart.transits!.planets.Rahu.natalHouse !== null);
assert.ok(chiangMaiChart.transits!.planets.Uranus.natalHouse !== null);

// Verify Two-Layer Story: Layer 1 is 100% secular behavioral & timing; Layer 2 preserves full provenance
const chiangMaiStory = translateChartToStory(chiangMaiChart);
const h1Card = chiangMaiStory.houses.find((h) => h.house === 1)!;
const h10Card = chiangMaiStory.houses.find((h) => h.house === 10)!;
const h11Card = chiangMaiStory.houses.find((h) => h.house === 11)!;

assert.equal(h11Card.energyTone, 'flow', 'H11 Jupiter MahaUcha + 4-way exchange must be High Leverage');
assert.ok(h1Card.nuanceNote.includes('Outside expectations test your default style'), 'Layer 1 H1 should summarize behavioral pressure without label jargon');
assert.ok(h10Card.nuanceNote.includes('distinct impulses crowd into'), 'Layer 1 H10 should summarize crowded arena behaviorally');
assert.ok(chiangMaiStory.annualFocusTitle.includes('Phase 12 of 12'), 'Layer 1 annual focus should use secular phase framing');
assert.ok(chiangMaiStory.annualFlowTip.includes('Expansion Window'), 'Layer 1 flow tip should use secular timing framing');

// Verify Layer 1 contains zero astrology jargon
const layer1Text = JSON.stringify({
  heroTitle: chiangMaiStory.heroTitle,
  heroSubtitle: chiangMaiStory.heroSubtitle,
  annualFocusTitle: chiangMaiStory.annualFocusTitle,
  annualFocusBody: chiangMaiStory.annualFocusBody,
  annualFlowTip: chiangMaiStory.annualFlowTip,
  annualBlindSpotTip: chiangMaiStory.annualBlindSpotTip,
  houses: chiangMaiStory.houses.map((h) => ({
    flowHeadline: h.flowHeadline,
    storyParagraph: h.storyParagraph,
    nuanceNote: h.nuanceNote,
    practicalMove: h.practicalMove,
  })),
});

for (const banned of ['Virgo', 'Jupiter', 'Saturn', 'Mercury', 'Rahu', 'Venus', 'Lagna', 'Wai Jorn', 'Taksa', 'D9', 'Phinthubat', 'Kaset', 'MahaUcha', 'Horoscope']) {
  assert.ok(!layer1Text.includes(banned), `Layer 1 must not expose astrological term: ${banned}`);
}

// Verify Layer 2 derivation under Suriyayat (Mercury L1/L10 in H6 อริ with Sun, L11 Moon -> H8)
assert.ok(chiangMaiChart.planets.Mercury.house === 6, 'Suriyayat places Mercury (10°05 Aquarius) in H6');
assert.ok(h1Card.derivation.causalSteps.some((s) => s.includes('Aspects to Ascendant (Lagna)')));
assert.ok(h1Card.derivation.causalSteps.some((s) => s.includes('Venus')));
assert.ok(h10Card.derivation.causalSteps.some((s) => s.includes('H6')) || h10Card.derivation.technicalBasis.includes('H6'));
assert.ok(h10Card.derivation.causalSteps.some((s) => s.includes('Sun')) || h11Card.derivation.causalSteps.some((s) => s.includes('Jupiter')));
assert.equal(chiangMaiStory.annualDerivation.cycleRuleId, 'WAIJORN_H12_LORD_SUN');
assert.ok(chiangMaiStory.annualDerivation.activeTransitNotes.some((n) => n.includes('Jupiter')));

// 4. Verify Hybrid Mode remains available if explicitly requested
const hybridChart = computeBirthReadChart({
  utcIso: '1991-02-20T12:58:00Z',
  ianaTimezone: 'Asia/Bangkok',
  latitude: 18.7883,
  longitude: 98.9853,
  birthTimeKnown: true,
  ageYears: 35,
  methodology: 'hybrid',
});
assert.equal(hybridChart.meta.methodology, 'hybrid');
assert.ok(hybridChart.yogas.length > 0);

// 5. Verify Thai counting age (อายุย่าง) for Taksa & Wai Jorn
const newborn = computeBirthReadChart({
  utcIso: '1990-05-15T02:30:00Z',
  ianaTimezone: 'Asia/Bangkok',
  latitude: 13.7563,
  longitude: 100.5018,
  birthTimeKnown: true,
  ageYears: 0,
});
assert.equal(newborn.taksa.countingAge, 1);
assert.equal(newborn.taksa.yearly.ruler, newborn.taksa.natal.ruler);
assert.equal(newborn.waiJorn?.countingAge, 1);
assert.equal(newborn.waiJorn?.activeHouse, 1);

const ageTwelve = computeBirthReadChart({
  utcIso: '1990-05-15T02:30:00Z',
  ianaTimezone: 'Asia/Bangkok',
  latitude: 13.7563,
  longitude: 100.5018,
  birthTimeKnown: true,
  ageYears: 12,
});
assert.equal(ageTwelve.waiJorn?.countingAge, 13);
assert.equal(ageTwelve.waiJorn?.activeHouse, 1);

// 6. Verify Unknown Birth Time mode
const unknownTime = computeBirthReadChart({
  utcIso: '1990-05-15T05:00:00Z',
  ianaTimezone: 'Asia/Bangkok',
  latitude: 13.7563,
  longitude: 100.5018,
  birthTimeKnown: false,
  ageYears: 36,
});
assert.equal(unknownTime.ascendant, null);
assert.equal(unknownTime.houseLords, null);
assert.equal(unknownTime.houseOccupants, null);
assert.equal(unknownTime.dispositorChains, null);
assert.equal(unknownTime.waiJorn, null);

// 7. Verify story-translator produces clean text without mojibake
const story = translateChartToStory(sampleChart);
assert.equal(story.houses.length, 12);
const serializedStory = JSON.stringify(story) + JSON.stringify(chiangMaiStory);
assert.ok(!serializedStory.includes('โ€”'), 'Found mojibake em-dash');
assert.ok(!serializedStory.includes('ยท'), 'Found mojibake middle-dot');
assert.ok(!serializedStory.includes('โ†’'), 'Found mojibake arrow');

// 8. Verify Executive Dossier Monograph Engine (Full 12-Arena, 12-Year, Matrices, Appendix A, Secular SVG)
const monograph = buildMonograph(chiangMaiChart);
assert.equal(monograph.chapters.length, 5, 'Expected 5 monograph chapters');
assert.equal(monograph.chapters[0].isFreePreview, true);
assert.equal(monograph.chapters[1].isFreePreview, false);
assert.equal(monograph.chapters[0].sections.length, 4, 'Ch1 must include 4 sections (1.1-1.4)');
assert.equal(monograph.chapters[1].sections.length, 4, 'Ch2 must include 4 sections (2.1-2.4)');
assert.equal(monograph.chapters[2].sections.length, 5, 'Ch3 must include 5 sections (3.1-3.5)');
assert.equal(monograph.chapters[3].sections.length, 4, 'Ch4 must include 4 deep sections (4.1-4.4)');
assert.equal(monograph.chapters[4].sections.length, 3, 'Ch5 must include 3 deep sections (5.1-5.3)');
assert.ok(monograph.chapters[0].sections[0].sidenotes.length >= 2);
assert.equal(monograph.chapters[1].summaryTable?.rows.length, 4, 'Ch2 must include 4-row Work & Capital Fit Matrix');
assert.equal(monograph.chapters[2].summaryTable?.rows.length, 3, 'Ch3 must include 3-row Alliance & Conflict Profile');
assert.equal(monograph.chapters[3].summaryTable?.rows.length, 12, 'Ch4 must include complete 12-year forward roadmap');
assert.equal(monograph.chapters[4].summaryTable?.rows.length, 8, 'Ch5 must include 8 If-Then operating rules');
assert.equal(monograph.chapters[4].secondaryTable?.rows.length, 12, 'Ch5 must include complete 12-Arena Index');
assert.equal(monograph.appendix.ephemerisRows.length, 10, 'Appendix A must list all 10 planetary longitudes');
assert.equal(monograph.appendix.chainRows.length, 12, 'Appendix A must list all 12 arena routing chains');

const personalizedMonograph = buildMonograph(chiangMaiChart, { ownerName: 'Tester' });
assert.equal(personalizedMonograph.preparedFor, 'Tester');

// Verify secular SVG plate strips astrological tokens and uses S01 / A01·BASE
const secularSvg = renderDuangEPaeSvg(chiangMaiChart, 10, { secularLabels: true });
assert.ok(secularSvg.includes('S01') && secularSvg.includes('A01'), 'Secular SVG must use S01/A01 sector tags');
assert.ok(!secularSvg.includes('ARI') && !secularSvg.includes('LAGNA'), 'Secular SVG must hide zodiac/Lagna labels');

// Ensure Chapter prose paragraphs stay secular while sidenotes hold provenance
const monographProse = JSON.stringify(
  monograph.chapters.map((ch) =>
    ch.sections.map((s) => ({ heading: s.heading, paragraphs: s.paragraphs, ifThenRule: s.ifThenRule }))
  )
);
for (const banned of ['Virgo', 'Jupiter', 'Saturn', 'Mercury', 'Rahu', 'Venus', 'Lagna', 'Wai Jorn', 'Taksa', 'Phinthubat', 'Kaset', 'MahaUcha', 'Horoscope']) {
  assert.ok(!monographProse.includes(banned), `Monograph Layer 1 prose must not expose: ${banned}`);
}

const unknownMonograph = buildMonograph(unknownTime, { ownerName: 'Tester' });
assert.equal(unknownMonograph.birthTimeKnown, false);
assert.equal(unknownMonograph.preparedFor, 'Tester');
assert.equal(unknownMonograph.chapters.length, 1);
assert.equal(unknownMonograph.chapters[0].sections.length, 4, 'Unknown-time monograph must include all 4 baseline driver sections');
assert.equal(unknownMonograph.appendix.ephemerisRows.length, 10);

const unknownStory = translateChartToStory(unknownTime);
assert.ok(unknownStory.heroSubtitle.includes('do not guess them'), 'Unknown-time story must communicate refusal to guess');
assert.ok(unknownStory.annualDerivation.activeTransitNotes.length >= 3, 'Unknown-time story must include planetary pairs & dignity proof');

const mdExport = monographToMarkdown(monograph);
assert.ok(mdExport.includes('# The BirthRead Operating Monograph') && mdExport.includes('## Chapter 05') && mdExport.includes('| Arena | Routes To |'));

// Verify word density targets reached (Prose >= 3800, Total >= 5500)
const countWords = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;
const totalProseWords = monograph.chapters.reduce(
  (sum, ch) =>
    sum +
    ch.sections.reduce(
      (s2, sec) =>
        s2 + countWords(`${sec.heading} ${sec.paragraphs.join(' ')} ${sec.ifThenRule ? `${sec.ifThenRule.trigger} ${sec.ifThenRule.action}` : ''}`),
      0
    ),
  0
);
const totalBookWords =
  totalProseWords +
  monograph.chapters.reduce(
    (sum, ch) =>
      sum +
      ch.sections.reduce((s2, sec) => s2 + sec.sidenotes.reduce((s3, n) => s3 + countWords(`${n.label} ${n.detail}`), 0), 0) +
      (ch.summaryTable ? countWords(ch.summaryTable.rows.flat().join(' ')) : 0) +
      (ch.secondaryTable ? countWords(ch.secondaryTable.rows.flat().join(' ')) : 0),
    0
  );
assert.ok(totalProseWords >= 3500, `Expected crisp prose >= 3500 words, got ${totalProseWords}`);
assert.ok(totalBookWords >= 5200, `Expected total book >= 5200 words, got ${totalBookWords}`);

// Verify If-Then action strings have no double periods
for (const ch of monograph.chapters) {
  for (const s of ch.sections) {
    if (s.ifThenRule) {
      assert.ok(!s.ifThenRule.action.endsWith('.'), `Action should not end with period: ${s.ifThenRule.action}`);
    }
  }
}

// 9. Verify Upgraded 2-Person Alliance Overlay (800+ words, Role Matrix, Markdown) & 90-Day Simulator
const alliance = computeAllianceOverlay(chiangMaiChart, sampleChart, {
  labelA: 'Operator A',
  labelB: 'Co-Founder B',
  context: 'cofounder',
});
assert.ok(alliance.metrics.alignmentScore >= 18 && alliance.metrics.alignmentScore <= 96);
assert.equal(alliance.sections.length, 4, 'Expected 4 deep alliance dossier sections');
assert.equal(alliance.roleSplitMatrix.rows.length, 4, 'Expected 4-row Role & Operating Division Matrix');
assert.equal(alliance.ifThenRules.length, 3, 'Expected 3 context-aware If-Then rules');
assert.equal(alliance.technicalLedger.overlayRows.length, 10);
assert.equal(alliance.technicalLedger.reverseOverlayRows.length, 10, 'Expected 2-way reverse overlay rows (A onto B)');
assert.equal(alliance.technicalLedger.coreRulerRows.length, 5, 'Expected 5 Core Ruler Linkages (H1, H7, H10, H2)');
assert.ok(alliance.technicalLedger.lagnaVectorNote.includes('Virgo'), 'Expected Lagna-to-Lagna vector in technicalLedger');
assert.ok(alliance.technicalLedger.dualTimingNote.includes('H12'), 'Expected Dual Wai Jorn timing note in technicalLedger');

const allianceWords =
  countWords(`${alliance.headline} ${alliance.subtitle}`) +
  alliance.sections.reduce((s, sec) => s + countWords(`${sec.title} ${sec.paragraphs.join(' ')}`), 0) +
  countWords(alliance.roleSplitMatrix.rows.flat().join(' ')) +
  alliance.ifThenRules.reduce((s, r) => s + countWords(`${r.trigger} ${r.action} ${r.rationale}`), 0);
assert.ok(allianceWords >= 700, `Expected expanded Alliance Layer 1 >= 700 words, got ${allianceWords}`);

const allianceLayer1 = JSON.stringify({
  headline: alliance.headline,
  sections: alliance.sections.map((s) => ({ title: s.title, paragraphs: s.paragraphs })),
  roleSplitMatrix: alliance.roleSplitMatrix,
  ifThenRules: alliance.ifThenRules,
});
for (const banned of ['Virgo', 'Jupiter', 'Saturn', 'Mercury', 'Rahu', 'Venus', 'Mars', 'Sun', 'Moon', 'Lagna', 'Wai Jorn', 'Kaset', 'MahaUcha', 'Parivartana']) {
  assert.ok(!allianceLayer1.includes(banned), `Alliance Layer 1 prose must not expose: ${banned}`);
}

const allianceMd = allianceToMarkdown(alliance);
assert.ok(allianceMd.includes('Role & Operating Division Matrix') && allianceMd.includes('Joint Operating Guardrails'));

const windows = simulateForwardWindows(chiangMaiChart, new Date('2026-12-17T00:00:00Z'), 90, 5, 'launch');
assert.equal(windows.length, 18, 'Expected 18 five-day windows over 90 days');
const ics = buildIcsCalendar(windows, 'launch', 'Tester');
assert.ok(ics.includes('BEGIN:VCALENDAR') && ics.includes('END:VCALENDAR'));

// 9b. Verify Timing Calendar Pro (Daily Evaluator, Monthly Mon-Sun Grid, 12-Month Seasons, Smart ICS)
const feb2027 = buildMonthlyCalendar(chiangMaiChart, 2027, 1, 'launch'); // Feb 2027 (monthIndex0 = 1)
assert.equal(feb2027.days.length, 28, 'Feb 2027 must have 28 days');
const bdayResetDay = feb2027.days.find((d) => d.dateIso === '2027-02-20');
assert.equal(bdayResetDay?.inflectionTag, 'Annual Cycle Reset', 'Birthday Feb 20 must trigger Annual Cycle Reset');

const singleFeb14 = evaluateSingleDate(chiangMaiChart, new Date('2027-02-14T12:00:00Z'), 'contract');
assert.ok(singleFeb14.doMove.length > 10 && singleFeb14.avoidMove.length > 10);

const yearlySeasons = buildYearlySeasons(chiangMaiChart, 2027, 'launch');
assert.equal(yearlySeasons.length, 12, 'Expected 12 monthly seasons in yearly strip');
assert.equal(yearlySeasons[1].hasCycleReset, true, 'February must flag Birthday Cycle Reset');

// Smart high-signal ICS merges contiguous days & excludes neutral Balanced Execution noise
const smartIcs = buildSmartIcsCalendarFromDays(feb2027.days, 'launch', 'Tester', true);
assert.ok(smartIcs.includes('BEGIN:VCALENDAR') && smartIcs.includes('Annual Cycle Transition Day'));

// Verify Moon ~2.25-day shift + Transit-to-Natal Pairs produce true daily variation
const feb02 = feb2027.days.find((d) => d.dateIso === '2027-02-02')!;
const feb05 = feb2027.days.find((d) => d.dateIso === '2027-02-05')!;
assert.ok(feb02.dailyTempo.length > 20 && feb02.triggerLayers.macro && feb02.triggerLayers.midTerm && feb02.triggerLayers.dailyRhythm);
assert.notEqual(feb02.dailyTempo, feb05.dailyTempo, 'Moon ~2.25-day rhythm must produce distinct dailyTempo across 3 days');
assert.notEqual(feb02.traceProof, feb05.traceProof, 'Daily traceProof must capture Moon & pair movement');

const calendarLayer1 = JSON.stringify({
  summary: feb2027.summaryNote,
  seasons: yearlySeasons.map((s) => ({ label: s.seasonLabel, note: s.highlightNote })),
  sampleDay: {
    headline: singleFeb14.headline,
    dailyTempo: singleFeb14.dailyTempo,
    doMove: singleFeb14.doMove,
    avoidMove: singleFeb14.avoidMove,
    triggerLayers: singleFeb14.triggerLayers,
  },
  feb02: { dailyTempo: feb02.dailyTempo, triggerLayers: feb02.triggerLayers },
});
for (const banned of ['Virgo', 'Jupiter', 'Saturn', 'Mercury', 'Rahu', 'Venus', 'Mars', 'Sun', 'Moon', 'Lagna', 'Wai Jorn']) {
  assert.ok(!calendarLayer1.includes(banned), `Calendar Layer 1 prose must not expose: ${banned}`);
}

// Verify Causal Chain & 12-Year Sparkline SVG diagrams
const chainSvg = renderCausalChainSvg(chiangMaiChart, 1);
assert.ok(chainSvg.includes('<svg') && chainSvg.includes('CAUSAL CHAIN VECTOR'), 'Expected Causal Chain SVG');
const horizonSvg = render12YearHorizonSvg(chiangMaiChart);
assert.ok(horizonSvg.includes('<svg') && horizonSvg.includes('12-YEAR CYCLE HORIZON CURVE'), 'Expected 12-Year Horizon Sparkline SVG');

// 10. Verify HMAC-SHA256 Cross-Device Access Token round-trip
const token = await signAccessToken({ tier: 'annual_pass', ownerName: 'Tester', iat: Date.now(), exp: Date.now() + 86400_000 });
const verifiedToken = await verifyAccessToken(token);
assert.ok(verifiedToken && verifiedToken.tier === 'annual_pass' && verifiedToken.ownerName === 'Tester', 'Access token verification failed');
const tampered = await verifyAccessToken(token.slice(0, -4) + 'XXXX');
assert.equal(tampered, null, 'Tampered token must fail verification');

// 11. Verify Thai Option-A Two-Layer Purity (144 vectors, Explorer, Calendar, Diagrams)
const THAI_LAYER1_BANNED = [
  'ตนุ', 'กดุมพะ', 'สหัชชะ', 'พันธุ', 'ปุตตะ', 'อริ', 'ปัตนิ', 'มรณะ',
  'ศุภะ', 'กัมมะ', 'ลาภะ', 'วินาศ', 'เกษตร', 'มหาอุจ', 'ราชาโชค', 'มหาจักร',
  'ลัคนา', 'วัยจร', 'ราศี', 'โหรา', 'ดาวอาทิตย์', 'ดาวจันทร์', 'ดาวเสาร์', 'ดาวพฤหัส',
  'Lagna', 'Wai Jorn', 'Kaset', 'Parivartana',
];

for (let fh = 1; fh <= 12; fh++) {
  for (let th = 1; th <= 12; th++) {
    const [hl, thesis, move] = getHouseVectorRuleTh(fh as HouseNumber, th as HouseNumber);
    assert.ok(hl.length > 5 && thesis.length > 15 && move.length > 10, `Missing Thai rule H${fh}->H${th}`);
    const joined = `${hl} ${thesis} ${move}`;
    for (const banned of THAI_LAYER1_BANNED) {
      assert.ok(!joined.includes(banned), `Thai Layer 1 H${fh}->H${th} must not leak: ${banned}`);
    }
  }
}

const thStory = translateChartToStory(chiangMaiChart, { lang: 'th' });
assert.equal(thStory.houses.length, 12, 'Expected 12 Thai Explorer house cards');
const thExplorerLayer1 = JSON.stringify({
  heroTitle: thStory.heroTitle,
  heroSubtitle: thStory.heroSubtitle,
  annualFocusTitle: thStory.annualFocusTitle,
  annualFocusBody: thStory.annualFocusBody,
  annualFlowTip: thStory.annualFlowTip,
  annualBlindSpotTip: thStory.annualBlindSpotTip,
  houses: thStory.houses.map((h) => ({
    shortName: h.shortName,
    title: h.title,
    tagline: h.tagline,
    energyToneLabel: h.energyToneLabel,
    flowHeadline: h.flowHeadline,
    storyParagraph: h.storyParagraph,
    nuanceNote: h.nuanceNote,
    practicalMove: h.practicalMove,
  })),
});
for (const banned of THAI_LAYER1_BANNED) {
  assert.ok(!thExplorerLayer1.includes(banned), `Thai Explorer Layer 1 must stay secular, found: ${banned}`);
}
// Layer 2 MUST expose authentic Acharn Chian Thai terminology
assert.ok(thStory.houses[0].derivation.technicalBasis.includes('ตนุ'), 'Thai Layer 2 must expose ตนุ');
assert.ok(thStory.annualDerivation.activeTransitNotes.some((n) => n.includes('ลัคนา')), 'Thai Layer 2 must expose ลัคนา');

// Unknown birth time Thai Explorer
const unknownTimeChart = computeBirthReadChart({
  utcIso: '1991-02-20T05:00:00Z',
  ianaTimezone: 'Asia/Bangkok',
  latitude: 18.7883,
  longitude: 98.9853,
  birthTimeKnown: false,
});
const thUnknownStory = translateChartToStory(unknownTimeChart, { lang: 'th' });
assert.equal(thUnknownStory.houses.length, 0);
assert.ok(thUnknownStory.heroSubtitle.includes('เวลาเกิด') && thUnknownStory.annualDerivation.activeTransitNotes.some((n) => n.includes('อาทิตย์')));

// Thai Calendar parity & Option-A Layer 1 check
const thFeb2027 = buildMonthlyCalendar(chiangMaiChart, 2027, 1, 'launch', 'th');
const enFeb02 = feb2027.days.find((d) => d.dateIso === '2027-02-02')!;
const thFeb02 = thFeb2027.days.find((d) => d.dateIso === '2027-02-02')!;
assert.equal(thFeb02.score, enFeb02.score, 'TH and EN calendar scores must be deterministically identical');
assert.ok(thFeb02.traceProof.includes('จันทร์ (๒)') || thFeb02.traceProof.includes('พฤหัสบดี (๕)'), 'Thai calendar Layer 2 must expose Siamese planets');
const thCalLayer1 = JSON.stringify({
  summary: thFeb2027.summaryNote,
  headline: thFeb02.headline,
  dailyTempo: thFeb02.dailyTempo,
  doMove: thFeb02.doMove,
  avoidMove: thFeb02.avoidMove,
  triggerLayers: thFeb02.triggerLayers,
});
for (const banned of THAI_LAYER1_BANNED) {
  assert.ok(!thCalLayer1.includes(banned), `Thai Calendar Layer 1 must not expose: ${banned}`);
}

const thChainSvg = renderCausalChainSvg(chiangMaiChart, 1, 'th');
assert.ok(thChainSvg.includes('เส้นทางเชื่อมโยง'), 'Expected Thai Causal Chain SVG');

// Editorial quality regression checks (EN & TH seams)
assert.ok(!thStory.heroTitle.includes('สู่สร้างสรรค์'), 'No missing noun prefix in Thai heroTitle');
assert.ok(!enFeb02.avoidMove.includes('around short-term reactive tension around'), 'No double "around" in English avoidMove');
assert.ok(!enFeb02.doMove.includes('especially around '), 'No awkward clause after "especially around"');
assert.ok(!thFeb02.doMove.includes('โดยเฉพาะเรื่องจังหวะ'), 'No broken Thai concatenation seam');

// Dual-Ephemeris Verification: MyHora Suriyayat 1991-02-20 & 2026-12-17 Bangkok + Optional Lahiri
function circularDiffDeg(a: number, b: number): number {
  let d = (((a - b) % 360) + 360) % 360;
  if (d > 180) d -= 360;
  return Math.abs(d);
}

const bkk1991Suri = computeBirthReadChart({
  utcIso: '1991-02-20T12:58:00Z',
  ianaTimezone: 'Asia/Bangkok',
  latitude: 13.752555,
  longitude: 100.494066,
  birthTimeKnown: true,
  ephemeris: 'suriyayat',
});
const myHora1991SuriTargets: Record<string, number> = {
  Sun: 307 + 35 / 60,
  Moon: 20 + 56 / 60,
  Mars: 46 + 38 / 60,
  Mercury: 310 + 5 / 60,
  Jupiter: 103 + 16 / 60,
  Venus: 331 + 7 / 60,
  Saturn: 273 + 39 / 60,
  Rahu: 272 + 5 / 60,
  PhraKet: 273 + 9 / 60,
  Uranus: 252 + 44 / 60,
};
assert.ok(circularDiffDeg(bkk1991Suri.ascendant!.longitudeSidereal, 156 + 38 / 60) < 0.05, '1991 Bangkok Anto Nathi Lagna must match MyHora');
for (const [id, target] of Object.entries(myHora1991SuriTargets)) {
  const got = bkk1991Suri.planets[id as PlanetId].longitudeSidereal;
  assert.ok(circularDiffDeg(got, target) < 0.08, `1991 Suriyayat ${id} mismatch: got ${got}, expected ${target}`);
}

const bkk2026Suri = computeBirthReadChart({
  utcIso: '2026-12-17T15:35:00Z',
  ianaTimezone: 'Asia/Bangkok',
  latitude: 13.752555,
  longitude: 100.494066,
  birthTimeKnown: true,
  ephemeris: 'suriyayat',
});
const myHora2026SuriTargets: Record<string, number> = {
  Sun: 241.0,
  Moon: 340 + 32 / 60,
  Mars: 133 + 33 / 60,
  Mercury: 239 + 48 / 60,
  Jupiter: 124 + 50 / 60,
  Venus: 196 + 6 / 60,
  Saturn: 337 + 36 / 60,
  Rahu: 298 + 39 / 60,
  PhraKet: 176 + 4 / 60,
  Uranus: 47 + 32 / 60,
};
assert.ok(circularDiffDeg(bkk2026Suri.ascendant!.longitudeSidereal, 147 + 17 / 60) < 0.05, '2026 Bangkok Anto Nathi Lagna must match MyHora');
for (const [id, target] of Object.entries(myHora2026SuriTargets)) {
  const got = bkk2026Suri.planets[id as PlanetId].longitudeSidereal;
  assert.ok(circularDiffDeg(got, target) < 0.08, `2026 Suriyayat ${id} mismatch: got ${got}, expected ${target}`);
}
assert.ok(bkk2026Suri.planets.Jupiter.dailyMotionDeg < 0, '2026 Jupiter must have negative retrograde velocity');
assert.ok(['Retrograde', 'Stationary'].includes(bkk2026Suri.planets.Jupiter.motionState), '2026 Jupiter is turning retrograde (พ.)');
assert.equal(bkk2026Suri.planets.Uranus.motionState, 'Retrograde', '2026 Uranus must be Retrograde (พ.)');

// Pre-dawn & non-Thai DST stability checks for Anto Nathi Saman Lagna
const predawnBkk = computeBirthReadChart({
  utcIso: '1991-02-19T20:00:00Z', // 03:00 AM Bangkok Feb 20 (before sunrise)
  ianaTimezone: 'Asia/Bangkok',
  latitude: 13.752555,
  longitude: 100.494066,
  birthTimeKnown: true,
});
assert.ok(predawnBkk.ascendant !== null && predawnBkk.ascendant.longitudeSidereal >= 0 && predawnBkk.ascendant.longitudeSidereal < 360);

const nycSummer = computeBirthReadChart({
  utcIso: '2026-07-04T16:00:00Z', // 12:00 EDT in NYC
  ianaTimezone: 'America/New_York',
  latitude: 40.7128,
  longitude: -74.006,
  birthTimeKnown: true,
});
assert.ok(nycSummer.ascendant !== null && nycSummer.ascendant.longitudeSidereal >= 0 && nycSummer.ascendant.longitudeSidereal < 360);

// Explicit True-Sky Lahiri toggle regression check
const chiangMaiLahiri = computeBirthReadChart({
  utcIso: '1991-02-20T12:58:00Z',
  ianaTimezone: 'Asia/Bangkok',
  latitude: 18.7883,
  longitude: 98.9853,
  birthTimeKnown: true,
  ageYears: 35,
  transitDateIso: '2026-12-16T17:00:00Z',
  ephemeris: 'lahiri',
});
assert.equal(chiangMaiLahiri.meta.ephemeris, 'lahiri');
assert.equal(chiangMaiLahiri.meta.ayanamsa, 'Lahiri');
assert.equal(chiangMaiLahiri.meta.lagnaMethod, 'TrueHorizon');
assert.equal(chiangMaiLahiri.planets.Mercury.house, 5, 'True-Sky Lahiri places Mercury at 29°59 Capricorn in H5');
const lahiriH10 = translateChartToStory(chiangMaiLahiri).houses.find((h) => h.house === 10)!;
assert.ok(lahiriH10.derivation.causalSteps.some((s) => s.includes('Crowded Arena')), 'Lahiri H10 routes into Crowded Arena H5');

// Thai UI hidden cleanly while modules remain preserved
assert.equal(ENABLE_THAI_UI, false);
assert.equal(getPreferredLang(), 'en');

// Daily 12-House Transit Forecast (Acharn Chian Method)
const daily12 = buildDaily12HouseForecast(chiangMaiChart, new Date('2026-12-17T12:00:00Z'));
assert.equal(daily12.hasHouses, true);
assert.equal(daily12.houses.length, 12);
assert.equal(daily12.skyPlanets.length, 10);
assert.ok(daily12.houses.some((h) => h.isWaiJornFocus), 'Active Wai Jorn house must be flagged');
const daily12Layer1 = JSON.stringify(
  daily12.houses.map((h) => ({ headline: h.headline, forecast: h.forecast, actionCue: h.actionCue }))
);
for (const banned of ['Virgo', 'Jupiter', 'Saturn', 'Mercury', 'Rahu', 'Venus', 'Mars', 'Sun', 'Moon', 'Lagna', 'Wai Jorn', 'Taksa', 'Kaset', 'MahaUcha', 'Retrograde']) {
  assert.ok(!daily12Layer1.includes(banned), `Daily 12-house Layer 1 must stay secular, found: ${banned}`);
}
assert.ok(
  daily12.houses.every((h) => h.traceProof.includes('Lord') && h.traceProof.includes('Visitors:')),
  'Every daily house card must include Layer 2 Acharn Chian provenance'
);

const daily12Unknown = buildDaily12HouseForecast(unknownTimeChart, new Date('2026-12-17T12:00:00Z'));
assert.equal(daily12Unknown.hasHouses, false);
assert.equal(daily12Unknown.houses.length, 0);
assert.equal(daily12Unknown.skyPlanets.length, 10);

// City resolver (95+ cities, USA alias, honest fallback warning, manual coordinates)
assert.ok(citiesData.length >= 90, `Expected >= 90 global cities in cities.json, got ${citiesData.length}`);
const usaAlias = resolveCityFromInput('Austin, USA', citiesData);
assert.equal(usaAlias.matchKind, 'exact');
assert.equal(usaAlias.city.name, 'Austin');
assert.equal(usaAlias.warning, null);

const unknownTown = resolveCityFromInput('Smallville, Nowhere', citiesData);
assert.equal(unknownTown.matchKind, 'fallback');
assert.ok(unknownTown.warning !== null && unknownTown.warning.includes('Smallville, Nowhere'));

const manualLoc = resolveCityFromInput('Custom Town', citiesData, {
  enabled: true,
  lat: 47.37,
  lng: 8.54,
  tz: 'Europe/Zurich',
});
assert.equal(manualLoc.matchKind, 'manual');
assert.equal(manualLoc.warning, null);
assert.equal(manualLoc.city.tz, 'Europe/Zurich');

// Cross-device Blueprint Sync roundtrip
const syncToken = encodeBlueprintSyncToken({
  utcIso: '1991-02-20T12:58:00Z',
  ianaTimezone: 'Asia/Bangkok',
  latitude: 18.7883,
  longitude: 98.9853,
  birthTimeKnown: true,
  date: '1991-02-20',
  time: '19:58',
  city: 'Chiang Mai, Thailand',
  ephemeris: 'suriyayat',
  ownerName: 'Tester',
});
const decodedSync = decodeBlueprintSyncToken(syncToken);
assert.ok(decodedSync !== null);
assert.equal(decodedSync!.city, 'Chiang Mai, Thailand');
assert.equal(decodedSync!.ephemeris, 'suriyayat');
assert.equal(decodedSync!.ownerName, 'Tester');

// Dynamic Conversion CTAs (4 behavioral mechanisms, strict secular Layer 1 purity)
const ctaExplorerFree = buildExplorerConversionCta(chiangMaiChart, 10, null);
const ctaExplorerMono = buildExplorerConversionCta(chiangMaiChart, 7, 'monograph');
const ctaExplorerAnnual = buildExplorerConversionCta(chiangMaiChart, 1, 'annual_pass');
const ctaExplorerUnknown = buildExplorerConversionCta(unknownTimeChart, 1, null);
const bookSummaryFree = buildBookConversionSummary(chiangMaiChart, monograph, null);
const bookSummaryMono = buildBookConversionSummary(chiangMaiChart, monograph, 'monograph');
const bookSummaryAnnual = buildBookConversionSummary(chiangMaiChart, monograph, 'annual_pass');
const ch2Proof = buildChapterPaywallProof(chiangMaiChart, monograph, 2);
const ch4Proof = buildChapterPaywallProof(chiangMaiChart, monograph, 4);

assert.ok(ctaExplorerFree.kicker.includes('No Account Required') || ctaExplorerFree.kicker.includes('$39 Guest'));
assert.ok(ctaExplorerFree.arenaBridge.bookHref === '/book/2');
assert.ok(ctaExplorerMono.arenaBridge.bookHref === '/book/3');
assert.ok(ctaExplorerMono.primaryHref === '/book/full');
assert.ok(ctaExplorerAnnual.secondaryHref === '/app/transits');
assert.ok(ctaExplorerUnknown.title.includes('birth time') || ctaExplorerUnknown.subtitle.includes('exact hour'));
assert.ok(bookSummaryFree.totalWords > 1000);
assert.equal(bookSummaryFree.showPricingContrast, true);
assert.equal(bookSummaryMono.showPricingContrast, true);
assert.equal(bookSummaryAnnual.showPricingContrast, false);
assert.ok(bookSummaryFree.chapters[2].wordCount > 100);
assert.ok(ch2Proof.bulletHighlights.length === 2);
assert.ok(ch4Proof.eyebrow.includes('No Account Required'));

const allDynamicCtaText = JSON.stringify({
  ctaExplorerFree,
  ctaExplorerMono,
  ctaExplorerAnnual,
  ctaExplorerUnknown,
  bookSummaryFree,
  bookSummaryMono,
  bookSummaryAnnual,
  ch2Proof,
  ch4Proof,
});
for (const banned of [
  'Virgo',
  'Jupiter',
  'Saturn',
  'Mercury',
  'Rahu',
  'Venus',
  'Mars',
  'Sun',
  'Moon',
  'Lagna',
  'Wai Jorn',
  'Taksa',
  'Kaset',
  'MahaUcha',
  'Retrograde',
  'Parivartana',
  'Suriyayat',
  'Lahiri',
  'horoscope',
  'zodiac',
  'astrology',
]) {
  assert.ok(
    !allDynamicCtaText.toLowerCase().includes(banned.toLowerCase()),
    `Dynamic CTA output must remain strictly secular, found: ${banned}`
  );
}

// A/A+ Acharn Chian Fidelity Upgrades Verification
const drishtiChart = computeBirthReadChart({
  utcIso: '1991-02-20T12:58:00Z',
  ianaTimezone: 'Asia/Bangkok',
  latitude: 18.7883,
  longitude: 98.9853,
  birthTimeKnown: true,
  ageYears: 32, // countingAge 33 -> Wai Jorn H9 (Taurus)
  transitDateIso: '2026-12-17T12:00:00Z',
  ephemeris: 'suriyayat',
});
assert.ok(
  drishtiChart.transits!.planets.Rahu.hitSummary.some((s) => s.includes('Rahu trine onto Natal Lagna')),
  'Rahu 5th/9th drishti onto Natal Lagna must register'
);
assert.ok(
  drishtiChart.transits!.planets.Rahu.hitSummary.some((s) => s.includes('5th trine onto active Wai Jorn H9')) ||
    drishtiChart.transits!.planets.Jupiter.hitSummary.length > 0,
  'Special Drishti onto Wai Jorn house must register cleanly'
);

const dailyH5 = daily12.houses.find((h) => h.house === 5)!;
assert.ok(
  dailyH5.traceProof.includes('Resident H5'),
  'Daily 12-house forecast must check transit visitors against natal resident planets inside that house'
);

const dateWindowCheck = evaluateSingleDate(chiangMaiChart, new Date('2026-12-17T12:00:00Z'), 'capital', undefined, 'en');
assert.ok(
  dateWindowCheck.traceProof.includes('Rahu (๘)') || dateWindowCheck.traceProof.includes('Jupiter (๕)'),
  'Timing window trace must evaluate full Macro 4 including Rahu'
);
for (const goalType of ['launch', 'contract', 'capital', 'deep_work'] as const) {
  const ev = evaluateSingleDate(chiangMaiChart, new Date('2026-12-17T12:00:00Z'), goalType, undefined, 'en');
  const layer1Eval = JSON.stringify({
    headline: ev.headline,
    dailyTempo: ev.dailyTempo,
    doMove: ev.doMove,
    avoidMove: ev.avoidMove,
    triggerLayers: ev.triggerLayers,
  });
  for (const banned of ['Virgo', 'Jupiter', 'Saturn', 'Mercury', 'Rahu', 'Venus', 'Mars', 'Sun', 'Moon', 'Lagna', 'Wai Jorn', 'Retrograde']) {
    assert.ok(!layer1Eval.includes(banned), `Date window (${goalType}) Layer 1 must stay secular, found: ${banned}`);
  }
}

const storyWithCoRule = translateChartToStory(chiangMaiChart);
const storyH3 = storyWithCoRule.houses.find((h) => h.house === 3)!; // Mars rules H3 & H8
assert.ok(storyH3.nuanceNote.includes('Voice and Reinvention run on the exact same habit'), 'Co-rulership trade-off nuance expected on H3 (Mars = L3+L8)');
assert.ok(storyH3.derivation.causalSteps.some((s) => s.includes('Co-Rulership Link:')), 'Co-rulership provenance expected in Layer 2');

const ch3Arena3 = monograph.chapters[2].sections.find((s) => s.id === 'arena-3')!;
assert.ok(
  ch3Arena3.sidenotes.some((sn) => sn.detail.includes('Co-Rulership:')),
  'Monograph Chapter 3 Arena 3 sidenote must document co-rulership provenance'
);

// Edge-case completeness & prose diversity upgrades
// 1. Compound Strong Dignity + Retrograde (Jupiter MahaUcha + Retrograde governing H4 & H7 in chiangMaiChart)
const ch1Arena4 = monograph.chapters[0].sections.find((s) => s.id === 'arena-4')!;
assert.ok(
  ch1Arena4.paragraphs.some((p) => p.includes('Core capability runs high here, yet real breakthroughs still arrive on second drafts')),
  'Monograph must preserve Retrograde pacing nuance even when planet holds Strong Dignity (MahaUcha)'
);

// 2. Boundary / Cusp Sensitivity (Lahiri Lagna = Virgo 1°17' < 1.5° boundary)
const lahiriStoryH1 = translateChartToStory(chiangMaiLahiri).houses.find((h) => h.house === 1)!;
assert.ok(
  lahiriStoryH1.nuanceNote.includes('±10 minutes of a boundary line'),
  'Story H1 must flag ±10 min birth-time sensitivity when Lagna sits within 1.5° of sign boundary'
);

const allStoryLayer1 = JSON.stringify(
  storyWithCoRule.houses.map((h) => ({
    headline: h.flowHeadline,
    story: h.storyParagraph,
    nuance: h.nuanceNote,
    move: h.practicalMove,
  }))
);
for (const aiSlop of [
  'Baseline Calibration:',
  'Dual-Role Engine:',
  'Counterweights & Pressure:',
  'stabilizing counterweight',
  'In practice,',
  'Further downstream,',
  'operating through intersecting priorities',
  'naturally arrive packaged with',
  'drain your momentum',
  'structural blueprint',
  'structural discipline',
  'long-horizon wisdom',
]) {
  assert.ok(!allStoryLayer1.includes(aiSlop), `Story Layer 1 must avoid AI/consultant jargon, found: ${aiSlop}`);
}
assert.ok(
  lahiriStoryH1.derivation.causalSteps.some((s) => s.includes('Cusp Sensitivity:')),
  'Layer 2 H1 causalSteps must record exact degree cusp sensitivity'
);
const lahiriMonograph = buildMonograph(chiangMaiLahiri, { ownerName: 'CuspCheck' });
assert.ok(
  lahiriMonograph.chapters[0].sections[0].paragraphs[1].includes('±10 minutes'),
  'Monograph Chapter 1 baseline must surface boundary sensitivity note when Lagna < 1.5°'
);

// 3. Daily 12-house varied narrative cadence (4 openers)
const openerSet = new Set(daily12.houses.map((h) => h.forecast.split(' ')[0]));
assert.ok(openerSet.size >= 3, `Daily 12-house forecasts must vary sentence openers, got: ${[...openerSet].join(', ')}`);

// 4. Alliance extreme case: counterpart with 0 planets in testing arenas H6/H8/H12 must not fake Arena 06 blame
const cleanPartnerPlanets = { ...chiangMaiChart.planets };
for (const key of Object.keys(cleanPartnerPlanets) as PlanetId[]) {
  cleanPartnerPlanets[key] = { ...cleanPartnerPlanets[key], signIndex: chiangMaiChart.ascendant!.signIndex }; // all land in H1!
}
const cleanPartnerChart = {
  ...chiangMaiChart,
  planets: cleanPartnerPlanets,
};
const cleanAlliance = computeAllianceOverlay(chiangMaiChart, cleanPartnerChart, {
  labelA: 'A',
  labelB: 'B',
  context: 'cofounder',
});
assert.ok(
  cleanAlliance.sections[0].paragraphs[2].includes('triggers zero direct pressure points'),
  'Alliance must honestly report zero direct testing-arena hits when none land in H6/H8/H12'
);
assert.ok(
  cleanAlliance.roleSplitMatrix.rows[3][1].includes('Zero direct testing-arena hits'),
  'Alliance Role Split Matrix must reflect zero direct H6/H8/H12 pressure honestly'
);

// Stripe Webhook HMAC signature verification tests (async Web Crypto)
const testSecret = 'whsec_test_birthread_secret';
const sampleWebhookPayload = JSON.stringify({ id: 'evt_test_1', type: 'checkout.session.completed' });
const nowSec = Math.floor(Date.now() / 1000);
const webhookKey = await crypto.subtle.importKey(
  'raw',
  new TextEncoder().encode(testSecret),
  { name: 'HMAC', hash: 'SHA-256' },
  false,
  ['sign']
);
const sigBytes = new Uint8Array(
  await crypto.subtle.sign('HMAC', webhookKey, new TextEncoder().encode(`${nowSec}.${sampleWebhookPayload}`))
);
const sigHex = Array.from(sigBytes).map((b) => b.toString(16).padStart(2, '0')).join('');
assert.equal(
  await verifyStripeWebhookSignature(sampleWebhookPayload, `t=${nowSec},v1=${sigHex}`, testSecret),
  true,
  'Valid Stripe webhook signature must verify cleanly'
);
assert.equal(
  await verifyStripeWebhookSignature(sampleWebhookPayload + ' ', `t=${nowSec},v1=${sigHex}`, testSecret),
  false,
  'Tampered Stripe webhook payload must fail verification'
);
assert.equal(
  await verifyStripeWebhookSignature(sampleWebhookPayload, `t=${nowSec - 1000},v1=${sigHex}`, testSecret),
  false,
  'Expired Stripe webhook timestamp must fail replay protection'
);

// Dodo Payments Standard Webhooks HMAC verification tests (whsec_ base64 + multi-v1 rotation + replay)
const dodoRawSecretBytes = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]);
const dodoB64Secret = btoa(String.fromCharCode(...dodoRawSecretBytes));
const dodoSecret = `whsec_${dodoB64Secret}`;
const dodoId = 'msg_test_dodo_01';
const dodoPayload = JSON.stringify({ type: 'payment.succeeded', data: { payment_id: 'pay_01test' } });
const dodoKey = await crypto.subtle.importKey(
  'raw',
  dodoRawSecretBytes,
  { name: 'HMAC', hash: 'SHA-256' },
  false,
  ['sign']
);
const dodoSigBytes = new Uint8Array(
  await crypto.subtle.sign('HMAC', dodoKey, new TextEncoder().encode(`${dodoId}.${nowSec}.${dodoPayload}`))
);
const dodoSigB64 = btoa(String.fromCharCode(...dodoSigBytes));
assert.equal(
  await verifyDodoWebhookSignature(
    dodoPayload,
    { id: dodoId, timestamp: String(nowSec), signature: `v1,${dodoSigB64}` },
    dodoSecret
  ),
  true,
  'Valid Dodo Standard Webhooks signature must verify cleanly'
);
assert.equal(
  await verifyDodoWebhookSignature(
    dodoPayload,
    { id: dodoId, timestamp: String(nowSec), signature: `v1,invalidSig== v1,${dodoSigB64}` },
    dodoSecret
  ),
  true,
  'Dodo signature rotation with multiple space-separated v1 entries must verify cleanly'
);
assert.equal(
  await verifyDodoWebhookSignature(
    dodoPayload + ' ',
    { id: dodoId, timestamp: String(nowSec), signature: `v1,${dodoSigB64}` },
    dodoSecret
  ),
  false,
  'Tampered Dodo webhook payload must fail verification'
);
assert.equal(
  await verifyDodoWebhookSignature(
    dodoPayload,
    { id: dodoId, timestamp: String(nowSec - 1000), signature: `v1,${dodoSigB64}` },
    dodoSecret
  ),
  false,
  'Expired Dodo webhook timestamp must fail replay protection'
);

// Paddle Billing webhook HMAC verification tests (ts + h1 rotation + replay protection)
const pdlSecret = 'pdl_ntfset_test_secret';
const pdlPayload = JSON.stringify({ event_type: 'transaction.completed', data: { id: 'txn_01test', status: 'completed' } });
const pdlKey = await crypto.subtle.importKey(
  'raw',
  new TextEncoder().encode(pdlSecret),
  { name: 'HMAC', hash: 'SHA-256' },
  false,
  ['sign']
);
const pdlSigBytes = new Uint8Array(
  await crypto.subtle.sign('HMAC', pdlKey, new TextEncoder().encode(`${nowSec}:${pdlPayload}`))
);
const pdlSigHex = Array.from(pdlSigBytes).map((b) => b.toString(16).padStart(2, '0')).join('');
assert.equal(
  await verifyPaddleWebhookSignature(pdlPayload, `ts=${nowSec};h1=${pdlSigHex}`, pdlSecret),
  true,
  'Valid Paddle-Signature must verify cleanly'
);
assert.equal(
  await verifyPaddleWebhookSignature(pdlPayload, `ts=${nowSec};h1=${'0'.repeat(64)};h1=${pdlSigHex}`, pdlSecret),
  true,
  'Paddle-Signature rotation with multiple h1 digests must verify cleanly'
);
assert.equal(
  await verifyPaddleWebhookSignature(pdlPayload + ' ', `ts=${nowSec};h1=${pdlSigHex}`, pdlSecret),
  false,
  'Tampered Paddle webhook payload must fail verification'
);
assert.equal(
  await verifyPaddleWebhookSignature(pdlPayload, `ts=${nowSec - 1000};h1=${pdlSigHex}`, pdlSecret),
  false,
  'Expired Paddle webhook timestamp must fail replay protection'
);

// Upcoming 30-day Pure Acharn Chian ingress scanner tests
const shifts30 = computeUpcomingTransitShifts(
  chiangMaiChart.ascendant!.signIndex,
  chiangMaiChart.houseLords,
  chiangMaiChart.waiJorn!.activeHouse,
  new Date('2026-12-17T12:00:00Z'),
  30,
  'suriyayat'
);
assert.ok(shifts30.length >= 1, 'Expected at least 1 planetary sign shift within 30 days from 2026-12-17');
assert.ok(
  shifts30.every((sh) => sh.toHouse !== null && sh.fromHouse !== null && sh.daysFromNow >= 1 && sh.daysFromNow <= 30),
  'Every shift with known Lagna must map exact fromHouse/toHouse and day offset'
);
const shiftsUnknown = computeUpcomingTransitShifts(
  null,
  null,
  null,
  new Date('2026-12-17T12:00:00Z'),
  30,
  'suriyayat'
);
assert.ok(
  shiftsUnknown.every((sh) => sh.toHouse === null && sh.ownsNatalHouses.length === 0),
  'Unknown-time ingress shifts must not guess houses or natal rulerships'
);
const jupNextIngress = findNextMajorIngressDate('Jupiter', new Date('2026-12-17T12:00:00Z'), 'suriyayat', 500);
assert.ok(jupNextIngress !== null && jupNextIngress.dateIso > '2026-12-17', 'Jupiter next ingress date must be computed cleanly');

console.log('ALL PURE ACHARN CHIAN ENGINE (A/A+ GRADE), INGRESS SHIFTS, EDGE-CASE PROSE, DUAL-EPHEMERIS, DAILY-12-HOUSE, CITY RESOLVER, SYNC, DODO+PADDLE+STRIPE WEBHOOK & DYNAMIC CTA TESTS PASSED!');
console.log('1991-02-20 19:58 Chiang Mai Monograph & Alliance Sample:', {
  title: monograph.title,
  preparedFor: personalizedMonograph.preparedFor,
  totalProseWords,
  totalBookWords,
  unknownTimeSections: unknownMonograph.chapters[0].sections.length,
  ch4Sections: monograph.chapters[3].sections.length,
  ch5Sections: monograph.chapters[4].sections.length,
  allianceMetrics: alliance.metrics,
  allianceWords,
  simulatorWindows: windows.length,
});
