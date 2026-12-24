import type { BirthReadChartJSON } from '../types/chart';
import {
  buildMonthlyCalendar,
  buildSmartIcsCalendarFromDays,
  buildYearlySeasons,
  evaluateSingleDate,
  type DailyTimingEvaluation,
  type WindowGoal,
} from '../engine/siamese/date-window';
import {
  buildDaily12HouseForecast,
  type Daily12HouseSnapshot,
  type DailyArenaTone,
  type DailyHouseForecast,
} from '../engine/siamese/daily-12houses';
import { PLANETS_META, SIGNS_META } from './glyphs';
import { getPreferredLang, type UiLang } from './i18n';

export interface MountCalendarOptions {
  chart: BirthReadChartJSON;
  ownerName: string;
  isUnlocked: () => boolean;
  allowDemo: boolean;
  onUnlockDemo?: () => void;
}

/**
 * Shared editorial Timing Calendar widget (12-Month Season Strip + Mon-Sun Monthly Grid +
 * Specific Date Checker + Smart High-Signal .ics Export) mounted cleanly in both
 * `/app/transits` and `/alliance#simulator`.
 */
export function mountTimingCalendar(root: HTMLElement, opts: MountCalendarOptions): { refresh: () => void } {
  const today = new Date();
  const baseYear = today.getUTCFullYear();
  const baseMonth0 = today.getUTCMonth();

  let selectedYear = baseYear;
  let selectedMonth0 = baseMonth0;
  let selectedGoal: WindowGoal = 'launch';
  let selectedDateIso = today.toISOString().slice(0, 10);
  let highSignalOnly = true;
  let arenaToneFilter: 'all' | DailyArenaTone = 'all';

  function render() {
    const lang: UiLang = getPreferredLang();
    const isTh = lang === 'th';
    const unlocked = opts.isUnlocked();
    const seasons = buildYearlySeasons(opts.chart, selectedYear, selectedGoal, lang);
    const monthView = buildMonthlyCalendar(opts.chart, selectedYear, selectedMonth0, selectedGoal, lang);
    const isFreePreviewMonth = selectedYear === baseYear && selectedMonth0 === baseMonth0;
    const canViewFullMonth = unlocked || isFreePreviewMonth;

    // Specific date inspection (works for selected grid date or custom date input)
    const inspectDate = new Date(`${selectedDateIso}T12:00:00Z`);
    const inspectedDay: DailyTimingEvaluation =
      monthView.days.find((d) => d.dateIso === selectedDateIso) ??
      evaluateSingleDate(opts.chart, inspectDate, selectedGoal, undefined, lang);
    const canViewSelectedDate =
      unlocked ||
      (inspectDate.getUTCFullYear() === baseYear && inspectDate.getUTCMonth() === baseMonth0);
    const snapshot12 = canViewSelectedDate ? buildDaily12HouseForecast(opts.chart, inspectDate) : null;

    const signalLabel = (sig: DailyTimingEvaluation['signal']) =>
      isTh
        ? sig === 'High Leverage'
          ? 'จังหวะเด่น (ส่งพลัง)'
          : sig === 'Caution / Review'
          ? 'ชะลอและทบทวน'
          : 'เดินหน้าสมดุล'
        : sig;

    const inflectionText = (tag: DailyTimingEvaluation['inflectionTag']) =>
      !tag
        ? ''
        : isTh
        ? tag === 'Annual Cycle Reset'
          ? 'เปลี่ยนจังหวะปี'
          : tag === 'Pacing Shift'
          ? 'จังหวะเปลี่ยนทิศ'
          : 'ย้ายพื้นที่หลัก'
        : tag === 'Annual Cycle Reset'
        ? 'Cycle Reset'
        : tag;

    const badgeStyle = (sig: DailyTimingEvaluation['signal']) =>
      sig === 'High Leverage'
        ? 'border-[var(--bz-success)]/45 bg-[var(--bz-success-bg)] text-[var(--bz-success)]'
        : sig === 'Caution / Review'
        ? 'border-[var(--bz-caution)]/45 bg-[var(--bz-caution-bg)] text-[var(--bz-caution)]'
        : 'border-ink/20 bg-paper text-muted';

    const signalIcon = (sig: DailyTimingEvaluation['signal']) =>
      sig === 'High Leverage'
        ? '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M8.5 12.5l2.3 2.3 4.7-5.1"/></svg>'
        : sig === 'Caution / Review'
        ? '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.3 3.9L2.2 18a2 2 0 0 0 1.7 3h16.2a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4.5"/><path d="M12 17h.01"/></svg>'
        : '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><line x1="8.5" y1="12" x2="15.5" y2="12"/></svg>';

    const seasonHtml = seasons
      .map((s) => {
        const isActive = s.monthIndex0 === selectedMonth0;
        const barColor =
          s.seasonLabel === 'High Leverage'
            ? 'bg-[#2C6A4A]'
            : s.seasonLabel === 'Caution / Review'
            ? 'bg-accent'
            : 'bg-ink/25';
        return `
          <button
            type="button"
            data-cal-month="${s.monthIndex0}"
            class="text-left border p-2.5 transition cursor-pointer ${
              isActive
                ? 'border-ink bg-ink text-paper'
                : 'border-ink/15 bg-white/75 text-ink hover:border-ink/50'
            }"
          >
            <div class="flex items-center justify-between gap-1">
              <span class="font-mono text-[11px] font-semibold uppercase">${s.monthShort}</span>
              <span class="font-mono text-[10px] ${isActive ? 'text-paper/80' : 'text-muted'}">${s.avgScore}</span>
            </div>
            <div class="mt-1.5 h-1 w-full ${isActive ? 'bg-paper/25' : 'bg-ink/10'}">
              <div class="h-1 ${isActive ? 'bg-paper' : barColor}" style="width:${s.avgScore}%"></div>
            </div>
            <div class="mt-1.5 font-mono text-[9px] truncate ${
              s.hasCycleReset && !isActive ? 'text-accent font-semibold' : isActive ? 'text-paper/85' : 'text-muted'
            }">
              ${s.hasCycleReset ? (isTh ? 'เปลี่ยนรอบปี' : 'Cycle Reset') : s.highlightNote}
            </div>
          </button>`;
      })
      .join('');

    const emptyCells = Array.from({ length: monthView.leadingEmptyDays })
      .map(() => `<div class="border border-ink/10 bg-paper/40 min-h-[64px] hidden sm:block"></div>`)
      .join('');

    const dayCells = monthView.days
      .map((d) => {
        const isSelected = d.dateIso === selectedDateIso;
        const dotCls =
          d.signal === 'High Leverage'
            ? 'bg-[var(--bz-success)]'
            : d.signal === 'Caution / Review'
            ? 'bg-accent'
            : 'bg-ink/35';
        const tintCls =
          isSelected
            ? 'border-ink bg-ink text-paper'
            : !canViewFullMonth
            ? 'border-ink/15 bg-paper/60 text-muted opacity-55'
            : d.signal === 'High Leverage'
            ? 'border-[var(--bz-success)]/45 bg-[var(--bz-success-bg)] text-ink hover:border-[var(--bz-success)]'
            : d.signal === 'Caution / Review'
            ? 'border-accent/40 bg-accent/10 text-ink hover:border-accent'
            : 'border-ink/15 bg-white/80 text-ink hover:border-ink/45';

        return `
          <button
            type="button"
            data-cal-date="${d.dateIso}"
            class="border p-2 min-h-[64px] flex flex-col justify-between text-left transition cursor-pointer ${tintCls}"
          >
            <div class="flex items-center justify-between w-full gap-1">
              <span class="font-mono text-xs font-semibold">${d.dayOfMonth}</span>
              <span class="h-1.5 w-1.5 ${isSelected ? 'bg-paper' : dotCls}"></span>
            </div>
            <div class="space-y-0.5 w-full">
              ${
                d.inflectionTag
                  ? `<div class="font-mono text-[9px] leading-tight truncate ${
                      isSelected ? 'text-paper' : 'text-accent font-semibold'
                    }">${inflectionText(d.inflectionTag)}</div>`
                  : ''
              }
              <div class="font-mono text-[10px] ${isSelected ? 'text-paper/80' : 'text-muted'}">${
                canViewFullMonth ? `${d.score}/100` : isTh ? 'ล็อกอยู่' : 'Locked'
              }</div>
            </div>
          </button>`;
      })
      .join('');

    root.innerHTML = `
      <div class="space-y-6 min-w-0">
        <!-- Toolbar: Goal + Specific Date Checker + Smart .ics Export -->
        <div class="border border-ink/20 bg-white/80 p-4 sm:p-5 space-y-4">
          <div class="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <label class="md:col-span-4 block">
              <span class="font-mono text-[11px] uppercase text-muted">${isTh ? 'เป้าหมายที่ต้องการดูจังหวะ' : 'Decision Goal'}</span>
              <select id="cal-goal-select" class="mt-1 w-full rounded-sm border border-ink/25 bg-paper px-3 py-2 text-sm focus:border-accent focus:outline-none">
                <option value="launch" ${selectedGoal === 'launch' ? 'selected' : ''}>${isTh ? 'เปิดตัวงานใหม่และริเริ่มโปรเจกต์' : 'Product / Initiative Launch'}</option>
                <option value="contract" ${selectedGoal === 'contract' ? 'selected' : ''}>${isTh ? 'เจรจาธุรกิจและเซ็นสัญญา' : 'Partnership &amp; Contract Signing'}</option>
                <option value="capital" ${selectedGoal === 'capital' ? 'selected' : ''}>${isTh ? 'จัดการเงินทุนและผลตอบแทน' : 'Capital Allocation &amp; Revenue'}</option>
                <option value="deep_work" ${selectedGoal === 'deep_work' ? 'selected' : ''}>${isTh ? 'วางระบบหลังบ้านและงานวิจัยลึก' : 'Research, Pivot &amp; Restructuring'}</option>
              </select>
            </label>

            <label class="md:col-span-4 block">
              <span class="font-mono text-[11px] uppercase text-muted">${isTh ? 'เจาะดูวันเฉพาะ (ตรวจรายวัน)' : 'Inspect Specific Date (Single-Day Check)'}</span>
              <input id="cal-date-input" type="date" value="${selectedDateIso}" class="mt-1 w-full rounded-sm border border-ink/25 bg-paper px-3 py-2 text-sm focus:border-accent focus:outline-none" />
            </label>

            <div class="md:col-span-4 flex flex-wrap gap-2">
              <button
                type="button"
                id="cal-export-month-ics"
                class="flex-1 rounded-sm border border-ink/30 px-3 py-2 font-mono text-[11px] uppercase tracking-wider text-ink hover:border-ink transition cursor-pointer whitespace-nowrap"
              >
                ${isTh ? 'ส่งออกเดือนนี้ .ics' : 'Export Month .ics'}
              </button>
              <button
                type="button"
                id="cal-export-90d-ics"
                class="flex-1 rounded-sm bg-ink px-3 py-2 font-mono text-[11px] uppercase tracking-wider text-paper hover:bg-ink/90 transition cursor-pointer whitespace-nowrap"
              >
                ${isTh ? 'ส่งออก 90 วัน .ics ↓' : 'Export 90d .ics ↓'}
              </button>
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-3 border-t border-ink/10 pt-3 text-xs">
            <label class="inline-flex items-center gap-2 text-muted cursor-pointer">
              <input id="cal-high-signal-only" type="checkbox" ${highSignalOnly ? 'checked' : ''} class="rounded-sm border-ink/30 accent-accent" />
              <span>${isTh ? 'ส่งออกเฉพาะวันสำคัญ (วันส่งพลังสูง, วันควรระวัง และวันเปลี่ยนรอบปี เพื่อไม่ให้ปฏิทินรก)' : 'Export High-Signal Windows only (High Leverage, Caution &amp; Cycle Reset days — keeps calendar clean)'}</span>
            </label>
            <div class="flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono text-[10px] uppercase text-muted">
              <span class="inline-flex items-center gap-1.5 text-[var(--bz-success)]">${signalIcon('High Leverage')} ${isTh ? 'จังหวะเด่น (74+)' : 'High Leverage (74+)'}</span>
              <span class="inline-flex items-center gap-1.5">${signalIcon('Balanced Execution')} ${isTh ? 'สมดุล (56–73)' : 'Baseline (56–73)'}</span>
              <span class="inline-flex items-center gap-1.5 text-[var(--bz-caution)]">${signalIcon('Caution / Review')} ${isTh ? 'ชะลอและทบทวน (&lt;56)' : 'Caution / Review (&lt;56)'}</span>
            </div>
          </div>
        </div>

        <!-- 12-Month Season Strip -->
        <div class="space-y-2.5">
          <div class="flex items-center justify-between">
            <span class="font-mono text-[11px] uppercase tracking-widest text-accent">${selectedYear} · ${isTh ? 'ภาพรวมจังหวะ 12 เดือน' : '12-Month Season Strip'}</span>
            <div class="flex items-center gap-2 font-mono text-xs">
              <button type="button" id="cal-prev-year" class="border border-ink/20 px-2 py-0.5 hover:border-ink cursor-pointer">← ${selectedYear - 1}</button>
              <button type="button" id="cal-next-year" class="border border-ink/20 px-2 py-0.5 hover:border-ink cursor-pointer">${selectedYear + 1} →</button>
            </div>
          </div>
          <div class="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-12 gap-2">
            ${seasonHtml}
          </div>
        </div>

        <!-- Main Monthly Grid + Right Day Detail Inspector -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div class="lg:col-span-7 min-w-0 border border-ink/20 bg-white/75 p-4 sm:p-5 space-y-4">
            <div class="flex items-center justify-between gap-2 border-b border-ink/10 pb-3">
              <div>
                <h3 class="font-serif text-xl text-ink">${monthView.monthLabel}</h3>
                <p class="text-xs text-muted">${monthView.summaryNote}</p>
              </div>
              <div class="flex items-center gap-1.5 font-mono text-xs shrink-0">
                <button type="button" id="cal-prev-month" class="border border-ink/25 px-2.5 py-1 hover:border-ink cursor-pointer">←</button>
                <button type="button" id="cal-next-month" class="border border-ink/25 px-2.5 py-1 hover:border-ink cursor-pointer">→</button>
              </div>
            </div>

            ${
              !canViewFullMonth
                ? `<div class="border-l-2 border-accent bg-accent/5 p-4 space-y-2.5 text-xs">
                    <div class="font-mono uppercase tracking-wider text-accent font-semibold">${isTh ? 'ล็อกสิทธิ์การดูปฏิทินล่วงหน้าครบ 12 เดือน' : 'Full 12-Month Calendar Locked'}</div>
                    <p class="text-ink/85 leading-relaxed">
                      ${
                        isTh
                          ? `เดือนปัจจุบัน (${MONTH_NAMES_TH_PUBLIC[baseMonth0]} ${baseYear}) เปิดให้ทดลองดูฟรี ปลดล็อกแพ็กเกจ Annual Pass ($49/ปี) เพื่อสแกนปฏิทินล่วงหน้าทั้งปีและส่งออกวันสำคัญ 90 วันลงมือถือ`
                          : `The current month (${MONTH_NAMES_PUBLIC[baseMonth0]} ${baseYear}) is unlocked as a free preview. Get the Annual Timing &amp; Alliance Pass ($49/yr) to browse all future months and export 90-day High-Signal .ics schedules.`
                      }
                    </p>
                    <div class="flex flex-wrap gap-2 pt-1">
                      <a href="/pricing" class="rounded-sm bg-ink px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-paper">${isTh ? 'ปลดล็อก Annual Pass ($49/ปี) →' : 'Unlock Annual Pass ($49/yr) →'}</a>
                      ${
                        opts.allowDemo
                          ? `<button type="button" id="cal-demo-unlock" class="rounded-sm border border-ink/30 px-3 py-2 font-mono text-[11px] text-ink hover:border-ink cursor-pointer">${isTh ? 'ปลดล็อกทดสอบ (Founder Demo)' : 'Preview Locally (Founder Demo)'}</button>`
                          : ''
                      }
                    </div>
                  </div>`
                : ''
            }

            <div class="hidden sm:grid grid-cols-7 gap-1.5 font-mono text-[10px] uppercase text-muted text-center">
              ${isTh ? '<div>จ</div><div>อ</div><div>พ</div><div>พฤ</div><div>ศ</div><div>ส</div><div>อา</div>' : '<div>Mon</div><div>Tue</div><div>Wed</div><div>Thu</div><div>Fri</div><div>Sat</div><div>Sun</div>'}
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-7 gap-1.5">
              ${emptyCells}${dayCells}
            </div>
          </div>

          <!-- Selected Date Detail Card -->
          <aside class="lg:col-span-5 min-w-0 border border-ink/20 bg-paper/90 p-5 space-y-4">
            <div class="flex items-start justify-between gap-2 border-b border-ink/10 pb-3">
              <div>
                <div class="font-mono text-[11px] uppercase tracking-widest text-accent">${isTh ? 'เจาะลึกวัน ·' : 'Date Inspector ·'} ${inspectedDay.dateIso}</div>
                <h3 class="mt-1 font-serif text-2xl text-ink leading-snug">${inspectedDay.headline}</h3>
              </div>
              <span class="shrink-0 inline-flex items-center gap-1.5 border px-2.5 py-1 font-mono text-[10px] uppercase ${badgeStyle(inspectedDay.signal)}">
                ${signalIcon(inspectedDay.signal)}
                <span>${signalLabel(inspectedDay.signal)} · ${inspectedDay.score}/100</span>
              </span>
            </div>

            ${
              inspectedDay.inflectionTag
                ? `<div class="border-l-2 border-accent bg-accent/5 px-3 py-2 font-mono text-xs text-accent">
                    ${isTh ? 'จุดเปลี่ยนสำคัญ:' : 'Key Inflection:'} ${inflectionText(inspectedDay.inflectionTag)}
                  </div>`
                : ''
            }

            ${
              !unlocked && !isFreePreviewMonth && inspectDate.getUTCMonth() !== baseMonth0
                ? `<p class="text-sm text-muted">${isTh ? 'รายละเอียดคำแนะนำรายวันสำหรับเดือนถัดไปปลดล็อกได้ด้วยแพ็กเกจ $49/ปี Timing & Alliance Pass' : 'Detailed behavioral actions for future months unlock with the $49/yr Timing &amp; Alliance Pass.'}</p>`
                : `<div class="space-y-4">
                    <div class="border-l-2 border-ink/25 pl-3 space-y-1">
                      <div class="font-mono text-[10px] uppercase tracking-widest text-muted">${isTh ? 'จังหวะรายวัน (รอบเปลี่ยน ~2.25 วัน)' : 'Daily Tempo (~2.25-Day Shift)'}</div>
                      <p class="text-sm leading-relaxed text-ink/90">${inspectedDay.dailyTempo}</p>
                    </div>
                    <div class="space-y-1">
                      <div class="font-mono text-[10px] uppercase tracking-widest text-[var(--bz-success)]">${isTh ? 'สิ่งที่ควรโฟกัส (Do)' : 'Recommended Focus (Do)'}</div>
                      <p class="text-sm leading-relaxed text-ink/90">${inspectedDay.doMove}</p>
                    </div>
                    <div class="border-t border-ink/10 pt-3 space-y-1">
                      <div class="font-mono text-[10px] uppercase tracking-widest text-[var(--bz-caution)]">${isTh ? 'ข้อควรระวัง (Avoid)' : 'Watch Out / Avoid'}</div>
                      <p class="text-sm leading-relaxed text-ink/85">${inspectedDay.avoidMove}</p>
                    </div>
                    <div class="border-t border-ink/10 pt-3 space-y-2">
                      <div class="font-mono text-[10px] uppercase tracking-widest text-muted">${isTh ? 'โครงสร้างเหตุปัจจัย 3 ระดับ' : '3-Layer Causal Breakdown'}</div>
                      <ul class="space-y-1.5 text-xs text-ink/85 leading-relaxed">
                        <li><strong class="font-mono text-[10px] uppercase tracking-wider text-ink/70">${isTh ? 'คลื่นปี:' : 'Macro:'}</strong> ${inspectedDay.triggerLayers.macro}</li>
                        <li><strong class="font-mono text-[10px] uppercase tracking-wider text-ink/70">${isTh ? 'ช่วงกลาง:' : 'Mid-Term:'}</strong> ${inspectedDay.triggerLayers.midTerm}</li>
                        <li><strong class="font-mono text-[10px] uppercase tracking-wider text-ink/70">${isTh ? 'จังหวะวัน:' : 'Daily:'}</strong> ${inspectedDay.triggerLayers.dailyRhythm}</li>
                      </ul>
                    </div>
                    <details class="border-t border-ink/10 pt-3 text-xs">
                      <summary class="font-mono text-[11px] text-accent cursor-pointer hover:underline">${isTh ? 'แกะรอยตรรกะอาจารย์เชียร (Layer 2)' : 'Trace timing logic (Layer 2)'}</summary>
                      <p class="mt-2 font-mono text-[11px] text-muted leading-relaxed">${inspectedDay.traceProof}</p>
                    </details>
                    ${
                      snapshot12?.hasHouses
                        ? `<div class="border-t border-ink/10 pt-3 flex items-center justify-between gap-2 text-xs">
                            <span class="font-mono text-[11px] text-muted">${snapshot12.tailwindCount} Tailwind · ${snapshot12.activatedCount} Activated · ${snapshot12.frictionCount} Friction</span>
                            <a href="#daily-12house-section" class="font-mono text-[11px] text-ink underline underline-offset-4 hover:text-accent">Inspect All 12 Arenas ↓</a>
                          </div>`
                        : ''
                    }
                  </div>`
            }
          </aside>
        </div>

        <!-- Full 12-Arena Daily Forecast Section (Acharn Chian Live Transit Matrix) -->
        <section id="daily-12house-section" class="min-w-0 border border-ink/20 bg-white/80 p-4 sm:p-6 space-y-5">
          ${render12HouseSectionHtml(snapshot12, selectedDateIso, arenaToneFilter, canViewSelectedDate)}
        </section>
      </div>
    `;

    // Event bindings
    root.querySelector('#cal-goal-select')?.addEventListener('change', (e) => {
      selectedGoal = (e.target as HTMLSelectElement).value as WindowGoal;
      render();
    });

    root.querySelector('#cal-date-input')?.addEventListener('change', (e) => {
      const val = (e.target as HTMLInputElement).value;
      if (val) {
        const dt = new Date(`${val}T12:00:00Z`);
        if (!Number.isNaN(dt.getTime())) {
          selectedDateIso = val;
          selectedYear = dt.getUTCFullYear();
          selectedMonth0 = dt.getUTCMonth();
          render();
        }
      }
    });

    root.querySelector('#cal-high-signal-only')?.addEventListener('change', (e) => {
      highSignalOnly = (e.target as HTMLInputElement).checked;
    });

    root.querySelectorAll('[data-cal-month]').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedMonth0 = Number(btn.getAttribute('data-cal-month'));
        const padM = String(selectedMonth0 + 1).padStart(2, '0');
        selectedDateIso = `${selectedYear}-${padM}-01`;
        render();
      });
    });

    root.querySelectorAll('[data-cal-date]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const dIso = btn.getAttribute('data-cal-date');
        if (dIso) {
          selectedDateIso = dIso;
          render();
        }
      });
    });

    root.querySelector('#cal-prev-year')?.addEventListener('click', () => {
      selectedYear -= 1;
      render();
    });
    root.querySelector('#cal-next-year')?.addEventListener('click', () => {
      selectedYear += 1;
      render();
    });
    root.querySelector('#cal-prev-month')?.addEventListener('click', () => {
      if (selectedMonth0 === 0) {
        selectedYear -= 1;
        selectedMonth0 = 11;
      } else {
        selectedMonth0 -= 1;
      }
      render();
    });
    root.querySelector('#cal-next-month')?.addEventListener('click', () => {
      if (selectedMonth0 === 11) {
        selectedYear += 1;
        selectedMonth0 = 0;
      } else {
        selectedMonth0 += 1;
      }
      render();
    });

    root.querySelector('#cal-demo-unlock')?.addEventListener('click', () => {
      opts.onUnlockDemo?.();
      render();
    });

    root.querySelectorAll('[data-arena-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = (btn.getAttribute('data-arena-filter') as 'all' | DailyArenaTone) || 'all';
        arenaToneFilter = next;
        render();
      });
    });

    function triggerDownload(days: DailyTimingEvaluation[], fileTag: string) {
      if (!opts.isUnlocked()) {
        window.location.href = '/pricing';
        return;
      }
      const ics = buildSmartIcsCalendarFromDays(days, selectedGoal, opts.ownerName, highSignalOnly);
      const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `birthread-${selectedGoal}-${fileTag}.ics`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    }

    root.querySelector('#cal-export-month-ics')?.addEventListener('click', () => {
      const mView = buildMonthlyCalendar(opts.chart, selectedYear, selectedMonth0, selectedGoal, lang);
      triggerDownload(mView.days, `${selectedYear}-${String(selectedMonth0 + 1).padStart(2, '0')}`);
    });

    root.querySelector('#cal-export-90d-ics')?.addEventListener('click', () => {
      const days90: DailyTimingEvaluation[] = [];
      const start = new Date(`${selectedDateIso}T12:00:00Z`);
      for (let i = 0; i < 90; i++) {
        const dt = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate() + i, 12, 0, 0));
        days90.push(evaluateSingleDate(opts.chart, dt, selectedGoal, undefined, lang));
      }
      triggerDownload(days90, `90d-from-${selectedDateIso}`);
    });
  }

  window.addEventListener('birthread-lang-change', render);
  render();
  return { refresh: render };
}

const MONTH_NAMES_PUBLIC = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const MONTH_NAMES_TH_PUBLIC = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
];

function formatDegMinSimple(deg: number): string {
  const d = Math.floor(deg);
  const m = Math.floor((deg - d) * 60);
  return `${String(d).padStart(2, '0')}°${String(m).padStart(2, '0')}'`;
}

function render12HouseSectionHtml(
  snapshot: Daily12HouseSnapshot | null,
  dateIso: string,
  filter: 'all' | DailyArenaTone,
  canView: boolean
): string {
  if (!canView || !snapshot) {
    return `
      <div class="space-y-2">
        <div class="font-mono text-[11px] uppercase tracking-widest text-accent">All 12 Life Arenas · ${dateIso}</div>
        <h3 class="font-serif text-2xl text-ink">Full 12-Arena Daily Forecast Locked for Future Dates</h3>
        <p class="text-sm text-muted max-w-[65ch]">
          Select any date inside the current month for a complete 12-arena transit inspection, or unlock the Annual Timing &amp; Alliance Pass ($49/yr) to trace every house ruler across the full year.
        </p>
      </div>
    `;
  }

  const skyRowsHtml = snapshot.skyPlanets
    .map((p) => {
      const pMeta = PLANETS_META[p.planetId];
      const sMeta = SIGNS_META[p.signIndex];
      const ownsStr = p.ownsNatalHouses.length ? `L${p.ownsNatalHouses.join(', L')}` : '—';
      const houseStr = p.natalHouse ? `H${p.natalHouse}` : '—';
      return `
        <tr class="border-t border-ink/10">
          <td class="py-1.5 pr-3 font-medium text-ink"><span class="text-accent font-serif mr-1.5">${p.thaiNumeral}</span>${pMeta.en}</td>
          <td class="py-1.5 px-2 font-mono text-xs" style="color:${sMeta.elementColor}">${sMeta.en}</td>
          <td class="py-1.5 px-2 font-mono text-xs text-ink">${formatDegMinSimple(p.degInSign)}</td>
          <td class="py-1.5 px-2 font-mono text-xs text-ink">${houseStr}</td>
          <td class="py-1.5 px-2 font-mono text-xs text-muted">${ownsStr}</td>
          <td class="py-1.5 pl-2 font-mono text-xs text-muted">${p.motionState}${p.isCombust ? ' · Combust' : ''}</td>
        </tr>
      `;
    })
    .join('');

  if (!snapshot.hasHouses) {
    return `
      <div class="space-y-4">
        <div class="space-y-1 border-b border-ink/10 pb-3">
          <div class="font-mono text-[11px] uppercase tracking-widest text-accent">10-Point Live Sky · ${dateIso} (${snapshot.ephemeris === 'suriyayat' ? 'Suriyayat' : 'Lahiri'})</div>
          <h3 class="font-serif text-2xl text-ink">Verified Birth Time Required for 12-Arena Mapping</h3>
          <p class="text-sm text-muted max-w-[65ch]">Because 12-house ownership and transit destinations anchor to your exact rising sector, we do not guess them without a verified birth hour. Below are the exact 10 live coordinates on ${dateIso}.</p>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs border-collapse">
            <thead>
              <tr class="font-mono text-[10px] uppercase text-muted border-b border-ink/15">
                <th class="py-2 pr-3">Point</th><th class="py-2 px-2">Sign</th><th class="py-2 px-2">Degree</th><th class="py-2 px-2">House</th><th class="py-2 px-2">Natal Ownership</th><th class="py-2 pl-2">Motion</th>
              </tr>
            </thead>
            <tbody>${skyRowsHtml}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  const filterButtons: Array<{ key: 'all' | DailyArenaTone; label: string }> = [
    { key: 'all', label: `All 12 (${snapshot.houses.length})` },
    { key: 'tailwind', label: `Tailwind (${snapshot.tailwindCount})` },
    { key: 'active', label: `Activated (${snapshot.houses.filter((h) => h.tone === 'active').length})` },
    { key: 'friction', label: `Caution (${snapshot.frictionCount})` },
  ];

  const visibleHouses = snapshot.houses.filter((h) => filter === 'all' || h.tone === filter);

  const cardsHtml = visibleHouses
    .map((item: DailyHouseForecast) => {
      const borderAccent =
        item.tone === 'tailwind'
          ? 'border-l-2 border-l-[var(--bz-success)]'
          : item.tone === 'friction'
          ? 'border-l-2 border-l-[var(--bz-caution)]'
          : item.tone === 'active'
          ? 'border-l-2 border-l-accent'
          : 'border-l-2 border-l-ink/20';
      const toneLabel =
        item.tone === 'tailwind'
          ? 'Tailwind'
          : item.tone === 'friction'
          ? 'Caution'
          : item.tone === 'active'
          ? 'Activated'
          : 'Baseline';
      const badgeCls =
        item.tone === 'tailwind'
          ? 'border-[var(--bz-success)]/45 bg-[var(--bz-success-bg)] text-[var(--bz-success)]'
          : item.tone === 'friction'
          ? 'border-[var(--bz-caution)]/45 bg-[var(--bz-caution-bg)] text-[var(--bz-caution)]'
          : item.tone === 'active'
          ? 'border-accent/40 bg-accent/10 text-accent'
          : 'border-ink/20 bg-paper text-muted';

      return `
        <article class="border border-ink/15 ${borderAccent} bg-paper/70 p-4 space-y-2.5">
          <div class="flex items-start justify-between gap-2 border-b border-ink/10 pb-2">
            <div>
              <div class="font-mono text-[10px] uppercase tracking-widest text-muted">
                Arena ${String(item.house).padStart(2, '0')} · ${item.arenaShort}${item.isWaiJornFocus ? ' · Annual Cycle Anchor' : ''}
              </div>
              <h4 class="font-serif text-lg text-ink leading-snug mt-0.5">${item.headline}</h4>
            </div>
            <span class="shrink-0 border px-2 py-0.5 font-mono text-[10px] uppercase ${badgeCls}">
              ${toneLabel} · ${item.score}
            </span>
          </div>
          <p class="text-sm text-ink/90 leading-relaxed">${item.forecast}</p>
          <p class="text-xs font-medium text-ink/80 leading-relaxed">${item.actionCue}</p>
          <details class="border-t border-ink/10 pt-2 text-xs">
            <summary class="font-mono text-[10px] uppercase tracking-wider text-accent cursor-pointer hover:underline">
              Trace Acharn Chian Derivation (Layer 2)
            </summary>
            <p class="mt-1.5 font-mono text-[11px] text-muted leading-relaxed">${item.traceProof}</p>
          </details>
        </article>
      `;
    })
    .join('');

  return `
    <div class="space-y-4">
      <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-3 border-b border-ink/10 pb-4">
        <div class="space-y-1 max-w-2xl">
          <div class="font-mono text-[11px] uppercase tracking-widest text-accent">
            All 12 Life Arenas Under ${dateIso} Sky · ${snapshot.ephemeris === 'suriyayat' ? 'Thai Suriyayat' : 'True-Sky Lahiri'}
          </div>
          <h3 class="font-serif text-2xl text-ink">Full 12-Arena Daily Transit Forecast</h3>
          <p class="text-xs text-muted leading-relaxed">
            Every arena traces where its own Natal Ruler moves today, alongside live incoming drivers and their natal ownership rules ("House tells the story; Planet shows the motion").
          </p>
        </div>
        <div class="flex flex-wrap gap-1.5 font-mono text-[11px]">
          ${filterButtons
            .map(
              (fb) => `
              <button
                type="button"
                data-arena-filter="${fb.key}"
                class="border px-2.5 py-1 cursor-pointer transition ${
                  filter === fb.key
                    ? 'border-ink bg-ink text-paper'
                    : 'border-ink/20 bg-paper text-muted hover:text-ink'
                }"
              >
                ${fb.label}
              </button>`
            )
            .join('')}
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        ${cardsHtml}
      </div>

      <details class="border-t border-ink/10 pt-3">
        <summary class="font-mono text-[11px] uppercase tracking-wider text-muted cursor-pointer hover:text-ink">
          Inspect Complete 10-Point Ephemeris Ledger for ${dateIso} ↓
        </summary>
        <div class="mt-3 overflow-x-auto">
          <table class="w-full text-left text-xs border-collapse">
            <thead>
              <tr class="font-mono text-[10px] uppercase text-muted border-b border-ink/15">
                <th class="py-2 pr-3">Point</th><th class="py-2 px-2">Sign</th><th class="py-2 px-2">Degree</th><th class="py-2 px-2">Transit House</th><th class="py-2 px-2">Natal Ownership</th><th class="py-2 pl-2">Motion</th>
              </tr>
            </thead>
            <tbody>${skyRowsHtml}</tbody>
          </table>
        </div>
      </details>
    </div>
  `;
}
