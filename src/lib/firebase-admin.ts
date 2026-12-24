import { readSecretEnv } from './stripe-env';
import type { PurchaseTier } from './access-token';

export interface FirebaseAdminConfig {
  projectId: string;
  clientEmail: string;
  privateKeyPem: string;
}

export interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  emailVerified: boolean;
}

export interface VerifiedOrderRecord {
  sessionId: string;
  email: string;
  tier: PurchaseTier;
  ownerName: string;
  accessToken: string;
  amountTotal: number;
  currency: string;
  provider: 'dodo' | 'paddle' | 'stripe';
  claimedByUid?: string;
  createdAt: string;
}

function toBase64Url(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(input: string): Uint8Array {
  const b64 = input.replace(/-/g, '+').replace(/_/g, '/');
  const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
  const raw = atob(b64 + pad);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const normalized = pem.replace(/\\n/g, '\n');
  const body = normalized
    .replace(/-----BEGIN PRIVATE KEY-----/g, '')
    .replace(/-----END PRIVATE KEY-----/g, '')
    .replace(/\s+/g, '');
  const raw = atob(body);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes.buffer as ArrayBuffer;
}

export async function readFirebaseAdminConfig(): Promise<FirebaseAdminConfig | null> {
  const projectId =
    (await readSecretEnv('FIREBASE_PROJECT_ID')) ||
    (await readSecretEnv('PUBLIC_FIREBASE_PROJECT_ID'));
  const clientEmail = await readSecretEnv('FIREBASE_CLIENT_EMAIL');
  const privateKeyPem = await readSecretEnv('FIREBASE_PRIVATE_KEY');
  if (!projectId || !clientEmail || !privateKeyPem) return null;
  return {
    projectId: projectId.trim(),
    clientEmail: clientEmail.trim(),
    privateKeyPem: privateKeyPem.trim(),
  };
}

let cachedJwks: { keys: Array<{ kid: string; n: string; e: string; kty: string }>; expiresAt: number } | null = null;

async function fetchFirebasePublicJwks(): Promise<Array<{ kid: string; n: string; e: string; kty: string }>> {
  if (cachedJwks && Date.now() < cachedJwks.expiresAt) {
    return cachedJwks.keys;
  }
  const res = await fetch(
    'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
  );
  if (!res.ok) throw new Error('Unable to fetch Google JWKS');
  const data = (await res.json()) as { keys?: Array<{ kid: string; n: string; e: string; kty: string }> };
  const keys = data.keys || [];
  cachedJwks = { keys, expiresAt: Date.now() + 3600_000 };
  return keys;
}

/**
 * Verifies a Firebase Auth ID Token (RS256 JWT) using Web Crypto API (Cloudflare Workers compatible).
 */
export async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedFirebaseUser | null> {
  const projectId =
    (await readSecretEnv('FIREBASE_PROJECT_ID')) ||
    (await readSecretEnv('PUBLIC_FIREBASE_PROJECT_ID'));
  if (!projectId) return null;

  const parts = idToken.trim().split('.');
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, sigB64] = parts;

  try {
    const header = JSON.parse(new TextDecoder().decode(fromBase64Url(headerB64))) as {
      alg?: string;
      kid?: string;
    };
    const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(payloadB64))) as {
      aud?: string;
      iss?: string;
      sub?: string;
      exp?: number;
      iat?: number;
      email?: string;
      email_verified?: boolean;
    };

    const nowSec = Math.floor(Date.now() / 1000);
    if (header.alg !== 'RS256' || !header.kid) return null;
    if (payload.aud !== projectId.trim()) return null;
    if (payload.iss !== `https://securetoken.google.com/${projectId.trim()}`) return null;
    if (!payload.sub || !payload.exp || payload.exp <= nowSec) return null;

    const jwks = await fetchFirebasePublicJwks();
    const matchedJwk = jwks.find((k) => k.kid === header.kid);
    if (!matchedJwk) return null;

    const key = await crypto.subtle.importKey(
      'jwk',
      { kty: matchedJwk.kty, n: matchedJwk.n, e: matchedJwk.e, alg: 'RS256', ext: true },
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify']
    );

    const sigBytes = fromBase64Url(sigB64);
    const ok = await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      key,
      sigBytes.buffer as ArrayBuffer,
      new TextEncoder().encode(`${headerB64}.${payloadB64}`)
    );
    if (!ok) return null;

    return {
      uid: payload.sub,
      email: (payload.email || '').toLowerCase(),
      emailVerified: Boolean(payload.email_verified),
    };
  } catch {
    return null;
  }
}

