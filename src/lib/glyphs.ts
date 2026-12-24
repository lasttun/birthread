import type { HouseNumber, PlanetId, TaksaRole, ZodiacSignIndex } from '../types/chart';

export interface SignMeta {
  index: ZodiacSignIndex;
  en: string;
  siamese: string;
  short: string;
  element: 'Fire' | 'Earth' | 'Air' | 'Water';
  elementColor: string;
  /** Custom monoline geometric SVG path in 0..24 viewBox (Siamese-angular editorial style) */
  glyphPath: string;
}

export const ELEMENT_COLORS: Record<'Fire' | 'Earth' | 'Air' | 'Water', string> = {
  Fire: '#A84A2C',  // Terracotta
  Earth: '#5B6B4D', // Olive Moss
  Air: '#5C7182',   // Slate Mist
  Water: '#3D5570', // Deep Indigo
};

export const SIGNS_META: SignMeta[] = [
  { index: 0, en: 'Aries', siamese: 'Mesha', short: 'ARI', element: 'Fire', elementColor: ELEMENT_COLORS.Fire, glyphPath: 'M12 20V9M12 9L6 4L4 7M12 9L18 4L20 7' },
  { index: 1, en: 'Taurus', siamese: 'Phruksop', short: 'TAU', element: 'Earth', elementColor: ELEMENT_COLORS.Earth, glyphPath: 'M6 4L9 8H15L18 4M12 8L17 13L12 19L7 13Z' },
  { index: 2, en: 'Gemini', siamese: 'Methun', short: 'GEM', element: 'Air', elementColor: ELEMENT_COLORS.Air, glyphPath: 'M6 5H18M6 19H18M9 5V19M15 5V19' },
  { index: 3, en: 'Cancer', siamese: 'Karakot', short: 'CAN', element: 'Water', elementColor: ELEMENT_COLORS.Water, glyphPath: 'M6 9L9 6L12 9L9 12Z M12 15L15 12L18 15L15 18Z M12 9H18 M6 15H12' },
  { index: 4, en: 'Leo', siamese: 'Singha', short: 'LEO', element: 'Fire', elementColor: ELEMENT_COLORS.Fire, glyphPath: 'M7 15L10 12L7 9L4 12Z M10 12L14 6L19 9L16 18L19 19' },
  { index: 5, en: 'Virgo', siamese: 'Kanya', short: 'VIR', element: 'Earth', elementColor: ELEMENT_COLORS.Earth, glyphPath: 'M5 6V17M5 9L9 6V17M9 9L13 6V17M13 10L18 7V15L14 19' },
  { index: 6, en: 'Libra', siamese: 'Tula', short: 'LIB', element: 'Air', elementColor: ELEMENT_COLORS.Air, glyphPath: 'M4 18H20M4 14H9L12 9L15 14H20' },
  { index: 7, en: 'Scorpio', siamese: 'Phichik', short: 'SCO', element: 'Water', elementColor: ELEMENT_COLORS.Water, glyphPath: 'M4 6V16M4 9L8 6V16M8 9L12 6V16L16 19L20 15M17 15H20V18' },
  { index: 8, en: 'Sagittarius', siamese: 'Thanu', short: 'SAG', element: 'Fire', elementColor: ELEMENT_COLORS.Fire, glyphPath: 'M5 19L19 5M12 5H19V12M7 11L13 17' },
  { index: 9, en: 'Capricorn', siamese: 'Mangkon', short: 'CAP', element: 'Earth', elementColor: ELEMENT_COLORS.Earth, glyphPath: 'M4 6L8 16L12 8L15 16L19 13L16 19' },
  { index: 10, en: 'Aquarius', siamese: 'Kumph', short: 'AQU', element: 'Air', elementColor: ELEMENT_COLORS.Air, glyphPath: 'M3 10L7 7L11 10L15 7L19 10M3 16L7 13L11 16L15 13L19 16' },
  { index: 11, en: 'Pisces', siamese: 'Meen', short: 'PIS', element: 'Water', elementColor: ELEMENT_COLORS.Water, glyphPath: 'M7 4L10 12L7 20M17 4L14 12L17 20M5 12H19' },
];

export interface PlanetMeta {
  id: PlanetId;
  en: string;
  siamese: string;
  thaiNumeral: string;
  short: string;
  /** Custom monoline geometric SVG path in 0..24 viewBox */
  glyphPath: string;
}

