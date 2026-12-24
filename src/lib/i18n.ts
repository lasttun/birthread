import type {
  DignityType,
  HouseNumber,
  PlanetId,
  PlanetaryMotionState,
  PlanetaryPairType,
  TaksaRole,
  ZodiacSignIndex,
} from '../types/chart';

export type UiLang = 'en' | 'th';

/** Temporarily keep Thai UI hidden while preserving full Thai data & modules in codebase. */
export const ENABLE_THAI_UI = false;

const STORAGE_KEY = 'birthread_lang';

export function getPreferredLang(): UiLang {
  if (!ENABLE_THAI_UI) return 'en';
  if (typeof window === 'undefined') return 'en';
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    if (val === 'th' || val === 'en') return val;
  } catch {}
  const docLang = document.documentElement.getAttribute('lang');
  return docLang === 'th' ? 'th' : 'en';
}

export function setPreferredLang(lang: UiLang): void {
  if (typeof window === 'undefined') return;
  const resolved: UiLang = ENABLE_THAI_UI ? lang : 'en';
  document.documentElement.setAttribute('lang', resolved);
  document.documentElement.setAttribute('data-lang', resolved);
  try {
    localStorage.setItem(STORAGE_KEY, resolved);
  } catch {}
  applyDomI18n(resolved);
  window.dispatchEvent(new CustomEvent('birthread-lang-change', { detail: { lang: resolved } }));
}

// =============================================================================
// LAYER 2 AUTHENTIC THAI TERMINOLOGY (อาจารย์เชียร บางบอน — แสดงเฉพาะเมื่อกด Trace Logic / Proof)
// =============================================================================
export const HOUSES_SIAMESE_TH: Record<HouseNumber, string> = {
  1: 'ตนุ',
  2: 'กดุมพะ',
  3: 'สหัชชะ',
  4: 'พันธุ',
  5: 'ปุตตะ',
  6: 'อริ',
  7: 'ปัตนิ',
  8: 'มรณะ',
  9: 'ศุภะ',
  10: 'กัมมะ',
  11: 'ลาภะ',
  12: 'วินาศ',
};

export const PLANETS_SIAMESE_TH: Record<PlanetId, string> = {
  Sun: 'อาทิตย์',
  Moon: 'จันทร์',
  Mars: 'อังคาร',
  Mercury: 'พุธ',
  Jupiter: 'พฤหัสบดี',
  Venus: 'ศุกร์',
  Saturn: 'เสาร์',
  Rahu: 'ราหู',
  PhraKet: 'พระเกตุ',
  Uranus: 'มฤตยู',
};

export const SIGNS_SIAMESE_TH: Record<ZodiacSignIndex, string> = {
  0: 'เมษ',
  1: 'พฤษภ',
  2: 'เมถุน',
  3: 'กรกฎ',
  4: 'สิงห์',
  5: 'กันย์',
  6: 'ตุลย์',
  7: 'พิจิก',
  8: 'ธนู',
  9: 'มังกร',
  10: 'กุมภ์',
  11: 'มีน',
};

export const DIGNITIES_TH: Record<DignityType, string> = {
  Kaset: 'เกษตร',
  MahaUcha: 'มหาอุจ',
  Pra: 'ประ',
  Nit: 'นิจ',
  Rachachok: 'ราชาโชค',
  Mahachak: 'มหาจักร',
};

export const MOTION_TH: Record<PlanetaryMotionState, string> = {
  Direct: 'โคจรปกติ',
  Retrograde: 'พักร์',
  Stationary: 'มนท์',
  Fast: 'เสิร์ต',
};

export const PAIR_TYPE_TH: Record<PlanetaryPairType, string> = {
  Ally: 'คู่มิตร',
  Elemental: 'คู่ธาตุ',
  Power: 'คู่สมพล',
  Friction: 'คู่ศัตรู',
};

export const TAKSA_ROLE_TH: Record<TaksaRole, string> = {
  Borivan: 'บริวาร',
  Ayu: 'อายุ',
  Dech: 'เดช',
  Sri: 'ศรี',
  Mula: 'มูละ',
  Utsaha: 'อุตสาหะ',
  Montri: 'มนตรี',
  Kalakini: 'กาลกิณี',
};

