export type ZodiacSignIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;
export type HouseNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

/**
 * 10 Siamese Astrological Points:
 * 1=Sun, 2=Moon, 3=Mars, 4=Mercury, 5=Jupiter, 6=Venus, 7=Saturn,
 * 8=Rahu (Mean Node), 9=PhraKet (Siamese 9th Point), 0=Uranus
 */
export type PlanetId =
  | 'Sun'
  | 'Moon'
  | 'Mars'
  | 'Mercury'
  | 'Jupiter'
  | 'Venus'
  | 'Saturn'
  | 'Rahu'
  | 'PhraKet'
  | 'Uranus';

export type TaksaPlanetId =
  | 'Sun'
  | 'Moon'
  | 'Mars'
  | 'Mercury'
  | 'Jupiter'
  | 'Venus'
  | 'Saturn'
  | 'Rahu';

export type TaksaRole =
  | 'Borivan'
  | 'Ayu'
  | 'Dech'
  | 'Sri'
  | 'Mula'
  | 'Utsaha'
  | 'Montri'
  | 'Kalakini';

export type DignityType =
  | 'Kaset'
  | 'MahaUcha'
  | 'Pra'
  | 'Nit'
  | 'Rachachok'
  | 'Mahachak';

export type PlanetaryPairType = 'Ally' | 'Elemental' | 'Power' | 'Friction';
export type PlanetaryNature = 'Benefic' | 'Malefic';
export type PlanetaryMotionState = 'Direct' | 'Retrograde' | 'Stationary' | 'Fast';

export type SiameseAspectType =
  | 'Conjunction'
  | 'Yoke3'
  | 'Yoke11'
  | 'Square4'
  | 'Square10'
  | 'Trine5'
  | 'Trine9'
  | 'Opposition7'
  | 'MarsSpecial8';

export interface SiameseAspectMatch {
  fromPlanet: PlanetId;
  toPlanet?: PlanetId;
  toHouse?: HouseNumber;
  aspectType: SiameseAspectType;
  houseDistance: number; // 1..12 inclusive whole-sign count from fromPlanet
  isSpecialDrishti: boolean;
  ruleId: string;
}

export interface SiameseYogaMatch {
  category: 'Ongkaken' | 'Kamutken' | 'Patumken' | 'Phinthubat';
  name: string;
  thaiName: string;
  planets: PlanetId[];
  houses: HouseNumber[];
  mitigated: boolean;
  mitigationNote?: string;
  ruleId: string;
}

export type MethodologyMode = 'pure-chian' | 'hybrid';
export type EphemerisSystem = 'suriyayat' | 'lahiri';

export interface TransitPlanetState {
  id: 'Jupiter' | 'Saturn' | 'Rahu' | 'Uranus';
  thaiNumeral: '๕' | '๗' | '๘' | '๐';
  longitudeSidereal: number;
  signIndex: ZodiacSignIndex;
  motionState: PlanetaryMotionState;
  natalHouse: HouseNumber | null;
  ownsNatalHouses: HouseNumber[];
  natalPlacementHouse: HouseNumber | null;
  natalDignities: DignityType[];
  hitsNatalLagna: boolean;
  hitsWaiJornHouse: boolean;
  hitSummary: string[];
}

export interface TransitSnapshot {
  targetUtcIso: string;
  planets: Record<'Jupiter' | 'Saturn' | 'Rahu' | 'Uranus', TransitPlanetState>;
  highlights: string[];
}

export interface DispositorHop {
  fromHouse: HouseNumber;
  lord: TaksaPlanetId;
  toHouse: HouseNumber;
}

export interface DispositorChain {
  house: HouseNumber;
  hops: DispositorHop[];
  terminalHouse: HouseNumber;
  terminalType: 'SelfKaset' | 'ParivartanaLoop' | 'PowerAnchor' | 'GrowthAnchor';
  ruleId: string;
}

