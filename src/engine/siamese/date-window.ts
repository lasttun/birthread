import type {
  BirthReadChartJSON,
  HouseNumber,
  PlanetId,
  TaksaPlanetId,
  ZodiacSignIndex,
} from '../../types/chart';
import { PLANETS_META, SIGNS_META } from '../../lib/glyphs';
import {
  computePlanetaryDynamics,
  computeSiderealLongitudes,
} from '../astronomy/ephemeris';
import { longitudeToSignIndex } from '../astronomy/lahiri';
import { computeWholeSignHouse } from './lordship';
import { computeAcharnChianTransits } from './transits';
import { evaluatePairRelation, lookupInherentPairCategories } from './dignity';
import { HOUSE_PSYCH_META, HOUSE_PSYCH_META_TH } from '../rules/story-translator';
import {
  HOUSES_SIAMESE_TH,
  MOTION_TH,
  PAIR_TYPE_TH,
  PLANETS_SIAMESE_TH,
  SIGNS_SIAMESE_TH,
  type UiLang,
} from '../../lib/i18n';

export type WindowGoal = 'launch' | 'contract' | 'capital' | 'deep_work';

export type TimingSignal = 'High Leverage' | 'Balanced Execution' | 'Caution / Review';

export interface ForwardTimingWindow {
  startDateIso: string;
  endDateIso: string;
  dateRangeLabel: string;
  signal: TimingSignal;
  score: number;
  headline: string;
  /** Layer 1 Secular Guidance */
  guidance: string;
  /** Layer 2 Astronomical & Acharn Chian Provenance */
  traceProof: string;
}

export interface DailyTimingEvaluation {
  dateIso: string;
  dayOfMonth: number;
  /** 0 = Monday .. 6 = Sunday */
  weekdayMonFirst: number;
  signal: TimingSignal;
  score: number;
  headline: string;
  dailyTempo: string;
  doMove: string;
  avoidMove: string;
  inflectionTag: 'Annual Cycle Reset' | 'Pacing Shift' | 'Arena Shift' | null;
  triggerLayers: {
    macro: string;
    midTerm: string;
    dailyRhythm: string;
  };
  /** Layer 2 Astronomical & Acharn Chian Provenance */
  traceProof: string;
}

export interface MonthlyCalendarView {
  year: number;
  monthIndex0: number;
  monthLabel: string;
  leadingEmptyDays: number;
  days: DailyTimingEvaluation[];
  highLeverageCount: number;
  cautionCount: number;
  summaryNote: string;
}

export interface MonthlySeasonSummary {
  year: number;
  monthIndex0: number;
  monthShort: string;
  seasonLabel: TimingSignal;
  avgScore: number;
  highlightNote: string;
  hasCycleReset: boolean;
  traceNote: string;
}

export const GOAL_ARENAS: Record<
  WindowGoal,
  { label: string; headlineLabel: string; houses: HouseNumber[]; defaultDo: string; defaultCaution: string }
> = {
  launch: {
    label: 'Product / Initiative Launch',
    headlineLabel: 'Product Launch',
    houses: [1, 5, 10],
    defaultDo: 'Ship visible work, pitch stakeholders, and build external traction.',
    defaultCaution: 'Avoid rushing irreversible public announcements without a fallback QA pass.',
  },
  contract: {
    label: 'Partnership & Contract Signing',
    headlineLabel: 'Partnership & Contract',
    houses: [7, 9, 3],
    defaultDo: 'Clarify mutual expectations, lock alignment on long-term scope, and formalize terms.',
    defaultCaution: 'Avoid signing ambiguous verbal clauses or rushing legal commitments.',
  },
  capital: {
    label: 'Capital Allocation & Revenue Move',
    headlineLabel: 'Capital & Revenue',
    houses: [2, 11, 4],
    defaultDo: 'Finalize pricing, rebalance core reserves, and lean into high-ROI compounding bets.',
    defaultCaution: 'Avoid emotional spending, unhedged leverage, or vague revenue assumptions.',
  },
  deep_work: {
    label: 'Research, Pivot & Restructuring',
    headlineLabel: 'Strategy & Restructuring',
    houses: [12, 8, 6],
    defaultDo: 'Audit backend processes, run deep research, and streamline messy workflows.',
    defaultCaution: 'Avoid forcing loud external vanity launches while foundations need cleanup.',
  },
};

const FAST_TRIGGER_PLANETS: TaksaPlanetId[] = ['Sun', 'Mars', 'Mercury', 'Venus'];
const TAKSA_PLANET_IDS = new Set<string>(['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu']);
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const MONTH_NAMES_TH = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
];
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_SHORT_TH = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];

export const GOAL_ARENAS_TH: Record<
  WindowGoal,
  { label: string; defaultDo: string; defaultCaution: string }
> = {
  launch: {
    label: 'เปิดตัวงานใหม่และริเริ่มโปรเจกต์',
    defaultDo: 'ปล่อยงานสำคัญ นำเสนอต่อผู้เกี่ยวข้อง และสร้างแรงส่งสู่ภายนอกอย่างเต็มที่',
    defaultCaution: 'เลี่ยงการประกาศเปิดตัวที่ย้อนกลับไม่ได้หากยังไม่ตรวจความพร้อมรอบสอง',
  },
  contract: {
    label: 'เจรจาธุรกิจและเซ็นสัญญา',
    defaultDo: 'ตกลงขอบเขตความคาดหวังให้ชัด ล็อกเป้าหมายร่วม และลงนามข้อตกลงเป็นทางการ',
    defaultCaution: 'เลี่ยงการเซ็นเงื่อนไขที่คลุมเครือหรือตกลงปากเปล่าโดยไม่เขียนเป็นลายลักษณ์อักษร',
  },
  capital: {
    label: 'จัดการเงินทุนและผลตอบแทน',
    defaultDo: 'สรุปราคา ปรับสมดุลเงินสำรองหลัก และขยับทุนสู่จุดที่สร้างผลตอบแทนทบต้น',
    defaultCaution: 'เลี่ยงการใช้จ่ายตามอารมณ์ การก่อหนี้เสี่ยง หรือการประเมินรายรับแบบลอยๆ',
  },
  deep_work: {
    label: 'วางระบบหลังบ้านและงานวิจัยลึก',
    defaultDo: 'ตรวจสอบระบบงานภายใน วิเคราะห์ข้อมูลเชิงลึก และจัดระเบียบขั้นตอนที่ติดขัด',
    defaultCaution: 'เลี่ยงการฝืนจัดงานเปิดตัวใหญ่โตทั้งที่รากฐานหลังบ้านยังไม่เรียบร้อย',
  },
};

function addDaysUtc(date: Date, days: number): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + days, 12, 0, 0));
}

