# BirthRead.com — Master Project Blueprint & Context Handoff

## 1. Executive Summary & Core Vision
* **Project Name:** BirthRead (`https://www.birthread.com`)
* **Target Market:** Western / English-speaking audience (US, UK, CA, AU, EU) interested in Astrology, Self-Discovery, and Timing Systems.
* **Business Model:** Organic-first (SEO/ASO) Micro-SaaS & Interactive Webbook platform built by a Solo Founder with near-zero marketing spend.
* **Core Philosophy & Methodology ("Siamese Whole-Sign"):**
  * Rooted in traditional Thai Astrology (**อาจารย์เชียร บางบอน** — Acharn Chian Bangbon lineage) translated and adapted into rigorous, non-superstitious structural terminology for Western readers.
  * **Core Axiom:** *"Houses tell the story. Planets show the motion."* (เรือนบอกเรื่องราว ดาวบอกการเคลื่อนไหว)
  * **Calculation Standard:** True-Sky Sidereal Zodiac using **Lahiri Ayanamsa** mapped onto a **12-House Whole-Sign Chart ("Duang E-Pae" / ดวงอีแปะ)**, combined with the **8-Path Timing Matrix (ทักษา 8 ทิศ)** and strict house-lordship rulership rules.

---

## 2. Current Status & Infrastructure Readiness
* **Domain:** `birthread.com` — **Secured & Active** via Cloudflare Registrar (2-syllable, 9-character `.com`, high processing fluency).
* **Active Tech Stack:**
  * **Frontend / SEO Engine:** **Astro** (Static Site Generation / Hybrid SSR for blazing-fast Core Web Vitals and Programmatic SEO).
  * **Hosting / DNS / Security / Email:** **Cloudflare** (Pages, DNS, SSL/TLS, Email Routing for `hello@birthread.com` & `support@birthread.com`).
  * **Database & Auth:** **Firebase** (Firestore for user birth profiles, saved charts, unlocked webbook entitlements, and transit states; Firebase Auth).
  * **Astronomical Calculation Engine:** `astronomy-engine` (MIT License, zero-dependency, runs both client-side and server-side/Edge) + custom Lahiri Ayanamsa & Siamese House-Lordship logic.
  * **Payments (Web):** **Lemon Squeezy** or **Stripe** (Merchant of Record / Global checkout for one-time Webbooks and subscriptions).
  * **Mobile Expansion (Phase 2):** Native iOS App (Swift / SwiftUI) sharing the exact same JSON Schema and Firebase backend, monetized via Apple In-App Purchase / StoreKit 2.

---

## 3. Product Architecture & Value Ladder (Monetization)

### Tier 0: Free Acquisition Tools (SEO & Viral Hooks)
1. **Interactive Siamese Whole-Sign Chart Generator (`Duang E-Pae`):**
   * Users input birth date, time, and location -> renders a clean, interactive circular 12-house Whole-Sign chart (Editorial UI aesthetic, similar to Anthropic / Linear — no cheap mystic clutter).
   * Displays Ascendant (Lagna), planetary placements, and basic house-lordship connections.
2. **8-Path Yearly Timing Snapshot (ทักษาจรประจำปี):**
   * Free high-level overview of the user's current annual planetary period (Brihaspati / Maha-Taksa roles: *Sri, Dech, Montri, Kalakini*, etc., translated into clear English functional archetypes).

### Tier 1: Core Revenue — The Personalized Webbook ($29 – $49 One-Time)
* **Product:** *"The BirthRead Blueprint: Your Siamese Whole-Sign Life Manual"*
* **Format:** Interactive, chapter-based Webbook hosted on `birthread.com` (with clean print/PDF export option), unlocked permanently in the user's Firebase account.
* **Key Differentiation:** Instead of generic "Sun in Aries" paragraphs, the engine deterministically traces **House Lordships (เจ้าเรือน)**—e.g., where the Lord of the 1st House (Self) goes, how the Lord of the 2nd (Wealth) interacts with the 11th (Gains), and structural life themes based on Acharn Chian's rules.

### Tier 2: Recurring Revenue — BirthRead Transit Copilot ($9 – $15 / Month or $79 / Year)
* **Product:** Real-time transit tracking & decision-timing calendar.
* **Features:** Tracks slow-moving transits (Saturn, Jupiter, Rahu/Ketu) across the user's 12 Whole-Sign houses, overlaid with their active **8-Path Timing (ทักษา)** to highlight high-leverage windows vs. caution periods.

---

## 4. Zero-Hallucination Engine Architecture (Deterministic JSON Core)
To ensure 100% astrological accuracy and prevent LLM fabrication, all text generation and UI rendering must rely on a **strictly typed deterministic JSON payload** generated before any prose is assembled:

