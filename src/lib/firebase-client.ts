import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  sendSignInLinkToEmail,
  isSignInWithEmailLink,
  signInWithEmailLink,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  type Firestore,
} from 'firebase/firestore';
import type { PurchaseTier } from './access-token';

export interface SavedRosterProfile {
  id: string;
  name: string;
  date: string;
  time: string;
  birthTimeKnown: boolean;
  city: string;
  latitude: number;
  longitude: number;
  ianaTimezone: string;
  utcIso: string;
  updatedAt: string;
}

export interface PrimaryBlueprintRecord {
  date: string;
  time: string;
  city: string;
  latitude: number;
  longitude: number;
  ianaTimezone: string;
  utcIso: string;
  birthTimeKnown: boolean;
  ephemeris?: string;
  isCustomCoords?: boolean;
}

export interface CloudWorkspaceSnapshot {
  email: string;
  ownerName: string;
  activeEphemeris: 'suriyayat' | 'lahiri';
  primaryInput: PrimaryBlueprintRecord | null;
  profiles: SavedRosterProfile[];
  tier: PurchaseTier | null;
  accessToken: string | null;
  updatedAt: string | null;
}

function readPublicFirebaseConfig() {
  const env = import.meta.env as Record<string, string | undefined>;
  const apiKey = env.PUBLIC_FIREBASE_API_KEY?.trim() || '';
  const authDomain = env.PUBLIC_FIREBASE_AUTH_DOMAIN?.trim() || '';
  const projectId = env.PUBLIC_FIREBASE_PROJECT_ID?.trim() || '';
  const appId = env.PUBLIC_FIREBASE_APP_ID?.trim() || '';
  return { apiKey, authDomain, projectId, appId };
}

export function isFirebaseConfigured(): boolean {
  const c = readPublicFirebaseConfig();
  return Boolean(c.apiKey && c.authDomain && c.projectId && c.appId);
}

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;
let cachedDb: Firestore | null = null;

function ensureFirebase(): { app: FirebaseApp; auth: Auth; db: Firestore } | null {
  if (!isFirebaseConfigured()) return null;
  if (!cachedApp) {
    const cfg = readPublicFirebaseConfig();
    cachedApp = getApps().length > 0 ? getApps()[0] : initializeApp(cfg);
    cachedAuth = getAuth(cachedApp);
    cachedDb = getFirestore(cachedApp);
  }
  return { app: cachedApp!, auth: cachedAuth!, db: cachedDb! };
}

export function getFirebaseClient() {
  return ensureFirebase();
}

export function subscribeAuthState(cb: (user: User | null) => void): () => void {
  const fb = ensureFirebase();
  if (!fb) {
    cb(null);
    return () => {};
  }
  return onAuthStateChanged(fb.auth, cb);
}

export async function getCurrentUserIdToken(): Promise<string | null> {
  const fb = ensureFirebase();
  const user = fb?.auth.currentUser;
  if (!user) return null;
  return user.getIdToken();
}

export async function signInWithGoogle(): Promise<User> {
  const fb = ensureFirebase();
  if (!fb) throw new Error('Firebase client keys are not configured.');
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(fb.auth, provider);
  return cred.user;
}

export async function signInWithEmail(email: string, password: string): Promise<User> {
  const fb = ensureFirebase();
  if (!fb) throw new Error('Firebase client keys are not configured.');
  const cred = await signInWithEmailAndPassword(fb.auth, email.trim(), password);
  return cred.user;
}

export async function signUpWithEmail(email: string, password: string): Promise<User> {
  const fb = ensureFirebase();
  if (!fb) throw new Error('Firebase client keys are not configured.');
  const cred = await createUserWithEmailAndPassword(fb.auth, email.trim(), password);
  return cred.user;
}

export async function sendPasswordReset(email: string): Promise<void> {
  const fb = ensureFirebase();
  if (!fb) throw new Error('Firebase client keys are not configured.');
  await sendPasswordResetEmail(fb.auth, email.trim());
}

const MAGIC_EMAIL_KEY = 'birthread_magic_signin_email';

