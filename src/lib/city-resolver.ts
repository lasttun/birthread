export interface CityRecord {
  name: string;
  country: string;
  lat: number;
  lng: number;
  tz: string;
}

export interface CityResolutionResult {
  city: CityRecord;
  matchKind: 'manual' | 'exact' | 'prefix' | 'country' | 'fallback';
  warning: string | null;
}

const COUNTRY_ALIASES: Record<string, string> = {
  usa: 'united states',
  us: 'united states',
  america: 'united states',
  uk: 'united kingdom',
  england: 'united kingdom',
  britain: 'united kingdom',
  th: 'thailand',
  jp: 'japan',
  kr: 'south korea',
  korea: 'south korea',
  sg: 'singapore',
  de: 'germany',
  fr: 'france',
  au: 'australia',
  nz: 'new zealand',
  ca: 'canada',
  br: 'brazil',
  mx: 'mexico',
  in: 'india',
};

function normalizeQuery(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function expandAliases(text: string): string {
  const parts = text.split(/[,\s]+/).filter(Boolean);
  return parts.map((p) => COUNTRY_ALIASES[p] ?? p).join(' ');
}

export function isValidIanaTimezone(tz: string): boolean {
  try {
    Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/**
 * Resolves a city input string against the global city atlas without silent false matches.
 * Supports optional manual Lat/Lng/Timezone override for any birth location on Earth.
 */
export function resolveCityFromInput(
  rawQuery: string,
  cities: CityRecord[],
  manual?: { enabled: boolean; lat?: number; lng?: number; tz?: string; label?: string }
): CityResolutionResult {
  if (manual?.enabled) {
    const lat = Number(manual.lat);
    const lng = Number(manual.lng);
    const tz = (manual.tz || '').trim() || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    if (
      Number.isFinite(lat) &&
      lat >= -89.9 &&
      lat <= 89.9 &&
      Number.isFinite(lng) &&
      lng >= -180 &&
      lng <= 180 &&
      isValidIanaTimezone(tz)
    ) {
      return {
        city: {
          name: (manual.label || rawQuery || 'Custom Location').trim(),
          country: 'Custom',
          lat,
          lng,
          tz,
        },
        matchKind: 'manual',
        warning: null,
      };
    }
    return {
      city: cities[0],
      matchKind: 'fallback',
      warning: `Invalid custom coordinates or IANA timezone ("${manual.tz ?? ''}"). Example valid timezone: America/New_York or Asia/Bangkok.`,
    };
  }

  if (cities.length === 0) {
    return {
      city: { name: 'Bangkok', country: 'Thailand', lat: 13.7563, lng: 100.5018, tz: 'Asia/Bangkok' },
      matchKind: 'fallback',
      warning: 'Global city atlas failed to load; using Bangkok fallback.',
    };
  }

  const q = normalizeQuery(rawQuery);
  if (!q) {
    return {
      city: cities[0],
      matchKind: 'fallback',
      warning: `No city entered — defaulted to ${cities[0].name}, ${cities[0].country}. Pick a city or enter custom coordinates.`,
    };
  }

  const qAliased = expandAliases(q);
  const cityPart = normalizeQuery(q.split(',')[0] ?? '');

  // 1. Exact "City, Country" or exact "City"
  const exactFull = cities.find(
    (c) =>
      `${c.name}, ${c.country}`.toLowerCase() === q ||
      expandAliases(`${c.name} ${c.country}`.toLowerCase()) === qAliased
  );
  if (exactFull) return { city: exactFull, matchKind: 'exact', warning: null };

  const exactName = cities.find((c) => c.name.toLowerCase() === q || c.name.toLowerCase() === cityPart);
  if (exactName) return { city: exactName, matchKind: 'exact', warning: null };

  // 2. Prefix / Substring match on City Name
  const prefixMatch = cities.find((c) => c.name.toLowerCase().startsWith(cityPart) && cityPart.length >= 2);
  if (prefixMatch) {
    return { city: prefixMatch, matchKind: 'prefix', warning: null };
  }

  const subMatch = cities.find(
    (c) => cityPart.length >= 3 && (c.name.toLowerCase().includes(cityPart) || cityPart.includes(c.name.toLowerCase()))
  );
  if (subMatch) {
    return { city: subMatch, matchKind: 'prefix', warning: null };
  }

  // 3. Country-level match (e.g. user typed "Germany" or "USA") -> warn gently
  const countryMatch = cities.find(
    (c) => c.country.toLowerCase() === qAliased || c.country.toLowerCase().includes(qAliased)
  );
  if (countryMatch) {
    return {
      city: countryMatch,
      matchKind: 'country',
      warning: `Matched country-level hub "${countryMatch.name}, ${countryMatch.country}". For an exact Rising Sector, pick your specific city or open Custom Coordinates.`,
    };
  }

  // 4. Honest fallback warning (never silent!)
  return {
    city: cities[0],
    matchKind: 'fallback',
    warning: `"${rawQuery}" was not found in the 95-city atlas — temporarily showing ${cities[0].name}, ${cities[0].country}. Pick the nearest major hub from the dropdown or enter Custom Lat / Lng / Timezone.`,
  };
}
