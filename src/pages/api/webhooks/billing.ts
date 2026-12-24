import type { APIRoute } from 'astro';
import { signAccessToken, type PurchaseTier } from '../../../lib/access-token';
import { saveVerifiedOrderToFirestore } from '../../../lib/firebase-admin';
import {
  verifyDodoWebhookSignature,
  verifyPaddleWebhookSignature,
  verifyStripeWebhookSignature,
} from '../../../lib/payments';
import { readSecretEnv } from '../../../lib/stripe-env';

export const prerender = false;

interface DodoWebhookPayload {
  type?: string;
  business_id?: string;
  data?: {
    payment_id?: string;
    subscription_id?: string;
    status?: string;
    currency?: string;
    total_amount?: number;
    settlement_amount?: number;
    customer?: { email?: string | null; name?: string | null } | null;
    metadata?: {
      tier?: string;
      owner_name?: string;
      firebase_uid?: string;
      email?: string;
      checkout_ref?: string;
    } | null;
  };
}

interface PaddleWebhookPayload {
  event_id?: string;
  event_type?: string;
  data?: {
    id?: string;
    status?: string;
    currency_code?: string;
    customer?: { email?: string | null; name?: string | null } | null;
    details?: {
      totals?: { total?: string | number | null; grand_total?: string | number | null } | null;
    } | null;
    custom_data?: {
      tier?: string;
      owner_name?: string;
      firebase_uid?: string;
      email?: string;
      checkout_ref?: string;
    } | null;
  };
}

interface StripeWebhookEvent {
  id?: string;
  type?: string;
  data?: {
    object?: {
      id?: string;
      payment_status?: string;
      customer_email?: string | null;
      customer_details?: { email?: string | null; name?: string | null } | null;
      amount_total?: number | null;
      currency?: string | null;
      metadata?: {
        tier?: string;
        owner_name?: string;
        firebase_uid?: string;
      };
    };
  };
}

