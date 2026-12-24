import type {
  PlanetId,
  PlanetaryPairMatch,
  PlanetPlacement,
  SiameseAspectMatch,
  TaksaPlanetId,
  ZodiacSignIndex,
} from '../../types/chart';
import { PLANETS_META } from '../../lib/glyphs';
import {
  DIGNITIES_TH,
  HOUSES_SIAMESE_TH,
  PAIR_TYPE_TH,
  PLANETS_SIAMESE_TH,
  type UiLang,
} from '../../lib/i18n';

export type SignModality = 'Cardinal' | 'Fixed' | 'Mutable';

export interface ModalityMeta {
  modality: SignModality;
  label: string;
  siamese: string;
  temperament: string;
}

export const SIGN_MODALITY: Record<ZodiacSignIndex, ModalityMeta> = {
  0: { modality: 'Cardinal', label: 'Action-Initiating', siamese: 'Chararasi', temperament: 'decisive, fast-initiating, and action-oriented' },
  1: { modality: 'Fixed', label: 'Steady & Grounded', siamese: 'Sathirarasi', temperament: 'steady, persistent, and resistant to sudden change' },
  2: { modality: 'Mutable', label: 'Adaptable & Multi-Threaded', siamese: 'Thawiphawa', temperament: 'adaptable, curious, and skilled at handling multiple roles' },
  3: { modality: 'Cardinal', label: 'Protective & Responsive', siamese: 'Chararasi', temperament: 'responsive, protective, and quick to act on intuition' },
  4: { modality: 'Fixed', label: 'Steadfast & Direct', siamese: 'Sathirarasi', temperament: 'proud, steadfast, and built for long-term endurance' },
  5: { modality: 'Mutable', label: 'Analytical & Adaptable', siamese: 'Thawiphawa', temperament: 'analytical, adaptable, and careful to weigh multiple angles' },
  6: { modality: 'Cardinal', label: 'Relational & Proactive', siamese: 'Chararasi', temperament: 'proactive, relational, and eager to set plans in motion' },
  7: { modality: 'Fixed', label: 'Focused & Resolute', siamese: 'Sathirarasi', temperament: 'deeply focused, resolute, and intense in commitment' },
  8: { modality: 'Mutable', label: 'Exploratory & Flexible', siamese: 'Thawiphawa', temperament: 'philosophical, flexible, and drawn to wide horizons' },
  9: { modality: 'Cardinal', label: 'Pragmatic & Structured', siamese: 'Chararasi', temperament: 'pragmatic, ambitious, and driven to build tangible results' },
  10: { modality: 'Fixed', label: 'Independent & Unconventional', siamese: 'Sathirarasi', temperament: 'independent, unconventional, and unwavering once committed' },
  11: { modality: 'Mutable', label: 'Perceptive & Fluid', siamese: 'Thawiphawa', temperament: 'empathetic, fluid, and perceptive across shifting contexts' },
};

export const SIGN_MODALITY_TH: Record<ZodiacSignIndex, { label: string; siamese: string; temperament: string }> = {
  0: { label: 'คนริเริ่มและลงมือไว', siamese: 'จรราศี', temperament: 'เป็นคนตัดสินใจเร็ว กล้าเปิดเกมก่อน และลงมือทันทีเมื่อเห็นช่องทาง' },
  1: { label: 'คนหนักแน่นและยืนระยะ', siamese: 'สถิรราศี', temperament: 'เป็นคนมั่นคง อดทนสูง และไม่เปลี่ยนทิศทางตามกระแสระยะสั้น' },
  2: { label: 'คนยืดหยุ่นรับมือไว', siamese: 'ทวิภาวะราศี', temperament: 'เป็นคนปรับตัวคล่อง เรียนรู้เร็ว และรับมือหลายบทบาทพร้อมกันได้ดี' },
  3: { label: 'คนใส่ใจและตอบสนองไว', siamese: 'จรราศี', temperament: 'เป็นคนรับรู้ความรู้สึกคนอื่นไว ปกป้องคนใกล้ตัว และลงมือตามสัญชาตญาณ' },
  4: { label: 'คนตรงไปตรงมาและมั่นคง', siamese: 'สถิรราศี', temperament: 'เป็นคนมีศักดิ์ศรี ชัดเจนในจุดยืน และอึดพอที่จะสร้างผลงานระยะยาว' },
  5: { label: 'คนช่างสังเกตและคิดละเอียด', siamese: 'ทวิภาวะราศี', temperament: 'เป็นคนช่างสังเกต คิดวิเคราะห์รอบคอบ และชั่งน้ำหนักหลายมุมก่อนตัดสินใจ' },
  6: { label: 'คนประสานสมดุลและรุกเจรจา', siamese: 'จรราศี', temperament: 'เป็นคนมองหาความยุติธรรม เชื่อมโยงคนเก่ง และพร้อมเดินหน้าเจรจา' },
  7: { label: 'คนมุ่งมั่นและเจาะลึก', siamese: 'สถิรราศี', temperament: 'เป็นคนโฟกัสลึก เด็ดเดี่ยว และทุ่มเทเต็มร้อยเมื่อปักธงเป้าหมายแล้ว' },
  8: { label: 'คนเปิดรับและมองภาพใหญ่', siamese: 'ทวิภาวะราศี', temperament: 'เป็นคนยึดหลักคิดชัดเจน เปิดกว้างต่อโอกาสใหม่ และมองหาขอบฟ้าที่ใหญ่กว่าเดิม' },
  9: { label: 'คนลงมือจริงและเป็นระบบ', siamese: 'จรราศี', temperament: 'เป็นคนเน้นผลลัพธ์จับต้องได้ มีเป้าหมายชัดเจน และจัดการงานเป็นโครงสร้าง' },
  10: { label: 'คนคิดอิสระและนอกกรอบ', siamese: 'สถิรราศี', temperament: 'เป็นคนเป็นตัวของตัวเองสูง กล้าคิดต่างอย่างมั่นคง และไม่ไหลตามกระแส' },
  11: { label: 'คนรับรู้ลึกและปรับตัวพลิ้ว', siamese: 'ทวิภาวะราศี', temperament: 'เป็นคนเข้าใจความซับซ้อน อ่านบรรยากาศเก่ง และปรับตัวตามบริบทที่เปลี่ยนได้ไว' },
};

