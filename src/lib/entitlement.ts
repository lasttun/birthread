import type { PurchaseTier } from './access-token';

export function isDemoModeAllowed(): boolean {
  return Boolean(import.meta.env.DEV || import.meta.env.PUBLIC_ENABLE_DEMO_UNLOCK === 'true');
}

export function getUnlockedTier(): PurchaseTier | null {
  const stored = localStorage.getItem('birthread_unlocked_tier');
  if (stored === 'annual_pass' || stored === 'monograph') return stored;
  if (localStorage.getItem('birthread_demo_unlocked') === 'true') {
    return 'annual_pass';
  }
  return null;
}

export function isMonographEntitled(): boolean {
  const tier = getUnlockedTier();
  return tier === 'monograph' || tier === 'annual_pass';
}

export function isAnnualPassEntitled(): boolean {
  return getUnlockedTier() === 'annual_pass';
}

export function isBirthTimeUnknownSaved(): boolean {
  const saved = localStorage.getItem('birthread_guest_input');
  if (!saved) return false;
  try {
    const parsed = JSON.parse(saved);
    return parsed.birthTimeKnown === false;
  } catch {
    return false;
  }
}

/**
 * Checks URL query for either ?checkout=success&session_id=... or ?access=<token>,
 * verifies server-side, persists entitlement in localStorage, and returns unlocked tier if updated.
 */
export async function syncEntitlementFromUrl(): Promise<PurchaseTier | null> {
  const params = new URLSearchParams(window.location.search);
  if (isDemoModeAllowed() && params.get('demo') === 'reset') {
    localStorage.removeItem('birthread_demo_unlocked');
    localStorage.removeItem('birthread_unlocked_tier');
    localStorage.removeItem('birthread_access_token');
    return null;
  }
  const access = params.get('access');
  const checkout = params.get('checkout');
  const sessionId = params.get('session_id');

  const provider = params.get('provider');
  const paymentId = params.get('payment_id');
  const ptxn = params.get('ptxn') || params.get('_ptxn');

  try {
    if (access) {
      const res = await fetch(`/api/verify-token?token=${encodeURIComponent(access)}`);
      const data = (await res.json()) as { valid?: boolean; tier?: PurchaseTier; ownerName?: string };
      if (res.ok && data.valid && data.tier) {
        localStorage.setItem('birthread_unlocked_tier', data.tier);
        localStorage.setItem('birthread_access_token', access);
        if (data.ownerName && !localStorage.getItem('birthread_owner_name')) {
          localStorage.setItem('birthread_owner_name', data.ownerName);
        }
        return data.tier;
      }
    }

    const isDodoReturn =
      (provider === 'dodo' && (paymentId || sessionId)) ||
      Boolean(paymentId && paymentId.startsWith('pay_')) ||
      Boolean(sessionId && sessionId.startsWith('cks_'));
    const isPaddleReturn =
      (checkout === 'success' && provider === 'paddle' && Boolean(ptxn)) ||
      Boolean(ptxn && ptxn.startsWith('txn_'));
    const isStripeReturn = checkout === 'success' && Boolean(sessionId && sessionId.startsWith('cs_'));

    if (isDodoReturn || isPaddleReturn || isStripeReturn) {
      const verifyUrl = isDodoReturn
        ? paymentId
          ? `/api/verify-checkout?provider=dodo&payment_id=${encodeURIComponent(paymentId)}`
          : `/api/verify-checkout?provider=dodo&session_id=${encodeURIComponent(sessionId || '')}`
        : isPaddleReturn
        ? `/api/verify-checkout?provider=paddle&ptxn=${encodeURIComponent(ptxn || '')}`
        : `/api/verify-checkout?session_id=${encodeURIComponent(sessionId || '')}`;
      const res = await fetch(verifyUrl);
      const data = (await res.json()) as {
        verified?: boolean;
        tier?: PurchaseTier;
        ownerName?: string;
        accessToken?: string;
      };
      if (res.ok && data.verified && data.tier) {
        localStorage.setItem('birthread_unlocked_tier', data.tier);
        if (data.accessToken) localStorage.setItem('birthread_access_token', data.accessToken);
        if (data.ownerName && !localStorage.getItem('birthread_owner_name')) {
          localStorage.setItem('birthread_owner_name', data.ownerName);
        }
        return data.tier;
      }
    }
  } catch {
    // Graceful no-op on transient network issue
  }
  return null;
}
