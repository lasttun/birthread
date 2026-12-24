# BirthRead.com — Siamese Whole-Sign Astrology Specification (v1.1)

This document is the **Single Source of Truth** for implementing `src/engine/` based on the **Acharn Chian Bangbon (อาจารย์เชียร บางบอน)** Siamese Whole-Sign methodology (ดวงอีแปะ).

---

## 1. Input, Geocoding & Historical Timezone
- **User Input:** Date (`YYYY-MM-DD`), Local Civil Time (`HH:mm` or `unknown`), City selection (from static `public/data/cities.json` built from GeoNames `cities15000` / `cities5000`).
- **Conversion:** Resolve `(date, localTime, ianaTimezone)` → `utcIso` using `Intl.DateTimeFormat` / `luxon` to handle historical Daylight Saving Time (DST) accurately.
- **Unknown Birth Time Mode (`birthTimeKnown: false`):**
  - Compute Sidereal planetary signs (`0..11`) at `12:00` local noon and Natal/Yearly Taksa (with a note if born near sunrise/sunset).
  - Set `ascendant: null`, `houseLords: null`, `waiJorn: null`, and hide the 12-house Duang E-Pae vectors.

---

## 2. Layer 1: Astronomical Calculations (`src/engine/astronomy/`)

### 2.1 Lahiri Ayanamsa (Chitra Paksha)
- Compute Tropical Geocentric Ecliptic Longitudes (`0°–360°`) via `astronomy-engine`.
- Subtract exact Lahiri Ayanamsa for the UTC Julian Date:
  - Reference at J2000.0 (`JD 2451545.0`): `23.853056°` (`23° 51' 11"`), precessing at `~50.290966"/year` (implement standard Lahiri / IAU precession polynomial and verify against Thai Lahiri ephemeris benchmarks).
- `siderealLon = (tropicalLon - ayanamsa + 360) % 360`
- `signIndex = Math.floor(siderealLon / 30)` (`0 = Aries/เมษ` ... `11 = Pisces/มีน`).

### 2.2 Planetary Bodies (10 Points)
| Thai Numeral | ID | English / Siamese Label | Calculation Method |
| :---: | :--- | :--- | :--- |
| ๑ | `Sun` | Sun (อาทิตย์) | `astronomy-engine` Sun ecliptic longitude - Lahiri |
| ๒ | `Moon` | Moon (จันทร์) | `astronomy-engine` Moon ecliptic longitude - Lahiri |
| ๓ | `Mars` | Mars (อังคาร) | `astronomy-engine` Mars geocentric longitude - Lahiri |
| ๔ | `Mercury` | Mercury (พุธ) | `astronomy-engine` Mercury geocentric longitude - Lahiri |
| ๕ | `Jupiter` | Jupiter (พฤหัสบดี) | `astronomy-engine` Jupiter geocentric longitude - Lahiri |
| ๖ | `Venus` | Venus (ศุกร์) | `astronomy-engine` Venus geocentric longitude - Lahiri |
| ๗ | `Saturn` | Saturn (เสาร์) | `astronomy-engine` Saturn geocentric longitude - Lahiri |
| ๘ | `Rahu` | Rahu / North Node (ราหู) | **Mean Lunar Node** longitude - Lahiri |
| ๙ | `PhraKet` | Phra Ket / Siamese 9th Point (เกตุไทย) | **Siamese Ketu retrograde cycle** *(NOT Vedic 180° South Node)* — verify epoch constant against standard Thai Lahiri ephemeris in Golden Tests |
| ๐ | `Uranus` | Uranus (มฤตยู) | `astronomy-engine` Uranus geocentric longitude - Lahiri |

### 2.3 Ascendant (Lagna / ลัคนา) & Whole-Sign Houses
- Compute True Local Sidereal Time (LST) from UTC + `longitude`, then compute Tropical Ascendant via spherical trigonometry using `latitude` and true obliquity of the ecliptic, then subtract Lahiri Ayanamsa.
- `ascendant.signIndex = Math.floor(ascSiderealLon / 30)`.
- For any planet in `signIndex`: `house = ((signIndex - ascendant.signIndex + 12) % 12) + 1`.

### 2.4 True Local Sunrise & Sunset (Solar Day Cut-Off)
- Compute exact local Sunrise and Sunset on the birth date at `(latitude, longitude)` using `astronomy-engine` (`SearchRiseSet`).
- **Polar Fallback:** If no sunrise/sunset occurs (high latitudes), fall back to `06:00` and `18:00` local civil time.
- **Solar Astrological Day (`birthDayIndex: 1..8`):**
  - If `birthTime < localSunrise`: Astrological day = previous civil weekday.
  - Otherwise: Astrological day = current civil weekday.
  - **Wednesday Split:** If Astrological Day is Wednesday and `birthTime >= localSunset` (or `< nextDaySunrise`), assign `birthDayIndex = 8` (**Wednesday Night / Rahu**); otherwise `4` (**Wednesday Day / Mercury**).