export interface PlanetSymptomProfile {
  siameseElement: string;
  archetype: string;
  positiveSymptom: string;
  frictionSymptom: string;
  failureMode: string;
}

/**
 * Acharn Chian "ดาวบอกอาการ" (Planets show the symptom/style of action).
 * Layer 1 prose uses plain observable behaviors and asymmetric situational failure modes.
 */
export const PLANET_SYMPTOMS: Record<PlanetId, PlanetSymptomProfile> = {
  Sun: {
    siameseElement: 'Fire',
    archetype: 'direct ownership and executive weight',
    positiveSymptom: 'taking final ownership in the room and setting unmistakable direction',
    frictionSymptom: 'turning routine pushback into a bruised-ego standoff',
    failureMode: 'Under low stakes you delegate easily; under high stakes you pull the wheel back even if it slows the whole team down.',
  },
  Moon: {
    siameseElement: 'Earth',
    archetype: 'emotional instincts and rapport',
    positiveSymptom: 'reading the room quickly and earning trust through real attentiveness',
    frictionSymptom: 'taking others’ shifting moods personally and stalling on gut swings',
    failureMode: 'When relationships feel warm, your instincts read people accurately. When tension turns silent, you replay minor remarks instead of asking straight out.',
  },
  Mars: {
    siameseElement: 'Air',
    archetype: 'speed under pressure and hands-on grit',
    positiveSymptom: 'moving first on messy builds and fixing broken workflows hands-on',
    frictionSymptom: 'pushing straight into arguments before checking the exit clauses',
    failureMode: 'When nobody else steps up, you shoulder the hit and ship the work yourself. Once pressure spikes, though, you cut corners on consensus and pick fights you did not need.',
  },
  Mercury: {
    siameseElement: 'Water',
    archetype: 'math, speech, and commercial logic',
    positiveSymptom: 'spotting the math in a deal quickly and turning ideas into working systems',
    frictionSymptom: 'nitpicking contract clauses or splitting focus across unfinished threads',
    failureMode: 'In routine sprints your analysis keeps meetings crisp. When ambiguity drags on, you reopen settled details instead of committing to a rough draft.',
  },
  Jupiter: {
    siameseElement: 'Earth',
    archetype: 'judgment, standards, and long-horizon trust',
    positiveSymptom: 'backing sound decisions with patient mentors and long-term trust',
    frictionSymptom: 'clinging to idealistic principles even when numbers fail to pencil out',
    failureMode: 'In calm planning rooms people rely on your ethics and broad view. Under urgent trade-offs, you hesitate to walk away from an unworkable deal.',
  },
  Venus: {
    siameseElement: 'Water',
    archetype: 'diplomacy, taste, and commercial charm',
    positiveSymptom: 'smoothing tense negotiations and pricing craft so deals feel easy to sign',
    frictionSymptom: 'giving away margin just to keep the meeting polite',
    failureMode: 'Around supportive allies you turn friction into goodwill. Inside hard boundary or pricing talks, you soften your terms too early to dodge awkwardness.',
  },
  Saturn: {
    siameseElement: 'Fire',
    archetype: 'endurance, structure, and long timelines',
    positiveSymptom: 'sticking with tedious fundamentals long after everyone else quits',
    frictionSymptom: 'carrying obligations alone until bottlenecks turn chronic',
    failureMode: 'Under steady routines your persistence compounds reliably. When deadlines tighten, you push harder—and overload the scope rather than asking for backup.',
  },
  Rahu: {
    siameseElement: 'Air',
    archetype: 'bold leaps and unfamiliar territory',
    positiveSymptom: 'spotting unconventional angles and breaking into new markets first',
    frictionSymptom: 'betting too fast on an untested shortcut before checking downside risk',
    failureMode: 'In unfamiliar markets you outthink competitors stuck in old habits. After an early win, you tend to scale bets twice as fast as your verification catches up.',
  },
  PhraKet: {
    siameseElement: 'Spirit',
    archetype: 'early pattern recognition and detachment',
    positiveSymptom: 'catching subtle warning signs months before the spreadsheet shows them',
    frictionSymptom: 'tuning out practical schedules once an idea loses personal meaning',
    failureMode: 'Away from daily noise your foresight cuts straight to the real issue. Under rigid corporate schedules, you pull back abruptly instead of negotiating space.',
  },
  Uranus: {
    siameseElement: 'Ether',
    archetype: 'sudden breakthroughs and modernization',
    positiveSymptom: 'scrapping stale tools quickly and modernizing slow workflows overnight',
    frictionSymptom: 'tearing down working systems mid-sprint out of sheer boredom',
    failureMode: 'When a project stalls, one bold rewrite from you unlocks months of speed. Once operations turn stable, restlessness tempts you to blow up processes that were finally paying off.',
  },
};