function housesOwnedByPlanet(
  houseLords: BirthReadChartJSON['houseLords'],
  planetId: PlanetId
): HouseNumber[] {
  if (!houseLords) return [];
  const owned: HouseNumber[] = [];
  for (let h = 1; h <= 12; h++) {
    const hn = h as HouseNumber;
    if (houseLords[hn]?.lord === planetId) owned.push(hn);
  }
  return owned;
}

function formatOwnedDomainPhrase(houses: HouseNumber[], lang: UiLang = 'en'): string {
  if (houses.length === 0) return '';
  const metaMap = lang === 'th' ? HOUSE_PSYCH_META_TH : HOUSE_PSYCH_META;
  return houses
    .slice(0, 2)
    .map((h) => (lang === 'th' ? metaMap[h].shortName : metaMap[h].shortName.toLowerCase()))
    .join(lang === 'th' ? ' และ ' : ' & ');
}

function getTargetRulers(chart: BirthReadChartJSON, houses: HouseNumber[]): Set<PlanetId> {
  const targetRulers = new Set<PlanetId>();
  if (chart.houseLords) {
    for (const h of houses) {
      targetRulers.add(chart.houseLords[h].lord);
    }
    if (chart.waiJorn) {
      targetRulers.add(chart.houseLords[chart.waiJorn.activeHouse].lord);
    }
  }
  return targetRulers;
}

interface CoreInstantScore {
  score: number;
  signal: TimingSignal;
  pros: string[];
  cautions: string[];
  proofBits: string[];
  hasRetroOrStat: boolean;
  sunHouse: HouseNumber | null;
  moonHouse: HouseNumber | null;
  dailyTempo: string;
  triggerLayers: {
    macro: string;
    midTerm: string;
    dailyRhythm: string;
  };
}

