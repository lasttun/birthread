import type { EphemerisSystem } from '../types/chart';

export interface SyncedBlueprintPayload {
  utcIso: string;
  ianaTimezone: string;
  latitude: number;
  longitude: number;
  birthTimeKnown: boolean;
  date?: string;
  time?: string;
  city?: string;
  isCustomCoords?: boolean;
  ephemeris?: EphemerisSystem;
  ownerName?: string;
}

function encodeBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeBase64Url(token: string): string {
  const padded = token.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((token.length + 3) % 4);
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

/**
 * Encodes a birth blueprint into a compact URL-safe sync parameter (`?bp=...`)
 * so users can move cleanly between desktop & phone without creating an account.
 */
export function encodeBlueprintSyncToken(payload: SyncedBlueprintPayload): string {
  const compact = {
    u: payload.utcIso,
    tz: payload.ianaTimezone,
    la: Number(payload.latitude.toFixed(5)),
    ln: Number(payload.longitude.toFixed(5)),
    k: payload.birthTimeKnown ? 1 : 0,
    d: payload.date,
    t: payload.time,
    c: payload.city,
    cm: payload.isCustomCoords ? 1 : undefined,
    e: payload.ephemeris === 'lahiri' ? 'l' : 's',
    n: payload.ownerName?.trim() || undefined,
  };
  return encodeBase64Url(JSON.stringify(compact));
}

export function decodeBlueprintSyncToken(token: string): SyncedBlueprintPayload | null {
  try {
    const parsed = JSON.parse(decodeBase64Url(token)) as Record<string, unknown>;
    if (typeof parsed.u !== 'string' || typeof parsed.la !== 'number' || typeof parsed.ln !== 'number') {
      return null;
    }
    return {
      utcIso: parsed.u,
      ianaTimezone: typeof parsed.tz === 'string' ? parsed.tz : 'UTC',
      latitude: parsed.la,
      longitude: parsed.ln,
      birthTimeKnown: parsed.k !== 0,
      date: typeof parsed.d === 'string' ? parsed.d : undefined,
      time: typeof parsed.t === 'string' ? parsed.t : undefined,
      city: typeof parsed.c === 'string' ? parsed.c : undefined,
      isCustomCoords: parsed.cm === 1,
      ephemeris: parsed.e === 'l' ? 'lahiri' : 'suriyayat',
      ownerName: typeof parsed.n === 'string' ? parsed.n : undefined,
    };
  } catch {
    return null;
  }
}

/**
 * Hydrates localStorage from `?bp=...` in window.location.search if present,
 * enabling zero-login cross-device blueprint continuity.
 */
export function hydrateBlueprintFromUrl(): SyncedBlueprintPayload | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const bp = params.get('bp');
  if (!bp) return null;
  const decoded = decodeBlueprintSyncToken(bp);
  if (!decoded) return null;

  try {
    localStorage.setItem(
      'birthread_guest_input',
      JSON.stringify({
        utcIso: decoded.utcIso,
        ianaTimezone: decoded.ianaTimezone,
        latitude: decoded.latitude,
        longitude: decoded.longitude,
        birthTimeKnown: decoded.birthTimeKnown,
        date: decoded.date,
        time: decoded.time,
        city: decoded.city,
        isCustomCoords: decoded.isCustomCoords === true,
        ephemeris: decoded.ephemeris ?? 'suriyayat',
      })
    );
    if (decoded.ephemeris) {
      localStorage.setItem('birthread_ephemeris', decoded.ephemeris);
    }
    if (decoded.ownerName) {
      localStorage.setItem('birthread_owner_name', decoded.ownerName);
    }
  } catch {}

  return decoded;
}

/**
 * Builds a complete cross-device sync URL for the currently saved profile (including access token if entitled).
 */
export function buildCrossDeviceSyncUrl(path: string = '/app', includeAccessToken = false): string {
  if (typeof window === 'undefined') return path;
  const origin = window.location.origin;
  const url = new URL(path, origin);
  try {
    const raw = localStorage.getItem('birthread_guest_input');
    if (raw) {
      const p = JSON.parse(raw);
      if (p.utcIso && typeof p.latitude === 'number') {
        const token = encodeBlueprintSyncToken({
          utcIso: p.utcIso,
          ianaTimezone: p.ianaTimezone || 'UTC',
          latitude: p.latitude,
          longitude: p.longitude,
          birthTimeKnown: p.birthTimeKnown !== false,
          date: p.date,
          time: p.time,
          city: p.city,
          isCustomCoords: p.isCustomCoords === true,
          ephemeris: (localStorage.getItem('birthread_ephemeris') as EphemerisSystem) || 'suriyayat',
          ownerName: localStorage.getItem('birthread_owner_name') || undefined,
        });
        url.searchParams.set('bp', token);
      }
    }
    if (includeAccessToken) {
      const access = localStorage.getItem('birthread_access_token');
      if (access) url.searchParams.set('access', access);
    }
  } catch {}
  return url.toString();
}