export const PLANET_SYMPTOMS_TH: Record<PlanetId, { positiveSymptom: string; frictionSymptom: string }> = {
  Sun: {
    positiveSymptom: 'ภาวะผู้นำที่ชัดเจน ความรับผิดชอบเต็มตัว และบุคลิกที่น่าเชื่อถือ',
    frictionSymptom: 'ความขัดแย้งทางทิฐิ ความใจร้อนกับกฎเกณฑ์แข็งตัว หรือการแบกอำนาจตัดสินใจไว้คนเดียว',
  },
  Moon: {
    positiveSymptom: 'สัญชาตญาณที่อบอุ่น เสน่ห์การเข้าถึงผู้คน และความละเอียดอ่อนในการดูแล',
    frictionSymptom: 'ความกังวลคิดมาก อารมณ์แกว่งตามบรรยากาศรอบตัว หรือการรับภาระทางใจจากคนอื่น',
  },
  Mars: {
    positiveSymptom: 'ความกล้าลงมือทำจริง ทักษะเชิงปฏิบัติ และความอึดเดินหน้าไม่ถอย',
    frictionSymptom: 'ความใจร้อน การปะทะตรงๆ หรือการพุ่งเข้าไปลุยก่อนวางแผนทางหนีทีไล่',
  },
  Mercury: {
    positiveSymptom: 'การสื่อสารที่เฉียบคม ความคล่องตัวเชิงธุรกิจ และการแก้ปัญหาเป็นระบบ',
    frictionSymptom: 'การต่อรองมากเกินจำเป็น สมาธิแตกหลายเรื่อง หรือความคลาดเคลื่อนในเอกสารสัญญา',
  },
  Jupiter: {
    positiveSymptom: 'วิจารณญาณที่รอบคอบ การได้แรงหนุนจากผู้ใหญ่ และความไว้วางใจระยะยาว',
    frictionSymptom: 'การยึดหลักการตายตัวเกินไป หรือการรับผิดชอบภาระใหญ่เกินกำลัง',
  },
  Venus: {
    positiveSymptom: 'ศิลปะการทูต รสนิยมที่ดึงดูดโอกาส และความราบรื่นด้านผลประโยชน์',
    frictionSymptom: 'การยอมประนีประนอมมากเกินไป ความล่าช้าเพราะติดสบาย หรือขอบเขตการเงินที่คลุมเครือ',
  },
  Saturn: {
    positiveSymptom: 'ความอึดทนทานระดับสูง การวางโครงสร้างแน่น และผลลัพธ์ที่สะสมระยะยาว',
    frictionSymptom: 'จังหวะที่เดินช้า ความกดดันสูง หรือความรู้สึกหนักจากภาระผูกพันเรื้อรัง',
  },
  Rahu: {
    positiveSymptom: 'มุมมองนอกกรอบ ไหวพริบเชิงกลยุทธ์ และความได้เปรียบในตลาดใหม่หรือต่างแดน',
    frictionSymptom: 'การเร่งเกินขอบเขต ความเสี่ยงที่มองเห็นไม่ชัด หรือการหลงทางในทางลัดที่ผันผวนสูง',
  },
  PhraKet: {
    positiveSymptom: 'ลางสังหรณ์เฉียบคม มุมมองแตกต่างไม่เหมือนใคร และสายตาจับสัญญาณล่วงหน้า',
    frictionSymptom: 'ความคลุมเครือที่จับต้องยาก หรือจุดเปลี่ยนที่ไม่เข้าตารางเวลาตายตัว',
  },
  Uranus: {
    positiveSymptom: 'ความคิดสร้างสรรค์เชิงนวัตกรรม การปรับตัวทันสมัย และอิสรภาพในการทำงาน',
    frictionSymptom: 'การเปลี่ยนทิศทางกะทันหัน ความเบื่อหน่ายงานจำเจ หรือการรื้อโครงสร้างแบบฉับพลัน',
  },
};

/**
 * Summarizes Acharn Chian's multi-planet conjunction priority inside a house:
 * 1) Identify anchor planet (Kaset in sign, or primary house lord)
 * 2) Summarize Benefic vs Malefic balance
 * 3) Highlight Conjunction pairs (Ally / Power / Elemental / Friction)
 */