---

## 3. Layer 2: Siamese Structural Graph (`src/engine/siamese/`)

### 3.1 Zodiac Signs, Elements & House Lords (เกษตร)
| Sign Index | Sign (EN / TH) | Element | Ruling Lord (เจ้าเรือนเกษตร) |
| :---: | :--- | :--- | :--- |
| 0 | Aries / เมษ | Fire | `Mars` (๓) |
| 1 | Taurus / พฤษภ | Earth | `Venus` (๖) |
| 2 | Gemini / เมถุน | Air | `Mercury` (๔) |
| 3 | Cancer / กรกฎ | Water | `Moon` (๒) |
| 4 | Leo / สิงห์ | Fire | `Sun` (๑) |
| 5 | Virgo / กันย์ | Earth | `Mercury` (๔) |
| 6 | Libra / ตุลย์ | Air | `Venus` (๖) |
| 7 | Scorpio / พิจิก | Water | `Mars` (๓) |
| 8 | Sagittarius / ธนู | Fire | `Jupiter` (๕) |
| 9 | Capricorn / มังกร | Earth | `Saturn` (๗) |
| 10 | Aquarius / กุมภ์ | Air | `Rahu` (๘) |
| 11 | Pisces / มีน | Water | `Jupiter` (๕) |

### 3.2 12 Whole-Sign Houses (Dual-Labeling)
1. **H1 — Self & Identity (Tanu / ตนุ)**
2. **H2 — Wealth & Resources (Kadumpha / กดุมพะ)**
3. **H3 — Peers & Movement (Sahatcha / สหัชชะ)**
4. **H4 — Roots & Assets (Phanthu / พันธุ)**
5. **H5 — Creation & Ventures (Putta / ปุตตะ)**
6. **H6 — Friction & Debt (Ari / อริ)** *(Challenging House)*
7. **H7 — Partnership & Contracts (Pattani / ปัตนิ)**
8. **H8 — Transformation & Distance (Marana / มรณะ)** *(Challenging House)*
9. **H9 — Purpose & Advancement (Supha / ศุภะ)**
10. **H10 — Career & Authority (Kamma / กัมมะ)**
11. **H11 — Gains & Leverage (Lapha / ลาภะ)**
12. **H12 — Hidden & Unseen Costs (Winat / วินาศ)** *(Challenging House)*

### 3.3 Planetary Dignity Matrix (มาตรฐานดาวไทย)
| Planet | Kaset (เกษตร) | Maha-Ucha (มหาอุจ) | Pra (ประ) | Nit (นิจ) | Rachachok (ราชาโชค) | Mahachak (มหาจักร) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `Sun` (๑) | Leo (4) | Aries (0) | Aquarius (10) | Libra (6) | Gemini (2) | Cancer (3) |
| `Moon` (๒) | Cancer (3) | Taurus (1) | Capricorn (9) | Scorpio (7) | Virgo (5) | Leo (4) |
| `Mars` (๓) | Aries (0), Scorpio (7) | Capricorn (9) | Libra (6), Taurus (1) | Cancer (3) | Pisces (11) | Sagittarius (8) |
| `Mercury` (๔) | Gemini (2), Virgo (5) | Virgo (5) | Sagittarius (8), Pisces (11) | Pisces (11) | Leo (4) | Scorpio (7) |
| `Jupiter` (๕) | Sagittarius (8), Pisces (11) | Cancer (3) | Gemini (2), Virgo (5) | Capricorn (9) | Aries (0) | Libra (6) |
| `Venus` (๖) | Taurus (1), Libra (6) | Pisces (11) | Scorpio (7), Aries (0) | Virgo (5) | Cancer (3) | Capricorn (9) |
| `Saturn` (๗) | Capricorn (9) | Libra (6) | Cancer (3) | Aries (0) | Scorpio (7) | Gemini (2) |
| `Rahu` (๘) | Aquarius (10) | Scorpio (7) | Leo (4) | Taurus (1) | Aquarius (10) | Aries (0) |