// =============================================================================
// GLOBAL UI DICTIONARY (EN / TH) — Option A Secular Layer 1 for Navigation & Workspace
// =============================================================================
export const UI_DICT: Record<string, { en: string; th: string }> = {
  // Navigation & Shared Utility
  'nav.explorer': { en: 'Blueprint Explorer', th: 'สำรวจโครงสร้าง' },
  'nav.explorerShort': { en: 'Explorer', th: 'สำรวจ' },
  'nav.calendar': { en: 'Calendar', th: 'ปฏิทิน' },
  'nav.alliance': { en: 'Alliance', th: 'ความเข้ากัน' },
  'nav.saved': { en: 'Saved', th: 'โปรไฟล์' },
  'nav.savedRoster': { en: 'Saved Roster', th: 'คลังโปรไฟล์' },
  'nav.book': { en: 'Monograph', th: 'หนังสือวิเคราะห์' },
  'nav.bookShort': { en: 'Book', th: 'หนังสือ' },
  'nav.pricing': { en: 'Pricing', th: 'แพ็กเกจ' },
  'nav.generate': { en: 'Generate Blueprint', th: 'สร้างแผนผังชีวิต' },
  'nav.jump': { en: 'Jump ⌘K', th: 'ทางลัด ⌘K' },
  'nav.contents': { en: 'Contents', th: 'สารบัญ' },
  'nav.print': { en: 'Print / PDF', th: 'พิมพ์ / PDF' },

  // Footer
  'footer.tagline': {
    en: 'Deterministic behavioral mapping and 12-year timing architecture with full mechanistic derivation. Built on True-Sky astronomical coordinates and Siamese Whole-Sign structural logic.',
    th: 'ระบบแผนผังพฤติกรรมและจังหวะเวลา 12 ปีที่ตรวจสอบย้อนหลังได้ทุกขั้น คำนวณจากพิกัดดาราศาสตร์จริงผสานโครงสร้าง 12 ด้านของไทยอย่างเป็นระบบ',
  },
  'footer.index': { en: 'Index', th: 'เมนูหลัก' },
  'footer.legal': { en: 'Legal & Support', th: 'ข้อกำหนดและช่วยเหลือ' },
  'footer.disclaimer': {
    en: 'For personal reflection, educational, and entertainment purposes only — not medical, legal, or financial advice.',
    th: 'จัดทำเพื่อการทบทวนตนเอง การศึกษา และความบันเทิงเท่านั้น ไม่ใช่คำแนะนำทางการแพทย์ กฎหมาย หรือการลงทุน',
  },
  'footer.explorer': { en: 'Free Blueprint Explorer', th: 'สำรวจแผนผังฟรี' },
  'footer.calendar': { en: 'Decision Timing Calendar', th: 'ปฏิทินจังหวะตัดสินใจ' },
  'footer.alliance': { en: 'Timing & Alliance Pass', th: 'วิเคราะห์ความเข้ากัน 2 คน' },
  'footer.saved': { en: 'Saved Profiles Roster', th: 'รายชื่อโปรไฟล์ที่บันทึก' },
  'footer.book': { en: 'Personal Monograph', th: 'หนังสือวิเคราะห์ส่วนบุคคล' },
  'footer.method': { en: 'Method Architecture', th: 'โครงสร้างวิธีคิด' },

  // Home Page (/)
  'home.kicker': {
    en: 'Behavioral & Timing Architecture · Zero-Hallucination Core',
    th: 'แผนผังพฤติกรรมและจังหวะเวลา · คำนวณจากพิกัดจริงล้วน',
  },
  'home.h1': {
    en: 'Every pattern has a chain.<br />Inspect how yours works.',
    th: 'ทุกการตัดสินใจมีที่มาเป็นลูกโซ่<br />ถอดรหัสกลไกในแบบของคุณ',
  },
  'home.lead': {
    en: 'Most self-reflection tools hand you flattering, vague labels with zero proof. BirthRead maps your baseline operating style across 12 concrete life arenas, traces how career, money, and partnerships feed into one another, and lets you inspect the exact deterministic chain behind every claim.',
    th: 'แบบทดสอบนิสัยทั่วไปมักให้คำชมกว้างๆ ที่ตรงกับทุกคนโดยไม่มีเหตุผลรองรับ BirthRead ถอดรหัสวิธีคิดและจังหวะชีวิตของคุณครบทั้ง 12 ด้าน เชื่อมให้เห็นว่างาน เงิน และความสัมพันธ์ส่งผลต่อกันอย่างไร พร้อมหลักฐานเบื้องหลังที่กดตรวจสอบได้ทุกข้อ',
  },
  'home.ctaPrimary': { en: 'Open Free Blueprint →', th: 'เปิดแผนผังของคุณฟรี →' },
  'home.ctaSecondary': { en: 'Read Monograph Spec', th: 'ดูโครงสร้างหนังสือวิเคราะห์' },
  'home.badge1': { en: 'NO ACCOUNT REQUIRED', th: 'ไม่ต้องสมัครสมาชิก' },
  'home.badge2': { en: 'TWO-LAYER DERIVATION', th: 'แยกชั้นกลยุทธ์และหลักวิชา' },
  'home.badge3': { en: 'SUPPORTS UNKNOWN BIRTH TIME', th: 'รองรับกรณีไม่ทราบเวลาเกิด' },
  'home.pillarsKicker': { en: 'Calibrated Trust Architecture', th: 'มาตรฐานความโปร่งใสที่ตรวจสอบได้' },
  'home.pillarsH2': { en: 'Built for scrutiny, not confirmation bias.', th: 'ออกแบบมาให้พิสูจน์ได้จริง ไม่ใช่คำพูดเอาใจ' },
  'home.p1Title': { en: 'Trade-Offs, Not Flattery', th: 'บอกทั้งจุดแข็งและจุดที่ต้องระวัง' },
  'home.p1Body': {
    en: 'Generic personality tools rely on vague praise that feels true to everyone. BirthRead highlights concrete behavioral trade-offs—showing where a strength creates friction under pressure.',
    th: 'แทนที่จะเขียนคำชมกว้างๆ ที่อ่านแล้วก็จริงไปหมด ระบบนี้ชี้ทั้งจุดได้เปรียบและจุดเสียดทานที่มักโผล่มาเวลาเจอกดดันจริง',
  },
  'home.p2Title': { en: 'Two-Layer Traceability', th: 'แยก 2 ชั้นชัดเจน: กลยุทธ์ + หลักฐาน' },
  'home.p2Body': {
    en: 'Read plain strategy on Layer 1, then click Trace logic on any arena to verify the underlying 12-sector routing, feedback loops, and astronomical coordinates on Layer 2.',
    th: 'หน้าหลักสรุปเป็นกลยุทธ์ชีวิตที่เข้าใจได้ทันที และเมื่อกดดูรายละเอียดเบื้องหลัง จะเห็นสายสัมพันธ์ 12 ภพและหลักอาจารย์เชียรครบทุกจุด',
  },
  'home.p3Title': { en: 'Structured Decision Windows', th: 'ปฏิทินรายวันและรอบจังหวะ 12 ปี' },
  'home.p3Body': {
    en: 'Maps your repeating 12-year phase cycle against live long-cycle astronomical windows so you know when to consolidate quietly and when to expand externally.',
    th: 'วางแผนรอบโฟกัสประจำปี 12 ระยะควบคู่กับจังหวะรายวันและรายเดือน เพื่อรู้ว่าช่วงไหนควรเร่งเครื่อง หรือช่วงไหนควรตั้งรับและทบทวน',
  },

  // Explorer (/app)
  'exp.coordsTitle': { en: 'Birth Coordinates', th: 'ข้อมูลวันเวลาและสถานที่เกิด' },
  'exp.noAccount': { en: '· No account required', th: '· ใช้งานได้ทันทีไม่ต้องล็อกอิน' },
  'exp.tabStory': { en: 'Blueprint (12 Arenas)', th: 'แผนผัง (12 ด้าน)' },
  'exp.tabProof': { en: 'Model Proof & Geometry', th: 'หลักฐานดวง (Layer 2)' },
  'exp.birthDate': { en: 'Birth Date', th: 'วันเกิด' },
  'exp.localTime': { en: 'Local Time', th: 'เวลาเกิด' },
  'exp.birthCity': { en: 'Birth City', th: 'จังหวัด / เมืองเกิด' },
  'exp.updateBtn': { en: 'Update Blueprint', th: 'คำนวณแผนผังใหม่' },
  'exp.unknownTime': { en: "I don't know my exact birth time", th: 'ไม่ทราบเวลาเกิดที่แน่นอน' },
  'exp.kicker': { en: 'Personal Operating Blueprint', th: 'แผนผังกลยุทธ์ส่วนตัว (Layer 1)' },
  'exp.jumpProof': {
    en: 'Deterministic 12-Sector Model · Inspect astronomical proof →',
    th: 'คำนวณจากพิกัดจริง 12 ด้าน · เปิดดูหลักฐานอาจารย์เชียร →',
  },
  'exp.arenasTitle': { en: '12 Life Arenas', th: 'ชีวิตทั้ง 12 ด้าน' },
  'exp.arenasSub': {
    en: 'Select an arena to inspect its behavioral routing and trade-offs.',
    th: 'กดเลือกแต่ละด้านเพื่อดูทิศทาง จุดเด่น และข้อควรระวัง',
  },
  'exp.primaryPattern': { en: 'Primary Pattern', th: 'ภาพรวมและนิสัยหลัก' },
  'exp.dynamics': { en: 'Dynamics & Trade-Offs', th: 'กลไกเบื้องลึกและข้อควรระวัง' },
  'exp.practicalMove': { en: 'Practical Move', th: 'แนวทางปรับใช้จริง' },
  'exp.openWheel': { en: 'Inspect on 12-sector wheel →', th: 'เปิดดูบนผังดวงอีแปะ →' },
  'exp.causalHeader': { en: 'Causal Derivation Chain', th: 'เส้นทางเหตุ–ผลต้นทาง (หลักอาจารย์เชียร)' },
  'exp.activeTiming': { en: 'Active Timing Window', th: 'โจทย์หลักและจังหวะช่วงปีปัจจุบัน' },
  'exp.expansion': { en: 'Expansion Window', th: 'จังหวะเปิดกว้าง' },
  'exp.pressure': { en: 'Structural Pressure', th: 'จุดทดสอบและแรงกดดัน' },
  'exp.dossierTag': { en: 'Executive Dossier Edition · $39 One-Time', th: 'หนังสือวิเคราะห์ส่วนบุคคล · $39 ครั้งเดียว' },
  'exp.dossierTitle': {
    en: 'Turn all 12 arenas & 12 timing years into your print-ready Operating Manual.',
    th: 'รวบรวมชีวิตทั้ง 12 ด้านและแผนจังหวะ 12 ปี ไว้ในคู่มือชีวิตฉบับพิมพ์ PDF ส่วนตัว',
  },
  'exp.dossierSub': {
    en: 'Includes full 12-Arena analysis, Work & Partner Fit Matrices, 12-year forward roadmap, 90-day protocol, 8 bespoke If–Then rules, Appendix A Verification Ledger, and single-click Print PDF.',
    th: 'ครบทั้งบทวิเคราะห์ 12 ด้าน ตารางงานและการเงิน แผน 12 ปีข้างหน้า โปรโตคอล 90 วัน กฎตัดสินใจ If–Then และภาคผนวกตรวจทานดวงอีแปะพร้อมพิมพ์ PDF',
  },
  'exp.openCover': { en: 'Open Monograph Cover →', th: 'เปิดปกหนังสือวิเคราะห์ →' },
  'exp.fullPrint': { en: 'Complete Print Edition', th: 'ฉบับพิมพ์ครบทั้งเล่ม' },
  'exp.wheelTitle': { en: '12-Sector Structural Wheel (Duang E-Pae)', th: 'ผังดวงอีแปะ 12 ราศี (Layer 2)' },
  'exp.wheelHint': { en: 'Click sector to trace routing', th: 'คลิกที่ช่องเพื่อดูสายเจ้าเรือน' },
  'exp.transitsTitle': { en: 'Live Long-Cycle Transits', th: 'ดาวใหญ่จรปัจจุบัน (พฤหัส / เสาร์ / ราหู / มฤตยู)' },
  'exp.pairsTitle': { en: 'Detected Loops & Planetary Pairs', th: 'ปริวรรตเกษตรและคู่ดาวที่ตรวจพบ' },
  'exp.taksaTitle': { en: 'Secondary Reference (8-Path Taksa)', th: 'ทักษาพยากรณ์ 8 ทิศ (อ้างอิงเสริม)' },
  'exp.ephemTitle': { en: 'Siamese Ephemeris & Coordinates', th: 'ตารางสมผุสดวงดาว (คัมภีร์สุริยยาตร์ / ลาหิรี)' },
  'exp.ephemSub': {
    en: 'Deterministic planetary longitudes & motion states. Defaults to Traditional Thai Suriyayat (Mean-Motion + Anto Nathi Saman); switch to True-Sky Lahiri anytime.',
    th: 'พิกัดองศา ลิปดา และอาการเดินของดาวตามปฏิทินสุริยยาตร์ไทย (อันโตนาทีสามัญ) — หรือสลับเทียบกับนิรายนะลาหิรีได้ทันที',
  },

  // Calendar Page (/app/transits)
  'cal.kicker': {
    en: 'Timing Calendar Pro · Macro Transits & Cycle Windows',
    th: 'ปฏิทินจังหวะตัดสินใจ · ภาพรวมระดับปีและรายวัน',
  },
  'cal.title': { en: 'Personal Decision Timing Calendar', th: 'ปฏิทินวางแผนจังหวะตัดสินใจ' },
  'cal.sub': {
    en: 'Scan all 12 months of the year, inspect any exact date for launches, contracts, or capital moves, and export only high-signal windows directly to Google or Apple Calendar.',
    th: 'มองภาพรวมครบ 12 เดือน เจาะดูจังหวะเปลี่ยนรายวันของงาน เงิน และการเจรจา พร้อมส่งออกเฉพาะวันสำคัญลงปฏิทินมือถือได้ทันที',
  },
  'cal.backExplorer': { en: '← Blueprint Explorer', th: '← กลับไปหน้าสำรวจ' },
  'cal.toAlliance': { en: '2-Person Alliance →', th: 'วิเคราะห์ความเข้ากัน 2 คน →' },
  'cal.activeBp': { en: 'Active Blueprint:', th: 'โปรไฟล์ที่กำลังดู:' },
  'cal.macroHeader': {
    en: 'Active Long-Cycle Influences Today',
    th: 'คลื่นอิทธิพลใหญ่ที่ทำงานอยู่วันนี้',
  },

  // Saved Profiles Roster (/app/saved)
  'saved.kicker': { en: 'Workspace · Saved Roster', th: 'พื้นที่ทำงาน · รายชื่อโปรไฟล์ที่บันทึก' },
  'saved.title': { en: 'Saved Profiles Roster', th: 'รายชื่อโปรไฟล์บุคคลที่บันทึกไว้' },
  'saved.sub': {
    en: 'Profiles are stored locally in your browser. Save your own baseline alongside partners, co-founders, or key stakeholders to switch across the Explorer, Decision Calendar, and Two-Person Alliance Audit in one click.',
    th: 'ข้อมูลทั้งหมดเก็บในเบราว์เซอร์ของคุณอย่างเป็นส่วนตัว บันทึกดวงของคุณคู่กับหุ้นส่วน คู่ค้า หรือคนสำคัญ เพื่อสลับเปิดดูในหน้าสำรวจ ปฏิทิน หรือเปรียบเทียบ 2 คนได้ในคลิกเดียว',
  },
  'saved.saveCurrent': { en: '+ Save Current Active Profile', th: '+ บันทึกโปรไฟล์ที่ใช้อยู่ตอนนี้' },
  'saved.addHeader': { en: 'Add New Profile Manually', th: 'เพิ่มโปรไฟล์ใหม่' },
  'saved.storedHeader': { en: 'Stored Profiles', th: 'โปรไฟล์ที่บันทึกทั้งหมด' },

  // Pricing (/pricing)
  'price.kicker': { en: 'Simple, Honest Pricing', th: 'แพ็กเกจชัดเจน ไม่มีค่าใช้จ่ายแอบแฝง' },
  'price.title': {
    en: 'Start free. Own your manual permanently—or add year-round alliance & timing tools.',
    th: 'เริ่มต้นใช้ฟรี เป็นเจ้าของคู่มือชีวิตถาวร หรืออัปเกรดเครื่องมือปฏิทินและวิเคราะห์คู่ค้าตลอดปี',
  },
};

export function tUi(key: string, lang: UiLang = getPreferredLang()): string {
  const hit = UI_DICT[key];
  if (!hit) return key;
  return hit[lang] ?? hit.en;
}

export function applyDomI18n(lang: UiLang = getPreferredLang()): void {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('lang', lang);
  document.documentElement.setAttribute('data-lang', lang);

  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (!key || !UI_DICT[key]) return;
    el.textContent = UI_DICT[key][lang];
  });

  document.querySelectorAll<HTMLElement>('[data-i18n-html]').forEach((el) => {
    const key = el.getAttribute('data-i18n-html');
    if (!key || !UI_DICT[key]) return;
    el.innerHTML = UI_DICT[key][lang];
  });
}