export function summarizeConjunctionCluster(
  occupants: PlanetId[],
  planets: Record<PlanetId, PlanetPlacement>,
  pairs: PlanetaryPairMatch[],
  lang: UiLang = 'en'
): string | null {
  if (occupants.length === 0) return null;

  const kasetAnchor = occupants.find((id) => planets[id].dignities.includes('Kaset'));
  const benefics = occupants.filter((id) => planets[id].nature === 'Benefic').length;
  const malefics = occupants.length - benefics;
  const conjPairs = pairs.filter(
    (pr) =>
      pr.relation === 'Conjunction' &&
      occupants.includes(pr.planets[0]) &&
      occupants.includes(pr.planets[1])
  );

  if (lang === 'th') {
    const namesTh = occupants.map((id) => `${PLANETS_SIAMESE_TH[id]} (${PLANETS_META[id].thaiNumeral})`);
    if (occupants.length === 1) {
      const p = planets[occupants[0]];
      const digNote = p.dignities.length > 0 ? ` ได้ตำแหน่ง${p.dignities.map((d) => DIGNITIES_TH[d]).join('/')}` : '';
      return `ดาวสถิตในเรือน: ${namesTh[0]}${digNote} ครองพื้นที่อยู่โดยตรง (${p.nature === 'Benefic' ? 'ศุภเคราะห์' : 'บาปเคราะห์'})`;
    }
    const anchorText = kasetAnchor
      ? `${PLANETS_SIAMESE_TH[kasetAnchor]} (${PLANETS_META[kasetAnchor].thaiNumeral}) เป็นเกษตรครองเรือนเป็นแกนหลักให้กลุ่มดาว`
      : `${benefics >= malefics ? 'กำลังศุภเคราะห์เด่นช่วยพยุงสมดุลกลุ่มดาว' : 'บาปเคราะห์รวมตัวทำให้เรือนนี้เดินเกมเร็วและเข้มข้น'}`;
    const pairParts = conjPairs.map(
      (pr) => `${PAIR_TYPE_TH[pr.pairType]} (${PLANETS_META[pr.planets[0]].thaiNumeral}–${PLANETS_META[pr.planets[1]].thaiNumeral})`
    );
    const pairText = pairParts.length > 0 ? ` · คู่ดาวที่กุมกัน: ${pairParts.join(', ')}` : '';
    return `ดาวกุมกันหลายดวง (${namesTh.join(' + ')}): ${anchorText}${pairText}`;
  }

  const names = occupants.map((id) => `${PLANETS_META[id].en} (${PLANETS_META[id].thaiNumeral})`);
  if (occupants.length === 1) {
    const p = planets[occupants[0]];
    const digNote = p.dignities.length > 0 ? ` in ${p.dignities.join('/')}` : '';
    return `Active House Guest: ${names[0]}${digNote} sits directly here (${p.nature.toLowerCase()} tone), shaping day-to-day reality.`;
  }

  const pairParts = conjPairs.map(
    (pr) => `${pr.pairType} Pair (${PLANETS_META[pr.planets[0]].thaiNumeral}–${PLANETS_META[pr.planets[1]].thaiNumeral})`
  );

  const anchorText = kasetAnchor
    ? `${PLANETS_META[kasetAnchor].en} (${PLANETS_META[kasetAnchor].thaiNumeral}) holds Kaset (home-sign authority) to anchor this cluster.`
    : `${benefics >= malefics ? 'Benefic balance keeps the group constructive' : 'High malefic energy makes this arena intense and fast-moving'}.`;

  const pairText = pairParts.length > 0 ? ` Key pairings inside: ${pairParts.join(', ')}.` : '';
  return `Crowded Arena (${names.join(' + ')}): ${anchorText}${pairText}`;
}

/**
 * Surfaces significant planetary aspects hitting a house lord (Opposition 7, Trine 5/9, Yoke, Square)
 * with special emphasis on Jupiter/Venus support or Saturn/Mars/Rahu tension.
 */
export function summarizeLordAspects(
  lord: TaksaPlanetId,
  aspects: SiameseAspectMatch[],
  planets: Record<PlanetId, PlanetPlacement>,
  lang: UiLang = 'en'
): string | null {
  const relevant = aspects.filter(
    (a) =>
      a.aspectType !== 'Conjunction' &&
      !a.toHouse &&
      (a.fromPlanet === lord || a.toPlanet === lord)
  );

  // Prioritize Opposition7 and Trine5/Trine9 from major planets (Jupiter, Venus, Saturn, Mars, Rahu)
  const prioritized = relevant.filter((a) => {
    const other = a.fromPlanet === lord ? a.toPlanet! : a.fromPlanet;
    if (other === 'PhraKet' || other === 'Uranus') return false;
    return (
      a.aspectType === 'Opposition7' ||
      a.aspectType === 'Trine5' ||
      a.aspectType === 'Trine9' ||
      a.isSpecialDrishti
    );
  });

  if (prioritized.length === 0) return null;

  const highlights: string[] = [];
  for (const a of prioritized.slice(0, 3)) {
    const other = (a.fromPlanet === lord ? a.toPlanet! : a.fromPlanet) as TaksaPlanetId;
    const otherMeta = PLANETS_META[other];
    const otherPl = planets[other];

    if (lang === 'th') {
      const digTag = otherPl.dignities.length > 0 ? ` [${DIGNITIES_TH[otherPl.dignities[0]]}]` : '';
      const houseTag = otherPl.house ? ` จากเรือน${HOUSES_SIAMESE_TH[otherPl.house]}` : '';
      const relLabel =
        a.aspectType === 'Opposition7'
          ? 'เล็งตรง (7)'
          : a.aspectType === 'Trine5' || a.aspectType === 'Trine9'
          ? 'ตรีโกณ (5/9)'
          : `ส่งเกณฑ์ (${a.aspectType})`;
      const effect =
        other === 'Jupiter' || other === 'Venus'
          ? 'ช่วยคานสมดุลและหนุนแรงบวก'
          : 'เพิ่มแรงกดดัน เร่งจังหวะ และทดสอบความแกร่ง';
      highlights.push(`${PLANETS_SIAMESE_TH[other]} (${otherMeta.thaiNumeral}${digTag}${houseTag}) ${relLabel} — ${effect}`);
    } else {
      const digTag = otherPl.dignities.length > 0 ? ` [${otherPl.dignities[0]}]` : '';
      const houseTag = otherPl.house ? ` from H${otherPl.house}` : '';
      const relLabel =
        a.aspectType === 'Opposition7'
          ? 'directly opposes (7th)'
          : a.aspectType === 'Trine5' || a.aspectType === 'Trine9'
          ? 'trines (5/9)'
          : `aspects (${a.aspectType})`;
      const effect =
        other === 'Jupiter' || other === 'Venus'
          ? 'offering wise counterbalance and support'
          : 'adding urgency, pressure, or structural testing';

      highlights.push(`${otherMeta.en} (${otherMeta.thaiNumeral}${digTag}${houseTag}) ${relLabel}, ${effect}`);
    }
  }

  return lang === 'th'
    ? `มุมสัมพันธ์ถึงเจ้าเรือน: ${highlights.join('; ')}`
    : `Cross-Chart Aspects: ${highlights.join('; ')}.`;
}