*(Note: Verify Rachachok/Mahachak exact table against Acharn Chian's textbook during Golden Test setup; update constants if any sign differs by lineage.)*

### 3.4 Navamsa (D9 / นวางศ์จักร — Hidden Strength)
- Each 30° sign divides into 9 equal parts of `3° 20'` (`10/3` degrees).
- Formula: `navamsaSignIndex = Math.floor(siderealLon / (10 / 3)) % 12`.
- **Vargottama (วรโคตมนวางศ์):** `navamsaSignIndex === signIndex` (amplifies planetary stability).
- Compute `navamsaDignities` using the same Kaset / Maha-Ucha / Pra / Nit table to detect "strong outside, weak inside" (or vice versa) for Paid Webbook synthesis.

### 3.5 Exchanges (เกษตรแลกเรือน) & Planetary Pairs (คู่ดาว)
- **Mutual Reception (Parivartana):** Detect whenever `Lord(House A)` is in `House B` AND `Lord(House B)` is in `House A` (plus 3-way cycles such as Acharn Chian's `H1 - H2 - H11` Wealth Exchange).
- **Planetary Pairs (in same sign or 7th-house opposition):**
  - **Allies (คู่มิตร):** `(1,5)`, `(2,4)`, `(3,6)`, `(7,8)`
  - **Elemental Resonance (คู่ธาตุ):** `(1,7)` Fire, `(2,5)` Earth, `(3,8)` Air, `(4,6)` Water
  - **Power Pair (คู่สมพล):** `(1,6)`, `(2,8)`, `(3,5)`, `(4,7)`
  - **Friction Pair (คู่ศัตรู):** `(1,3)`, `(2,5)` *(dual-natured with Elemental Earth)*, `(4,8)`, `(6,7)`

---

## 4. Layer 3: Timing & Transit Engine

### 4.1 8-Path Taksa (ทักษา 8 ทิศ)
- **Clockwise Ring Order:** `['Sun', 'Moon', 'Mars', 'Mercury', 'Saturn', 'Jupiter', 'Rahu', 'Venus']` (`๑, ๒, ๓, ๔, ๗, ๕, ๘, ๖`).
- **8 Functional Roles (Dual-Labeling):**
  1. `Borivan` — Inner Circle & Support (บริวาร)
  2. `Ayu` — Vitality & Longevity (อายุ)
  3. `Dech` — Authority & Drive (เดช)
  4. `Sri` — Flow & Opportunity (ศรี)
  5. `Mula` — Foundation & Assets (มูละ)
  6. `Utsaha` — Effort & Momentum (อุตสาหะ)
  7. `Montri` — Mentors & Backing (มนตรี)
  8. `Kalakini` — Friction Point (กาลกิณี)
- **Natal Taksa:** Start `Borivan` at the birth-day planet (`1=Sun, 2=Moon, 3=Mars, 4=Mercury, 5=Jupiter, 6=Venus, 7=Saturn, 8=Rahu`) and assign roles clockwise.
- **Yearly Taksa (ทักษาจรประจำปี):** Step clockwise around the 8-planet ring using **Thai counting age (อายุย่าง = completed age + 1)** (`countingAge 1` = `Borivan` / step `0`, `countingAge 2` = `Ayu` / step `1`).

### 4.2 12-Year House Activation (วัยจร 12 ปี — Acharn Chian Signature)
- Uses **Thai counting age (อายุย่าง = completed age + 1)** advancing clockwise `H1 -> H12` for all natives (`countingAge 1` = `H1 Tanu`, `countingAge 2` = `H2 Kadumpha`, ..., `countingAge 13` = `H1 Tanu`).
- Store `ageYears` (completed), `countingAge` (อายุย่าง), `activeHouse`, `activatedLord`, and `ruleId` in `BirthReadChartJSON.waiJorn`.

### 4.3 Major Transits (ดาวใหญ่จร)
- Track live/target-date Sidereal signs of **Jupiter (๕), Saturn (๗), Rahu (๘), and Uranus (๐)** relative to Natal Lagna, Natal House Lords, and active Yearly Taksa roles (`Sri` vs `Kalakini`).

---

## 5. Layer 4: Weighting, Synthesis & UX Guidelines
- **Domain Weighting Hierarchy:** `70%` House-Lordship Vector + Natal/Navamsa Dignity vs `30%` Taksa Role & Planetary Pairs.
- **Conflict Resolution:** When a house lord has a strong vector (e.g., `Lord of H2 in H11`) but negative modifier (e.g., `Kalakini` or `Nit` in D9), emit a structured `tensionTag` (e.g., `WEALTH_HIGH_INFLOW_LEAKAGE`) so the Webbook synthesis resolves the contradiction clearly.
- **Visual Identity (`DuangEPaeSVG`):**
  - Circular 12-house Siamese layout (Aries at 12 o'clock, counter-clockwise).
  - Custom Monoline Geometric SVG Glyphs (`stroke-width: 1.25px`, Thai architectural angles) + subtle Thai numeral superscripts (`๑–๐`) + 4 earth-tone Elemental Hairline Ticks.