export async function sendMagicSignInLink(email: string, redirectPath = '/account'): Promise<void> {
  const fb = ensureFirebase();
  if (!fb) throw new Error('Firebase client keys are not configured.');
  const cleanEmail = email.trim();
  const actionCodeSettings = {
    url: `${window.location.origin}${redirectPath}`,
    handleCodeInApp: true,
  };
  await sendSignInLinkToEmail(fb.auth, cleanEmail, actionCodeSettings);
  localStorage.setItem(MAGIC_EMAIL_KEY, cleanEmail);
}

export async function completeMagicSignInIfPresent(): Promise<User | null> {
  const fb = ensureFirebase();
  if (!fb) return null;
  if (!isSignInWithEmailLink(fb.auth, window.location.href)) return null;

  let email = localStorage.getItem(MAGIC_EMAIL_KEY) || '';
  if (!email) {
    email = window.prompt('Please confirm your email address to complete sign-in:') || '';
  }
  if (!email.trim()) return null;

  const result = await signInWithEmailLink(fb.auth, email.trim(), window.location.href);
  localStorage.removeItem(MAGIC_EMAIL_KEY);
  const cleanUrl = `${window.location.origin}${window.location.pathname}`;
  window.history.replaceState({}, '', cleanUrl);
  return result.user;
}

export async function signOutMember(): Promise<void> {
  const fb = ensureFirebase();
  if (!fb) return;
  await signOut(fb.auth);
}

function readLocalPrimaryInput(): PrimaryBlueprintRecord | null {
  try {
    const raw = localStorage.getItem('birthread_guest_input');
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (!p.utcIso || typeof p.latitude !== 'number' || typeof p.longitude !== 'number') return null;
    return {
      date: String(p.date || ''),
      time: String(p.time || '12:00'),
      city: String(p.city || ''),
      latitude: Number(p.latitude),
      longitude: Number(p.longitude),
      ianaTimezone: String(p.ianaTimezone || 'UTC'),
      utcIso: String(p.utcIso),
      birthTimeKnown: p.birthTimeKnown !== false,
      ephemeris: p.ephemeris === 'lahiri' ? 'lahiri' : 'suriyayat',
      isCustomCoords: Boolean(p.isCustomCoords),
    };
  } catch {
    return null;
  }
}

function readLocalRoster(): SavedRosterProfile[] {
  try {
    const raw = localStorage.getItem('birthread_saved_profiles');
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x) => x && typeof x.id === 'string' && typeof x.name === 'string')
      .slice(0, 50);
  } catch {
    return [];
  }
}

/**
 * Pushes the active local blueprint + saved roster profiles to Firestore (`users/{uid}`).
 * Respects strict Security Rules by never modifying server-controlled billing fields.
 */
export async function pushLocalWorkspaceToCloud(): Promise<{ pushedProfiles: number }> {
  const fb = ensureFirebase();
  const user = fb?.auth.currentUser;
  if (!fb || !user) throw new Error('Please sign in first.');

  const nowIso = new Date().toISOString();
  const ownerName = (localStorage.getItem('birthread_owner_name') || '').trim().slice(0, 80);
  const activeEphemeris = localStorage.getItem('birthread_ephemeris') === 'lahiri' ? 'lahiri' : 'suriyayat';
  const primaryInput = readLocalPrimaryInput();

  const userPayload: Record<string, unknown> = {
    email: (user.email || '').slice(0, 160),
    displayName: (user.displayName || '').slice(0, 80),
    ownerName,
    activeEphemeris,
    updatedAt: nowIso,
  };
  if (primaryInput) {
    userPayload.primaryInput = primaryInput;
  }

  await setDoc(doc(fb.db, 'users', user.uid), userPayload, { merge: true });

  const localProfiles = readLocalRoster();
  for (const prof of localProfiles) {
    const safeId = prof.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
    await setDoc(doc(fb.db, 'users', user.uid, 'profiles', safeId), {
      id: safeId,
      name: String(prof.name).slice(0, 80),
      date: String(prof.date || '').slice(0, 20),
      time: String(prof.time || '12:00').slice(0, 10),
      birthTimeKnown: prof.birthTimeKnown !== false,
      city: String(prof.city || '').slice(0, 120),
      latitude: Number(prof.latitude) || 0,
      longitude: Number(prof.longitude) || 0,
      ianaTimezone: String(prof.ianaTimezone || 'UTC').slice(0, 60),
      utcIso: String(prof.utcIso || '').slice(0, 40),
      updatedAt: String(prof.updatedAt || nowIso).slice(0, 40),
    });
  }

  return { pushedProfiles: localProfiles.length };
}