export function summarizeLagnaAspects(
  aspects: SiameseAspectMatch[],
  planets: Record<PlanetId, PlanetPlacement>,
  lang: UiLang = 'en'
): string | null {
  const lagnaHits = aspects.filter(
    (a) =>
      a.toHouse === 1 &&
      a.aspectType !== 'Conjunction' &&
      (a.aspectType === 'Opposition7' ||
        a.aspectType === 'Trine5' ||
        a.aspectType === 'Trine9' ||
        a.aspectType === 'Square10' ||
        a.aspectType === 'Square4' ||
        a.isSpecialDrishti)
  );

  if (lagnaHits.length === 0) return null;

  const sorted = [...lagnaHits].sort((a, b) => {
    const rank = (t: SiameseAspectMatch['aspectType']) =>
      t === 'Opposition7' ? 0 : t === 'Trine5' || t === 'Trine9' ? 1 : 2;
    return rank(a.aspectType) - rank(b.aspectType);
  });

  const parts: string[] = [];
  for (const a of sorted.slice(0, 3)) {
    const p = planets[a.fromPlanet];
    const meta = PLANETS_META[a.fromPlanet];
    if (lang === 'th') {
      const dig = p.dignities.length > 0 ? ` [${DIGNITIES_TH[p.dignities[0]]}]` : '';
      const fromH = p.house ? ` จากเรือน${HOUSES_SIAMESE_TH[p.house]}` : '';
      const rel =
        a.aspectType === 'Opposition7'
          ? 'เล็งลัคนา (7)'
          : a.aspectType === 'Trine5' || a.aspectType === 'Trine9'
          ? 'ส่งเกณฑ์ตรีโกณถึงลัคนา'
          : `ส่งเกณฑ์ถึงลัคนา (${a.aspectType})`;
      parts.push(`${PLANETS_SIAMESE_TH[a.fromPlanet]} (${meta.thaiNumeral}${dig}${fromH}) ${rel}`);
    } else {
      const dig = p.dignities.length > 0 ? ` [${p.dignities[0]}]` : '';
      const fromH = p.house ? ` from H${p.house}` : '';
      const rel =
        a.aspectType === 'Opposition7'
          ? 'directly opposes your Lagna (7th)'
          : a.aspectType === 'Trine5' || a.aspectType === 'Trine9'
          ? 'casts a trine (5/9) onto your Lagna'
          : `aspects your Lagna (${a.aspectType})`;
      parts.push(`${meta.en} (${meta.thaiNumeral}${dig}${fromH}) ${rel}`);
    }
  }

  return lang === 'th'
    ? `เกณฑ์กระทบจุดเกิด (ลัคนา): ${parts.join('; ')}`
    : `Aspects to Ascendant (Lagna): ${parts.join('; ')}.`;
}

export const BEHAVIORAL_DRIVER_LABEL: Record<PlanetId, string> = {
  Sun: 'direct ownership',
  Moon: 'gut rapport',
  Mars: 'fast execution',
  Mercury: 'sharp analysis',
  Jupiter: 'steady judgment',
  Venus: 'calm diplomacy',
  Saturn: 'patient standards',
  Rahu: 'bold risk-taking',
  PhraKet: 'pattern instinct',
  Uranus: 'fast reinvention',
};

export const BEHAVIORAL_DRIVER_LABEL_TH: Record<PlanetId, string> = {
  Sun: 'ภาวะผู้นำและอำนาจตัดสินใจ',
  Moon: 'สัญชาตญาณและการรับรู้ผู้คน',
  Mars: 'ความกล้าและความเร็วในการลงมือ',
  Mercury: 'การคิดวิเคราะห์เป็นระบบ',
  Jupiter: 'วิจารณญาณและมุมมองระยะยาว',
  Venus: 'ศิลปะการทูตและรสนิยม',
  Saturn: 'ความมีวินัยและโครงสร้างระยะยาว',
  Rahu: 'ความทะเยอทะยานนอกกรอบ',
  PhraKet: 'การจับสัญญาณล่วงหน้า',
  Uranus: 'การคิดค้นและพลิกโฉม',
};

