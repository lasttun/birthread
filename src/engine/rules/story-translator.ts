import type {
  BirthReadChartJSON,
  HouseNumber,
  MethodologyMode,
  TaksaPlanetId,
} from '../../types/chart';
import { PLANETS_META, SIGNS_META } from '../../lib/glyphs';
import {
  DIGNITIES_TH,
  HOUSES_SIAMESE_TH,
  MOTION_TH,
  PLANETS_SIAMESE_TH,
  SIGNS_SIAMESE_TH,
  type UiLang,
} from '../../lib/i18n';
import { getHouseVectorRule } from './house-vectors';
import { getHouseVectorRuleTh } from './house-vectors-th';
import {
  PLANET_SYMPTOMS,
  PLANET_SYMPTOMS_TH,
  SIGN_MODALITY,
  SIGN_MODALITY_TH,
  summarizeBehavioralAspects,
  summarizeBehavioralCluster,
  summarizeBehavioralLagnaAspects,
  summarizeConjunctionCluster,
  summarizeLagnaAspects,
  summarizeLordAspects,
  summarizeSolarBaselineDrivers,
} from './planet-symptoms';

export interface ArenaDerivation {
  ruleId: string;
  chainTrace: string;
  causalSteps: string[];
  technicalBasis: string;
}

export interface HouseStoryCard {
  house: HouseNumber;
  shortName: string;
  title: string;
  tagline: string;
  energyTone: 'flow' | 'balanced' | 'growth';
  energyToneLabel: string;
  flowHeadline: string;
  storyParagraph: string;
  nuanceNote: string;
  practicalMove: string;
  technicalFootnote: string;
  derivation: ArenaDerivation;
}

export interface AnnualDerivation {
  cycleRuleId: string | null;
  countingAge: number;
  activeTransitNotes: string[];
}

export interface BirthReadStory {
  birthTimeKnown: boolean;
  heroTitle: string;
  heroSubtitle: string;
  annualFocusTitle: string;
  annualFocusBody: string;
  annualFlowTip: string;
  annualBlindSpotTip: string;
  annualDerivation: AnnualDerivation;
  houses: HouseStoryCard[];
}

interface HousePsychMeta {
  shortName: string;
  title: string;
  tagline: string;
  asOrigin: string;
  asDestination: string;
  isGrowthArena: boolean;
  baseMove: string;
}

export const HOUSE_PSYCH_META: Record<HouseNumber, HousePsychMeta> = {
  1: {
    shortName: 'Identity',
    title: 'Identity & Core Drive',
    tagline: 'How you naturally operate and show up',
    asOrigin: 'your core sense of self and personal energy',
    asDestination: 'personal initiative, independence, and self-directed action',
    isGrowthArena: false,
    baseMove: 'Lead from your own conviction rather than waiting for outside permission.',
  },
  2: {
    shortName: 'Money',
    title: 'Money & Resources',
    tagline: 'How you earn, hold, and value stability',
    asOrigin: 'your financial flow and material security',
    asDestination: 'tangible asset-building, pricing your skills, and steady income streams',
    isGrowthArena: false,
    baseMove: 'Treat cash flow like a repeatable system rather than an emotional reaction.',
  },
  3: {
    shortName: 'Voice',
    title: 'Voice, Skills & Network',
    tagline: 'Communication, peers, and daily momentum',
    asOrigin: 'your communication style, curiosity, and peer circle',
    asDestination: 'writing, teaching, networking, and hands-on skill building',
    isGrowthArena: false,
    baseMove: 'Share your ideas early—conversations and collaborators accelerate your progress.',
  },
  4: {
    shortName: 'Roots',
    title: 'Home, Roots & Peace',
    tagline: 'Emotional foundation, family, and sanctuary',
    asOrigin: 'your inner stability, home life, and long-term roots',
    asDestination: 'creating a grounded base, property, and emotional safety',
    isGrowthArena: false,
    baseMove: 'Protect your physical and mental environment; your clarity depends on a calm base.',
  },
  5: {
    shortName: 'Creation',
    title: 'Creation, Projects & Joy',
    tagline: 'Invention, self-expression, and bold bets',
    asOrigin: 'your creative spark, original projects, and sense of play',
    asDestination: 'inventing new things, mentoring, and taking calculated creative risks',
    isGrowthArena: false,
    baseMove: 'Always keep one original project alive—you thrive when building something of your own.',
  },
  6: {
    shortName: 'Mastery',
    title: 'Mastery & Problem-Solving',
    tagline: 'Turning friction, craft, and challenges into skill',
    asOrigin: 'your resilience, daily habits, and problem-solving edge',
    asDestination: 'solving hard problems, refining workflows, and winning through persistence',
    isGrowthArena: true,
    baseMove: 'Lean into complex problems others avoid—your biggest breakthroughs come through iteration.',
  },
  7: {
    shortName: 'Partnerships',
    title: 'Partnerships & Relationships',
    tagline: 'One-on-one bonds, clients, and key alliances',
    asOrigin: 'your close relationships, partnerships, and collaborations',
    asDestination: 'trusted allies, romantic partners, and mutually beneficial agreements',
    isGrowthArena: false,
    baseMove: 'Define expectations clearly upfront—the right partner multiplies your leverage.',
  },
  8: {
    shortName: 'Reinvention',
    title: 'Reinvention & Deep Strategy',
    tagline: 'Transformation, shared resources, and hidden insight',
    asOrigin: 'your capacity for deep change, research, and strategic pivots',
    asDestination: 'deep investigation, behind-the-scenes strategy, and reinvention across chapters',
    isGrowthArena: true,
    baseMove: 'Embrace periodic pivots instead of clinging to outdated versions of your work or life.',
  },
  9: {
    shortName: 'Purpose',
    title: 'Purpose, Growth & Horizons',
    tagline: 'Big-picture vision, learning, and advancement',
    asOrigin: 'your guiding philosophy, higher learning, and upward trajectory',
    asDestination: 'expanding your worldview, mentorship, publishing, and long-range vision',
    isGrowthArena: false,
    baseMove: 'Zoom out quarterly to align your daily tasks with a bigger intellectual or global mission.',
  },
  10: {
    shortName: 'Career',
    title: 'Career & Public Impact',
    tagline: 'Your craft, reputation, and visible contribution',
    asOrigin: 'your career path, leadership style, and public reputation',
    asDestination: 'visible leadership, building authority, and shipping work that stands on its own',
    isGrowthArena: false,
    baseMove: 'Focus on high-visibility outcomes where your craftsmanship speaks for itself.',
  },
  11: {
    shortName: 'Leverage',
    title: 'Gains, Leverage & Community',
    tagline: 'Compounding rewards, audiences, and ambitions',
    asOrigin: 'your long-term rewards, network leverage, and upside potential',
    asDestination: 'scalable communities, compounding gains, and aligning with forward-thinking groups',
    isGrowthArena: false,
    baseMove: 'Build systems that scale beyond your own hours—your upside comes from leverage.',
  },
  12: {
    shortName: 'Solitude',
    title: 'Solitude, Behind-the-Scenes & Global',
    tagline: 'Quiet power, recharge, and cross-border reach',
    asOrigin: 'your inner world, rest cycles, and behind-the-scenes intuition',
    asDestination: 'deep solo focus, international or remote reach, and quiet strategic preparation',
    isGrowthArena: true,
    baseMove: 'Schedule intentional offline recharge and consider global or remote-first opportunities.',
  },
};