function scoreTimingInstant(
  chart: BirthReadChartJSON,
  atDate: Date,
  goal: WindowGoal,
  targetRulers: Set<PlanetId>,
  lang: UiLang = 'en'
): CoreInstantScore {
  const goalConfig = GOAL_ARENAS[goal];
  const isTh = lang === 'th';
  const metaMap = isTh ? HOUSE_PSYCH_META_TH : HOUSE_PSYCH_META;
  const ascSign = chart.ascendant?.signIndex ?? null;
  const waiHouse = chart.waiJorn?.activeHouse ?? null;

  const ephemeris = chart.meta.ephemeris ?? 'suriyayat';
  const lons = computeSiderealLongitudes(atDate, ephemeris);
  const dyns = computePlanetaryDynamics(atDate, lons, ephemeris);
  const macro = computeAcharnChianTransits(
    atDate,
    ascSign,
    chart.planets,
    chart.houseLords,
    chart.waiJorn,
    ephemeris
  );

  let score = 62;
  const pros: string[] = [];
  const cautions: string[] = [];
  const proofBits: string[] = [];
  let hasRetroOrStat = false;
  let sunHouse: HouseNumber | null = null;
  let moonHouse: HouseNumber | null = null;

  const macroNotes: string[] = [];
  const midNotes: string[] = [];
  const dailyNotes: string[] = [];

  // Key natal anchors for Transit-to-Natal Acharn Chian Planetary Pairs
  const anchorHouses: Array<{ house: HouseNumber; label: string }> = [
    { house: 1, label: isTh ? 'ตัวตนและจุดยืนหลัก' : 'core identity' },
    { house: 2, label: isTh ? 'ฐานการเงินและทุนสำรอง' : 'capital reserves' },
    { house: 7, label: isTh ? 'คู่ค้าและข้อตกลงสำคัญ' : 'key partnerships' },
    { house: 10, label: isTh ? 'สายอาชีพหลัก' : 'primary vocation' },
  ];
  if (waiHouse && !anchorHouses.some((a) => a.house === waiHouse)) {
    anchorHouses.push({ house: waiHouse, label: isTh ? 'โจทย์สำคัญประจำปี' : 'annual focus' });
  }
  const keyNatalAnchors: Array<{ planetId: TaksaPlanetId; signIndex: ZodiacSignIndex; label: string; houseNum: HouseNumber }> = [];
  if (chart.houseLords) {
    for (const ah of anchorHouses) {
      const lordId = chart.houseLords[ah.house]?.lord;
      if (lordId && TAKSA_PLANET_IDS.has(lordId)) {
        const pId = lordId as TaksaPlanetId;
        keyNatalAnchors.push({
          planetId: pId,
          signIndex: chart.planets[pId].signIndex,
          label: ah.label,
          houseNum: ah.house,
        });
      }
    }
  }

  // 1. Macro Transits (Jupiter & Saturn + natal house ownership)
  const jup = macro.planets.Jupiter;
  const sat = macro.planets.Saturn;
  if (jup.natalHouse && (goalConfig.houses.includes(jup.natalHouse) || jup.hitsWaiJornHouse || jup.hitsNatalLagna)) {
    score += 11;
    const jupOwned = formatOwnedDomainPhrase(jup.ownsNatalHouses, lang);
    const jupArena = isTh ? metaMap[jup.natalHouse].shortName : metaMap[jup.natalHouse].shortName.toLowerCase();
    pros.push(isTh ? `แรงขยายตัวระยะยาวหนุนเรื่อง${jupArena}` : `long-cycle expansion active in ${jupArena}`);
    macroNotes.push(
      isTh
        ? `แรงหนุนระยะยาวเปิดทางในด้าน${jupArena}${jupOwned ? ` (เชื่อมจาก${jupOwned})` : ''}`
        : `Long-cycle expansion activates ${jupArena}${jupOwned ? ` (drawing from ${jupOwned})` : ''}.`
    );
    proofBits.push(
      isTh
        ? `พฤหัสบดี (๕) ทับ${HOUSES_SIAMESE_TH[jup.natalHouse]}${jup.ownsNatalHouses.length ? ` [เจ้าเรือน${jup.ownsNatalHouses.map((h) => HOUSES_SIAMESE_TH[h]).join('/')}]` : ''}`
        : `Jupiter (๕) H${jup.natalHouse}${jup.ownsNatalHouses.length ? ` [owns H${jup.ownsNatalHouses.join(',H')}]` : ''}`
    );
  } else if (jup.natalHouse) {
    const jArena = isTh ? metaMap[jup.natalHouse].shortName : metaMap[jup.natalHouse].shortName.toLowerCase();
    macroNotes.push(
      isTh
        ? `คลื่นการเติบโตรอบใหญ่ยังเน้นอยู่กับด้าน${jArena}`
        : `Long-cycle growth remains focused on ${jArena}.`
    );
  }

  if (sat.natalHouse && (goalConfig.houses.includes(sat.natalHouse) || sat.hitsNatalLagna)) {
    score -= 8;
    const satOwned = formatOwnedDomainPhrase(sat.ownsNatalHouses, lang);
    const satArena = isTh ? metaMap[sat.natalHouse].shortName : metaMap[sat.natalHouse].shortName.toLowerCase();
    cautions.push(isTh ? `แรงกดดันเชิงโครงสร้างในด้าน${satArena}` : `structural bottlenecks in ${satArena}`);
    macroNotes.push(
      isTh
        ? `แรงกดดันระยะยาวทดสอบมาตรฐานในด้าน${satArena}${satOwned ? ` (โยงกับ${satOwned})` : ''}`
        : `Structural pressure tests ${satArena}${satOwned ? ` (linked to ${satOwned})` : ''}.`
    );
    proofBits.push(
      isTh
        ? `เสาร์ (๗) ทับ${HOUSES_SIAMESE_TH[sat.natalHouse]}${sat.ownsNatalHouses.length ? ` [เจ้าเรือน${sat.ownsNatalHouses.map((h) => HOUSES_SIAMESE_TH[h]).join('/')}]` : ''}`
        : `Saturn (๗) H${sat.natalHouse}${sat.ownsNatalHouses.length ? ` [owns H${sat.ownsNatalHouses.join(',H')}]` : ''}`
    );
  } else if (sat.natalHouse && sat.hitsWaiJornHouse) {
    score -= 4;
    const satArena = isTh ? metaMap[sat.natalHouse].shortName : metaMap[sat.natalHouse].shortName.toLowerCase();
    cautions.push(isTh ? `ความล่าช้าในโจทย์ประจำปี (${satArena})` : `patient pacing constraints in ${satArena}`);
    macroNotes.push(
      isTh
        ? `วงจรประจำปีต้องการความต่อเนื่องและวินัยสูงในด้าน${satArena}`
        : `Annual cycle demands disciplined follow-through in ${satArena}.`
    );
    proofBits.push(isTh ? `เสาร์ (๗) ทับเรือนวัยจร (${HOUSES_SIAMESE_TH[sat.natalHouse]})` : `Saturn (๗) H${sat.natalHouse} [Annual Focus]`);
  }

  // 1b. Rahu (๘) & Uranus (๐) Long-Cycle Volatility & Amplification (Acharn Chian Macro 4 Planets)
  const rahu = macro.planets.Rahu;
  const uranus = macro.planets.Uranus;
  const rahuStrongNatal =
    rahu.natalDignities.includes('Kaset') ||
    rahu.natalDignities.includes('MahaUcha') ||
    rahu.natalDignities.includes('Mahachak');

  if (rahu.natalHouse && (goalConfig.houses.includes(rahu.natalHouse) || rahu.hitsWaiJornHouse || rahu.hitsNatalLagna)) {
    const rahuArena = isTh ? metaMap[rahu.natalHouse].shortName : metaMap[rahu.natalHouse].shortName.toLowerCase();
    const rahuOwned = formatOwnedDomainPhrase(rahu.ownsNatalHouses, lang);
    if (goal === 'contract') {
      score -= rahuStrongNatal ? 4 : 8;
      cautions.push(isTh ? `ความกำกวมและเงื่อนไขแฝงในด้าน${rahuArena}` : `hidden fine-print ambiguity in ${rahuArena}`);
      macroNotes.push(
        isTh
          ? `แรงเร่งนอกกรอบในด้าน${rahuArena}${rahuOwned ? ` (โยงกับ${rahuOwned})` : ''} ทำให้เงื่อนไขสัญญาต้องตรวจรอบคอบเป็นพิเศษ`
          : `Unconventional momentum in ${rahuArena}${rahuOwned ? ` (tied to ${rahuOwned})` : ''} amplifies fine-print risk in agreements.`
      );
    } else if (rahuStrongNatal) {
      score += 5;
      pros.push(isTh ? `แรงผลักดันนอกกรอบที่มีกำลังหนุนด้าน${rahuArena}` : `unconventional leverage accelerating ${rahuArena}`);
      macroNotes.push(
        isTh
          ? `จังหวะการเติบโตแบบก้าวกระโดดเปิดช่องในด้าน${rahuArena}${rahuOwned ? ` (ดึงพลังจาก${rahuOwned})` : ''}`
          : `Bold non-linear momentum opens unconventional upside in ${rahuArena}${rahuOwned ? ` (drawing from ${rahuOwned})` : ''}.`
      );
    } else {
      score -= 4;
      cautions.push(isTh ? `แรงเร่งผันผวนในด้าน${rahuArena}` : `untested experimentation pressure in ${rahuArena}`);
      macroNotes.push(
        isTh
          ? `กระแสการทดลองนอกกรอบเร่งจังหวะในด้าน${rahuArena}${rahuOwned ? ` (โยงกับ${rahuOwned})` : ''} — ควรตั้งกรอบความเสี่ยงก่อนลงมือ`
          : `Fast experimentation presses ${rahuArena}${rahuOwned ? ` (linked to ${rahuOwned})` : ''}—cap downside before scaling.`
      );
    }
    proofBits.push(
      isTh
        ? `ราหู (๘) ทับ${HOUSES_SIAMESE_TH[rahu.natalHouse]}${rahu.ownsNatalHouses.length ? ` [เจ้าเรือน${rahu.ownsNatalHouses.map((h) => HOUSES_SIAMESE_TH[h]).join('/')}]` : ''}`
        : `Rahu (๘) H${rahu.natalHouse}${rahu.ownsNatalHouses.length ? ` [owns H${rahu.ownsNatalHouses.join(',H')}]` : ''}`
    );
  }

  if (uranus.natalHouse && (goalConfig.houses.includes(uranus.natalHouse) || uranus.hitsWaiJornHouse || uranus.hitsNatalLagna)) {
    const uArena = isTh ? metaMap[uranus.natalHouse].shortName : metaMap[uranus.natalHouse].shortName.toLowerCase();
    if (goal === 'deep_work') {
      score += 3;
      pros.push(isTh ? `แรงกระตุ้นให้ปรับโครงสร้างใหม่ในด้าน${uArena}` : `breakthrough restructuring signal in ${uArena}`);
    } else {
      score -= 4;
      cautions.push(isTh ? `ความผันผวนเปลี่ยนทิศกะทันหันในด้าน${uArena}` : `sudden pivot volatility around ${uArena}`);
    }
    proofBits.push(isTh ? `มฤตยู (๐) ทับ${HOUSES_SIAMESE_TH[uranus.natalHouse]}` : `Uranus (๐) H${uranus.natalHouse}`);
  }

  // 2. Mid-Term Execution Triggers (Sun, Mars, Mercury, Venus + Natal Ownership + Transit-to-Natal Pairs)
  let midSupportHits = 0;
  let midFrictionHits = 0;

  for (const pId of FAST_TRIGGER_PLANETS) {
    const signIdx = longitudeToSignIndex(lons[pId]);
    const dyn = dyns[pId];
    const natalHouse = ascSign !== null ? computeWholeSignHouse(signIdx, ascSign) : null;
    if (pId === 'Sun') sunHouse = natalHouse;

    const pMeta = PLANETS_META[pId];
    const sMeta = SIGNS_META[signIdx];
    const ownedHouses = housesOwnedByPlanet(chart.houseLords, pId);
    const ownedPhrase = formatOwnedDomainPhrase(ownedHouses, lang);
    const isTargetOwner = ownedHouses.some((h) => goalConfig.houses.includes(h) || h === waiHouse);

    if (dyn.motionState === 'Retrograde' || dyn.motionState === 'Stationary') {
      if (targetRulers.has(pId) || pId === 'Mercury' || isTargetOwner) {
        const natalDig = chart.planets[pId].dignities;
        const hasStrongNatalDriver =
          natalDig.includes('Kaset') ||
          natalDig.includes('MahaUcha') ||
          natalDig.includes('Rachachok') ||
          natalDig.includes('Mahachak');
        hasRetroOrStat = true;
        if (pId === 'Mercury' && goal === 'deep_work') {
          score += hasStrongNatalDriver ? 2 : -2;
          pros.push(
            isTh
              ? 'จังหวะเหมาะแก่การทบทวนโครงสร้างและตรวจทานเอกสารลึก'
              : 'favorable rhythm for deep technical audits and structural revision'
          );
        } else {
          score -= hasStrongNatalDriver ? 6 : 10;
          cautions.push(
            isTh
              ? pId === 'Mercury'
                ? 'ความคลาดเคลื่อนในเอกสารหรือเงื่อนไขสัญญา'
                : `ภาวะชะลอตัวเพื่อปรับจูนด้าน${ownedPhrase || 'งานหลัก'}`
              : pId === 'Mercury'
              ? 'contract and terms revision risk'
              : `recalibration delays in ${ownedPhrase || 'core execution'}`
          );
        }
        midNotes.push(
          isTh
            ? pId === 'Mercury'
              ? 'การสื่อสารและเงื่อนไขสัญญาจำเป็นต้องตรวจทานรอบสองให้ชัดเจน'
              : `ตัวขับเคลื่อนด้าน${ownedPhrase || 'งานหลัก'}ชะลอจังหวะเพื่อให้ทบทวนก่อนขยับต่อ`
            : pId === 'Mercury'
            ? 'Communication and written terms require an explicit second pass.'
            : `Your driver for ${ownedPhrase || 'core execution'} slows down for review.`
        );
        proofBits.push(
          isTh
            ? `${PLANETS_SIAMESE_TH[pId]} (${pMeta.thaiNumeral}) ${MOTION_TH[dyn.motionState]} ราศี${SIGNS_SIAMESE_TH[signIdx]}`
            : `${pMeta.en} (${pMeta.thaiNumeral}) ${dyn.motionState} in ${sMeta.short}`
        );
      }
    }

    if (natalHouse !== null) {
      const hitsGoal = goalConfig.houses.includes(natalHouse);
      const hitsWai = waiHouse === natalHouse;
      const arenaName = isTh ? metaMap[natalHouse].shortName : metaMap[natalHouse].shortName.toLowerCase();
      if (hitsGoal || hitsWai || (isTargetOwner && pId !== 'Sun')) {
        if (pId === 'Venus' || pId === 'Sun') {
          score += hitsWai ? 8 : 5;
          pros.push(
            isTh
              ? `จังหวะคืบหน้าดีในด้าน${arenaName}${ownedPhrase ? ` (แรงส่งจาก${ownedPhrase})` : ''}`
              : `momentum builds in ${arenaName}${ownedPhrase ? ` via ${ownedPhrase}` : ''}`
          );
          midNotes.push(
            isTh
              ? `แรงส่งเชิงบวกเชื่อม${ownedPhrase || 'ความตั้งใจหลัก'}เข้าสู่ด้าน${arenaName}`
              : `Supportive forward momentum bridges ${ownedPhrase || 'initiative'} into ${arenaName}.`
          );
        } else if (pId === 'Mars') {
          if (goal === 'contract') {
            score -= 7;
            cautions.push(
              isTh ? `บรรยากาศโต้เถียงที่ตึงเครียดเรื่อง${arenaName}` : `sharp negotiation tension in ${arenaName}`
            );
            midNotes.push(
              isTh
                ? `บรรยากาศต่อรองในด้าน${arenaName}อาจตึงเครียด — ควรยึดข้อเท็จจริงและลายลักษณ์อักษร`
                : `Negotiation tempo runs sharp in ${arenaName}—keep clauses calm and written.`
            );
          } else {
            score += 5;
            pros.push(isTh ? `ความคล่องตัวและตัดสินใจไวในด้าน${arenaName}` : `decisive action speed in ${arenaName}`);
            midNotes.push(
              isTh
                ? `พลังลงมือทำเดินเครื่องเร็ว ช่วยเปิดทางความคืบหน้าในด้าน${arenaName}`
                : `High action velocity unlocks fast progress in ${arenaName}.`
            );
          }
        } else if (pId === 'Mercury' && dyn.motionState !== 'Retrograde') {
          score += 5;
          pros.push(isTh ? `การคิดวิเคราะห์และสื่อสารเรื่อง${arenaName}เฉียบคม` : `analytical clarity in ${arenaName}`);
          midNotes.push(
            isTh
              ? `ความคิดเป็นระบบช่วยให้จัดขอบเขตและคุยงานด้าน${arenaName}ได้ชัดเจน`
              : `Analytical clarity supports scoping and crisp communication around ${arenaName}.`
          );
        }
        proofBits.push(
          isTh
            ? `${PLANETS_SIAMESE_TH[pId]} (${pMeta.thaiNumeral}) ทับ${HOUSES_SIAMESE_TH[natalHouse]}`
            : `${pMeta.en} (${pMeta.thaiNumeral}) H${natalHouse}${ownedHouses.length ? ` [owns H${ownedHouses.join(',H')}]` : ''}`
        );
      }
    }

    // Transit-to-Natal Planetary Pairs
    for (const anchor of keyNatalAnchors) {
      const rel = evaluatePairRelation(signIdx, anchor.signIndex);
      if (!rel) continue;
      const cats = lookupInherentPairCategories(pId, anchor.planetId);
      if (cats.length === 0) continue;

      const isSupportive = cats.includes('Ally') || cats.includes('Elemental') || cats.includes('Power');
      if (isSupportive && midSupportHits < 2) {
        midSupportHits++;
        score += rel.strength === 'Primary' ? 4 : 2;
        if (rel.strength === 'Primary') {
          pros.push(
            isTh ? `แรงหนุนความร่วมมือส่งเสริมเรื่อง${anchor.label}` : `high-trust alignment reinforcing ${anchor.label}`
          );
          midNotes.push(
            isTh
              ? `มีจังหวะสอดคล้องระดับสูงช่วยหนุนการตัดสินใจที่เกี่ยวกับ${anchor.label}`
              : `Direct ally resonance backs decisions tied to ${anchor.label}.`
          );
        }
        proofBits.push(
          isTh
            ? `${pMeta.thaiNumeral}×${PLANETS_META[anchor.planetId].thaiNumeral} ${PAIR_TYPE_TH[cats[0]]} (${HOUSES_SIAMESE_TH[anchor.houseNum]})`
            : `${pMeta.thaiNumeral}×${PLANETS_META[anchor.planetId].thaiNumeral} ${cats[0]} (${rel.relation} H${anchor.houseNum})`
        );
      } else if (cats.includes('Friction') && midFrictionHits < 2) {
        midFrictionHits++;
        score -= rel.strength === 'Primary' ? 5 : 3;
        if (rel.strength === 'Primary') {
          cautions.push(
            isTh ? `ความติดขัดในการประสานงานเรื่อง${anchor.label}` : `coordination friction tied to ${anchor.label}`
          );
          midNotes.push(
            isTh
              ? `จังหวะประสานงานเรื่อง${anchor.label}อาจไม่ลงรอยนัก — ควรเช็กความเข้าใจตรงกันซ้ำสองรอบ`
              : `Pacing friction touches ${anchor.label}—verify expectations twice.`
          );
        }
        proofBits.push(
          isTh
            ? `${pMeta.thaiNumeral}×${PLANETS_META[anchor.planetId].thaiNumeral} คู่ศัตรู (${HOUSES_SIAMESE_TH[anchor.houseNum]})`
            : `${pMeta.thaiNumeral}×${PLANETS_META[anchor.planetId].thaiNumeral} Friction (${rel.relation} H${anchor.houseNum})`
        );
      }
    }
  }

  // 3. Daily Rhythm (~2.25-Day Moon Transit + Moon-to-Natal Planetary Pairs + Moon Ownership)
  const moonSignIdx = longitudeToSignIndex(lons.Moon);
  const moonMeta = PLANETS_META.Moon;
  const moonSignMeta = SIGNS_META[moonSignIdx];
  moonHouse = ascSign !== null ? computeWholeSignHouse(moonSignIdx, ascSign) : null;
  const moonOwnedHouses = housesOwnedByPlanet(chart.houseLords, 'Moon');
  const moonOwnedPhrase = formatOwnedDomainPhrase(moonOwnedHouses, lang);

  let moonPairTone: 'ally' | 'friction' | 'neutral' = 'neutral';
  let moonAnchorLabel = '';

  for (const anchor of keyNatalAnchors) {
    const rel = evaluatePairRelation(moonSignIdx, anchor.signIndex);
    if (!rel) continue;
    const cats = lookupInherentPairCategories('Moon', anchor.planetId);
    if (cats.length === 0) continue;

    if (cats.includes('Ally') || cats.includes('Elemental') || cats.includes('Power')) {
      score += rel.strength === 'Primary' ? 6 : 3;
      moonPairTone = 'ally';
      moonAnchorLabel = anchor.label;
      pros.push(isTh ? `เคมีการสื่อสารราบรื่นช่วยหนุน${anchor.label}` : `smooth interpersonal rapport supporting ${anchor.label}`);
      proofBits.push(
        isTh
          ? `${moonMeta.thaiNumeral}×${PLANETS_META[anchor.planetId].thaiNumeral} ${PAIR_TYPE_TH[cats[0]]} (${HOUSES_SIAMESE_TH[anchor.houseNum]})`
          : `${moonMeta.thaiNumeral}×${PLANETS_META[anchor.planetId].thaiNumeral} ${cats[0]} (${rel.relation} H${anchor.houseNum})`
      );
      break;
    } else if (cats.includes('Friction')) {
      score -= rel.strength === 'Primary' ? 6 : 3;
      moonPairTone = 'friction';
      moonAnchorLabel = anchor.label;
      cautions.push(
        isTh ? `อารมณ์ตึงเครียดชั่วคราวเกี่ยวกับ${anchor.label}` : `short-term reactive tension in ${anchor.label}`
      );
      proofBits.push(
        isTh
          ? `${moonMeta.thaiNumeral}×${PLANETS_META[anchor.planetId].thaiNumeral} คู่ศัตรู (${HOUSES_SIAMESE_TH[anchor.houseNum]})`
          : `${moonMeta.thaiNumeral}×${PLANETS_META[anchor.planetId].thaiNumeral} Friction (${rel.relation} H${anchor.houseNum})`
      );
      break;
    }
  }

  const moonArenaName =
    moonHouse !== null
      ? isTh
        ? metaMap[moonHouse].shortName
        : metaMap[moonHouse].shortName.toLowerCase()
      : isTh
      ? 'การจัดการประจำวัน'
      : 'daily execution';
  if (moonHouse !== null) {
    const moonHitsGoal = goalConfig.houses.includes(moonHouse);
    const moonHitsWai = waiHouse === moonHouse;
    if (moonHitsGoal || moonHitsWai) {
      score += 4;
      pros.push(isTh ? `จังหวะ 2 วันนี้จุดประกายในด้าน${moonArenaName}` : `2-day daily focus highlights ${moonArenaName}`);
    } else if ([6, 8, 12].includes(moonHouse) && goal !== 'deep_work') {
      score -= 3;
      cautions.push(
        isTh
          ? `ภาวะพลังงานเทไปทางงานเบื้องหลัง (${moonArenaName})`
          : `a quieter behind-the-scenes pull in ${moonArenaName}`
      );
    }
    proofBits.push(
      isTh
        ? `จันทร์ (๒) ทับ${HOUSES_SIAMESE_TH[moonHouse]} ราศี${SIGNS_SIAMESE_TH[moonSignIdx]}`
        : `${moonMeta.en} (${moonMeta.thaiNumeral}) H${moonHouse} ${moonSignMeta.short}${moonOwnedHouses.length ? ` [owns H${moonOwnedHouses.join(',H')}]` : ''}`
    );
  } else {
    proofBits.push(
      isTh
        ? `จันทร์ (๒) ราศี${SIGNS_SIAMESE_TH[moonSignIdx]}`
        : `${moonMeta.en} (${moonMeta.thaiNumeral}) ${moonSignMeta.short}`
    );
  }

  const dailyTempo = isTh
    ? moonPairTone === 'ally'
      ? `โฟกัส 2 วันนี้เทมาที่เรื่อง${moonArenaName}${moonOwnedPhrase ? ` (เชื่อมโยงกับ${moonOwnedPhrase})` : ''} บรรยากาศคุยงานและความร่วมมือเรื่อง${moonAnchorLabel}ค่อนข้างราบรื่น`
      : moonPairTone === 'friction'
      ? `โฟกัส 2 วันนี้อยู่ที่เรื่อง${moonArenaName} แต่มีแรงตึงเบาๆ แถวเรื่อง${moonAnchorLabel} แนะนำให้เตรียมข้อมูลให้แน่นก่อนคุยหรือรีบตัดสินใจ`
      : `โฟกัส 2 วันนี้เดินผ่านเรื่อง${moonArenaName}${moonOwnedPhrase ? ` (โยงกับ${moonOwnedPhrase})` : ''} เหมาะกับการเก็บงานตามแผนนิ่งๆ โดยไม่ต้องฝืนเร่งจังหวะภายนอก`
    : moonPairTone === 'ally'
    ? `Today's 2-day rhythm centers on ${moonArenaName}${moonOwnedPhrase ? ` (connecting ${moonOwnedPhrase})` : ''}, backed by smooth collaborative rapport in ${moonAnchorLabel}.`
    : moonPairTone === 'friction'
    ? `Today's 2-day rhythm centers on ${moonArenaName}; slight pacing friction in ${moonAnchorLabel} favors deliberate preparation over rushed replies.`
    : `Today's 2-day focus sits in ${moonArenaName}${moonOwnedPhrase ? ` (linking ${moonOwnedPhrase})` : ''}, calling for steady cadence without forcing external drama.`;

  dailyNotes.push(dailyTempo);

  score = Math.max(24, Math.min(97, score));
  const signal: TimingSignal =
    score >= 74 ? 'High Leverage' : score >= 56 ? 'Balanced Execution' : 'Caution / Review';

  return {
    score,
    signal,
    pros,
    cautions,
    proofBits,
    hasRetroOrStat,
    sunHouse,
    moonHouse,
    dailyTempo,
    triggerLayers: {
      macro:
        macroNotes[0] ||
        (isTh
          ? 'คลื่นระยะยาวยังคงรักษาสภาวะโครงสร้างพื้นฐานให้อยู่ในระดับปกติ'
          : 'Long-horizon cycle maintains steady baseline structural conditions.'),
      midTerm:
        midNotes[0] ||
        (isTh
          ? 'ตัวขับเคลื่อนระยะกลางทำงานคล่องตัวโดยไม่มีคอขวดสำคัญ'
          : 'Mid-cycle execution drivers run cleanly without major bottlenecks.'),
      dailyRhythm: dailyNotes[0],
    },
  };
}