/**
 * Secular behavioral summary of multiple drivers converging in an arena (Layer 1).
 */
export function summarizeBehavioralCluster(
  occupants: PlanetId[],
  planets: Record<PlanetId, PlanetPlacement>,
  pairs: PlanetaryPairMatch[],
  arenaLabel: string,
  lang: UiLang = 'en'
): string | null {
  if (occupants.length === 0) return null;

  if (occupants.length === 1) {
    const p = planets[occupants[0]];
    const isStrong =
      p.dignities.includes('Kaset') ||
      p.dignities.includes('MahaUcha') ||
      p.dignities.includes('Rachachok');
    if (lang === 'th') {
      return `ด้าน${arenaLabel} มีแรงขับตรงเรื่อง${BEHAVIORAL_DRIVER_LABEL_TH[p.id]}${isStrong ? ' ในระดับที่มั่นคงเป็นพิเศษ' : ''}`;
    }
    return `${arenaLabel} runs directly on ${BEHAVIORAL_DRIVER_LABEL[p.id]}${isStrong ? ' with unusual consistency' : ''}.`;
  }

  const kasetAnchor = occupants.find((id) => planets[id].dignities.includes('Kaset'));
  const hasFriction = pairs.some(
    (pr) =>
      pr.relation === 'Conjunction' &&
      pr.pairType === 'Friction' &&
      occupants.includes(pr.planets[0]) &&
      occupants.includes(pr.planets[1])
  );
  const hasSupport = pairs.some(
    (pr) =>
      pr.relation === 'Conjunction' &&
      (pr.pairType === 'Ally' || pr.pairType === 'Power') &&
      occupants.includes(pr.planets[0]) &&
      occupants.includes(pr.planets[1])
  );

  if (lang === 'th') {
    const traitsTh = occupants.slice(0, 3).map((id) => BEHAVIORAL_DRIVER_LABEL_TH[id]).join(' · ');
    const anchorTh = kasetAnchor
      ? `โดยมี${BEHAVIORAL_DRIVER_LABEL_TH[kasetAnchor]}คอยคุมจังหวะให้มั่นคง`
      : 'ทำให้มีหลายแรงขับทำงานซ้อนกันอยู่ในพื้นที่เดียว';
    const tradeTh =
      hasFriction && hasSupport
        ? ' — เกิดทั้งพลังผลิตผลงานสูงและความขัดแย้งเล็กๆ ระหว่างความรอบคอบกับความใจร้อน'
        : hasFriction
        ? ' — มีแรงตึงแฝงภายในที่ต้องอาศัยกติกาชัดเจนช่วยคาน'
        : hasSupport
        ? ' — แรงขับทั้งหมดช่วยเสริมพลังกันอย่างลงตัว'
        : '';
    return `จุดรวมพลังสำคัญ (${occupants.length} ปัจจัยใน${arenaLabel}): ${traitsTh} ทำงานร่วมกัน ${anchorTh}${tradeTh}`;
  }

  const traits = occupants.slice(0, 3).map((id) => BEHAVIORAL_DRIVER_LABEL[id]).join(' and ');
  const anchorText = kasetAnchor
    ? `${BEHAVIORAL_DRIVER_LABEL[kasetAnchor]} sets the pace and keeps decisions steady`
    : 'multiple habits compete for attention without one clear lead';
  const tradeOff = hasFriction && hasSupport
    ? ' You ship fast here, though caution and impatience clash inside the same meeting.'
    : hasFriction
    ? ' Without written limits upfront, competing instincts start arguments.'
    : hasSupport
    ? ' Those instincts back each other up naturally under pressure.'
    : '';

  return `${occupants.length} distinct impulses crowd into ${arenaLabel} (${traits})—${anchorText}.${tradeOff}`;
}

/**
 * Secular behavioral summary of external pressures hitting an arena's driver (Layer 1).
 */