const PLANET_ENERGY_STYLE: Record<TaksaPlanetId, string> = {
  Sun: 'clarity, leadership, and self-respect',
  Moon: 'empathy, intuition, and emotional attunement',
  Mars: 'decisive action, courage, and direct momentum',
  Mercury: 'analytical thinking, adaptability, and communication',
  Jupiter: 'wisdom, strategic optimism, and ethical growth',
  Venus: 'taste, diplomacy, harmony, and attraction',
  Saturn: 'discipline, patience, and long-term structural mastery',
  Rahu: 'unconventional ambition, bold experimentation, and breaking molds',
};

const PLANET_ENERGY_STYLE_TH: Record<TaksaPlanetId, string> = {
  Sun: 'ความชัดเจน ภาวะผู้นำ และความเชื่อมั่นในตัวเอง',
  Moon: 'ความละเอียดอ่อน การเข้าถึงผู้คน และสัญชาตญาณ',
  Mars: 'ความกล้าลงมือทำและความเร็วในการแก้เกม',
  Mercury: 'การคิดวิเคราะห์ การสื่อสาร และการเจรจา',
  Jupiter: 'วิจารณญาณ จริยธรรม และการเติบโตระยะยาว',
  Venus: 'รสนิยม ศิลปะการทูต และความกลมเกลียว',
  Saturn: 'วินัย ความอดทน และการสร้างโครงสร้างระยะยาว',
  Rahu: 'วิสัยทัศน์นอกกรอบและการบุกเบิกโอกาสใหม่',
};

export const HOUSE_PSYCH_META_TH: Record<HouseNumber, HousePsychMeta> = {
  1: {
    shortName: 'ตัวตน',
    title: 'ตัวตนและแรงขับหลัก',
    tagline: 'วิธีคิดและการขับเคลื่อนชีวิตโดยธรรมชาติ',
    asOrigin: 'พลังตัวตนและแรงขับเคลื่อนหลักของคุณ',
    asDestination: 'การริเริ่มด้วยตัวเอง ความเป็นอิสระ และการลงมือทำ',
    isGrowthArena: false,
    baseMove: 'ตัดสินใจจากหลักการของตัวเอง ดีกว่าคอยขออนุญาตจากภายนอก',
  },
  2: {
    shortName: 'การเงิน',
    title: 'การเงินและทรัพยากร',
    tagline: 'วิธีสร้าง รักษา และต่อยอดความมั่นคงทางการเงิน',
    asOrigin: 'กระแสเงินสดและฐานทรัพยากรของคุณ',
    asDestination: 'การสะสมสินทรัพย์ การตั้งราคาคุณค่า และรายได้ที่ทำซ้ำได้',
    isGrowthArena: false,
    baseMove: 'มองการเงินเป็นระบบที่ทำซ้ำได้ แทนการตัดสินใจตามอารมณ์',
  },
  3: {
    shortName: 'การสื่อสาร',
    title: 'การสื่อสาร ทักษะ และเครือข่าย',
    tagline: 'คำพูด เพื่อนร่วมวงการ และแรงส่งประจำวัน',
    asOrigin: 'วิธีสื่อสาร ความอยากรู้ และกลุ่มเพื่อนร่วมทางของคุณ',
    asDestination: 'งานเขียน การสอน การเจรจา และการต่อยอดทักษะหน้างาน',
    isGrowthArena: false,
    baseMove: 'นำเสนอไอเดียให้ไว เพราะบทสนทนาและการเชื่อมคนเร่งความก้าวหน้าให้คุณ',
  },
  4: {
    shortName: 'รากฐาน',
    title: 'บ้าน รากฐาน และความสงบใจ',
    tagline: 'ความมั่นคงทางใจ ครอบครัว และพื้นที่ปลอดภัย',
    asOrigin: 'ความนิ่งภายใน ชีวิตครอบครัว และฐานชีวิตระยะยาวของคุณ',
    asDestination: 'การสร้างฐานที่อยู่อาศัย สินทรัพย์มั่นคง และความอุ่นใจ',
    isGrowthArena: false,
    baseMove: 'ดูแลสภาพแวดล้อมที่บ้านให้สงบและเป็นระเบียบ ความชัดเจนของงานเกิดจากตรงนี้',
  },
  5: {
    shortName: 'สร้างสรรค์',
    title: 'ความคิดสร้างสรรค์และโปรเจกต์ใหม่',
    tagline: 'การริเริ่ม การแสดงออก และการทดลองที่วัดผลได้',
    asOrigin: 'ประกายความคิด โปรเจกต์ตั้งต้น และความสนุกในการสร้าง',
    asDestination: 'การปั้นสิ่งใหม่ การถ่ายทอดมุมมอง และก้าวแรกของโปรเจกต์อิสระ',
    isGrowthArena: false,
    baseMove: 'มีโปรเจกต์ที่คิดเองทำเองอย่างน้อยหนึ่งอย่างเสมอ คุณโตไวที่สุดเมื่อได้สร้างของตัวเอง',
  },
  6: {
    shortName: 'เชี่ยวชาญ',
    title: 'การแก้ปัญหาและความเชี่ยวชาญ',
    tagline: 'เปลี่ยนแรงเสียดทานและโจทย์ยากให้เป็นฝีมือระดับสูง',
    asOrigin: 'ความอึด วินัยประจำวัน และความคมในการแก้โจทย์',
    asDestination: 'การจัดการงานยาก การขันน็อตระบบ และการชนะด้วยความสม่ำเสมอ',
    isGrowthArena: true,
    baseMove: 'กล้ารับโจทย์ซับซ้อนที่คนอื่นเลี่ยง จุดเปลี่ยนสำคัญของคุณเกิดจากการแก้เกมจริง',
  },
  7: {
    shortName: 'คู่ค้า',
    title: 'พันธมิตร คู่ค้า และความสัมพันธ์',
    tagline: 'การจับมือร่วมงาน ลูกค้าคนสำคัญ และข้อตกลงระยะยาว',
    asOrigin: 'ความสัมพันธ์ใกล้ชิด หุ้นส่วน และพันธมิตรหลักของคุณ',
    asDestination: 'คู่คิดที่ไว้ใจได้ คู่ครอง และข้อตกลงที่เติบโตคู่กัน',
    isGrowthArena: false,
    baseMove: 'วางกติกาและขอบเขตให้ชัดตั้งแต่วันแรก คู่ที่ใช่จะช่วยคูณพลังคุณได้หลายเท่า',
  },
  8: {
    shortName: 'กลยุทธ์ลึก',
    title: 'การปรับตัวและกลยุทธ์เชิงลึก',
    tagline: 'จุดเปลี่ยนผ่าน ทรัพยากรร่วม และการมองทะลุแก่น',
    asOrigin: 'ความสามารถในการปรับโฉม งานวิจัย และการพลิกเกม',
    asDestination: 'การสืบค้นเชิงลึก กลยุทธ์เบื้องหลัง และการยกระดับข้ามช่วงชีวิต',
    isGrowthArena: true,
    baseMove: 'เปิดรับการปรับเปลี่ยนเมื่อถึงรอบ อย่ากอดรูปแบบงานเก่าที่หมดอายุแล้ว',
  },
  9: {
    shortName: 'วิสัยทัศน์',
    title: 'เป้าหมายใหญ่และขอบฟ้าใหม่',
    tagline: 'ภาพกว้าง องค์ความรู้ระยะยาว และการก้าวสู่สนามใหญ่',
    asOrigin: 'หลักคิดนำทาง การเรียนรู้ระดับสูง และวิสัยทัศน์ระยะยาว',
    asDestination: 'การขยายมุมมอง ที่ปรึกษา งานเผยแพร่ และมาตรฐานระดับสากล',
    isGrowthArena: false,
    baseMove: 'ถอยมองภาพรวมทุกไตรมาส เพื่อเช็กว่างานรายวันยังเดินตรงกับเป้าหมายใหญ่',
  },
  10: {
    shortName: 'งานหลัก',
    title: 'สายอาชีพและบทบาทสาธารณะ',
    tagline: 'ความเชี่ยวชาญ ชื่อเสียง และผลงานที่จับต้องได้',
    asOrigin: 'เส้นทางอาชีพ สไตล์การนำ และเครดิตในสายงานของคุณ',
    asDestination: 'บทบาทผู้นำ ความน่าเชื่อถือ และผลงานเรือธงที่ยืนด้วยตัวเองได้',
    isGrowthArena: false,
    baseMove: 'ทุ่มน้ำหนักกับงานสำคัญที่สะท้อนฝีมือระดับสูงและสร้างชื่อเสียงระยะยาว',
  },
  11: {
    shortName: 'เครือข่าย',
    title: 'ผลตอบแทน การขยายผล และกลุ่มสนับสนุน',
    tagline: 'กำไรทบต้น เครือข่ายคุณภาพ และเป้าหมายระยะยาว',
    asOrigin: 'ผลตอบแทนสะสม แรงหนุนจากเครือข่าย และเพดานการเติบโต',
    asDestination: 'กลุ่มผู้สนับสนุน ผลตอบแทนแบบสเกลได้ และการรวมพลังกับคนวิสัยทัศน์ไกล',
    isGrowthArena: false,
    baseMove: 'วางระบบงานให้ขยายผลได้เกินชั่วโมงทำงานส่วนตัว จุดเด่นคุณอยู่ที่แรงทวีคูณ',
  },
  12: {
    shortName: 'เบื้องหลัง',
    title: 'พลังเงียบ การฟื้นฟู และตลาดสากล',
    tagline: 'สมาธิเบื้องหลัง พื้นที่ชาร์จพลัง และโอกาสทางไกล',
    asOrigin: 'โลกภายใน จังหวะพักฟื้น และสายตาเชิงกลยุทธ์หลังฉาก',
    asDestination: 'งานโฟกัสเงียบๆ งานข้ามประเทศ และการเตรียมตัวก่อนเปิดตัว',
    isGrowthArena: true,
    baseMove: 'จัดเวลาพักตัดขาดเสียงรบกวนเป็นประจำ และเปิดรับโอกาสงานทางไกลหรือต่างประเทศ',
  },
};