/**
 * Evaluates a single specific calendar date (UTC date YYYY-MM-DD) for the Specific Date Checker
 * and daily cells of the Monthly Calendar Grid.
 */
export function evaluateSingleDate(
  chart: BirthReadChartJSON,
  targetDate: Date,
  goal: WindowGoal = 'launch',
  prevDayData?: { sunHouse: HouseNumber | null; hasRetroOrStat: boolean },
  lang: UiLang = 'en'
): DailyTimingEvaluation {
  const isTh = lang === 'th';
  const goalConfig = GOAL_ARENAS[goal];
  const goalLabel = isTh ? GOAL_ARENAS_TH[goal].label : goalConfig.label;
  const defaultDo = isTh ? GOAL_ARENAS_TH[goal].defaultDo : goalConfig.defaultDo;
  const defaultCaution = isTh ? GOAL_ARENAS_TH[goal].defaultCaution : goalConfig.defaultCaution;

  const targetRulers = getTargetRulers(chart, goalConfig.houses);
  const utcNoon = new Date(
    Date.UTC(targetDate.getUTCFullYear(), targetDate.getUTCMonth(), targetDate.getUTCDate(), 12, 0, 0)
  );
  const evaluated = scoreTimingInstant(chart, utcNoon, goal, targetRulers, lang);

  const birthDt = new Date(chart.meta.utcTimestamp);
  const isBirthdayReset =
    chart.waiJorn !== null &&
    utcNoon.getUTCMonth() === birthDt.getUTCMonth() &&
    utcNoon.getUTCDate() === birthDt.getUTCDate();

  let inflectionTag: DailyTimingEvaluation['inflectionTag'] = null;
  if (isBirthdayReset) {
    inflectionTag = 'Annual Cycle Reset';
  } else if (prevDayData && prevDayData.hasRetroOrStat !== evaluated.hasRetroOrStat) {
    inflectionTag = 'Pacing Shift';
  } else if (prevDayData && prevDayData.sunHouse && evaluated.sunHouse && prevDayData.sunHouse !== evaluated.sunHouse) {
    inflectionTag = 'Arena Shift';
  }

  const weekdayMonFirst = (utcNoon.getUTCDay() + 6) % 7; // Mon=0 .. Sun=6
  const dateIso = utcNoon.toISOString().slice(0, 10);

  const headline = isTh
    ? inflectionTag === 'Annual Cycle Reset'
      ? 'วันครบรอบเปลี่ยนจังหวะปีใหม่'
      : evaluated.signal === 'High Leverage'
      ? `วันจังหวะเด่น: ${goalLabel}`
      : evaluated.signal === 'Caution / Review'
      ? 'วันทบทวนและตรวจเงื่อนไขให้รัดกุม'
      : 'วันเดินหน้าตามแผนอย่างสมดุล'
    : inflectionTag === 'Annual Cycle Reset'
    ? 'Annual Cycle Transition Day'
    : evaluated.signal === 'High Leverage'
    ? `Optimal ${goalConfig.headlineLabel} Day`
    : evaluated.signal === 'Caution / Review'
    ? 'Verification & Renegotiation Day'
    : 'Quiet Baseline Execution';

  const doMove = isTh
    ? evaluated.signal === 'High Leverage'
      ? `${defaultDo} (${evaluated.pros.slice(0, 2).join(' · ') || 'จังหวะโดยรวมสนับสนุนชัดเจน'})`
      : evaluated.signal === 'Caution / Review'
      ? 'เน้นตรวจทานงานภายใน ปรับแก้เอกสาร และเดินเกมความเสี่ยงต่ำ แทนการผูกมัดข้อตกลงใหญ่ทันที'
      : `เดินหน้าตามแผนสัปดาห์นี้ได้อย่างมั่นคง${evaluated.pros[0] ? ` โดยมีจุดหนุนคือ${evaluated.pros[0]}` : ''}`
    : evaluated.signal === 'High Leverage'
    ? `${defaultDo} (${evaluated.pros.slice(0, 2).join('; ') || 'supportive alignment'}).`
    : evaluated.signal === 'Caution / Review'
    ? 'Focus on internal audits, second drafts, and low-risk prep work rather than final external commitments.'
    : `Execute weekly priorities calmly${evaluated.pros[0] ? `—today favors ${evaluated.pros[0]}` : ''}.`;

  const avoidMove = isTh
    ? evaluated.signal === 'Caution / Review'
      ? `${defaultCaution} จุดที่ควรระวังเป็นพิเศษ: ${evaluated.cautions.slice(0, 2).join(' · ') || 'จังหวะยังต้องปรับจูนก่อนลงมือ'}`
      : evaluated.cautions.length > 0
      ? `วางกติกาป้องกันความพลาดไว้ล่วงหน้า เพราะมีแนวโน้มเกิด${evaluated.cautions[0]}`
      : 'เลี่ยงการเสียเวลากับงานด่วนที่ไม่สร้างคุณค่าหลักตามแผนสัปดาห์'
    : evaluated.signal === 'Caution / Review'
    ? `${defaultCaution} Active flags: ${evaluated.cautions.slice(0, 2).join('; ') || 'recalibration active'}.`
    : evaluated.cautions.length > 0
    ? `Keep guardrails tight: watch for ${evaluated.cautions[0]}.`
    : 'Avoid drifting into reactive busywork outside your core weekly plan.';

  return {
    dateIso,
    dayOfMonth: utcNoon.getUTCDate(),
    weekdayMonFirst,
    signal: evaluated.signal,
    score: evaluated.score,
    headline,
    dailyTempo: evaluated.dailyTempo,
    doMove,
    avoidMove,
    inflectionTag,
    triggerLayers: evaluated.triggerLayers,
    traceProof:
      evaluated.proofBits.slice(0, 12).join(' · ') ||
      (isTh ? 'โครงสร้างพิกัดพื้นฐาน' : 'Baseline transit geometry'),
  };
}

