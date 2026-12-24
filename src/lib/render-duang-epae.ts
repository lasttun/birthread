import type { BirthReadChartJSON, HouseNumber, PlanetId, ZodiacSignIndex } from '../types/chart';
import { HOUSE_LABELS, PLANETS_META, SIGNS_META } from './glyphs';
import { HOUSES_SIAMESE_TH, PLANETS_SIAMESE_TH, type UiLang } from './i18n';

export function formatDegMin(siderealLon: number): string {
  const degInSign = ((siderealLon % 30) + 30) % 30;
  const d = Math.floor(degInSign);
  const m = Math.floor((degInSign - d) * 60);
  return `${String(d).padStart(2, '0')}°${String(m).padStart(2, '0')}'`;
}

/**
 * High-Clarity Architectural Siamese Whole-Sign ("Duang E-Pae") SVG.
 * Tuned 640x640 coordinate space with bold, readable planet pills (12.5-13.5px),
 * generous outer rings, theme-reactive Dark/Paper tokens, and Deep Plum causal vectors.
 */
export interface DuangRenderOptions {
  secularLabels?: boolean;
}

export function renderDuangEPaeSvg(
  chart: BirthReadChartJSON,
  selectedHouse: HouseNumber | null = null,
  options: DuangRenderOptions = {}
): string {
  const secular = options.secularLabels === true;
  const cx = 320;
  const cy = 320;
  const rOuter = 300;
  const rSignBand = 250;
  const rInner = 108;

  const bySign: Record<number, PlanetId[]> = {};
  for (let i = 0; i < 12; i++) bySign[i] = [];
  for (const p of Object.values(chart.planets)) {
    bySign[p.signIndex].push(p.id);
  }

  const degToRad = (deg: number) => (deg * Math.PI) / 180;
  const polar = (r: number, deg: number) => ({
    x: cx + r * Math.cos(degToRad(deg)),
    y: cy + r * Math.sin(degToRad(deg)),
  });

  const wedges: string[] = [];
  const signBadges: string[] = [];
  const planetNodes: string[] = [];

  for (let s = 0; s < 12; s++) {
    const signIdx = s as ZodiacSignIndex;
    const signMeta = SIGNS_META[signIdx];
    const centerDeg = -90 - s * 30;
    const startDeg = centerDeg + 15;
    const endDeg = centerDeg - 15;

    const pOut1 = polar(rOuter, startDeg);
    const pOut2 = polar(rOuter, endDeg);
    const pIn1 = polar(rInner, startDeg);
    const pIn2 = polar(rInner, endDeg);

    const houseNum: HouseNumber | null = chart.ascendant
      ? ((((signIdx - chart.ascendant.signIndex + 12) % 12) + 1) as HouseNumber)
      : null;

    const isAsc = chart.ascendant?.signIndex === signIdx;
    const isSelected = selectedHouse !== null && houseNum === selectedHouse;
    const isTargetOfSelected =
      selectedHouse !== null &&
      houseNum !== null &&
      chart.houseLords?.[selectedHouse]?.placedInHouse === houseNum;

    let fill = 'var(--bz-bg-canvas, #FAF8F5)';
    if (isSelected) fill = 'rgba(86, 19, 70, 0.14)';
    else if (isTargetOfSelected) fill = 'rgba(0, 107, 78, 0.12)';
    else if (isAsc) fill = 'rgba(86, 19, 70, 0.06)';

    const tickStart = polar(rOuter + 7, centerDeg + 12);
    const tickEnd = polar(rOuter + 7, centerDeg - 12);

    wedges.push(`
      <g class="duang-sector cursor-pointer" data-sign="${signIdx}" data-house="${houseNum ?? ''}">
        <path
          d="M ${pIn1.x.toFixed(1)} ${pIn1.y.toFixed(1)} L ${pOut1.x.toFixed(1)} ${pOut1.y.toFixed(1)} A ${rOuter} ${rOuter} 0 0 0 ${pOut2.x.toFixed(1)} ${pOut2.y.toFixed(1)} L ${pIn2.x.toFixed(1)} ${pIn2.y.toFixed(1)} A ${rInner} ${rInner} 0 0 1 ${pIn1.x.toFixed(1)} ${pIn1.y.toFixed(1)} Z"
          fill="${fill}"
          stroke="var(--bz-ink-primary, #141413)"
          stroke-opacity="${isSelected ? '0.55' : '0.22'}"
          stroke-width="${isSelected ? '2' : '1'}"
        />
        <path
          d="M ${tickStart.x.toFixed(1)} ${tickStart.y.toFixed(1)} A ${rOuter + 7} ${rOuter + 7} 0 0 0 ${tickEnd.x.toFixed(1)} ${tickEnd.y.toFixed(1)}"
          fill="none"
          stroke="${signMeta.elementColor}"
          stroke-width="4"
          stroke-linecap="round"
        />
      </g>
    `);

    // Outer sign band & inner house ring with boosted legibility
    const glyphPos = polar(283, centerDeg);
    const labelPos = secular ? polar(275, centerDeg) : polar(262, centerDeg);
    const housePos = polar(128, centerDeg);

    const signCode = secular ? `S${String(s + 1).padStart(2, '0')}` : signMeta.short;
    const ascCode = secular ? 'A01·BASE' : 'H1·ASC';
    const houseCode = secular && houseNum ? `A${String(houseNum).padStart(2, '0')}` : `H${houseNum}`;

    signBadges.push(`
      ${
        secular
          ? ''
          : `<g transform="translate(${(glyphPos.x - 10).toFixed(1)}, ${(glyphPos.y - 10).toFixed(1)})" class="pointer-events-none">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${signMeta.elementColor}" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter">
          <path d="${signMeta.glyphPath}" />
        </svg>
      </g>`
      }
      <text x="${labelPos.x.toFixed(1)}" y="${(labelPos.y + 4.5).toFixed(1)}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="${secular ? '13' : '11.5'}" font-weight="700" fill="${secular ? 'var(--bz-ink-secondary, #4A4945)' : signMeta.elementColor}" class="pointer-events-none">${signCode}</text>
      ${
        houseNum
          ? isAsc
            ? `<rect x="${(housePos.x - 31).toFixed(1)}" y="${(housePos.y - 10).toFixed(1)}" width="62" height="20" rx="2" fill="var(--bz-accent, #561346)" class="pointer-events-none" />
               <text x="${housePos.x.toFixed(1)}" y="${(housePos.y + 4).toFixed(1)}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10.5" font-weight="700" fill="var(--bz-ink-inverse, #FAF8F5)" class="pointer-events-none">${ascCode}</text>`
            : `<text x="${housePos.x.toFixed(1)}" y="${(housePos.y + 4.5).toFixed(1)}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="13" font-weight="700" fill="${isSelected ? 'var(--bz-accent, #561346)' : isTargetOfSelected ? '#006B4E' : 'var(--bz-ink-secondary, #4A4945)'}" class="pointer-events-none">${houseCode}</text>`
          : ''
      }
    `);

    // Planet Pill Badges (scaled +35% for effortless legibility in Hero, Book Plates & Mobile)
    const occupants = bySign[signIdx];
    occupants.forEach((pId, idx) => {
      const meta = PLANETS_META[pId];
      const count = occupants.length;
      let rPlanet = 194;
      let angleOffset = 0;

      if (count === 2) {
        angleOffset = idx === 0 ? -7.8 : 7.8;
      } else if (count === 3) {
        rPlanet = idx === 1 ? 166 : 216;
        angleOffset = idx === 0 ? -7.2 : idx === 2 ? 7.2 : 0;
      } else if (count >= 4) {
        rPlanet = idx % 2 === 0 ? 220 : 170;
        angleOffset = (Math.floor(idx / 2) - (Math.ceil(count / 2) - 1) / 2) * 10.6;
      }

      const pos = polar(rPlanet, centerDeg + angleOffset);

      const placement = chart.planets[pId];
      const isStrongDig =
        placement.dignities.includes('Kaset') ||
        placement.dignities.includes('MahaUcha') ||
        placement.dignities.includes('Rachachok');
      const isFrictionDig =
        placement.dignities.includes('Pra') || placement.dignities.includes('Nit');

      const strokeColor = isFrictionDig ? '#8C4A27' : isStrongDig ? '#006B4E' : '#141413';
      const pillBg = isFrictionDig ? '#FDF4EF' : isStrongDig ? '#EBF7F2' : '#FFFFFF';
      const borderColor = isFrictionDig ? '#8C4A27' : isStrongDig ? '#006B4E' : '#141413';
      const badgeLabel = secular ? meta.short.toUpperCase() : meta.thaiNumeral;
      const titleText = secular
        ? `Driver ${meta.short.toUpperCase()} — Sector S${String(s + 1).padStart(2, '0')}`
        : `${meta.en} (${meta.thaiNumeral}) — ${signMeta.en} ${formatDegMin(placement.longitudeSidereal)}`;

      planetNodes.push(
        secular
          ? `
        <g transform="translate(${(pos.x - 19).toFixed(1)}, ${(pos.y - 12.5).toFixed(1)})" class="pointer-events-none">
          <title>${titleText}</title>
          <rect x="0" y="0" width="38" height="25" rx="2" fill="${pillBg}" stroke="${borderColor}" stroke-opacity="0.6" stroke-width="1.4" />
          <text x="19" y="17" text-anchor="middle" font-size="12" font-weight="700" font-family="ui-monospace, monospace" fill="${strokeColor}">${badgeLabel}</text>
        </g>`
          : `
        <g transform="translate(${(pos.x - 21.5).toFixed(1)}, ${(pos.y - 13.5).toFixed(1)})" class="pointer-events-none">
          <title>${titleText}</title>
          <rect x="0" y="0" width="43" height="27" rx="13.5" fill="${pillBg}" stroke="${borderColor}" stroke-opacity="0.55" stroke-width="1.4" />
          <svg x="4.5" y="4.5" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${strokeColor}" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter">
            <path d="${meta.glyphPath}" />
          </svg>
          <text x="31" y="18" text-anchor="middle" font-size="13.5" font-weight="700" font-family="serif" fill="${strokeColor}">${badgeLabel}</text>
        </g>`
      );
    });
  }

  // Draw lordship vector curve inside center ring when a house is selected
  let vectorArc = '';
  if (selectedHouse && chart.ascendant && chart.houseLords) {
    const vec = chart.houseLords[selectedHouse];
    const fromSign = (chart.ascendant.signIndex + selectedHouse - 1) % 12;
    const toSign = (chart.ascendant.signIndex + vec.placedInHouse - 1) % 12;
    if (fromSign !== toSign) {
      const pFrom = polar(rInner - 4, -90 - fromSign * 30);
      const pTo = polar(rInner - 4, -90 - toSign * 30);
      vectorArc = `
        <path
          d="M ${pFrom.x.toFixed(1)} ${pFrom.y.toFixed(1)} Q ${cx} ${cy} ${pTo.x.toFixed(1)} ${pTo.y.toFixed(1)}"
          fill="none"
          stroke="var(--bz-accent, #561346)"
          stroke-width="2.2"
          stroke-dasharray="5 3"
          marker-end="url(#arrow-accent)"
        />
      `;
    }
  }

  const centerTitle = secular
    ? '12-SECTOR'
    : chart.ascendant
    ? SIGNS_META[chart.ascendant.signIndex].en.toUpperCase()
    : 'SIDEREAL';
  const centerSub = secular
    ? chart.ascendant
      ? 'CAUSAL MODEL'
      : 'BASELINE ONLY'
    : chart.ascendant
    ? `LAGNA · ${formatDegMin(chart.ascendant.longitudeSidereal)}`
    : 'NO BIRTH TIME';
  const centerFoot = secular
    ? chart.meta.ayanamsa === 'Suriyayat'
      ? 'SURIYAYAT CYCLE'
      : 'TRUE-SKY GEOMETRY'
    : chart.meta.ayanamsa === 'Suriyayat'
    ? `SURIYAYAT · ANTO NATHI`
    : `LAHIRI -${chart.meta.ayanamsaDegrees.toFixed(2)}°`;

  return `
    <svg viewBox="0 0 640 640" class="w-full max-w-[580px] mx-auto select-none" role="img" aria-label="12-Sector Structural Blueprint Model">
      <defs>
        <marker id="arrow-accent" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--bz-accent, #561346)" />
        </marker>
      </defs>
      <circle cx="${cx}" cy="${cy}" r="${rOuter}" fill="var(--bz-bg-canvas, #FAF8F5)" stroke="var(--bz-ink-primary, #141413)" stroke-width="1.6" />
      <circle cx="${cx}" cy="${cy}" r="${rSignBand}" fill="none" stroke="var(--bz-ink-primary, #141413)" stroke-opacity="0.22" stroke-width="1" />
      <circle cx="${cx}" cy="${cy}" r="${rInner}" fill="var(--bz-bg-surface, #FFFDF9)" stroke="var(--bz-ink-primary, #141413)" stroke-width="1.6" />
      ${wedges.join('')}
      ${signBadges.join('')}
      ${planetNodes.join('')}
      ${vectorArc}
      <circle cx="${cx}" cy="${cy}" r="60" fill="var(--bz-bg-canvas, #FAF8F5)" fill-opacity="0.95" />
      <text x="${cx}" y="${cy - 12}" text-anchor="middle" font-family="Newsreader, Georgia, serif" font-size="${secular ? '16' : '17.5'}" font-weight="600" letter-spacing="1.4" fill="var(--bz-ink-primary, #141413)">${centerTitle}</text>
      <text x="${cx}" y="${cy + 10}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="12.5" fill="var(--bz-ink-secondary, #4A4945)">${centerSub}</text>
      <text x="${cx}" y="${cy + 30}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" font-weight="700" fill="var(--bz-accent, #561346)">${centerFoot}</text>
    </svg>
  `;
}

export function getHouseInspectorText(
  chart: BirthReadChartJSON,
  houseNum: HouseNumber,
  lang: UiLang = 'en'
): string {
  const label = HOUSE_LABELS[houseNum];
  const vec = chart.houseLords?.[houseNum];
  if (lang === 'th') {
    if (!vec) return `เรือน ${houseNum} — ${HOUSES_SIAMESE_TH[houseNum]}`;
    return `เรือน ${houseNum} (${HOUSES_SIAMESE_TH[houseNum]}) · เจ้าเรือน: ${PLANETS_SIAMESE_TH[vec.lord]} (${PLANETS_META[vec.lord].thaiNumeral}) → ไปสถิตเรือน ${vec.placedInHouse} (${HOUSES_SIAMESE_TH[vec.placedInHouse]})`;
  }
  if (!vec) return `House ${houseNum} — ${label.en} (${label.siamese})`;
  const lordMeta = PLANETS_META[vec.lord];
  const targetLabel = HOUSE_LABELS[vec.placedInHouse];
  return `H${houseNum} ${label.en} (${label.siamese}) · Lord: ${lordMeta.en} (${lordMeta.thaiNumeral}) → travels to H${vec.placedInHouse} ${targetLabel.en} (${targetLabel.siamese})`;
}
