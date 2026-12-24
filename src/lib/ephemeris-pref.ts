import type { EphemerisSystem } from '../types/chart';

const STORAGE_KEY = 'birthread_ephemeris';

export function getPreferredEphemeris(): EphemerisSystem {
  if (typeof window === 'undefined') return 'suriyayat';
  const stored = window.localStorage.getItem(STORAGE_KEY);
  return stored === 'lahiri' ? 'lahiri' : 'suriyayat';
}

export function setPreferredEphemeris(ephemeris: EphemerisSystem): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STORAGE_KEY, ephemeris);
  window.dispatchEvent(new CustomEvent('birthread-ephemeris-change', { detail: ephemeris }));
}