/**
 * Generates a full Mon–Sun Calendar Grid for any month/year (Pure Acharn Chian + astronomy-engine).
 */
export function buildMonthlyCalendar(
  chart: BirthReadChartJSON,
  year: number,
  monthIndex0: number,
  goal: WindowGoal = 'launch',
  lang: UiLang = 'en'
): MonthlyCalendarView {
  const isTh = lang === 'th';
  const daysInMonth = new Date(Date.UTC(year, monthIndex0 + 1, 0)).getUTCDate();
  const targetRulers = getTargetRulers(chart, GOAL_ARENAS[goal].houses);

  // Baseline prev day (last day of previous month) for detecting day-1 inflection shifts
  const prevMonthLast = new Date(Date.UTC(year, monthIndex0, 0, 12, 0, 0));
  let prevInstant = scoreTimingInstant(chart, prevMonthLast, goal, targetRulers, lang);

  const days: DailyTimingEvaluation[] = [];
  let highLeverageCount = 0;
  let cautionCount = 0;

  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(Date.UTC(year, monthIndex0, d, 12, 0, 0));
    const currentInstant = scoreTimingInstant(chart, dt, goal, targetRulers, lang);
    const ev = evaluateSingleDate(
      chart,
      dt,
      goal,
      {
        sunHouse: prevInstant.sunHouse,
        hasRetroOrStat: prevInstant.hasRetroOrStat,
      },
      lang
    );
    if (ev.signal === 'High Leverage') highLeverageCount++;
    if (ev.signal === 'Caution / Review') cautionCount++;
    days.push(ev);
    prevInstant = currentInstant;
  }

  const leadingEmptyDays = days[0]?.weekdayMonFirst ?? 0;
  const monthLabel = isTh
    ? `${MONTH_NAMES_TH[monthIndex0]} ${year}`
    : `${MONTH_NAMES[monthIndex0]} ${year}`;
  const summaryNote = isTh
    ? highLeverageCount > cautionCount
      ? `เดือนนี้มีวันส่งพลังสูง ${highLeverageCount} วัน มากกว่าวันควรระวัง (${cautionCount} วัน) — เอื้อต่อการเดินหน้าเรื่อง${GOAL_ARENAS_TH[goal].label}`
      : cautionCount > 0
      ? `เดือนนี้มีวันที่ควรตรวจสอบรอบคอบ ${cautionCount} วัน ควบคู่วันส่งพลังสูง ${highLeverageCount} วัน — ควรเตรียมร่างให้พร้อมก่อนวันปิดดีล`
      : `เดือนจังหวะสมดุล (วันเด่น ${highLeverageCount} วัน, ไม่มีจุดเฝ้าระวังรุนแรง) — เหมาะกับการทำงานตามระบบรายสัปดาห์`
    : highLeverageCount > cautionCount
    ? `${highLeverageCount} High-Leverage days outnumber ${cautionCount} Caution day(s)—favorable balance for advancing ${GOAL_ARENAS[goal].label.toLowerCase()}.`
    : cautionCount > 0
    ? `${cautionCount} Verification/Caution day(s) appear this month alongside ${highLeverageCount} High-Leverage day(s)—sequence drafts before lock-ins.`
    : `Balanced baseline month (${highLeverageCount} peak days, 0 acute caution spikes)—ideal for steady weekly habits.`;

  return {
    year,
    monthIndex0,
    monthLabel,
    leadingEmptyDays,
    days,
    highLeverageCount,
    cautionCount,
    summaryNote,
  };
}