export function summarizeBehavioralAspects(
  lord: TaksaPlanetId,
  aspects: SiameseAspectMatch[],
  planets: Record<PlanetId, PlanetPlacement>,
  lang: UiLang = 'en'
): string | null {
  const relevant = aspects.filter(
    (a) =>
      a.aspectType !== 'Conjunction' &&
      !a.toHouse &&
      (a.fromPlanet === lord || a.toPlanet === lord)
  );

  const prioritized = relevant.filter((a) => {
    const other = a.fromPlanet === lord ? a.toPlanet! : a.fromPlanet;
    if (other === 'PhraKet' || other === 'Uranus') return false;
    return (
      a.aspectType === 'Opposition7' ||
      a.aspectType === 'Trine5' ||
      a.aspectType === 'Trine9' ||
      a.isSpecialDrishti
    );
  });

  if (prioritized.length === 0) return null;

  const supportive = prioritized.find((a) => {
    const other = a.fromPlanet === lord ? a.toPlanet! : a.fromPlanet;
    return other === 'Jupiter' || other === 'Venus';
  });
  const pressing = prioritized.find((a) => {
    const other = a.fromPlanet === lord ? a.toPlanet! : a.fromPlanet;
    return other === 'Saturn' || other === 'Mars' || other === 'Rahu';
  });

  const parts: string[] = [];
  if (supportive) {
    const other = (supportive.fromPlanet === lord ? supportive.toPlanet! : supportive.fromPlanet) as TaksaPlanetId;
    const isStrong =
      planets[other].dignities.includes('MahaUcha') ||
      planets[other].dignities.includes('Kaset');
    if (lang === 'th') {
      parts.push(
        `${BEHAVIORAL_DRIVER_LABEL_TH[other]}${isStrong ? 'ที่เข้มแข็งมาก' : ''} ทำหน้าที่เป็นตัวถ่วงดุลคอยประคอง ไม่ให้ความใจร้อนระยะสั้นมาทำลายผลลัพธ์ระยะยาว`
      );
    } else {
      parts.push(
        `When you get impatient, ${isStrong ? 'strong ' : ''}${BEHAVIORAL_DRIVER_LABEL[other]} slows your hand enough to keep long-term deals intact.`
      );
    }
  }
  if (pressing) {
    const other = (pressing.fromPlanet === lord ? pressing.toPlanet! : pressing.fromPlanet) as TaksaPlanetId;
    if (lang === 'th') {
      parts.push(
        `${BEHAVIORAL_DRIVER_LABEL_TH[other]} เพิ่มแรงกดดันเชิงผลงาน กระตุ้นให้ด้านนี้ต้องพิสูจน์ฝีมือผ่านสถานการณ์จริง`
      );
    } else {
      parts.push(
        `When deadlines tighten, ${BEHAVIORAL_DRIVER_LABEL[other]} pushes harder—forcing you to prove claims with hard evidence.`
      );
    }
  }

  if (parts.length === 0) return null;
  return lang === 'th'
    ? `แรงคานสมดุลและแรงกดดัน: ${parts.join('; ')}`
    : parts.join(' ');
}

/**
 * Secular summary of external forces shaping baseline operating style (Arena 01).
 */
export function summarizeBehavioralLagnaAspects(
  aspects: SiameseAspectMatch[],
  planets: Record<PlanetId, PlanetPlacement>,
  lang: UiLang = 'en'
): string | null {
  const hits = aspects.filter(
    (a) =>
      a.toHouse === 1 &&
      a.aspectType !== 'Conjunction' &&
      (a.aspectType === 'Opposition7' || a.aspectType === 'Trine5' || a.aspectType === 'Trine9')
  );
  if (hits.length === 0) return null;

  if (lang === 'th') {
    const topTh = hits.slice(0, 2).map((a) => {
      const p = planets[a.fromPlanet];
      const isStrong = p.dignities.includes('MahaUcha') || p.dignities.includes('Kaset');
      return `${BEHAVIORAL_DRIVER_LABEL_TH[a.fromPlanet]}${isStrong ? 'ที่เข้มข้นเป็นพิเศษ' : ''}`;
    });
    return `ตัวถ่วงสมดุลบุคลิก: สไตล์การตัดสินใจของคุณถูกขัดเกลาโดยตรงจาก${topTh.join(' และ')}`;
  }

  const top = hits.slice(0, 2).map((a) => {
    const p = planets[a.fromPlanet];
    const isStrong = p.dignities.includes('MahaUcha') || p.dignities.includes('Kaset');
    return `${isStrong ? 'steady ' : ''}${BEHAVIORAL_DRIVER_LABEL[a.fromPlanet]}`;
  });

  return `Outside expectations test your default style directly through ${top.join(' and ')}—people notice fast when you hold firm.`;
}

export interface SolarBaselineDriverSummary {
  strengthsSummary: string;
  adaptationSummary: string;
  chemistrySummary: string;
  dignityProvenance: string;
  pairProvenance: string;
}

/**
 * Computes rich Acharn Chian planetary-level strengths, friction adaptations, and
 * 4-category cross-driver chemistry purely from true-sky coordinates (usable even without birth time).
 */
