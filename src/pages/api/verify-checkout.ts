import type { APIRoute } from 'astro';
import { signAccessToken, type PurchaseTier } from '../../lib/access-token';
import {
  getVerifiedOrderByRef,
  saveVerifiedOrderToFirestore,
} from '../../lib/firebase-admin';
import { getDodoApiBaseUrl, getPaddleApiBaseUrl } from '../../lib/payments';
import { readSecretEnv, readStripeKey } from '../../lib/stripe-env';

export const prerender = false;

export const GET: APIRoute = async ({ url }) => {
  const provider = url.searchParams.get('provider')?.trim();
  const paymentId = url.searchParams.get('payment_id')?.trim() || '';
  const sessionId = url.searchParams.get('session_id')?.trim() || '';
  const ptxn = (url.searchParams.get('ptxn') || url.searchParams.get('_ptxn') || '').trim();

  // 1. Dodo Payments verification (`payment_id=pay_...` or `provider=dodo`)
  if (provider === 'dodo' || paymentId.startsWith('pay_') || sessionId.startsWith('cks_')) {
    const dodoKey = (await readSecretEnv('DODO_API_KEY'))?.trim();
    let targetPaymentId = paymentId;

    if (dodoKey) {
      const baseUrl = await getDodoApiBaseUrl();
      try {
        if (!targetPaymentId && sessionId.startsWith('cks_')) {
          const csRes = await fetch(`${baseUrl}/checkouts/${encodeURIComponent(sessionId)}`, {
            headers: { Authorization: `Bearer ${dodoKey}` },
          });
          if (csRes.ok) {
            const csData = (await csRes.json()) as { payment_id?: string | null };
            if (csData.payment_id) targetPaymentId = csData.payment_id;
          }
        }

        if (targetPaymentId) {
          const pRes = await fetch(`${baseUrl}/payments/${encodeURIComponent(targetPaymentId)}`, {
            headers: { Authorization: `Bearer ${dodoKey}` },
          });
          if (pRes.ok) {
            const p = (await pRes.json()) as {
              payment_id?: string;
              status?: string;
              currency?: string;
              total_amount?: number;
              customer?: { email?: string | null; name?: string | null } | null;
              metadata?: {
                tier?: string;
                owner_name?: string;
                firebase_uid?: string;
                email?: string;
              } | null;
            };
            const paid = p.status === 'succeeded';
            if (paid) {
              const tier: PurchaseTier =
                p.metadata?.tier === 'annual_pass' ? 'annual_pass' : 'monograph';
              const ownerName = p.metadata?.owner_name?.trim() || p.customer?.name?.trim() || '';
              const email = (p.metadata?.email || p.customer?.email || '').trim().toLowerCase();
              const now = Date.now();
              const accessToken = await signAccessToken({
                tier,
                ownerName,
                iat: now,
                exp: tier === 'annual_pass' ? now + 366 * 86400_000 : null,
              });
              try {
                await saveVerifiedOrderToFirestore({
                  sessionId: p.payment_id || targetPaymentId,
                  email,
                  tier,
                  ownerName,
                  accessToken,
                  amountTotal: Number(p.total_amount || (tier === 'annual_pass' ? 4900 : 3900)),
                  currency: (p.currency || 'usd').toLowerCase(),
                  provider: 'dodo',
                  claimedByUid: p.metadata?.firebase_uid?.trim() || undefined,
                  createdAt: new Date(now).toISOString(),
                });
              } catch {
                // Never block user unlock if Firestore persistence fails transiently
              }
              return new Response(
                JSON.stringify({ verified: true, tier, ownerName, accessToken }),
                { status: 200, headers: { 'Content-Type': 'application/json' } }
              );
            }
          }
        }
      } catch {
        // Fall through to Firestore lookup below
      }
    }

    const fallbackRef = targetPaymentId || sessionId;
    if (fallbackRef) {
      const order = await getVerifiedOrderByRef(fallbackRef);
      if (order) {
        return new Response(JSON.stringify(order), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    }

    return new Response(
      JSON.stringify({
        verified: false,
        pendingWebhook: true,
        error: 'Order confirmation is syncing—check email or retry in a few seconds.',
      }),
      { status: 404, headers: { 'Content-Type': 'application/json' } }
    );
  }

  // 2. Paddle Billing verification
  if (provider === 'paddle' || (ptxn && ptxn.startsWith('txn_'))) {
    if (!ptxn || !ptxn.startsWith('txn_')) {
      return new Response(JSON.stringify({ verified: false, error: 'Invalid Paddle transaction ID' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const paddleKey = (await readSecretEnv('PADDLE_API_KEY'))?.trim();
    if (paddleKey) {
      try {
        const baseUrl = await getPaddleApiBaseUrl(paddleKey);
        const res = await fetch(
          `${baseUrl}/transactions/${encodeURIComponent(ptxn)}?include=customer`,
          { headers: { Authorization: `Bearer ${paddleKey}` } }
        );
        if (res.ok) {
          const payload = (await res.json()) as {
            data?: {
              id?: string;
              status?: string;
              currency_code?: string;
              customer?: { email?: string | null; name?: string | null } | null;
              details?: { totals?: { grand_total?: string | number | null; total?: string | number | null } | null } | null;
              custom_data?: {
                tier?: string;
                owner_name?: string;
                firebase_uid?: string;
                email?: string;
              } | null;
            };
          };
          const txn = payload.data;
          const paid = txn?.status === 'completed' || txn?.status === 'paid';
          const tier: PurchaseTier = txn?.custom_data?.tier === 'annual_pass' ? 'annual_pass' : 'monograph';
          const ownerName = txn?.custom_data?.owner_name?.trim() || txn?.customer?.name?.trim() || '';
          const email = (txn?.custom_data?.email || txn?.customer?.email || '').trim().toLowerCase();
          const rawTotal = txn?.details?.totals?.grand_total ?? txn?.details?.totals?.total;
          const amountTotal = Number(rawTotal || (tier === 'annual_pass' ? 4900 : 3900));

          if (paid) {
            const now = Date.now();
            const accessToken = await signAccessToken({
              tier,
              ownerName,
              iat: now,
              exp: tier === 'annual_pass' ? now + 366 * 86400_000 : null,
            });
            try {
              await saveVerifiedOrderToFirestore({
                sessionId: txn?.id || ptxn,
                email,
                tier,
                ownerName,
                accessToken,
                amountTotal: Number.isFinite(amountTotal)
                  ? amountTotal
                  : tier === 'annual_pass'
                  ? 4900
                  : 3900,
                currency: (txn?.currency_code || 'usd').toLowerCase(),
                provider: 'paddle',
                claimedByUid: txn?.custom_data?.firebase_uid?.trim() || undefined,
                createdAt: new Date(now).toISOString(),
              });
            } catch {
              // Never block user unlock if Firestore persistence fails transiently
            }
            return new Response(
              JSON.stringify({ verified: true, tier, ownerName, accessToken }),
              { status: 200, headers: { 'Content-Type': 'application/json' } }
            );
          }
        }
      } catch {
        // Fall through to Firestore lookup below
      }
    }

    const order = await getVerifiedOrderByRef(ptxn);
    if (!order) {
      return new Response(
        JSON.stringify({
          verified: false,
          pendingWebhook: true,
          error: 'Order confirmation is syncing—check email or retry in a few seconds.',
        }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      );
    }
    return new Response(JSON.stringify(order), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  // 3. Stripe verification
  if (!sessionId || !sessionId.startsWith('cs_')) {
    return new Response(JSON.stringify({ verified: false, error: 'Invalid session ID' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const stripeKey = await readStripeKey();
  if (!stripeKey) {
    return new Response(
      JSON.stringify({ verified: false, error: 'Stripe verification key not configured' }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const res = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`, {
    headers: { Authorization: `Bearer ${stripeKey}` },
  });

  if (!res.ok) {
    return new Response(JSON.stringify({ verified: false, error: 'Session lookup failed' }), {
      status: 502,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const session = (await res.json()) as {
    id?: string;
    payment_status?: string;
    customer_email?: string | null;
    customer_details?: { email?: string | null; name?: string | null } | null;
    amount_total?: number | null;
    currency?: string | null;
    metadata?: { tier?: string; owner_name?: string; firebase_uid?: string };
  };

  const paid = session.payment_status === 'paid';
  const tier: PurchaseTier = session.metadata?.tier === 'annual_pass' ? 'annual_pass' : 'monograph';
  const ownerName = session.metadata?.owner_name || session.customer_details?.name || '';
  const email = (session.customer_details?.email || session.customer_email || '').trim().toLowerCase();

  const now = Date.now();
  const accessToken = paid
    ? await signAccessToken({
        tier,
        ownerName,
        iat: now,
        exp: tier === 'annual_pass' ? now + 366 * 86400_000 : null,
      })
    : undefined;

  if (paid && accessToken) {
    try {
      await saveVerifiedOrderToFirestore({
        sessionId: session.id || sessionId,
        email,
        tier,
        ownerName,
        accessToken,
        amountTotal: Number(session.amount_total || (tier === 'annual_pass' ? 4900 : 3900)),
        currency: (session.currency || 'usd').toLowerCase(),
        provider: 'stripe',
        claimedByUid: session.metadata?.firebase_uid?.trim() || undefined,
        createdAt: new Date(now).toISOString(),
      });
    } catch {
      // Never block user unlock if optional Firestore persistence fails transiently
    }
  }

  return new Response(
    JSON.stringify({ verified: paid, tier, ownerName, accessToken }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
};