/**
 * Generates the 12-Month Annual Season Overview for a given year (aligned with the $49/yr Annual Pass).
 */
export function buildYearlySeasons(
  chart: BirthReadChartJSON,
  year: number,
  goal: WindowGoal = 'launch',
  lang: UiLang = 'en'
): MonthlySeasonSummary[] {
  const isTh = lang === 'th';
  const targetRulers = getTargetRulers(chart, GOAL_ARENAS[goal].houses);
  const birthDt = new Date(chart.meta.utcTimestamp);
  const summaries: MonthlySeasonSummary[] = [];

  for (let m = 0; m < 12; m++) {
    const sampleDays = [3, 12, 22].map((d) => new Date(Date.UTC(year, m, d, 12, 0, 0)));
    const scores = sampleDays.map((dt) => scoreTimingInstant(chart, dt, goal, targetRulers, lang));
    const avgScore = Math.round(scores.reduce((s, x) => s + x.score, 0) / scores.length);
    const hasRetro = scores.some((s) => s.hasRetroOrStat);
    const hasCycleReset = chart.waiJorn !== null && m === birthDt.getUTCMonth();

    const seasonLabel: TimingSignal =
      avgScore >= 72 ? 'High Leverage' : avgScore >= 58 ? 'Balanced Execution' : 'Caution / Review';

    const highlightNote = isTh
      ? hasCycleReset
        ? 'เปลี่ยนจังหวะปี'
        : hasRetro
        ? 'ช่วงทบทวนปรับแผน'
        : seasonLabel === 'High Leverage'
        ? 'จังหวะเปิดกว้าง'
        : 'เดินหน้าปกติ'
      : hasCycleReset
      ? 'Birthday Cycle Reset'
      : hasRetro
      ? 'Review & Recalibration'
      : seasonLabel === 'High Leverage'
      ? 'Strong Tailwind'
      : 'Steady Baseline';

    summaries.push({
      year,
      monthIndex0: m,
      monthShort: isTh ? MONTH_SHORT_TH[m] : MONTH_SHORT[m],
      seasonLabel,
      avgScore,
      highlightNote,
      hasCycleReset,
      traceNote: scores[1].proofBits.slice(0, 4).join(' · ') || 'Baseline sky geometry',
    });
  }

  return summaries;
}

