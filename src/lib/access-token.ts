import { readSecretEnv } from './stripe-env';

export type PurchaseTier = 'monograph' | 'annual_pass';

export interface AccessTokenPayload {
  tier: PurchaseTier;
  ownerName?: string;
  iat: number;
  exp: number | null; // null = permanent (monograph)
}

function toBase64Url(bytes: Uint8Array): string {
  let str = '';
  for (let i = 0; i < bytes.length; i++) {
    str += String.fromCharCode(bytes[i]);
  }
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64url: string): Uint8Array {
  const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
  const raw = atob(b64 + pad);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) {
    out[i] = raw.charCodeAt(i);
  }
  return out;
}

async function getHmacKey(secret: string): Promise<CryptoKey> {
  const enc = new TextEncoder().encode(secret);
  return crypto.subtle.importKey('raw', enc, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

async function resolveSigningSecret(): Promise<string> {
  return (
    (await readSecretEnv('ACCESS_TOKEN_SECRET')) ||
    (await readSecretEnv('STRIPE_SECRET_KEY')) ||
    'birthread-local-dev-signing-key'
  );
}

export async function signAccessToken(payload: AccessTokenPayload): Promise<string> {
  const secret = await resolveSigningSecret();
  const key = await getHmacKey(secret);
  const bodyBytes = new TextEncoder().encode(JSON.stringify(payload));
  const bodyPart = toBase64Url(bodyBytes);
  const sigBuf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(bodyPart));
  const sigPart = toBase64Url(new Uint8Array(sigBuf));
  return `${bodyPart}.${sigPart}`;
}

export async function verifyAccessToken(token: string): Promise<AccessTokenPayload | null> {
  const parts = token.trim().split('.');
  if (parts.length !== 2) return null;
  const [bodyPart, sigPart] = parts;
  if (!bodyPart || !sigPart) return null;

  try {
    const secret = await resolveSigningSecret();
    const key = await getHmacKey(secret);
    const sigBytes = fromBase64Url(sigPart);
    const ok = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes.buffer as ArrayBuffer,
      new TextEncoder().encode(bodyPart)
    );
    if (!ok) return null;

    const jsonStr = new TextDecoder().decode(fromBase64Url(bodyPart));
    const parsed = JSON.parse(jsonStr) as AccessTokenPayload;
    if (parsed.tier !== 'monograph' && parsed.tier !== 'annual_pass') return null;
    if (parsed.exp !== null && Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}