let cachedAdminOAuth: { token: string; expiresAt: number } | null = null;

async function getGoogleAdminAccessToken(cfg: FirebaseAdminConfig): Promise<string | null> {
  if (cachedAdminOAuth && Date.now() < cachedAdminOAuth.expiresAt - 60_000) {
    return cachedAdminOAuth.token;
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const header = toBase64Url(new TextEncoder().encode(JSON.stringify({ alg: 'RS256', typ: 'JWT' })));
  const claim = toBase64Url(
    new TextEncoder().encode(
      JSON.stringify({
        iss: cfg.clientEmail,
        scope: 'https://www.googleapis.com/auth/datastore',
        aud: 'https://oauth2.googleapis.com/token',
        iat: nowSec,
        exp: nowSec + 3600,
      })
    )
  );

  const signingInput = `${header}.${claim}`;
  const privateKey = await crypto.subtle.importKey(
    'pkcs8',
    pemToArrayBuffer(cfg.privateKeyPem),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    privateKey,
    new TextEncoder().encode(signingInput)
  );
  const jwt = `${signingInput}.${toBase64Url(new Uint8Array(sigBuf))}`;

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt,
    }).toString(),
  });
  if (!tokenRes.ok) return null;
  const tokenData = (await tokenRes.json()) as { access_token?: string; expires_in?: number };
  if (!tokenData.access_token) return null;

  cachedAdminOAuth = {
    token: tokenData.access_token,
    expiresAt: Date.now() + (tokenData.expires_in ?? 3500) * 1000,
  };
  return tokenData.access_token;
}

type FirestoreVal =
  | { stringValue: string }
  | { integerValue: string }
  | { booleanValue: boolean }
  | { nullValue: null };

function fsString(val: string): FirestoreVal {
  return { stringValue: val };
}

function fsInt(val: number): FirestoreVal {
  return { integerValue: String(Math.round(val)) };
}

function readFsString(fields: Record<string, Record<string, unknown>> | undefined, key: string): string {
  const v = fields?.[key]?.stringValue;
  return typeof v === 'string' ? v : '';
}

function readFsInt(fields: Record<string, Record<string, unknown>> | undefined, key: string): number {
  const v = fields?.[key]?.integerValue;
  return v !== undefined ? Number(v) : 0;
}

/**
 * Persists a verified Stripe order into Firestore `orders/{sessionId}` and grants
 * matching tier directly onto `users/{uid}` if a Firebase UID was attached at checkout.
 */
export async function saveVerifiedOrderToFirestore(order: VerifiedOrderRecord): Promise<boolean> {
  const cfg = await readFirebaseAdminConfig();
  if (!cfg) return false;

  const accessToken = await getGoogleAdminAccessToken(cfg);
  if (!accessToken) return false;

  const baseDocUrl = `https://firestore.googleapis.com/v1/projects/${cfg.projectId}/databases/(default)/documents`;
  const emailLower = order.email.trim().toLowerCase();

  const orderFields: Record<string, FirestoreVal> = {
    sessionId: fsString(order.sessionId),
    email: fsString(emailLower),
    tier: fsString(order.tier),
    ownerName: fsString(order.ownerName),
    accessToken: fsString(order.accessToken),
    amountTotal: fsInt(order.amountTotal),
    currency: fsString(order.currency),
    provider: fsString(order.provider),
    claimedByUid: fsString(order.claimedByUid || ''),
    createdAt: fsString(order.createdAt),
  };

  const orderRes = await fetch(`${baseDocUrl}/orders/${encodeURIComponent(order.sessionId)}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ fields: orderFields }),
  });

  if (order.claimedByUid) {
    const expMs = order.tier === 'annual_pass' ? Date.now() + 366 * 86400_000 : 0;
    const userFields: Record<string, FirestoreVal> = {
      tier: fsString(order.tier),
      tierExp: order.tier === 'annual_pass' ? fsInt(expMs) : { nullValue: null },
      accessToken: fsString(order.accessToken),
      lastOrderId: fsString(order.sessionId),
      updatedAt: fsString(new Date().toISOString()),
    };
    const updateMask = ['tier', 'tierExp', 'accessToken', 'lastOrderId', 'updatedAt']
      .map((f) => `updateMask.fieldPaths=${encodeURIComponent(f)}`)
      .join('&');
    await fetch(`${baseDocUrl}/users/${encodeURIComponent(order.claimedByUid)}?${updateMask}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ fields: userFields }),
    });
  }

  return orderRes.ok;
}