/**
 * Pure Acharn Chian 90-Day 5-Day Bucket Simulator (used cleanly in simulator summary/tests).
 */
export function simulateForwardWindows(
  chart: BirthReadChartJSON,
  startDate: Date = new Date(),
  daysTotal = 90,
  stepDays = 5,
  goal: WindowGoal = 'launch'
): ForwardTimingWindow[] {
  const windows: ForwardTimingWindow[] = [];
  const goalConfig = GOAL_ARENAS[goal];
  const targetRulers = getTargetRulers(chart, goalConfig.houses);

  for (let offset = 0; offset < daysTotal; offset += stepDays) {
    const windowStart = addDaysUtc(startDate, offset);
    const windowMid = addDaysUtc(windowStart, Math.floor(stepDays / 2));
    const evaluated = scoreTimingInstant(chart, windowMid, goal, targetRulers);

    const startIso = windowStart.toISOString().slice(0, 10);
    const endIso = addDaysUtc(windowStart, stepDays - 1).toISOString().slice(0, 10);

    const headline =
      evaluated.signal === 'High Leverage'
        ? `Optimal ${goalConfig.label} Window`
        : evaluated.signal === 'Balanced Execution'
        ? 'Steady Baseline Execution'
        : 'Verification & Renegotiation Window';

    const guidance =
      evaluated.signal === 'High Leverage'
        ? `Prioritize decisive external action: ${evaluated.pros.slice(0, 2).join('; ') || 'core leverage arenas align'}.`
        : evaluated.signal === 'Caution / Review'
        ? `Slow down irreversible commitments: ${evaluated.cautions.slice(0, 2).join('; ') || 'friction triggers require written verification'}.`
        : `Normal operational cadence (${evaluated.pros[0] || 'no acute friction spikes'}). Stick to standard Chapter 05 rules.`;

    windows.push({
      startDateIso: startIso,
      endDateIso: endIso,
      dateRangeLabel: `${startIso} → ${endIso}`,
      signal: evaluated.signal,
      score: evaluated.score,
      headline,
      guidance,
      traceProof: evaluated.proofBits.slice(0, 5).join(' · ') || 'Baseline macro transit geometry',
    });
  }

  return windows;
}