1. **Astronomical Layer (`astronomy-engine` + Lahiri):**
   * Compute tropical ecliptic longitudes (UTC) -> subtract exact Lahiri Ayanamsa for epoch -> map to Sidereal Signs (`0` Aries to `11` Pisces).
   * Calculate Ascendant (Lagna) -> assign Whole-Sign Houses (`1` to `12`) starting from the Ascendant's sign.
2. **Siamese Structural Layer (Acharn Chian Rules):**
   * Map each of the 12 Houses to its **House Lord (เจ้าเรือน)** (including dual rulerships for Mars, Venus, Mercury, Jupiter, Saturn, and traditional assignments for Rahu/Ketu).
   * Compute **House-to-House Vectors** (e.g., `Lord of 1st in 10th`, `Lord of 7th in 6th`) and mutual receptions/exchanges (**เกษตรแลกเรือน / Parivartana**).
   * Evaluate dignity states (**เกษตร / Domicile, มหาอุจ / Exaltation, ประ / Detriment, นิจ / Fall, ราชาโชค, มหาจักร**).
3. **8-Path Timing Layer (ระบบทักษา):**
   * Determine Birth Day (1–7 + Wednesday Night Rahu = 8) -> map the 8 functional roles (*Borivan, Ayu, Dech, Sri, Mula, Utsaha, Montri, Kalakini*) to specific planets.
   * Calculate current age progression around the 8-direction ring to identify the active **Yearly Ruler (ทักษาจร)** and its current transit house.
4. **Content Assembly Layer:**
   * Pre-written, modular, high-craft editorial blocks mapped to deterministic rule IDs (e.g., `RULE_L1_IN_H10`, `TAKSA_SRI_TRANSIT_H2`), optionally smoothed for transitional flow without altering any astrological facts.

---

## 5. Organic Growth & Programmatic SEO Strategy (Astro)
* **Design Aesthetic:** High-trust **Editorial SaaS** (warm off-white/paper backgrounds, crisp serif headings, monospace astronomical data, subtle architectural SVG chart diagrams).
* **Programmatic SEO Clusters:**
  1. **House Lordship Matrix (144 Core Pages):** `/meanings/lord-of-1st-house-in-10th-house`, etc. (High-intent queries from Western astrology enthusiasts searching specific placements).
  2. **Sidereal Whole-Sign Guides:** Educational comparisons (*Tropical Placidus vs. Siamese Sidereal Whole-Sign*, *Why Your Ascendant Changes in True-Sky Astrology*).
  3. **Planetary Dignity & Special Yogas:** `/concepts/kaset-domicile-strength`, `/concepts/parivartana-house-exchange`.
* **Technical SEO:**
  * Canonical URL enforced (`https://www.birthread.com`).
  * Static pre-rendering via Astro for < 50ms TTFB and 100/100 Lighthouse SEO/Performance scores.
  * JSON-LD structured data (`SoftwareApplication`, `Article`, `FAQPage`).

---

## 6. Immediate Action Plan (Next Steps for New Session)

### Phase 1: Infrastructure & Pre-Launch (Days 1–3)
- [ ] Complete post-registration domain hygiene (close Cloudflare Support Ticket `#02482353`, verify ICANN email, set up `hello@birthread.com` via Cloudflare Email Routing, verify `birthread.com` in Google Search Console).
- [ ] Initialize Astro repository with TypeScript, Tailwind CSS, and Cloudflare Pages adapter.
- [ ] Deploy a clean, single-page Editorial Landing Page + Early Access / Chart Preview entry point to start domain indexing.

### Phase 2: Core Calculation & JSON Engine (Days 4–10)
- [ ] Implement `astronomy-engine` + Lahiri Ayanamsa module in TypeScript and validate output against known Thai astrological ephemeris benchmarks (ดวงอีแปะ).
- [ ] Build the deterministic **Siamese House-Lordship & 8-Path Taksa Engine** outputting a standardized `BirthReadChartJSON` schema.
- [ ] Build the interactive SVG **Duang E-Pae (12-House Circular Chart)** UI component.

### Phase 3: Programmatic SEO & MVP Webbook (Days 11–21)
- [ ] Generate the first 144 Programmatic SEO pages (House Lordship combinations) with interactive mini-calculators embedded.
- [ ] Integrate Firebase Auth + Firestore to save user profiles and unlocked chapters.
- [ ] Write/compile the core modular rule interpretations for the **Tier 1 Webbook** and connect Lemon Squeezy / Stripe webhook to unlock full access upon payment.

---

## 7. Prompt Template for Starting the Next Clean Chat
> *"I am building **BirthRead.com**, a Western-facing SaaS & interactive Webbook platform based on Siamese Whole-Sign Astrology (ดวงอีแปะ / Acharn Chian Bangbon methodology) and the 8-Path Timing System (ทักษา), using Astro, Cloudflare Pages, Firebase, and `astronomy-engine` (MIT). Here is my complete project blueprint. Let's start with [choose task: e.g., designing the exact TypeScript JSON Schema & Lahiri + House-Lordship calculation engine / scaffolding the Astro project and Editorial Landing Page]."*