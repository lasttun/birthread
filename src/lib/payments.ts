import { readSecretEnv } from './stripe-env';

export type BillingProvider = 'dodo' | 'paddle' | 'stripe';

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const raw = atob(b64);
  const buf = new ArrayBuffer(raw.length);
  const out = new Uint8Array(buf);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

export async function getActiveBillingProvider(): Promise<BillingProvider> {
  const configured = (await readSecretEnv('BILLING_PROVIDER'))?.toLowerCase().trim();
  if (configured === 'paddle') return 'paddle';
  if (configured === 'stripe') return 'stripe';
  return 'dodo';
}

export async function getDodoApiBaseUrl(): Promise<string> {
  const envMode = (await readSecretEnv('DODO_ENV'))?.toLowerCase().trim();
  const isTest = envMode === 'test' || envMode === 'sandbox';
  return isTest ? 'https://test.dodopayments.com' : 'https://live.dodopayments.com';
}

export async function getPaddleApiBaseUrl(apiKey?: string): Promise<string> {
  const envMode = (await readSecretEnv('PADDLE_ENV'))?.toLowerCase().trim();
  const isSandbox = envMode === 'sandbox' || Boolean(apiKey?.startsWith('pdl_sdbx_'));
  return isSandbox ? 'https://sandbox-api.paddle.com' : 'https://api.paddle.com';
}

/**
 * Verifies Dodo Payments' Standard Webhooks signature (`webhook-id`, `webhook-timestamp`,
 * `webhook-signature` with `v1,<base64>` entries) using a `whsec_`-prefixed base64 secret
 * on Web Crypto with replay protection and constant-time comparison.
 */
export async function verifyDodoWebhookSignature(
  rawBody: string,
  headers: {
    id: string | null;
    timestamp: string | null;
    signature: string | null;
  },
  webhookSecret: string,
  toleranceSeconds = 300
): Promise<boolean> {
  const webhookId = headers.id?.trim() || '';
  const timestamp = headers.timestamp?.trim() || '';
  const sigHeader = headers.signature?.trim() || '';
  if (!webhookId || !timestamp || !sigHeader || !webhookSecret) return false;

  const tsNum = Number(timestamp);
  if (!Number.isFinite(tsNum)) return false;
  if (Math.abs(Math.floor(Date.now() / 1000) - tsNum) > toleranceSeconds) {
    return false;
  }

  const secretRaw = webhookSecret.trim().startsWith('whsec_')
    ? webhookSecret.trim().slice(6)
    : webhookSecret.trim();

  let secretBytes: Uint8Array<ArrayBuffer>;
  try {
    secretBytes = base64ToBytes(secretRaw);
  } catch {
    return false;
  }

  const candidates: string[] = [];
  for (const part of sigHeader.split(' ')) {
    const trimmed = part.trim();
    if (trimmed.startsWith('v1,')) {
      candidates.push(trimmed.slice(3));
    }
  }
  if (candidates.length === 0) return false;

  const signedContent = `${webhookId}.${timestamp}.${rawBody}`;
  const key = await crypto.subtle.importKey(
    'raw',
    secretBytes,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(signedContent));
  const expectedB64 = bytesToBase64(new Uint8Array(sigBuf));

  return candidates.some((candidate) => constantTimeEqual(candidate, expectedB64));
}

/**
 * Verifies Paddle Billing's `Paddle-Signature` header (`ts=<unix>;h1=<hmac_hex>`)
 * natively on Web Crypto with a 5-minute replay window and constant-time comparison.
 * Supports multiple `h1=` signatures during secret rotation.
 */
export async function verifyPaddleWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  webhookSecret: string,
  toleranceSeconds = 300
): Promise<boolean> {
  if (!signatureHeader || !webhookSecret) return false;

  let timestamp = '';
  const h1Signatures: string[] = [];
  for (const part of signatureHeader.split(';')) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    const k = part.slice(0, eq).trim();
    const v = part.slice(eq + 1).trim();
    if (k === 'ts') timestamp = v;
    if (k === 'h1' && /^[0-9a-f]{64}$/i.test(v)) h1Signatures.push(v.toLowerCase());
  }

  const tsNum = Number(timestamp);
  if (!Number.isFinite(tsNum) || h1Signatures.length === 0) return false;
  if (Math.abs(Math.floor(Date.now() / 1000) - tsNum) > toleranceSeconds) {
    return false;
  }

  const signedPayload = `${timestamp}:${rawBody}`;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(webhookSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(signedPayload));
  const expectedHex = bytesToHex(new Uint8Array(sigBuf)).toLowerCase();

  return h1Signatures.some((candidate) => constantTimeEqual(candidate, expectedHex));
}

/**
 * Verifies Stripe's `Stripe-Signature` header (`t=<ts>,v1=<hmac_hex>`) natively on Web Crypto
 * with a 5-minute replay window and constant-time digest comparison.
 */
export async function verifyStripeWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  webhookSecret: string,
  toleranceSeconds = 300
): Promise<boolean> {
  if (!signatureHeader || !webhookSecret) return false;

  let timestamp = '';
  const v1Signatures: string[] = [];
  for (const part of signatureHeader.split(',')) {
    const [k, v] = part.split('=');
    if (!k || !v) continue;
    if (k.trim() === 't') timestamp = v.trim();
    if (k.trim() === 'v1') v1Signatures.push(v.trim().toLowerCase());
  }

  const tsNum = Number(timestamp);
  if (!Number.isFinite(tsNum) || v1Signatures.length === 0) return false;
  if (Math.abs(Math.floor(Date.now() / 1000) - tsNum) > toleranceSeconds) {
    return false;
  }

  const signedPayload = `${timestamp}.${rawBody}`;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(webhookSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(signedPayload));
  const expectedHex = bytesToHex(new Uint8Array(sigBuf)).toLowerCase();

  return v1Signatures.some((candidate) => constantTimeEqual(candidate, expectedHex));
}
