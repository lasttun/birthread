import type { BirthReadChartJSON, DignityType, HouseNumber } from '../types/chart';
import { HOUSE_PSYCH_META, HOUSE_PSYCH_META_TH } from '../engine/rules/story-translator';
import { computeWaiJorn } from '../engine/siamese/taksa';
import type { UiLang } from './i18n';

function escSvg(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const TERMINAL_LABEL: Record<string, string> = {
  SelfKaset: 'Self-Sustaining Anchor',
  ParivartanaLoop: 'Mutual Feedback Loop',
  PowerAnchor: 'High-Conviction Anchor',
  GrowthAnchor: 'Compounding Growth Anchor',
};

const TERMINAL_LABEL_TH: Record<string, string> = {
  SelfKaset: 'ฐานพึ่งพาตัวเองได้',
  ParivartanaLoop: 'วงจรเสริมพลังสองทาง',
  PowerAnchor: 'ฐานอำนาจตัดสินใจหลัก',
  GrowthAnchor: 'ฐานการเติบโตระยะยาว',
};

/**
 * Renders a crisp horizontal Causal Chain / Dispositor Vector SVG
 * for Chapter 02 and the Interactive Structural Explorer (/app).
 * Uses theme CSS custom properties so Paper, Dark, and AAA+ themes adapt cleanly.
 */
export function renderCausalChainSvg(
  chart: BirthReadChartJSON,
  startHouse: HouseNumber = 1,
  lang: UiLang = 'en'
): string {
  const chain = chart.dispositorChains?.[startHouse] ?? null;
  const metaMap = lang === 'th' ? HOUSE_PSYCH_META_TH : HOUSE_PSYCH_META;

  if (!chain || !chart.meta.birthTimeKnown) {
    return `
      <svg viewBox="0 0 680 120" class="w-full h-auto block" role="img" aria-label="Inherent structural baseline diagram without exact birth time">
        <rect x="0.5" y="0.5" width="679" height="119" rx="2" fill="var(--color-paper)" stroke="var(--color-ink)" stroke-opacity="0.18" />
        <text x="20" y="34" font-family="ui-monospace, monospace" font-size="10" fill="var(--color-accent)" letter-spacing="1.4">${lang === 'th' ? 'โหมดพื้นฐาน (ไม่ทราบเวลาเกิด)' : 'INHERENT STRUCTURAL MODE (BIRTH TIME UNKNOWN)'}</text>
        <text x="20" y="64" font-family="Georgia, serif" font-size="15" fill="var(--color-ink)">${lang === 'th' ? 'แรงขับหลัก → สไตล์ตัดสินใจ → สมดุลความร่วมมือ' : 'Core Drivers → Decision Style → Mutual Alignment'}</text>
        <text x="20" y="92" font-family="sans-serif" font-size="12" fill="var(--color-muted)">${lang === 'th' ? 'กรอกเวลาเกิดที่แน่นอนเพื่อปลดล็อกสายเหตุ–ผลทั้ง 12 ด้าน' : 'Enter an exact birth time to unlock the 12-arena cause-and-effect ownership chain.'}</text>
      </svg>
    `.trim();
  }

  // Extract ordered unique sequence of arena nodes along the dispositor hops
  const nodes: HouseNumber[] = [chain.house];
  for (const hop of chain.hops) {
    if (!nodes.includes(hop.toHouse)) {
      nodes.push(hop.toHouse);
    }
  }
  const displayNodes = nodes.slice(0, 5);
  const count = displayNodes.length;
  const width = 680;
  const height = 164;
  const padX = 24;
  const gap = count > 1 ? 26 : 0;
  const boxW = Math.min(148, Math.floor((width - padX * 2 - gap * Math.max(0, count - 1)) / count));
  const totalRowW = count * boxW + Math.max(0, count - 1) * gap;
  const startX = Math.floor((width - totalRowW) / 2);
  const boxY = 52;
  const boxH = 56;

  const nodesMarkup = displayNodes
    .map((hNum, idx) => {
      const x = startX + idx * (boxW + gap);
      const isTerminal = hNum === chain.terminalHouse;
      const meta = metaMap[hNum];
      const stroke = isTerminal ? 'var(--color-accent)' : 'var(--color-ink)';
      const strokeW = isTerminal ? '1.75' : '1';
      const strokeOp = isTerminal ? '0.9' : '0.28';
      const badge = isTerminal
        ? lang === 'th' ? 'ปลายทาง' : 'ANCHOR'
        : idx === 0
        ? lang === 'th' ? 'จุดเริ่ม' : 'ORIGIN'
        : lang === 'th' ? `ขั้นที่ ${idx}` : `STEP ${idx}`;
      const arrowMarkup =
        idx < count - 1
          ? `
            <line x1="${x + boxW + 4}" y1="${boxY + boxH / 2}" x2="${x + boxW + gap - 6}" y2="${boxY + boxH / 2}" stroke="var(--color-accent)" stroke-width="1.5" />
            <polygon points="${x + boxW + gap - 6},${boxY + boxH / 2 - 4} ${x + boxW + gap - 6},${boxY + boxH / 2 + 4} ${x + boxW + gap - 1},${boxY + boxH / 2}" fill="var(--color-accent)" />
          `
          : '';

      return `
        <g>
          <rect x="${x}" y="${boxY}" width="${boxW}" height="${boxH}" rx="2" fill="var(--color-paper)" stroke="${stroke}" stroke-width="${strokeW}" stroke-opacity="${strokeOp}" />
          <text x="${x + 10}" y="${boxY + 18}" font-family="ui-monospace, monospace" font-size="9.5" fill="${isTerminal ? 'var(--color-accent)' : 'var(--color-muted)'}" letter-spacing="0.8">${badge}</text>
          <text x="${x + 10}" y="${boxY + 38}" font-family="Georgia, serif" font-size="12.5" font-weight="600" fill="var(--color-ink)">${escSvg(meta.shortName)}</text>
          ${arrowMarkup}
        </g>
      `;
    })
    .join('');

  const footerLabel =
    chain.terminalType === 'ParivartanaLoop'
      ? lang === 'th'
        ? `วงจรปิดหมุนเวียนสองทางที่ด้าน${metaMap[chain.terminalHouse].shortName}`
        : `Closed Mutual Loop terminating at ${metaMap[chain.terminalHouse].shortName}`
      : `${(lang === 'th' ? TERMINAL_LABEL_TH[chain.terminalType] : TERMINAL_LABEL[chain.terminalType]) ?? 'Terminal Anchor'}: ${metaMap[chain.terminalHouse].shortName}`;

  return `
    <svg viewBox="0 0 ${width} ${height}" class="w-full h-auto block" role="img" aria-label="Causal Flow Diagram for ${escSvg(metaMap[startHouse].shortName)}">
      <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="2" fill="var(--color-paper)" stroke="var(--color-ink)" stroke-opacity="0.16" />
      <text x="20" y="26" font-family="ui-monospace, monospace" font-size="10" fill="var(--color-accent)" letter-spacing="1.2">${lang === 'th' ? `เส้นทางเชื่อมโยง · ${escSvg(metaMap[startHouse].title)}` : `CAUSAL CHAIN VECTOR · ${escSvg(metaMap[startHouse].shortName.toUpperCase())}`}</text>
      ${nodesMarkup}
      <text x="20" y="138" font-family="ui-monospace, monospace" font-size="10.5" fill="var(--color-muted)">${lang === 'th' ? 'บทสรุปของเส้นทางนี้:' : 'Outcome Routing:'} ${escSvg(footerLabel)}</text>
    </svg>
  `.trim();
}

export interface HorizonPoint {
  year: number;
  countingAge: number;
  activeHouse: HouseNumber;
  themeLabel: string;
  score: number;
  tier: 'Peak' | 'Balanced' | 'Consolidation';
  isCurrent: boolean;
}

/**
 * Computes the deterministic 12-Year Forward Inflection curve using pure Acharn Chian
 * Wai Jorn progression, dispositor anchor strength, and Taksa year resonance.
 */
export function compute12YearHorizonPoints(chart: BirthReadChartJSON): HorizonPoint[] {
  const birthYear = new Date(chart.meta.utcTimestamp).getUTCFullYear();
  const baseAge = chart.waiJorn?.countingAge ?? 28;
  const nowYear = new Date().getUTCFullYear();

  const points: HorizonPoint[] = [];
  for (let offset = 0; offset < 12; offset++) {
    const countingAge = Math.max(1, baseAge + offset);
    const completedAge = Math.max(0, countingAge - 1);
    const wai = chart.houseLords ? computeWaiJorn(completedAge, chart.houseLords) : null;
    const activeHouse: HouseNumber =
      wai?.activeHouse ?? (((completedAge % 12) + 1) as HouseNumber);
    const meta = HOUSE_PSYCH_META[activeHouse];

    let score = 62;
    if ([1, 2, 5, 9, 10, 11].includes(activeHouse)) score += 11;
    if ([6, 8, 12].includes(activeHouse)) score -= 10;

    const chain = chart.dispositorChains?.[activeHouse];
    if (chain?.terminalType === 'SelfKaset' || chain?.terminalType === 'ParivartanaLoop') score += 9;
    if (chain?.terminalType === 'PowerAnchor' || chain?.terminalType === 'GrowthAnchor') score += 6;

    if (wai?.activatedLord) {
      const lordPlacement = chart.planets[wai.activatedLord];
      if (
        lordPlacement?.dignities.some(
          (d: DignityType) => d === 'Kaset' || d === 'MahaUcha' || d === 'Rachachok'
        )
      ) {
        score += 8;
      }
      if (lordPlacement?.dignities.some((d: DignityType) => d === 'Pra' || d === 'Nit')) {
        score -= 7;
      }
      const role = chart.taksa.natal.planetToRole[wai.activatedLord];
      if (role === 'Sri' || role === 'Dech' || role === 'Montri') score += 5;
      if (role === 'Kalakini') score -= 8;
    }

    score = Math.max(30, Math.min(96, score));
    const tier: HorizonPoint['tier'] =
      score >= 74 ? 'Peak' : score >= 58 ? 'Balanced' : 'Consolidation';

    const cycleYear = birthYear + completedAge;
    points.push({
      year: cycleYear,
      countingAge,
      activeHouse,
      themeLabel: meta.shortName,
      score,
      tier,
      isCurrent: offset === 0 || cycleYear === nowYear,
    });
  }

  return points;
}

/**
 * Renders a Tufte-grade 12-Year Trajectory Sparkline SVG for Chapter 04.
 * Encodes signal tiers redundantly via both color and marker geometry (circle vs diamond).
 */
export function render12YearHorizonSvg(chart: BirthReadChartJSON): string {
  const points = compute12YearHorizonPoints(chart);
  const width = 760;
  const height = 232;
  const padL = 44;
  const padR = 26;
  const padT = 50;
  const padB = 54;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const coords = points.map((pt, idx) => {
    const x = padL + (idx / 11) * plotW;
    const normY = (pt.score - 25) / 75;
    const y = padT + (1 - Math.max(0, Math.min(1, normY))) * plotH;
    return { ...pt, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
  });

  const polylinePts = coords.map((c) => `${c.x},${c.y}`).join(' ');
  const y75 = Math.round((padT + (1 - (75 - 25) / 75) * plotH) * 10) / 10;
  const y55 = Math.round((padT + (1 - (55 - 25) / 75) * plotH) * 10) / 10;

  const markersMarkup = coords
    .map((c, idx) => {
      const fill =
        c.tier === 'Peak'
          ? '#006B4E'
          : c.tier === 'Consolidation'
          ? '#8C4A27'
          : 'var(--color-accent)';

      const shape =
        c.tier === 'Consolidation'
          ? `<polygon points="${c.x},${c.y - 5.5} ${c.x + 5.5},${c.y} ${c.x},${c.y + 5.5} ${c.x - 5.5},${c.y}" fill="${fill}" stroke="var(--color-paper)" stroke-width="1.5" />`
          : `<circle cx="${c.x}" cy="${c.y}" r="${c.isCurrent ? 5.5 : 4.2}" fill="${fill}" stroke="var(--color-paper)" stroke-width="1.5" />`;

      const currentRing = c.isCurrent
        ? `<circle cx="${c.x}" cy="${c.y}" r="9.5" fill="none" stroke="var(--color-accent)" stroke-width="1.25" stroke-dasharray="2 2" />`
        : '';

      const labelTop =
        idx === 0 || c.tier === 'Peak' || c.tier === 'Consolidation' || idx === 11
          ? `<text x="${c.x}" y="${Math.max(36, c.y - 11)}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="9.5" fill="${fill}" font-weight="600">${c.score}</text>`
          : '';

      return `
        <g>
          ${currentRing}
          ${shape}
          ${labelTop}
          <text x="${c.x}" y="${height - 28}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" fill="${c.isCurrent ? 'var(--color-accent)' : 'var(--color-ink)'}" font-weight="${c.isCurrent ? '700' : '400'}">${c.year}</text>
          <text x="${c.x}" y="${height - 13}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="8.5" fill="var(--color-muted)">Yr ${c.countingAge}</text>
        </g>
      `;
    })
    .join('');

  return `
    <svg viewBox="0 0 ${width} ${height}" class="w-full h-auto block" role="img" aria-label="12-Year Strategic Trajectory Sparkline">
      <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="2" fill="var(--color-paper)" stroke="var(--color-ink)" stroke-opacity="0.16" />
      <text x="18" y="24" font-family="ui-monospace, monospace" font-size="10" fill="var(--color-accent)" letter-spacing="1.2">12-YEAR CYCLE HORIZON CURVE (PEAK VS CONSOLIDATION)</text>

      <!-- Reference Threshold Hairlines -->
      <line x1="${padL}" y1="${y75}" x2="${width - padR}" y2="${y75}" stroke="#006B4E" stroke-opacity="0.25" stroke-dasharray="3 3" stroke-width="1" />
      <text x="${padL - 6}" y="${y75 + 3}" text-anchor="end" font-family="ui-monospace, monospace" font-size="9" fill="#006B4E">75</text>

      <line x1="${padL}" y1="${y55}" x2="${width - padR}" y2="${y55}" stroke="#8C4A27" stroke-opacity="0.25" stroke-dasharray="3 3" stroke-width="1" />
      <text x="${padL - 6}" y="${y55 + 3}" text-anchor="end" font-family="ui-monospace, monospace" font-size="9" fill="#8C4A27">55</text>

      <!-- Trajectory Line -->
      <polyline points="${polylinePts}" fill="none" stroke="var(--color-ink)" stroke-opacity="0.48" stroke-width="1.75" stroke-linejoin="round" />

      ${markersMarkup}

      <!-- Redundant Legend -->
      <circle cx="${width - 210}" cy="20" r="3.5" fill="#006B4E" />
      <text x="${width - 201}" y="23" font-family="ui-monospace, monospace" font-size="9" fill="var(--color-muted)">Peak Window</text>
      <polygon points="${width - 115},16 ${width - 111},20 ${width - 115},24 ${width - 119},20" fill="#8C4A27" />
      <text x="${width - 106}" y="23" font-family="ui-monospace, monospace" font-size="9" fill="var(--color-muted)">Consolidation</text>
    </svg>
  `.trim();
}