export function summarizeSolarBaselineDrivers(
  planets: Record<PlanetId, PlanetPlacement>,
  pairs: PlanetaryPairMatch[],
  aspects: SiameseAspectMatch[],
  lang: UiLang = 'en'
): SolarBaselineDriverSummary {
  const strongDrivers: string[] = [];
  const adaptDrivers: string[] = [];
  const digNotes: string[] = [];

  for (const pl of Object.values(planets)) {
    const label = lang === 'th' ? BEHAVIORAL_DRIVER_LABEL_TH[pl.id] : BEHAVIORAL_DRIVER_LABEL[pl.id];
    const pMeta = PLANETS_META[pl.id];
    const sym = lang === 'th' ? PLANET_SYMPTOMS_TH[pl.id] : PLANET_SYMPTOMS[pl.id];

    if (
      pl.dignities.includes('Kaset') ||
      pl.dignities.includes('MahaUcha') ||
      pl.dignities.includes('Rachachok') ||
      pl.dignities.includes('Mahachak')
    ) {
      strongDrivers.push(`${label} (${sym.positiveSymptom})`);
      digNotes.push(
        lang === 'th'
          ? `${PLANETS_SIAMESE_TH[pl.id]} (${pMeta.thaiNumeral}): ${pl.dignities.map((d) => DIGNITIES_TH[d]).join('/')}`
          : `${pMeta.en} (${pMeta.thaiNumeral}): ${pl.dignities.join('/')}`
      );
    }
    if (pl.dignities.includes('Pra') || pl.dignities.includes('Nit')) {
      adaptDrivers.push(
        lang === 'th'
          ? `${label} (ต้องออกแบบวิธีเฉพาะตัว: ระวัง${sym.frictionSymptom})`
          : `${label} (requires deliberate customization: watch for ${sym.frictionSymptom})`
      );
      digNotes.push(
        lang === 'th'
          ? `${PLANETS_SIAMESE_TH[pl.id]} (${pMeta.thaiNumeral}): ${pl.dignities.map((d) => DIGNITIES_TH[d]).join('/')}`
          : `${pMeta.en} (${pMeta.thaiNumeral}): ${pl.dignities.join('/')}`
      );
    }
  }

  const allies = pairs.filter((p) => p.pairType === 'Ally' || p.pairType === 'Power' || p.pairType === 'Elemental');
  const frictions = pairs.filter((p) => p.pairType === 'Friction');
  const retroPlanets = Object.values(planets).filter((p) => p.motionState === 'Retrograde');

  if (lang === 'th') {
    const strengthsSummary =
      strongDrivers.length > 0
        ? `แม้ยังไม่มีเวลาเกิดแน่ชัด โครงสร้างพื้นฐานของคุณก็แสดงจุดแข็งที่พึ่งพาได้ชัดในด้าน${strongDrivers.slice(0, 2).join('; ')}`
        : 'แรงขับพื้นฐานของคุณทำงานในโหมดสมดุลและปรับตัวได้ง่าย ไม่ได้พึ่งขั้วใดขั้วหนึ่งเพียงด้านเดียว ทำให้การสั่งสมทักษะทีละขั้นเห็นผลสม่ำเสมอ';

    const adaptationSummary =
      adaptDrivers.length > 0
        ? `ขณะเดียวกัน ${adaptDrivers.slice(0, 2).join('; ')} — ตามหลักวิธีคิดนี้ จุดดังกล่าวไม่ได้แปลว่าอ่อนแอ แต่ชี้จุดที่ตำราสำเร็จรูปทั่วไปใช้ไม่ได้ผลและต้องออกแบบวิธีของตัวเอง`
        : retroPlanets.length > 0
        ? `จังหวะทบทวนภายในทำงานเด่นในด้าน${retroPlanets.slice(0, 2).map((p) => BEHAVIORAL_DRIVER_LABEL_TH[p.id]).join(' และ ')} การตัดสินใจที่ดีที่สุดของคุณมักสุกงอมจากการตรวจทานรอบสอง`
        : 'แรงขับหลักไม่มีแรงบิดเบือนรุนแรง เปิดทางให้วางกิจวัตรการทำงานที่สม่ำเสมอได้ชัดเจน';

    const chemistrySummary = `ภายในโครงสร้างแรงขับของคุณ มีสายเสริมพลัง ${allies.length} คู่ และคู่ท้าทายที่ก่อให้เกิดการเรียนรู้ ${frictions.length} คู่ เชื่อมโยงกลไกกันทั้งระบบ`;

    return {
      strengthsSummary,
      adaptationSummary,
      chemistrySummary,
      dignityProvenance: digNotes.length > 0 ? digNotes.join(' · ') : 'มาตรฐานตำแหน่งดาวครบทั้ง 10 ดวง',
      pairProvenance:
        pairs.length > 0
          ? pairs
              .slice(0, 5)
              .map((p) => `${PLANETS_SIAMESE_TH[p.planets[0]]}–${PLANETS_SIAMESE_TH[p.planets[1]]} [${PAIR_TYPE_TH[p.pairType]}/${p.relation}]`)
              .join(' · ')
          : 'ไม่พบคู่ดาวในเกณฑ์หลัก',
    };
  }

  const strengthsSummary =
    strongDrivers.length > 0
      ? `Even without an anchor hour, your baseline sky architecture shows unusually reliable leverage in ${strongDrivers.slice(0, 2).join('; ')}.`
      : 'Your underlying drivers operate in balanced, adaptable mode rather than relying on a single dominant extreme—meaning steady skill stacking compounds reliably.';

  const adaptationSummary =
    adaptDrivers.length > 0
      ? `At the same time, ${adaptDrivers.slice(0, 2).join('; ')}. In this methodology, these zones do not mean weakness—they mark where standard borrowed playbooks underperform and original methods win.`
      : retroPlanets.length > 0
      ? `With reflective pacing active across ${retroPlanets.slice(0, 2).map((p) => BEHAVIORAL_DRIVER_LABEL[p.id]).join(' and ')}, your best decisions mature through second drafts rather than impulsive commitments.`
      : 'None of your core drivers carry acute structural distortion, giving you clean latitude to set steady routines.';

  const chemistrySummary = `Across your internal operating drivers, ${allies.length} reinforcing synergy connection(s) and ${frictions.length} creative-friction pairing(s) shape how your instincts handle pressure (${aspects.length} total geometric intersections active across sectors).`;

  return {
    strengthsSummary,
    adaptationSummary,
    chemistrySummary,
    dignityProvenance: digNotes.length > 0 ? digNotes.join(' · ') : 'Standard planetary dignities across all 10 bodies.',
    pairProvenance:
      pairs.length > 0
        ? pairs
            .slice(0, 5)
            .map((p) => `${PLANETS_META[p.planets[0]].en}–${PLANETS_META[p.planets[1]].en} [${p.pairType}/${p.relation}]`)
            .join(' · ')
        : 'No major 4-category planetary pair intersections.',
  };
}