/**
 * Retrieves an already-recorded order by session/checkout ref (`orders/{ref}`).
 * Used by Paddle return redirects (`?provider=paddle&ptxn=txn_...`) as webhook fallback.
 */
export async function getVerifiedOrderByRef(ref: string): Promise<{
  verified: boolean;
  tier: PurchaseTier;
  ownerName: string;
  accessToken: string;
} | null> {
  const cfg = await readFirebaseAdminConfig();
  if (!cfg || !ref.trim()) return null;

  const adminToken = await getGoogleAdminAccessToken(cfg);
  if (!adminToken) return null;

  const baseDocUrl = `https://firestore.googleapis.com/v1/projects/${cfg.projectId}/databases/(default)/documents`;
  const res = await fetch(`${baseDocUrl}/orders/${encodeURIComponent(ref.trim())}`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  if (!res.ok) return null;

  const doc = (await res.json()) as { fields?: Record<string, Record<string, unknown>> };
  const rawTier = readFsString(doc.fields, 'tier');
  const token = readFsString(doc.fields, 'accessToken');
  if (!token || (rawTier !== 'annual_pass' && rawTier !== 'monograph')) return null;

  return {
    verified: true,
    tier: rawTier,
    ownerName: readFsString(doc.fields, 'ownerName'),
    accessToken: token,
  };
}

/**
 * Queries Firestore `orders` matching the verified user's email, attaches `claimedByUid`,
 * upgrades `users/{uid}` entitlement fields, and returns the highest tier + signed token.
 */
export async function claimOrdersForVerifiedUser(
  user: VerifiedFirebaseUser
): Promise<{
  claimedCount: number;
  tier: PurchaseTier | null;
  accessToken: string | null;
  ownerName: string;
}> {
  const cfg = await readFirebaseAdminConfig();
  if (!cfg || !user.email) {
    return { claimedCount: 0, tier: null, accessToken: null, ownerName: '' };
  }

  const adminToken = await getGoogleAdminAccessToken(cfg);
  if (!adminToken) {
    return { claimedCount: 0, tier: null, accessToken: null, ownerName: '' };
  }

  const baseDocUrl = `https://firestore.googleapis.com/v1/projects/${cfg.projectId}/databases/(default)/documents`;
  const queryRes = await fetch(`${baseDocUrl}:runQuery`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${adminToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: 'orders' }],
        where: {
          fieldFilter: {
            field: { fieldPath: 'email' },
            op: 'EQUAL',
            value: { stringValue: user.email.trim().toLowerCase() },
          },
        },
        limit: 20,
      },
    }),
  });

  if (!queryRes.ok) {
    return { claimedCount: 0, tier: null, accessToken: null, ownerName: '' };
  }

  const rows = (await queryRes.json()) as Array<{
    document?: { name: string; fields?: Record<string, Record<string, unknown>> };
  }>;

  let bestTier: PurchaseTier | null = null;
  let bestToken: string | null = null;
  let bestOwner = '';
  let claimedCount = 0;

  for (const row of rows) {
    const doc = row.document;
    if (!doc?.fields) continue;
    const rawTier = readFsString(doc.fields, 'tier');
    const tier: PurchaseTier | null =
      rawTier === 'annual_pass' ? 'annual_pass' : rawTier === 'monograph' ? 'monograph' : null;
    const token = readFsString(doc.fields, 'accessToken');
    const ownerName = readFsString(doc.fields, 'ownerName');
    if (!tier || !token) continue;

    claimedCount += 1;
    if (tier === 'annual_pass' || bestTier === null) {
      bestTier = tier;
      bestToken = token;
      if (ownerName) bestOwner = ownerName;
    }

    const sessionId = doc.name.split('/').pop() || '';
    if (sessionId && readFsString(doc.fields, 'claimedByUid') !== user.uid) {
      await fetch(
        `${baseDocUrl}/orders/${encodeURIComponent(sessionId)}?updateMask.fieldPaths=claimedByUid`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${adminToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ fields: { claimedByUid: fsString(user.uid) } }),
        }
      );
    }
  }

  // Also check existing user doc entitlement in case granted earlier directly
  const userDocRes = await fetch(`${baseDocUrl}/users/${encodeURIComponent(user.uid)}`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  if (userDocRes.ok) {
    const userDoc = (await userDocRes.json()) as { fields?: Record<string, Record<string, unknown>> };
    const existingTierRaw = readFsString(userDoc.fields, 'tier');
    const existingExp = readFsInt(userDoc.fields, 'tierExp');
    const existingToken = readFsString(userDoc.fields, 'accessToken');
    const validAnnual = existingTierRaw === 'annual_pass' && (existingExp === 0 || existingExp > Date.now());
    const validMono = existingTierRaw === 'monograph';
    if ((validAnnual || validMono) && bestTier === null && existingToken) {
      bestTier = validAnnual ? 'annual_pass' : 'monograph';
      bestToken = existingToken;
    }
  }

  if (bestTier && bestToken) {
    const expMs = bestTier === 'annual_pass' ? Date.now() + 366 * 86400_000 : 0;
    const fields: Record<string, FirestoreVal> = {
      email: fsString(user.email),
      tier: fsString(bestTier),
      tierExp: bestTier === 'annual_pass' ? fsInt(expMs) : { nullValue: null },
      accessToken: fsString(bestToken),
      updatedAt: fsString(new Date().toISOString()),
    };
    const updateMask = Object.keys(fields)
      .map((f) => `updateMask.fieldPaths=${encodeURIComponent(f)}`)
      .join('&');
    await fetch(`${baseDocUrl}/users/${encodeURIComponent(user.uid)}?${updateMask}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ fields }),
    });
  }

  return {
    claimedCount,
    tier: bestTier,
    accessToken: bestToken,
    ownerName: bestOwner,
  };
}

/**
 * Persists a secular email lead (blueprint recovery link / major cycle shift alerts)
 * into Firestore `leads/{emailSha256}` using the server Admin OAuth token.
 */
export async function saveLeadToFirestore(input: {
  email: string;
  source?: string;
  dominantDomain?: string;
  cycleYear?: number | null;
  blueprintUrl?: string;
}): Promise<boolean> {
  const cfg = await readFirebaseAdminConfig();
  if (!cfg) return false;

  const cleanEmail = input.email.trim().toLowerCase().slice(0, 160);
  if (!cleanEmail) return false;

  const adminToken = await getGoogleAdminAccessToken(cfg);
  if (!adminToken) return false;

  const hashBuf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(cleanEmail));
  const emailHash = Array.from(new Uint8Array(hashBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  const baseDocUrl = `https://firestore.googleapis.com/v1/projects/${cfg.projectId}/databases/(default)/documents`;
  const fields: Record<string, FirestoreVal> = {
    email: fsString(cleanEmail),
    source: fsString((input.source || 'app_explorer_alert').slice(0, 60)),
    dominantDomain: fsString((input.dominantDomain || '').slice(0, 60)),
    cycleYear: input.cycleYear && Number.isFinite(input.cycleYear) ? fsInt(input.cycleYear) : { nullValue: null },
    blueprintUrl: fsString((input.blueprintUrl || '').slice(0, 500)),
    updatedAt: fsString(new Date().toISOString()),
  };

  const res = await fetch(`${baseDocUrl}/leads/${emailHash}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${adminToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ fields }),
  });

  return res.ok;
}