export const PLANETS_META: Record<PlanetId, PlanetMeta> = {
  Sun: { id: 'Sun', en: 'Sun', siamese: 'Athit', thaiNumeral: '๑', short: 'Su', glyphPath: 'M12 4L20 12L12 20L4 12Z M12 11.2A0.8 0.8 0 1 0 12 12.8A0.8 0.8 0 1 0 12 11.2Z' },
  Moon: { id: 'Moon', en: 'Moon', siamese: 'Chan', thaiNumeral: '๒', short: 'Mo', glyphPath: 'M15 4L9 8V16L15 20L12 12Z' },
  Mars: { id: 'Mars', en: 'Mars', siamese: 'Angkhan', thaiNumeral: '๓', short: 'Ma', glyphPath: 'M9 11L13 15L9 19L5 15Z M12 12L19 5M14 5H19V10' },
  Mercury: { id: 'Mercury', en: 'Mercury', siamese: 'Phut', thaiNumeral: '๔', short: 'Me', glyphPath: 'M8 4L12 7L16 4M12 7L16 11L12 15L8 11Z M12 15V21M9 18H15' },
  Jupiter: { id: 'Jupiter', en: 'Jupiter', siamese: 'Pharuehat', thaiNumeral: '๕', short: 'Ju', glyphPath: 'M6 8L10 5L12 9L7 14H18M14 5V20' },
  Venus: { id: 'Venus', en: 'Venus', siamese: 'Suk', thaiNumeral: '๖', short: 'Ve', glyphPath: 'M12 4L17 9L12 14L7 9Z M12 14V21M9 18H15' },
  Saturn: { id: 'Saturn', en: 'Saturn', siamese: 'Sao', thaiNumeral: '๗', short: 'Sa', glyphPath: 'M7 4V16M5 7H11M7 11L13 8L16 11L14 17L17 20' },
  Rahu: { id: 'Rahu', en: 'Rahu', siamese: 'Rahu', thaiNumeral: '๘', short: 'Ra', glyphPath: 'M6 17L8 15L10 17L8 19Z M14 17L16 15L18 17L16 19Z M8 15V9L12 5L16 9V15' },
  PhraKet: { id: 'PhraKet', en: 'Phra Ket', siamese: 'Siamese 9th', thaiNumeral: '๙', short: 'Ke', glyphPath: 'M12 3L15 8L12 13L9 8Z M12 13V21M8 17L12 13L16 17' },
  Uranus: { id: 'Uranus', en: 'Uranus', siamese: 'Marittayu', thaiNumeral: '๐', short: 'Ur', glyphPath: 'M6 5V13M18 5V13M6 9H18M12 5V15M12 15L15 18L12 21L9 18Z' },
};

export const HOUSE_LABELS: Record<HouseNumber, { en: string; siamese: string }> = {
  1: { en: 'Self & Identity', siamese: 'Tanu' },
  2: { en: 'Wealth & Resources', siamese: 'Kadumpha' },
  3: { en: 'Peers & Movement', siamese: 'Sahatcha' },
  4: { en: 'Roots & Assets', siamese: 'Phanthu' },
  5: { en: 'Creation & Ventures', siamese: 'Putta' },
  6: { en: 'Friction & Debt', siamese: 'Ari' },
  7: { en: 'Partnership & Contracts', siamese: 'Pattani' },
  8: { en: 'Transformation & Distance', siamese: 'Marana' },
  9: { en: 'Purpose & Advancement', siamese: 'Supha' },
  10: { en: 'Career & Authority', siamese: 'Kamma' },
  11: { en: 'Gains & Leverage', siamese: 'Lapha' },
  12: { en: 'Hidden & Unseen Costs', siamese: 'Winat' },
};

export const TAKSA_ROLE_LABELS: Record<TaksaRole, { en: string; siamese: string; tone: 'positive' | 'neutral' | 'friction' }> = {
  Borivan: { en: 'Inner Circle', siamese: 'Borivan', tone: 'neutral' },
  Ayu: { en: 'Vitality', siamese: 'Ayu', tone: 'neutral' },
  Dech: { en: 'Authority & Drive', siamese: 'Dech', tone: 'positive' },
  Sri: { en: 'Flow & Opportunity', siamese: 'Sri', tone: 'positive' },
  Mula: { en: 'Foundation & Assets', siamese: 'Mula', tone: 'neutral' },
  Utsaha: { en: 'Effort & Momentum', siamese: 'Utsaha', tone: 'neutral' },
  Montri: { en: 'Mentors & Backing', siamese: 'Montri', tone: 'positive' },
  Kalakini: { en: 'Friction Point', siamese: 'Kalakini', tone: 'friction' },
};
