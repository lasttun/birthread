import { computeBirthReadChart, type BirthInput } from '../engine/index';
import type { BirthReadChartJSON } from '../types/chart';
import { getPreferredEphemeris } from './ephemeris-pref';
import { hydrateBlueprintFromUrl } from './profile-sync';

export interface LoadedProfile {
  ownerName: string;
  labelSummary: string;
  chart: BirthReadChartJSON;
}

export function loadSavedPrimaryProfile(): LoadedProfile {
  hydrateBlueprintFromUrl();
  const ephemeris = getPreferredEphemeris();
  let chartInput: BirthInput = {
    utcIso: '1991-02-20T12:58:00Z',
    ianaTimezone: 'Asia/Bangkok',
    latitude: 18.7883,
    longitude: 98.9853,
    birthTimeKnown: true,
    ageYears: undefined,
    transitDateIso: undefined,
    ephemeris,
  };
  const ownerName = localStorage.getItem('birthread_owner_name') || 'Primary Operator';
  let labelSummary = '1991-02-20 19:58 · Chiang Mai, Thailand';

  const saved = localStorage.getItem('birthread_guest_input');
  if (saved) {
    try {
      const p = JSON.parse(saved);
      if (p.utcIso && typeof p.latitude === 'number') {
        chartInput = {
          utcIso: p.utcIso,
          ianaTimezone: p.ianaTimezone || 'UTC',
          latitude: p.latitude,
          longitude: p.longitude,
          birthTimeKnown: p.birthTimeKnown !== false,
          ageYears: undefined,
          transitDateIso: undefined,
          ephemeris,
        };
        labelSummary = `${p.date ?? ''} ${p.birthTimeKnown === false ? '(Time Unknown)' : p.time ?? ''} · ${p.city ?? ''}`;
      }
    } catch {
      // Fallback to specimen default cleanly
    }
  }

  return {
    ownerName,
    labelSummary,
    chart: computeBirthReadChart(chartInput),
  };
}