const HOUSE_HERO_DRIVE_TH: Record<HouseNumber, string> = {
  1: 'การพึ่งพาจุดยืนและแรงผลักของตัวเอง',
  2: 'การสร้างคุณค่าและฐานการเงินที่จับต้องได้',
  3: 'การสื่อสารและเครือข่ายความสัมพันธ์',
  4: 'ความมั่นคงจากรากฐานและครอบครัว',
  5: 'ความคิดสร้างสรรค์และการปั้นสิ่งใหม่',
  6: 'การแก้โจทย์ยากและฝีมือภาคสนาม',
  7: 'การจับมือคู่ค้าและความสัมพันธ์ระยะยาว',
  8: 'กลยุทธ์เชิงลึกและการพลิกเกม',
  9: 'วิสัยทัศน์ใหญ่และองค์ความรู้ระยะยาว',
  10: 'ผลงานหลักและบทบาทในวงการ',
  11: 'ผลตอบแทนทวีคูณและแรงหนุนจากเครือข่าย',
  12: 'พลังเบื้องหลังและการทำงานข้ามพรมแดน',
};

export interface StoryTranslatorOptions {
  mode?: MethodologyMode;
  lang?: UiLang;
}

export function translateChartToStory(
  chart: BirthReadChartJSON,
  options: StoryTranslatorOptions = {}
): BirthReadStory {
  const mode: MethodologyMode = options.mode ?? chart.meta.methodology ?? 'pure-chian';
  const lang: UiLang = options.lang ?? 'en';
  const isPureChian = mode === 'pure-chian';

  if (!chart.meta.birthTimeKnown || !chart.ascendant || !chart.houseLords) {
    const sunModality = SIGN_MODALITY[chart.planets.Sun.signIndex];
    const moonModality = SIGN_MODALITY[chart.planets.Moon.signIndex];
    const sunModalityTh = SIGN_MODALITY_TH[chart.planets.Sun.signIndex];
    const moonModalityTh = SIGN_MODALITY_TH[chart.planets.Moon.signIndex];
    const sunSign = SIGNS_META[chart.planets.Sun.signIndex];
    const moonSign = SIGNS_META[chart.planets.Moon.signIndex];
    const solarDrivers = summarizeSolarBaselineDrivers(
      chart.planets,
      chart.planetaryPairs,
      chart.aspects,
      lang
    );
    const jupSign = chart.transits ? SIGNS_META[chart.transits.planets.Jupiter.signIndex] : null;
    const satSign = chart.transits ? SIGNS_META[chart.transits.planets.Saturn.signIndex] : null;

    if (lang === 'th') {
      return {
        birthTimeKnown: false,
        heroTitle: `แกนหลัก${sunModalityTh.label} · สัญชาตญาณ${moonModalityTh.label}`,
        heroSubtitle: `เมื่อยังไม่ทราบเวลาเกิดที่แน่นอน ระบบจะไม่เดาโครงสร้างทั้ง 12 ด้านขึ้นมาเอง แต่ถอดรหัสจากแรงขับพื้นฐานและเคมีภายในที่คำนวณได้จริง 100%: ${solarDrivers.strengthsSummary}`,
        annualFocusTitle: 'โครงสร้างพื้นฐานตามดาราศาสตร์จริง (รอเวลาเกิด)',
        annualFocusBody: `${solarDrivers.adaptationSummary} ${solarDrivers.chemistrySummary}`,
        annualFlowTip:
          'ใช้จุดแข็งตามธรรมชาติของคุณอย่างตั้งใจ และหากเช็กเวลาเกิดจากสูติบัตรได้เมื่อไร สามารถกรอกเพิ่มเพื่อปลดล็อกทั้ง 12 ด้านและรอบ 12 ปีได้ทันที',
        annualBlindSpotTip:
          'ควรหลีกเลี่ยงการจ่ายเงินดูคำทำนายที่ทายเจาะ 12 ด้านโดยเดาจุดตั้งต้นแทนเวลาเกิดจริง — กลับมากรอกเวลาที่ถูกต้องได้ทุกเมื่อ',
        annualDerivation: {
          cycleRuleId: null,
          countingAge: chart.taksa.countingAge,
          activeTransitNotes: [
            `${chart.meta.ayanamsa === 'Suriyayat' ? 'ปฏิทินสุริยยาตร์ไทย' : 'ดาราศาสตร์ลาหิรี'}: อาทิตย์สถิต${SIGNS_SIAMESE_TH[chart.planets.Sun.signIndex]} · จันทร์สถิต${SIGNS_SIAMESE_TH[chart.planets.Moon.signIndex]}`,
            solarDrivers.dignityProvenance,
            solarDrivers.pairProvenance,
            ...(jupSign && satSign
              ? [`ดาวใหญ่จร: พฤหัสบดี (๕) ราศี${SIGNS_SIAMESE_TH[jupSign.index]} · เสาร์ (๗) ราศี${SIGNS_SIAMESE_TH[satSign.index]}`]
              : []),
          ],
        },
        houses: [],
      };
    }

    return {
      birthTimeKnown: false,
      heroTitle: `${sunModality.label} Core · ${moonModality.label} Instinct`,
      heroSubtitle: `Without an exact birth time, the 12 Life Arenas cannot be anchored truthfully—so we do not guess them. Instead, this profile maps your verified planetary strengths and cross-driver chemistry: ${solarDrivers.strengthsSummary}`,
      annualFocusTitle: 'True-Sky Baseline & Macro Timing (Birth Time Pending)',
      annualFocusBody: `${solarDrivers.adaptationSummary} ${solarDrivers.chemistrySummary}`,
      annualFlowTip:
        'Use your strongest natural drivers deliberately and verify your exact birth time (birth certificate or hospital record) to unlock all 12 Life Arenas and your 12-year cycle.',
      annualBlindSpotTip:
        'Avoid paying for full house-by-house readings anywhere that guesses your rising sign without an exact hour—add your verified birth time here anytime.',
      annualDerivation: {
        cycleRuleId: null,
        countingAge: chart.taksa.countingAge,
        activeTransitNotes: [
          `${chart.meta.ayanamsa === 'Suriyayat' ? 'Suriyayat Mean-Motion' : 'True-Sky Lahiri'} Sun: ${sunSign.en} · Moon: ${moonSign.en}`,
          solarDrivers.dignityProvenance,
          solarDrivers.pairProvenance,
          ...(jupSign && satSign ? [`Macro Sky Transits: Jupiter (${jupSign.en}) · Saturn (${satSign.en})`] : []),
        ],
      },
      houses: [],
    };
  }

  const ascSign = SIGNS_META[chart.ascendant.signIndex];
  const ascModality = SIGN_MODALITY[chart.ascendant.signIndex];
  const ascModalityTh = SIGN_MODALITY_TH[chart.ascendant.signIndex];
  const selfVec = chart.houseLords[1];
  const selfDest = HOUSE_PSYCH_META[selfVec.placedInHouse];
  const selfDestTh = HOUSE_PSYCH_META_TH[selfVec.placedInHouse];

  const metaMap = lang === 'th' ? HOUSE_PSYCH_META_TH : HOUSE_PSYCH_META;
  const waiHouse = chart.waiJorn ? metaMap[chart.waiJorn.activeHouse] : null;
  const waiLordVec = chart.waiJorn ? chart.houseLords[chart.waiJorn.activeHouse] : null;
  const waiLordDest = waiLordVec ? metaMap[waiLordVec.placedInHouse] : null;

  const annualFocusTitle =
    lang === 'th'
      ? waiHouse
        ? `รอบโฟกัสปัจจุบัน (ระยะที่ ${String(chart.waiJorn!.activeHouse).padStart(2, '0')} จาก 12): ${waiHouse.title}`
        : 'ทิศทางจังหวะประจำปีของคุณ'
      : waiHouse
      ? `Active Cycle (Phase ${String(chart.waiJorn!.activeHouse).padStart(2, '0')} of 12): ${waiHouse.title}`
      : 'Your Annual Timing Focus';

  let annualFocusBody =
    lang === 'th'
      ? waiHouse
        ? `ในปีที่ ${chart.waiJorn!.countingAge} ของวงจรรอบ 12 ปี จุดโฟกัสหลักหมุนมาที่เรื่อง "${waiHouse.title}" (ด้านที่ ${String(chart.waiJorn!.activeHouse).padStart(2, '0')})`
        : 'จังหวะประจำปีช่วยชี้จุดที่แรงส่งเปิดทางและจุดที่ควรวางกรอบป้องกัน'
      : waiHouse
      ? `In year ${chart.waiJorn!.countingAge} of your repeating 12-year rhythm, primary attention shifts to ${waiHouse.title} (Arena ${String(chart.waiJorn!.activeHouse).padStart(2, '0')}).`
      : 'Your annual rhythm highlights where momentum builds naturally and where structured boundaries keep you steady.';

  if (waiLordVec && waiLordDest) {
    annualFocusBody +=
      lang === 'th'
        ? ` และเนื่องจากตัวขับเคลื่อนหลักของด้านนี้ส่งพลังตรงไปที่ "${waiLordDest.title}" การตัดสินใจสำคัญของปีนี้จึงวนอยู่กับ${waiLordDest.asDestination}`
        : ` Because the driver of this arena channels directly into ${waiLordDest.title} (Arena ${String(waiLordVec.placedInHouse).padStart(2, '0')}), this year's main decisions revolve around ${waiLordDest.asDestination}.`;
  }

  let annualFlowTip: string;
  let annualBlindSpotTip: string;
  const activeTransitNotes: string[] = [];

  if (isPureChian && chart.transits) {
    const jup = chart.transits.planets.Jupiter;
    const sat = chart.transits.planets.Saturn;
    const rahu = chart.transits.planets.Rahu;
    const uranus = chart.transits.planets.Uranus;

    const formatOwnedSecular = (housesList: HouseNumber[]) =>
      housesList
        .map((hn) =>
          lang === 'th'
            ? `${HOUSE_PSYCH_META_TH[hn].shortName} (ด้านที่ ${String(hn).padStart(2, '0')})`
            : `${HOUSE_PSYCH_META[hn].shortName} (Arena ${String(hn).padStart(2, '0')})`
        )
        .join(lang === 'th' ? ' และ ' : ' and ');

    const jupHouseMeta = jup.natalHouse ? metaMap[jup.natalHouse] : null;
    if (jupHouseMeta) {
      const jupOwned =
        jup.ownsNatalHouses.length > 0
          ? lang === 'th'
            ? ` (เชื่อมโยงจาก${formatOwnedSecular(jup.ownsNatalHouses)})`
            : ` governing ${formatOwnedSecular(jup.ownsNatalHouses)}`
          : '';
      const waiBridge = jup.hitsWaiJornHouse
        ? lang === 'th'
          ? ' — ซึ่งบรรจบตรงกับจุดโฟกัสประจำปีพอดี'
          : `—converging directly with your active Year ${chart.waiJorn?.activeHouse} cycle`
        : '';
      annualFlowTip =
        lang === 'th'
          ? `จังหวะขยายตัวระยะยาว${jupOwned} กำลังเปิดพื้นที่ในด้าน "${jupHouseMeta.title}"${waiBridge} เอื้อให้สร้างความก้าวหน้าผ่าน${jupHouseMeta.asDestination}`
          : `Expansion Window: Long-cycle growth forces${jupOwned} are active in ${jupHouseMeta.title} (Arena ${String(jup.natalHouse).padStart(2, '0')})${waiBridge}, creating room for progress through ${jupHouseMeta.asDestination}.`;

      activeTransitNotes.push(
        lang === 'th'
          ? `พฤหัสบดี (๕ · ${MOTION_TH[jup.motionState]}) ทับเรือน${HOUSES_SIAMESE_TH[jup.natalHouse!]} (เจ้าเรือนเดิม: ${jup.ownsNatalHouses.map((x) => HOUSES_SIAMESE_TH[x]).join(', ') || '—'})`
          : `Jupiter (๕ · ${jup.motionState}) in H${jup.natalHouse} (natal lord of ${jup.ownsNatalHouses.map((x) => `H${x}`).join(', ') || '—'})`
      );
    } else {
      annualFlowTip =
        lang === 'th'
          ? 'โฟกัสที่ด้านซึ่งเป็นจุดขับเคลื่อนประจำปี เพื่อสั่งสมผลลัพธ์ระยะยาวอย่างมั่นคง'
          : 'Focus on the arena hosting your active 12-year cycle driver for reliable compounding this year.';
    }

    const pressureParts: string[] = [];
    if (sat.natalHouse) {
      const satTarget = metaMap[sat.natalHouse];
      const satOwned =
        sat.ownsNatalHouses.length > 0
          ? lang === 'th'
            ? ` (โยงกับ${formatOwnedSecular(sat.ownsNatalHouses)})`
            : ` linked to ${formatOwnedSecular(sat.ownsNatalHouses)}`
          : '';
      const lagnaHit = sat.hitsNatalLagna
        ? lang === 'th'
          ? ' และทดสอบวินัยพื้นฐานของคุณโดยตรง'
          : ' and directly testing your baseline style'
        : '';
      pressureParts.push(
        lang === 'th'
          ? `แรงกดดันเชิงโครงสร้างระยะยาว${satOwned} กำลังทดสอบด้าน "${satTarget.title}"${lagnaHit}`
          : `long-term accountability${satOwned} is pressing on ${satTarget.title} (Arena ${String(sat.natalHouse).padStart(2, '0')})${lagnaHit}`
      );
      activeTransitNotes.push(
        lang === 'th'
          ? `เสาร์ (๗ · ${MOTION_TH[sat.motionState]}) ทับเรือน${HOUSES_SIAMESE_TH[sat.natalHouse]} (เจ้าเรือนเดิม: ${sat.ownsNatalHouses.map((x) => HOUSES_SIAMESE_TH[x]).join(', ') || '—'})`
          : `Saturn (๗ · ${sat.motionState}) in H${sat.natalHouse} (natal lord of ${sat.ownsNatalHouses.map((x) => `H${x}`).join(', ') || '—'})`
      );
    }
    if (rahu.natalHouse) {
      const rahuTarget = metaMap[rahu.natalHouse];
      const rahuOwned =
        rahu.ownsNatalHouses.length > 0
          ? lang === 'th'
            ? ` (โยงกับ${formatOwnedSecular(rahu.ownsNatalHouses)})`
            : ` linked to ${formatOwnedSecular(rahu.ownsNatalHouses)}`
          : '';
      pressureParts.push(
        lang === 'th'
          ? `คลื่นการทดลองนอกกรอบ${rahuOwned} เร่งจังหวะในด้าน "${rahuTarget.title}"`
          : `unconventional experimentation${rahuOwned} is accelerating ${rahuTarget.title} (Arena ${String(rahu.natalHouse).padStart(2, '0')})`
      );
      activeTransitNotes.push(
        lang === 'th'
          ? `ราหู (๘) ทับเรือน${HOUSES_SIAMESE_TH[rahu.natalHouse]} (เจ้าเรือนเดิม: ${rahu.ownsNatalHouses.map((x) => HOUSES_SIAMESE_TH[x]).join(', ') || '—'})`
          : `Rahu (๘) in H${rahu.natalHouse} (natal lord of ${rahu.ownsNatalHouses.map((x) => `H${x}`).join(', ') || '—'})`
      );
    }
    if (uranus.natalHouse) {
      const uTarget = metaMap[uranus.natalHouse];
      pressureParts.push(
        lang === 'th'
          ? `จังหวะปรับเปลี่ยนฉับพลันแตะด้าน "${uTarget.title}"`
          : `sudden pivot energy touches ${uTarget.title} (Arena ${String(uranus.natalHouse).padStart(2, '0')})`
      );
      activeTransitNotes.push(
        lang === 'th'
          ? `มฤตยู (๐) ทับเรือน${HOUSES_SIAMESE_TH[uranus.natalHouse]}`
          : `Uranus (๐) in H${uranus.natalHouse}`
      );
    }

    annualBlindSpotTip =
      lang === 'th'
        ? pressureParts.length > 0
          ? `จุดทดสอบและแรงเสียดทาน: ช่วงนี้ ${pressureParts.join('; ')} — ป้องกันความเสี่ยงโดยทำข้อตกลงเป็นลายลักษณ์อักษรและไม่เร่งรีบเกินกำลัง`
          : 'รักษาระบบประจำวันให้สะอาดและเดินเกมอย่างรอบคอบในช่วงเปลี่ยนผ่าน'
        : pressureParts.length > 0
        ? `Trade-Offs & Structural Pressure: Right now, ${pressureParts.join('; ')}. Protect momentum by putting agreements in writing and pacing commitments deliberately.`
        : 'Keep daily systems clean and deliberate during transition phases.';
  } else {
    annualFlowTip =
      lang === 'th'
        ? `ปีนี้แรงหนุนเข้าข้างด้าน${PLANET_ENERGY_STYLE_TH[chart.taksa.yearly.roles.Sri]} เน้นต่อยอดโอกาสที่ตอบโจทย์คุณสมบัตินี้`
        : `This year's tailwind favors ${PLANET_ENERGY_STYLE[chart.taksa.yearly.roles.Sri]}. Lean into opportunities that reward these qualities.`;
    annualBlindSpotTip =
      lang === 'th'
        ? `ระวังแรงเสียดทานเรื่อง${PLANET_ENERGY_STYLE_TH[chart.taksa.yearly.roles.Kalakini]} ใช้ระบบที่ชัดเจนและความใจเย็นประคองจังหวะ`
        : `Watch for friction around ${PLANET_ENERGY_STYLE[chart.taksa.yearly.roles.Kalakini]}. Use clear systems and patience to protect your energy.`;
  }

  const houses: HouseStoryCard[] = [];

  for (let h = 1; h <= 12; h++) {
    const house = h as HouseNumber;
    const originMeta = metaMap[house];
    const vec = chart.houseLords[house];
    const destMeta = metaMap[vec.placedInHouse];
    const vectorRule = getHouseVectorRule(house, vec.placedInHouse);
    const vectorRuleTh = getHouseVectorRuleTh(house, vec.placedInHouse);
    const lordPlacement = chart.planets[vec.lord];
    const lordMeta = PLANETS_META[vec.lord];
    const lordSymptom = PLANET_SYMPTOMS[vec.lord];
    const lordSymptomTh = PLANET_SYMPTOMS_TH[vec.lord];
    const natalRole = chart.taksa.natal.planetToRole[vec.lord];
    const chain = chart.dispositorChains?.[house];
    const occupants = chart.houseOccupants?.[house] ?? [];
    const destOccupants =
      vec.placedInHouse !== house ? chart.houseOccupants?.[vec.placedInHouse] ?? [] : [];

    const hasTopDignity =
      lordPlacement.dignities.includes('Kaset') ||
      lordPlacement.dignities.includes('MahaUcha');
    const hasStrongDignity =
      hasTopDignity ||
      lordPlacement.dignities.includes('Rachachok') ||
      lordPlacement.dignities.includes('Mahachak');
    const hasUnconventionalDignity =
      lordPlacement.dignities.includes('Pra') || lordPlacement.dignities.includes('Nit');
    const isKalakini = !isPureChian && natalRole === 'Kalakini';
    const isSri = !isPureChian && natalRole === 'Sri';
    const matchingExchange = chart.exchanges.find((ex) => ex.houses.includes(house));

    const hasStrongBeneficTenant = occupants.some((id) => {
      const p = chart.planets[id];
      return (
        p.nature === 'Benefic' &&
        (p.dignities.includes('Kaset') || p.dignities.includes('MahaUcha'))
      );
    });

    let energyTone: HouseStoryCard['energyTone'] = 'balanced';
    let energyToneLabel = lang === 'th' ? 'เดินหน้าสมดุล' : 'Steady & Balanced';
    if (
      matchingExchange ||
      hasTopDignity ||
      hasStrongBeneficTenant ||
      (hasStrongDignity && !destMeta.isGrowthArena) ||
      (isSri && !destMeta.isGrowthArena)
    ) {
      energyTone = 'flow';
      energyToneLabel = lang === 'th' ? 'จุดแข็งหลัก' : 'High Leverage';
    } else if (
      destMeta.isGrowthArena ||
      hasUnconventionalDignity ||
      (isKalakini && !hasStrongDignity)
    ) {
      energyTone = 'growth';
      energyToneLabel = lang === 'th' ? 'สนามฝึกฝีมือ / แรงเสียดทาน' : 'Growth & Friction Area';
    }

    const flowHeadline = lang === 'th' ? vectorRuleTh[0] : vectorRule.headline;

    const symptomPhrase =
      lang === 'th'
        ? hasUnconventionalDignity || destMeta.isGrowthArena
          ? lordSymptomTh.frictionSymptom
          : lordSymptomTh.positiveSymptom
        : hasUnconventionalDignity || destMeta.isGrowthArena
        ? lordSymptom.frictionSymptom
        : lordSymptom.positiveSymptom;

    // Layer 1 Story Paragraph: Plain concrete verbs, 1 sentence = 1 fact, zero consultant bloat
    const mod3 = house % 3;
    let storyParagraph =
      lang === 'th'
        ? mod3 === 1
          ? `${vectorRuleTh[1]} โดยลักษณะเด่นที่มักปรากฏชัดคือ${symptomPhrase}`
          : mod3 === 2
          ? `${vectorRuleTh[1]} พลังขับเคลื่อนในมุมนี้มักสะท้อนออกมาผ่าน${symptomPhrase}`
          : `${vectorRuleTh[1]} จุดสังเกตที่เห็นได้ชัดเวลาต้องตัดสินใจจริงคือ${symptomPhrase}`
        : mod3 === 1
        ? `${vectorRule.coreThesis} Usually this shows up as ${symptomPhrase}.`
        : mod3 === 2
        ? `${vectorRule.coreThesis} In actual decisions, that looks like ${symptomPhrase}.`
        : `${vectorRule.coreThesis} Most weeks, you notice this through ${symptomPhrase}.`;

    if (chain && chain.hops.length > 1) {
      const terminalMeta = metaMap[chain.terminalHouse];
      if (chain.terminalType === 'ParivartanaLoop') {
        const loopCount = matchingExchange?.houses.length;
        if (lang === 'th') {
          const loopLabelTh =
            loopCount && loopCount > 2 ? `วงจรหนุนพลัง ${loopCount} ด้าน` : 'วงจรหนุนกันไปมาสองทาง';
          storyParagraph += ` ที่สำคัญ ผลลัพธ์ของเรื่องนี้เชื่อมเข้าสู่${loopLabelTh}ที่มีจุดยึดอยู่ที่ "${terminalMeta.title}" ทำให้ความคืบหน้าในฝั่งหนึ่งช่วยดึงอีกฝั่งขึ้นตาม`;
        } else {
          storyParagraph += ` Progress here lifts ${terminalMeta.title} (Arena ${String(chain.terminalHouse).padStart(2, '0')}), and momentum there feeds straight back into this area.`;
        }
      } else if (chain.terminalType === 'SelfKaset') {
        storyParagraph +=
          lang === 'th'
            ? ` ในระยะยาว เส้นทางนี้ส่งพลังไปตั้งหลักได้อย่างมั่นคงในเรื่อง "${terminalMeta.title}" จึงยืนระยะด้วยตัวเองได้นาน`
            : ` Results hold up over time because they anchor inside ${terminalMeta.title} (Arena ${String(chain.terminalHouse).padStart(2, '0')}).`;
      } else if (chain.terminalHouse !== vec.placedInHouse) {
        storyParagraph +=
          lang === 'th'
            ? ` และเมื่อเวลาผ่านไป ผลลัพธ์ปลายทางมักไปตกผลึกในเรื่อง "${terminalMeta.title}"`
            : ` Over time, what you build here ends up shaping ${terminalMeta.title} (Arena ${String(chain.terminalHouse).padStart(2, '0')}).`;
      }
    }

    // Layer 1 Nuances: Concrete behavioral habits + asymmetric contextual failure modes (separated by \n\n)
    const nuances: string[] = [];

    if (matchingExchange) {
      const cycleLabels = matchingExchange.houses
        .map((x) => metaMap[x].shortName)
        .join(' ↔ ');
      nuances.push(
        lang === 'th'
          ? `วงจรเสริมแรงร่วมกัน (${cycleLabels}): เมื่อพัฒนาจุดใดจุดหนึ่งในวงจรนี้ พลังจะส่งถึงกันโดยตรง`
          : `When you move the needle in ${cycleLabels}, gains carry straight across the other arenas tied to it.`
      );
    }

    if (house === 1) {
      const lagnaBeh = summarizeBehavioralLagnaAspects(chart.aspects, chart.planets, lang);
      if (lagnaBeh) nuances.push(lagnaBeh);
      const ascDegInSign = chart.ascendant.longitudeSidereal % 30;
      if (ascDegInSign < 1.5 || ascDegInSign > 28.5) {
        nuances.push(
          lang === 'th'
            ? 'จุดชิดขอบรอยต่อ: เวลาเกิดอยู่ใกล้จุดเปลี่ยนช่วงโครงสร้างมาก — หากเวลาเกิดจริงคลาดเคลื่อนเพียง 5–10 นาที ตำแหน่งแกนหลักทั้ง 12 ด้านอาจขยับได้ ควรเช็กเวลาจากสูติบัตรให้ชัวร์'
            : 'Your timestamp sits within ±10 minutes of a boundary line—double-check your birth certificate so every channel locks cleanly.'
        );
      }
    }

    const localBehCluster = summarizeBehavioralCluster(
      occupants,
      chart.planets,
      chart.planetaryPairs,
      originMeta.shortName,
      lang
    );
    if (localBehCluster) nuances.push(localBehCluster);

    if (destOccupants.length > 1) {
      const destBehCluster = summarizeBehavioralCluster(
        destOccupants,
        chart.planets,
        chart.planetaryPairs,
        destMeta.title,
        lang
      );
      if (destBehCluster)
        nuances.push(
          lang === 'th' ? `สภาพแวดล้อมปลายทาง: ${destBehCluster}` : destBehCluster
        );
    }

    const aspectBeh = summarizeBehavioralAspects(vec.lord, chart.aspects, chart.planets, lang);
    if (aspectBeh) nuances.push(aspectBeh);

    if (hasStrongDignity) {
      nuances.push(
        lang === 'th'
          ? 'ความเสถียรโดยธรรมชาติ: ตัวขับเคลื่อนหลักของด้านนี้อยู่ในตำแหน่งที่นิ่งและมีพลัง เอื้อต่อการลงมืออย่างมั่นใจ'
          : `People rely on your steadiness here because the core habit holds up without much forcing.`
      );
    } else if (hasUnconventionalDignity) {
      nuances.push(
        lang === 'th'
          ? 'เงื่อนไขเฉพาะตัว: สูตรสำเร็จแบบเดิมๆ มักใช้กับด้านนี้ไม่ค่อยได้ผล — ความสำเร็จมาจากการพลิกวิธีคิดและออกแบบกติกาใหม่ในแบบของคุณเอง'
          : `Borrowed playbooks break down fast here—results improve as soon as you write your own rules instead of copying standard templates.`
      );
    }

    if (lordPlacement.motionState === 'Retrograde') {
      nuances.push(
        lang === 'th'
          ? 'จังหวะทบทวนซ้ำ: ผลงานในด้านนี้มักดีที่สุดเมื่อได้ตรวจทานรอบสอง ทบทวนลึก และไม่รีบตัดสินใจฉาบฉวย'
          : `First drafts rarely stick cleanly here; second passes and quiet revisions outperform rushed launches.`
      );
    }

    const coOwnedHouses: HouseNumber[] = [];
    for (let chIdx = 1; chIdx <= 12; chIdx++) {
      const cand = chIdx as HouseNumber;
      if (cand !== house && chart.houseLords[cand].lord === vec.lord) {
        coOwnedHouses.push(cand);
      }
    }
    if (coOwnedHouses.length > 0) {
      const coHouse = coOwnedHouses[0];
      const coMeta = metaMap[coHouse];
      const hasMixedPolarity = originMeta.isGrowthArena !== coMeta.isGrowthArena;
      if (hasMixedPolarity) {
        nuances.push(
          lang === 'th'
            ? `กลไกเชื่อมโยงสองบทบาท: ด้าน "${originMeta.shortName}" ใช้ตัวขับเคลื่อนเดียวกับด้าน "${coMeta.shortName}" โดยตรง ดังนั้นความก้าวหน้าในด้านนี้จึงมักมาพร้อมโจทย์ฝึกฝีมือหรือแรงปรับตัวจากเรื่อง${coMeta.shortName}ควบคู่กัน`
            : `${originMeta.shortName} and ${coMeta.shortName} run on the exact same habit—wins here bring messy tests from ${coMeta.shortName} right alongside them.`
        );
      } else {
        nuances.push(
          lang === 'th'
            ? `กลไกเสริมคู่กัน: ด้าน "${originMeta.shortName}" และ "${coMeta.shortName}" ใช้ตัวขับเคลื่อนร่วมกัน จึงมักขยับเติบโตไปพร้อมกันเป็นแพ็กคู่`
            : `${originMeta.shortName} and ${coMeta.shortName} move together because they run on the same underlying habit.`
        );
      }
    }

    const sameSignAsSun = lordPlacement.signIndex === chart.planets.Sun.signIndex;
    if (lordPlacement.isCombust && (!isPureChian || sameSignAsSun)) {
      nuances.push(
        lang === 'th'
          ? 'ความเข้มข้นสูงจากแรงกดดันตัวเอง: ความมุ่งมั่นสูงช่วยเร่งงานไว แต่ควรระวังอย่าให้อัตตาหรือความใจร้อนบดบังกลยุทธ์'
          : `Personal urgency runs hot here; wait a day before acting when pride starts steering the conversation.`
      );
    }

    if (lang === 'en') {
      nuances.push(lordSymptom.failureMode);
    }

    if (nuances.length === 0) {
      nuances.push(
        lang === 'th'
          ? 'พื้นที่สมดุล: ไม่มีทางลัดสุดโต่งหรือจุดติดขัดหนัก วินัยประจำวันและการจัดลำดับความสำคัญที่ชัดจะให้ผลลัพธ์สม่ำเสมอ'
          : 'No hidden traps here—clear weekly habits deliver steady, predictable results.'
      );
    }

    const practicalMove =
      lang === 'th'
        ? destMeta.isGrowthArena
          ? `${vectorRuleTh[2]} มองแรงเสียดทานในด้านนี้เป็นการฝึกกล้ามเนื้อเฉพาะทาง เมื่อวางระบบชัดเจนจะกลายเป็นจุดแข็งระยะยาว`
          : vectorRuleTh[2]
        : destMeta.isGrowthArena
        ? `${vectorRule.practicalGuidance} Treat friction here as training data rather than a stop sign—clear structure turns this into a durable edge.`
        : vectorRule.practicalGuidance;

    // Layer 2 Provenance (exact astronomical & Siamese mechanics for verification)
    const chainTrace = chain
      ? chain.hops
          .map((hp) =>
            lang === 'th'
              ? `${HOUSES_SIAMESE_TH[hp.fromHouse]} (${PLANETS_SIAMESE_TH[hp.lord]} ${PLANETS_META[hp.lord].thaiNumeral}) → ${HOUSES_SIAMESE_TH[hp.toHouse]}`
              : `H${hp.fromHouse} (${PLANETS_META[hp.lord].en} ${PLANETS_META[hp.lord].thaiNumeral}) → H${hp.toHouse}`
          )
          .join(' · ')
      : lang === 'th'
      ? `${HOUSES_SIAMESE_TH[house]} (${PLANETS_SIAMESE_TH[vec.lord]} ${lordMeta.thaiNumeral}) → ${HOUSES_SIAMESE_TH[vec.placedInHouse]}`
      : `H${house} (${lordMeta.en} ${lordMeta.thaiNumeral}) → H${vec.placedInHouse}`;

    const causalSteps: string[] = [
      lang === 'th'
        ? `แกนหลัก (${vec.ruleId}): เรือน${HOUSES_SIAMESE_TH[house]} มีดาว${PLANETS_SIAMESE_TH[vec.lord]} (${lordMeta.thaiNumeral}) เป็นเจ้าเรือน สถิตในเรือน${HOUSES_SIAMESE_TH[vec.placedInHouse]} (ราศี${SIGNS_SIAMESE_TH[lordPlacement.signIndex]})`
        : `Primary Vector: ${vec.ruleId} — H${house} ${originMeta.shortName} ruled by ${lordMeta.en} (${lordMeta.thaiNumeral}), placed in H${vec.placedInHouse} (${SIGNS_META[lordPlacement.signIndex].en})`,
    ];
    if (matchingExchange) {
      causalSteps.push(
        lang === 'th'
          ? `ปริวรรตเกษตร: ${matchingExchange.ruleId} (${matchingExchange.houses.map((x) => HOUSES_SIAMESE_TH[x]).join(' ↔ ')})`
          : `Exchange Loop: ${matchingExchange.ruleId} (${matchingExchange.houses.map((x) => `H${x}`).join(' ↔ ')})`
      );
    }
    if (house === 1) {
      const lagnaTech = summarizeLagnaAspects(chart.aspects, chart.planets, lang);
      if (lagnaTech) causalSteps.push(lagnaTech);
      const ascDegInSign = chart.ascendant.longitudeSidereal % 30;
      if (ascDegInSign < 1.5 || ascDegInSign > 28.5) {
        causalSteps.push(
          lang === 'th'
            ? `คำเตือนรอยต่อราศี: ลัคนาอยู่ที่ ${ascDegInSign.toFixed(2)}° ของราศี${SIGNS_SIAMESE_TH[chart.ascendant.signIndex]} (ชิดขอบเปลี่ยนราศี ±1.5°)`
            : `Cusp Sensitivity: Lagna sits at ${ascDegInSign.toFixed(2)}° in ${SIGNS_META[chart.ascendant.signIndex].en} (within 1.5° of sign boundary).`
        );
      }
    }
    const localTechCluster = summarizeConjunctionCluster(occupants, chart.planets, chart.planetaryPairs, lang);
    if (localTechCluster) causalSteps.push(localTechCluster);
    if (destOccupants.length > 1) {
      const destTechCluster = summarizeConjunctionCluster(destOccupants, chart.planets, chart.planetaryPairs, lang);
      if (destTechCluster)
        causalSteps.push(
          lang === 'th'
            ? `ปลายทางเรือน${HOUSES_SIAMESE_TH[vec.placedInHouse]}: ${destTechCluster}`
            : `Destination H${vec.placedInHouse}: ${destTechCluster}`
        );
    }
    const lordTechAspects = summarizeLordAspects(vec.lord, chart.aspects, chart.planets, lang);
    if (lordTechAspects) causalSteps.push(lordTechAspects);
    if (coOwnedHouses.length > 0) {
      const coLabels = coOwnedHouses
        .map((c) => (lang === 'th' ? `เรือน${HOUSES_SIAMESE_TH[c]}` : `H${c} (${metaMap[c].shortName})`))
        .join(', ');
      causalSteps.push(
        lang === 'th'
          ? `ดาวเจ้าเรือนครอง 2 ภพ: ${PLANETS_SIAMESE_TH[vec.lord]} (${lordMeta.thaiNumeral}) ยังเป็นเจ้าเรือน${coLabels} ด้วย`
          : `Co-Rulership Link: ${lordMeta.en} (${lordMeta.thaiNumeral}) also governs ${coLabels}`
      );
    }

    const motionTag =
      lang === 'th'
        ? lordPlacement.motionState === 'Retrograde'
          ? ' · พักร์'
          : lordPlacement.isCombust && (!isPureChian || sameSignAsSun)
          ? ' · ดับ (ใกล้ดวงอาทิตย์)'
          : lordPlacement.dignities.length
          ? ` · ${lordPlacement.dignities.map((d) => DIGNITIES_TH[d]).join('/')}`
          : ''
        : lordPlacement.motionState === 'Retrograde'
        ? ' · Retrograde'
        : lordPlacement.isCombust && (!isPureChian || sameSignAsSun)
        ? ' · Combust'
        : '';

    const ephemTagEn =
      chart.meta.ephemeris === 'suriyayat' ? 'Thai Suriyayat' : 'True-Sky Lahiri';
    const ephemTagTh =
      chart.meta.ephemeris === 'suriyayat' ? 'คัมภีร์สุริยยาตร์' : 'ลาหิรี';

    const technicalFootnote =
      lang === 'th'
        ? `หลักอาจารย์เชียร: เจ้าเรือน${HOUSES_SIAMESE_TH[house]} (${PLANETS_SIAMESE_TH[vec.lord]} ${lordMeta.thaiNumeral}${motionTag}) → เรือน${HOUSES_SIAMESE_TH[vec.placedInHouse]} · ราศี${SIGNS_SIAMESE_TH[lordPlacement.signIndex]} (${ephemTagTh})`
        : `Derivation: H${house} Lord ${lordMeta.en} (${lordMeta.thaiNumeral}${motionTag}) → H${vec.placedInHouse} · ${SIGNS_META[lordPlacement.signIndex].en} (${ephemTagEn})`;

    houses.push({
      house,
      shortName: originMeta.shortName,
      title: originMeta.title,
      tagline: originMeta.tagline,
      energyTone,
      energyToneLabel,
      flowHeadline,
      storyParagraph,
      nuanceNote: nuances.join('\n\n'),
      practicalMove,
      technicalFootnote,
      derivation: {
        ruleId: vec.ruleId,
        chainTrace,
        causalSteps,
        technicalBasis: technicalFootnote,
      },
    });
  }

  return {
    birthTimeKnown: true,
    heroTitle:
      lang === 'th'
        ? `${ascModalityTh.label} · ขับเคลื่อนด้วย${HOUSE_HERO_DRIVE_TH[selfVec.placedInHouse]}`
        : `${ascModality.label} Operator · Driven by ${selfDest.shortName}`,
    heroSubtitle:
      lang === 'th'
        ? `โดยธรรมชาติ คุณ${ascModalityTh.temperament} และมักทุ่มเทแรงชีวิตไปที่${selfDestTh.asDestination} เลือกดูแต่ละด้านด้านล่างเพื่ออ่านแนวทางปรับใช้ — หรือกด "แกะรอยตรรกะอาจารย์เชียร" เพื่อดูหลักฐานต้นทาง`
        : `Your baseline operating style is ${ascModality.temperament}, naturally channeling core energy into ${selfDest.asDestination}. Select any of the 12 life arenas below—or expand "Trace logic" to inspect the exact causal chain.`,
    annualFocusTitle,
    annualFocusBody,
    annualFlowTip,
    annualBlindSpotTip,
    annualDerivation: {
      cycleRuleId: chart.waiJorn?.ruleId ?? null,
      countingAge: chart.taksa.countingAge,
      activeTransitNotes: [
        lang === 'th'
          ? `ลัคนา (${chart.meta.ayanamsa === 'Suriyayat' ? 'สุริยยาตร์ · อันโตนาทีสามัญ' : 'นิรายนะ · ลาหิรี'}): ราศี${SIGNS_SIAMESE_TH[ascSign.index]} (${ascModalityTh.siamese})`
          : `${chart.meta.ayanamsa === 'Suriyayat' ? 'Suriyayat Anto Nathi' : 'True-Sky'} Lagna: ${ascSign.en} (${ascModality.modality} · ${ascSign.element})`,
        ...activeTransitNotes,
      ],
    },
    houses,
  };
}