export interface SolarDayReceipt {
  civilWeekday: number; // 0=Sun..6=Sat
  solarDayIndex: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8; // 8 = Wednesday Night (Rahu)
  localSunriseIso: string | null;
  localSunsetIso: string | null;
  usedPolarFallback: boolean;
  shiftedBeforeSunrise: boolean;
  isWednesdayNight: boolean;
}

export interface PlanetPlacement {
  id: PlanetId;
  thaiNumeral: '๑' | '๒' | '๓' | '๔' | '๕' | '๖' | '๗' | '๘' | '๙' | '๐';
  nature: PlanetaryNature;
  longitudeSidereal: number;
  dailyMotionDeg: number;
  motionState: PlanetaryMotionState;
  isCombust: boolean;
  signIndex: ZodiacSignIndex;
  house: HouseNumber | null; // null if birthTimeKnown === false
  dignities: DignityType[];
  navamsaSignIndex: ZodiacSignIndex;
  isVargottama: boolean;
  navamsaDignities: DignityType[];
}

export interface HouseLordVector {
  house: HouseNumber;
  lord: TaksaPlanetId;
  placedInHouse: HouseNumber;
  ruleId: string; // e.g., RULE_L1_IN_H10
}

export interface ParivartanaExchange {
  houses: HouseNumber[]; // 2-way or 3-way (e.g., [1, 2, 11])
  planets: TaksaPlanetId[];
  ruleId: string;
}

export interface PlanetaryPairMatch {
  planets: [TaksaPlanetId, TaksaPlanetId];
  pairType: PlanetaryPairType;
  relation: 'Conjunction' | 'Opposition' | 'Yoke' | 'Trine' | 'Square';
  strength: 'Primary' | 'Supporting';
  ruleId: string;
}

export interface TaksaState {
  ruler: TaksaPlanetId;
  roles: Record<TaksaRole, TaksaPlanetId>;
  planetToRole: Record<TaksaPlanetId, TaksaRole>;
}

export interface WaiJornState {
  ageYears: number; // Completed age (อายุเต็ม)
  countingAge: number; // Thai counting age (อายุย่าง = ageYears + 1)
  activeHouse: HouseNumber;
  activatedLord: TaksaPlanetId;
  ruleId: string;
}

export interface DomainSynthesisSignal {
  domain: 'Self' | 'Wealth' | 'Career' | 'Relationships';
  houseScore: number; // 70% weight
  taksaModifier: number; // 30% weight
  netScore: number;
  tensionTags: string[]; // e.g., WEALTH_HIGH_INFLOW_LEAKAGE
}

export interface BirthReadChartJSON {
  meta: {
    version: '1.1.0';
    methodology: MethodologyMode;
    ephemeris: EphemerisSystem;
    ayanamsa: 'Suriyayat' | 'Lahiri';
    ayanamsaDegrees: number;
    lagnaMethod: 'AntoNathiSaman' | 'TrueHorizon';
    utcTimestamp: string;
    ianaTimezone: string;
    latitude: number;
    longitude: number;
    birthTimeKnown: boolean;
  };
  solarDayReceipt: SolarDayReceipt;
  ascendant: {
    signIndex: ZodiacSignIndex;
    longitudeSidereal: number;
  } | null;
  planets: Record<PlanetId, PlanetPlacement>;
  houseLords: Record<HouseNumber, HouseLordVector> | null;
  houseOccupants: Record<HouseNumber, PlanetId[]> | null;
  dispositorChains: Record<HouseNumber, DispositorChain> | null;
  exchanges: ParivartanaExchange[];
  planetaryPairs: PlanetaryPairMatch[];
  aspects: SiameseAspectMatch[];
  yogas: SiameseYogaMatch[];
  taksa: {
    countingAge: number;
    natal: TaksaState;
    yearly: TaksaState;
  };
  waiJorn: WaiJornState | null;
  transits: TransitSnapshot | null;
  synthesisSignals: DomainSynthesisSignal[];
  triggeredRuleIds: string[];
}