/**
 * Pulls the member's cloud blueprint, roster profiles, and verified server entitlement
 * into localStorage for seamless cross-device access.
 */
export async function pullCloudWorkspaceToLocal(): Promise<CloudWorkspaceSnapshot> {
  const fb = ensureFirebase();
  const user = fb?.auth.currentUser;
  if (!fb || !user) throw new Error('Please sign in first.');

  const userSnap = await getDoc(doc(fb.db, 'users', user.uid));
  const data = userSnap.exists() ? userSnap.data() : {};

  const ownerName = typeof data.ownerName === 'string' ? data.ownerName : '';
  const activeEphemeris = data.activeEphemeris === 'lahiri' ? 'lahiri' : 'suriyayat';
  const primaryInput = (data.primaryInput as PrimaryBlueprintRecord | undefined) || null;
  const rawTier = data.tier;
  const tier: PurchaseTier | null =
    rawTier === 'annual_pass' ? 'annual_pass' : rawTier === 'monograph' ? 'monograph' : null;
  const accessToken = typeof data.accessToken === 'string' ? data.accessToken : null;

  if (ownerName) localStorage.setItem('birthread_owner_name', ownerName);
  localStorage.setItem('birthread_ephemeris', activeEphemeris);
  if (primaryInput?.utcIso) {
    localStorage.setItem('birthread_guest_input', JSON.stringify(primaryInput));
  }
  if (tier) {
    localStorage.setItem('birthread_unlocked_tier', tier);
  }
  if (accessToken) {
    localStorage.setItem('birthread_access_token', accessToken);
  }

  const profSnap = await getDocs(collection(fb.db, 'users', user.uid, 'profiles'));
  const cloudProfiles: SavedRosterProfile[] = [];
  profSnap.forEach((docSnap) => {
    const p = docSnap.data() as SavedRosterProfile;
    if (p && p.name && p.utcIso) cloudProfiles.push(p);
  });

  if (cloudProfiles.length > 0) {
    const localExisting = readLocalRoster();
    const mergedMap = new Map<string, SavedRosterProfile>();
    for (const lp of localExisting) mergedMap.set(lp.id, lp);
    for (const cp of cloudProfiles) mergedMap.set(cp.id, cp);
    localStorage.setItem('birthread_saved_profiles', JSON.stringify([...mergedMap.values()]));
  }

  return {
    email: user.email || '',
    ownerName,
    activeEphemeris,
    primaryInput,
    profiles: cloudProfiles,
    tier,
    accessToken,
    updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : null,
  };
}

export async function deleteCloudProfile(profileId: string): Promise<void> {
  const fb = ensureFirebase();
  const user = fb?.auth.currentUser;
  if (!fb || !user) return;
  const safeId = profileId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
  await deleteDoc(doc(fb.db, 'users', user.uid, 'profiles', safeId));
}

/**
 * Calls server `/api/claim-orders` using the member's verified Firebase ID token
 * to attach any previous Guest/Stripe orders matching their email and unlock locally.
 */
export async function claimMemberOrders(): Promise<{
  ok: boolean;
  claimedCount: number;
  tier: PurchaseTier | null;
  message: string;
}> {
  const idToken = await getCurrentUserIdToken();
  if (!idToken) {
    return { ok: false, claimedCount: 0, tier: null, message: 'Sign in required.' };
  }

  const res = await fetch('/api/claim-orders', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${idToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      localAccessToken: localStorage.getItem('birthread_access_token') || undefined,
    }),
  });

  const data = (await res.json()) as {
    ok?: boolean;
    claimedCount?: number;
    tier?: PurchaseTier | null;
    accessToken?: string | null;
    ownerName?: string;
    message?: string;
  };

  if (res.ok && data.tier) {
    localStorage.setItem('birthread_unlocked_tier', data.tier);
    if (data.accessToken) localStorage.setItem('birthread_access_token', data.accessToken);
    if (data.ownerName && !localStorage.getItem('birthread_owner_name')) {
      localStorage.setItem('birthread_owner_name', data.ownerName);
    }
  }

  return {
    ok: res.ok && Boolean(data.ok),
    claimedCount: data.claimedCount || 0,
    tier: data.tier || null,
    message: data.message || (res.ok ? 'Sync complete.' : 'Unable to claim orders.'),
  };
}
