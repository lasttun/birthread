# CLAUDE.md — BirthRead.com Engineering & Product Context (A+ Production Spec)

## Project Overview
BirthRead (`https://www.birthread.com`) is a Western-facing Astro Micro-SaaS, Interactive Webbook, and Programmatic SEO platform built on **100% Authentic Siamese Whole-Sign Astrology** (Acharn Chian Bangbon lineage / ดวงอีแปะ) and the **8-Path Timing Matrix** (ทักษา 8 ทิศ) + **12-Year House Activation** (วัยจร 12 ปี).

Read `docs/BLUEPRINT.md` for product/business vision and `docs/ASTROLOGY_SPEC.md` for exact mathematical, astrological, and UX rules before writing code.

## Tech Stack & Hard Constraints
- **Framework:** Astro (Static + Hybrid SSR via `@astrojs/cloudflare` with `export const prerender = false` on dynamic/API routes).
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`) — Editorial SaaS aesthetic (warm paper `#FAF8F5`, ink `#1A1917`, muted `#6B665E`, terracotta accent `#8C4A27`, crisp serif headings, monospace astronomical data).
- **Astronomical Engine:** `astronomy-engine` (MIT) + custom Lahiri Ayanamsa + True Sunrise/Sunset + Thai Ketu (๙).
- **Geocoding & Timezone (Zero-Cost):**
  - Use self-contained GeoNames dataset (`public/data/cities.json`) loaded client-side via Cloudflare CDN. **NEVER import large city JSON files into SSR Cloudflare Workers.**
  - Convert historical local birth time + IANA Timezone to UTC using `Intl.DateTimeFormat` / `luxon` (with historical DST support).
- **Firebase on Cloudflare Workers (CRITICAL):**
  - **NEVER use Node.js `firebase-admin` SDK on Cloudflare Workers/Pages Functions** (causes bundle bloat and gRPC failures).
  - Verify Firebase ID tokens on the Edge using `jose` (Web Crypto API) and read/write Firestore via **Firestore REST API**.
- **Payments & Compliance:** Lemon Squeezy or Stripe (one-time Webbook `$29-$49` + recurring Transit Copilot). Maintain `/legal/terms`, `/legal/privacy`, `/legal/refund`, `support@birthread.com`, and the self-reflection/entertainment disclaimer in the site footer.

## Non-Negotiable Architecture Rules
1. **Zero-Hallucination Deterministic Core:** Never let an LLM compute planetary placements or house lords. Always compute a strict `BirthReadChartJSON` payload in `src/engine/` first.
2. **Authentic Siamese Methodology (100% Acharn Chian Lineage):**
   - Core Axiom: *"Houses tell the story. Planets show the motion."*
   - Compute: Lahiri Sidereal longitudes, Whole-Sign 12 Houses, Navamsa (D9 / นวางศ์จักร), House-to-House Vectors (144 pairs), Parivartana (เกษตรแลกเรือน), Dignity States, Planetary Pairs (คู่มิตร/คู่ธาตุ/คู่สมพล/คู่ศัตรู), 8-Path Taksa (cut by **True Local Sunrise/Sunset**, polar fallback `06:00/18:00`), 12-Year Wai Jorn (วัยจร 12 ปี), Mean Node Rahu (๘), and Siamese Phra Ket (เกตุไทย ๙).
   - Support **Unknown Birth Time Mode**: compute Taksa + Sidereal sign placements only; omit Lagna and 12-house vectors.
3. **Hybrid Content Strategy (2027 Western Market Standard):**
   - **Tier 0 (Free Chart + 144 SEO Pages):** 100% pre-written deterministic editorial blocks (zero API cost, `<50ms` TTFB).
   - **Tier 1 (Paid Webbook):** 70% curated editorial rule blocks + 30% **Controlled Synthesis** paragraphs (resolving chart tensions using `70% House/Dignity + 30% Taksa` weighting), generated once on purchase and **permanently cached in Firestore**. No generic AI slop.
4. **Western UX & Visual Identity:**
   - Show a transparent **Solar Day Calculation Receipt** whenever birth time is before local sunrise or on Wednesday night.
   - Use **Dual-Labeling**: Functional English first + Siamese/Pali term in parentheses (e.g., `Friction Point (Kalakini)`, `Flow & Opportunity (Sri)`).
   - Show a **True-Sky Sidereal (-24° Lahiri)** badge explaining why signs may differ from Tropical astrology.
   - Render `DuangEPaeSVG` with **Custom Monoline Geometric SVG Glyphs** (no raw Unicode emojis), tiny Thai numeral superscripts (`๑–๐`), and 4 earth-tone **Elemental Hairline Ticks**.
   - **Guest-to-Account Flow:** Allow instant chart generation in `/app` without login (persist in `localStorage`/URL state) and carry data seamlessly into Firebase Auth upon Webbook checkout.

## Directory Map
- `docs/BLUEPRINT.md` — Master product & monetization blueprint
- `docs/ASTROLOGY_SPEC.md` — Single source of truth for formulas, tables, and rules
- `src/types/chart.ts` — `BirthReadChartJSON` v1.1.0 contract (shared across Web, API, future iOS app)
- `src/engine/` — Pure TypeScript calculation, timing, and rule-weighting engine (runtime-agnostic)
- `src/pages/index.astro` — Editorial Landing Page
- `src/pages/app/` — Free Chart Generator, Taksa Snapshot, Saved Profiles, Transit Copilot
- `src/pages/book/` — Tier 1 Interactive Webbook (`/book` & `/book/[chapter]`)
- `src/pages/meanings/` & `src/pages/concepts/` — Programmatic SEO clusters
- `src/pages/legal/` — Terms (with Disclaimer), Privacy Policy, Refund Policy
- `src/pages/api/` — Edge endpoints (`prerender = false`)