async function handleDodoWebhook(
  rawBody: string,
  headers: { id: string | null; timestamp: string | null; signature: string | null }
): Promise<Response> {
  const webhookSecret = await readSecretEnv('DODO_WEBHOOK_SECRET');
  if (!webhookSecret) {
    return new Response(
      JSON.stringify({ error: 'Dodo webhook secret not configured in this environment.' }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const isValid = await verifyDodoWebhookSignature(rawBody, headers, webhookSecret);
  if (!isValid) {
    return new Response(JSON.stringify({ error: 'Invalid Dodo webhook signature.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let payload: DodoWebhookPayload = {};
  try {
    payload = JSON.parse(rawBody) as DodoWebhookPayload;
  } catch {
    return new Response(JSON.stringify({ error: 'Malformed JSON body.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const eventType = payload.type || '';
  if (eventType !== 'payment.succeeded' && eventType !== 'subscription.active') {
    return new Response(JSON.stringify({ received: true, provider: 'dodo', ignored: eventType }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const d = payload.data;
  const orderRef = d?.payment_id || d?.subscription_id || '';
  if (!orderRef) {
    return new Response(
      JSON.stringify({ received: true, provider: 'dodo', skipped: 'missing_order_ref' }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const meta = d?.metadata;
  const tier: PurchaseTier =
    eventType === 'subscription.active' || meta?.tier === 'annual_pass'
      ? 'annual_pass'
      : 'monograph';
  const ownerName = meta?.owner_name?.trim() || d?.customer?.name?.trim() || '';
  const email = (meta?.email || d?.customer?.email || '').trim().toLowerCase();
  const amountTotal = Number(d?.total_amount || d?.settlement_amount || (tier === 'annual_pass' ? 6900 : 3900));

  const now = Date.now();
  const accessToken = await signAccessToken({
    tier,
    ownerName,
    iat: now,
    exp: tier === 'annual_pass' ? now + 366 * 86400_000 : null,
  });

  const savedToFirestore = await saveVerifiedOrderToFirestore({
    sessionId: orderRef,
    email,
    tier,
    ownerName,
    accessToken,
    amountTotal: Number.isFinite(amountTotal) ? amountTotal : tier === 'annual_pass' ? 6900 : 3900,
    currency: (d?.currency || 'usd').toLowerCase(),
    provider: 'dodo',
    claimedByUid: meta?.firebase_uid?.trim() || undefined,
    createdAt: new Date(now).toISOString(),
  });

  return new Response(
    JSON.stringify({
      received: true,
      provider: 'dodo',
      handled: true,
      orderRef,
      tier,
      savedToFirestore,
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
}

async function handlePaddleWebhook(rawBody: string, sigHeader: string | null): Promise<Response> {
  const webhookSecret = await readSecretEnv('PADDLE_WEBHOOK_SECRET');
  if (!webhookSecret) {
    return new Response(
      JSON.stringify({ error: 'Paddle webhook secret not configured in this environment.' }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const isValid = await verifyPaddleWebhookSignature(rawBody, sigHeader, webhookSecret);
  if (!isValid) {
    return new Response(JSON.stringify({ error: 'Invalid Paddle webhook signature.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let payload: PaddleWebhookPayload = {};
  try {
    payload = JSON.parse(rawBody) as PaddleWebhookPayload;
  } catch {
    return new Response(JSON.stringify({ error: 'Malformed JSON body.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const eventType = payload.event_type || '';
  if (eventType !== 'transaction.completed' && eventType !== 'transaction.paid') {
    return new Response(JSON.stringify({ received: true, provider: 'paddle', ignored: eventType }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const txn = payload.data;
  if (!txn?.id || (txn.status && txn.status !== 'completed' && txn.status !== 'paid')) {
    return new Response(
      JSON.stringify({ received: true, provider: 'paddle', skipped: 'unpaid_or_missing_txn' }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const custom = txn.custom_data;
  const tier: PurchaseTier = custom?.tier === 'annual_pass' ? 'annual_pass' : 'monograph';
  const ownerName = custom?.owner_name?.trim() || txn.customer?.name?.trim() || '';
  const email = (custom?.email || txn.customer?.email || '').trim().toLowerCase();
  const rawTotal = txn.details?.totals?.grand_total ?? txn.details?.totals?.total;
  const amountTotal = Number(rawTotal || (tier === 'annual_pass' ? 6900 : 3900));

  const now = Date.now();
  const accessToken = await signAccessToken({
    tier,
    ownerName,
    iat: now,
    exp: tier === 'annual_pass' ? now + 366 * 86400_000 : null,
  });

  const savedToFirestore = await saveVerifiedOrderToFirestore({
    sessionId: txn.id,
    email,
    tier,
    ownerName,
    accessToken,
    amountTotal: Number.isFinite(amountTotal) ? amountTotal : tier === 'annual_pass' ? 6900 : 3900,
    currency: (txn.currency_code || 'usd').toLowerCase(),
    provider: 'paddle',
    claimedByUid: custom?.firebase_uid?.trim() || undefined,
    createdAt: new Date(now).toISOString(),
  });

  return new Response(
    JSON.stringify({
      received: true,
      provider: 'paddle',
      handled: true,
      transactionId: txn.id,
      tier,
      savedToFirestore,
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
}

async function handleStripeWebhook(rawBody: string, sigHeader: string | null): Promise<Response> {
  const webhookSecret = await readSecretEnv('STRIPE_WEBHOOK_SECRET');
  if (!webhookSecret) {
    return new Response(
      JSON.stringify({ error: 'Stripe webhook secret not configured in this environment.' }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const isValid = await verifyStripeWebhookSignature(rawBody, sigHeader, webhookSecret);
  if (!isValid) {
    return new Response(JSON.stringify({ error: 'Invalid Stripe webhook signature.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let event: StripeWebhookEvent = {};
  try {
    event = JSON.parse(rawBody) as StripeWebhookEvent;
  } catch {
    return new Response(JSON.stringify({ error: 'Malformed JSON body.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const eventType = event.type || '';
  if (
    eventType !== 'checkout.session.completed' &&
    eventType !== 'checkout.session.async_payment_succeeded'
  ) {
    return new Response(JSON.stringify({ received: true, provider: 'stripe', ignored: eventType }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const session = event.data?.object;
  if (!session?.id || session.payment_status !== 'paid') {
    return new Response(
      JSON.stringify({ received: true, provider: 'stripe', skipped: 'unpaid_or_missing_session' }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const tier: PurchaseTier = session.metadata?.tier === 'annual_pass' ? 'annual_pass' : 'monograph';
  const ownerName =
    session.metadata?.owner_name?.trim() || session.customer_details?.name?.trim() || '';
  const email = (session.customer_details?.email || session.customer_email || '').trim().toLowerCase();
  const now = Date.now();
  const accessToken = await signAccessToken({
    tier,
    ownerName,
    iat: now,
    exp: tier === 'annual_pass' ? now + 366 * 86400_000 : null,
  });

  const savedToFirestore = await saveVerifiedOrderToFirestore({
    sessionId: session.id,
    email,
    tier,
    ownerName,
    accessToken,
    amountTotal: Number(session.amount_total || (tier === 'annual_pass' ? 6900 : 3900)),
    currency: (session.currency || 'usd').toLowerCase(),
    provider: 'stripe',
    claimedByUid: session.metadata?.firebase_uid?.trim() || undefined,
    createdAt: new Date(now).toISOString(),
  });

  return new Response(
    JSON.stringify({
      received: true,
      provider: 'stripe',
      handled: true,
      sessionId: session.id,
      tier,
      savedToFirestore,
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
}

export const POST: APIRoute = async ({ request }) => {
  const rawBody = await request.text();
  const dodoSig = request.headers.get('webhook-signature');
  const dodoId = request.headers.get('webhook-id');
  const dodoTs = request.headers.get('webhook-timestamp');
  const paddleSig = request.headers.get('paddle-signature');
  const stripeSig = request.headers.get('stripe-signature');

  if (dodoSig && dodoId) {
    return handleDodoWebhook(rawBody, { id: dodoId, timestamp: dodoTs, signature: dodoSig });
  }
  if (paddleSig) {
    return handlePaddleWebhook(rawBody, paddleSig);
  }
  if (stripeSig) {
    return handleStripeWebhook(rawBody, stripeSig);
  }
  return handleDodoWebhook(rawBody, { id: dodoId, timestamp: dodoTs, signature: dodoSig });
};