/**
 * Merges consecutive daily evaluations of the same non-baseline signal (or inflection days)
 * into clean, uncluttered Google/Apple Calendar events so user calendars are never spammed.
 */
export function buildSmartIcsCalendarFromDays(
  days: DailyTimingEvaluation[],
  goal: WindowGoal,
  ownerName = 'BirthRead Owner',
  highSignalOnly = true
): string {
  const goalTitle = GOAL_ARENAS[goal].label;
  const filtered = highSignalOnly
    ? days.filter((d) => d.signal !== 'Balanced Execution' || d.inflectionTag === 'Annual Cycle Reset')
    : days;

  // Group contiguous dates sharing the same signal & inflectionTag priority
  interface MergedEvent {
    startIso: string;
    endIso: string;
    signal: TimingSignal;
    topScore: number;
    headline: string;
    guidance: string;
    traceProof: string;
  }

  const events: MergedEvent[] = [];
  for (const d of filtered) {
    const prev = events[events.length - 1];
    const isContiguous =
      prev &&
      prev.signal === d.signal &&
      d.inflectionTag !== 'Annual Cycle Reset' &&
      Math.round((Date.parse(`${d.dateIso}T00:00:00Z`) - Date.parse(`${prev.endIso}T00:00:00Z`)) / 86400_000) === 1;

    if (isContiguous) {
      prev.endIso = d.dateIso;
      prev.topScore = Math.max(prev.topScore, d.score);
    } else {
      events.push({
        startIso: d.dateIso,
        endIso: d.dateIso,
        signal: d.signal,
        topScore: d.score,
        headline: d.headline,
        guidance: `${d.doMove} Watch: ${d.avoidMove}`,
        traceProof: d.traceProof,
      });
    }
  }

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//BirthRead//Decision Timing Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];

  events.forEach((ev, idx) => {
    const dtStart = ev.startIso.replace(/-/g, '');
    const dtEndDate = new Date(`${ev.endIso}T00:00:00Z`);
    dtEndDate.setUTCDate(dtEndDate.getUTCDate() + 1);
    const dtEnd = dtEndDate.toISOString().slice(0, 10).replace(/-/g, '');
    const summary = `[BirthRead · ${ev.signal}] ${ev.headline} (${ev.topScore}/100)`;
    const desc = `${ownerName} — ${goalTitle}. ${ev.guidance} | Trace: ${ev.traceProof}`
      .replace(/[\r\n]+/g, ' ')
      .replace(/,/g, '\\,');

    lines.push(
      'BEGIN:VEVENT',
      `UID:birthread-${dtStart}-${idx}@birthread.com`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
      `DTSTART;VALUE=DATE:${dtStart}`,
      `DTEND;VALUE=DATE:${dtEnd}`,
      `SUMMARY:${summary.replace(/,/g, '\\,')}`,
      `DESCRIPTION:${desc}`,
      'END:VEVENT'
    );
  });

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

/**
 * Backward-compatible 5-day bucket ICS serializer (filters out baseline days by default when highSignalOnly = true).
 */
export function buildIcsCalendar(
  windows: ForwardTimingWindow[],
  goal: WindowGoal,
  ownerName = 'BirthRead Owner',
  highSignalOnly = true
): string {
  const goalTitle = GOAL_ARENAS[goal].label;
  const list = highSignalOnly
    ? windows.filter((w) => w.signal !== 'Balanced Execution')
    : windows;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//BirthRead//Decision Timing Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];

  list.forEach((w, idx) => {
    const dtStart = w.startDateIso.replace(/-/g, '');
    const dtEndDate = new Date(`${w.endDateIso}T00:00:00Z`);
    dtEndDate.setUTCDate(dtEndDate.getUTCDate() + 1);
    const dtEnd = dtEndDate.toISOString().slice(0, 10).replace(/-/g, '');
    const summary = `[BirthRead · ${w.signal}] ${w.headline} (${w.score}/100)`;
    const desc = `${ownerName} — ${goalTitle}. Guidance: ${w.guidance} | Trace: ${w.traceProof}`
      .replace(/[\r\n]+/g, ' ')
      .replace(/,/g, '\\,');

    lines.push(
      'BEGIN:VEVENT',
      `UID:birthread-${dtStart}-${idx}@birthread.com`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
      `DTSTART;VALUE=DATE:${dtStart}`,
      `DTEND;VALUE=DATE:${dtEnd}`,
      `SUMMARY:${summary.replace(/,/g, '\\,')}`,
      `DESCRIPTION:${desc}`,
      'END:VEVENT'
    );
  });

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}
