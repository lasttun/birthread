import type { MonographSection, MonographTable } from '../engine/book/monograph';

export function renderMonographSectionHtml(sec: MonographSection): string {
  const paras = sec.paragraphs.map((p) => `<p>${p}</p>`).join('');
  const ifThen = sec.ifThenRule
    ? `
      <div class="mt-4 border-l-2 border-ink bg-white/60 px-4 py-3.5 space-y-1">
        <div class="font-mono text-[10px] uppercase tracking-widest text-accent">Implementation Intention (If–Then Rule)</div>
        <p class="text-sm leading-relaxed text-ink"><strong>If</strong> ${sec.ifThenRule.trigger}, <strong>then</strong> ${sec.ifThenRule.action}.</p>
        <p class="font-mono text-[11px] text-muted">${sec.ifThenRule.rationale}</p>
      </div>`
    : '';

  const notes = sec.sidenotes.length
    ? `<aside class="lg:col-span-4 space-y-4 lg:pt-8">
        ${sec.sidenotes
          .map(
            (n) => `
            <div class="border-l border-ink/20 pl-3.5 text-xs space-y-1">
              <div class="font-mono text-[10px] uppercase tracking-wider text-accent">[${n.marker}] ${n.label}</div>
              <p class="leading-relaxed text-muted">${n.detail}</p>
            </div>`
          )
          .join('')}
      </aside>`
    : '';

  return `
    <section id="${sec.id}" class="print-avoid-break border-t border-ink/15 pt-8 space-y-5">
      <div class="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        <div class="lg:col-span-8 space-y-4 max-w-[65ch]">
          <div>
            <div class="font-mono text-[11px] uppercase tracking-widest text-accent">${sec.kicker}</div>
            <h2 class="mt-1 font-serif text-2xl text-ink leading-snug">${sec.heading}</h2>
          </div>
          <div class="space-y-4 font-serif text-[17px] leading-[1.65] text-ink/90">${paras}</div>
          ${ifThen}
        </div>
        ${notes}
      </div>
    </section>
  `;
}

export function renderMonographTableHtml(tbl: MonographTable): string {
  const headersHtml = tbl.headers.map((h) => `<th class="py-2.5 px-3 sm:py-3 sm:px-4">${h}</th>`).join('');
  const rowsHtml = tbl.rows
    .map(
      (row) =>
        `<tr>${row
          .map(
            (cell, idx) =>
              `<td class="py-2.5 px-3 sm:py-3 sm:px-4 align-top ${idx === 0 ? 'font-mono text-xs font-semibold text-ink sm:whitespace-nowrap' : 'text-ink/85 leading-relaxed min-w-[140px]'}">${cell}</td>`
          )
          .join('')}</tr>`
    )
    .join('');

  return `
    <div class="print-avoid-break border-t border-ink/20 pt-8 space-y-4">
      <div class="font-mono text-[11px] uppercase tracking-widest text-accent">${tbl.caption}</div>
      <div class="overflow-x-auto border border-ink/15 bg-white/75">
        <table class="w-full text-left text-xs sm:text-sm border-collapse">
          <thead><tr class="border-b border-ink/20 font-mono text-[10px] sm:text-[11px] uppercase text-muted bg-paper">${headersHtml}</tr></thead>
          <tbody class="divide-y divide-ink/10">${rowsHtml}</tbody>
        </table>
      </div>
    </div>
  `;
}
