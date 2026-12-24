import type { APIRoute } from 'astro';
import {
  getActiveBillingProvider,
  getDodoApiBaseUrl,
  getPaddleApiBaseUrl,
} from '../../lib/payments';
import { readSecretEnv, readStripeKey } from '../../lib/stripe-env';

export const prerender = false;

interface CheckoutBody {
  tier?: 'monograph' | 'annual_pass';
  ownerName?: string;
  returnPath?: string;
  email?: string;
  firebaseUid?: string;
}

async function createDodoCheckout(body: CheckoutBody, origin: string): Promise<Response> {
  const apiKey = (await readSecretEnv('DODO_API_KEY'))?.trim();
  const tier = body.tier === 'annual_pass' ? 'annual_pass' : 'monograph';
  const productId = (
    tier === 'annual_pass'
      ? await readSecretEnv('DODO_ANNUAL_PRODUCT_ID')
      : await readSecretEnv('DODO_MONOGRAPH_PRODUCT_ID')
  )?.trim();

  if (!apiKey || !productId) {
    return new Response(
      JSON.stringify({
        error: 'Dodo Payments checkout keys are not configured yet.',
        demoEligible: true,
      }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const baseUrl = await getDodoApiBaseUrl();
  const successDest = tier === 'annual_pass' ? '/alliance' : '/book';
  const checkoutRef = `dd_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  const metadata: Record<string, string> = {
    tier,
    checkout_ref: checkoutRef,
  };
  if (body.ownerName?.trim()) metadata.owner_name = body.ownerName.trim().slice(0, 80);
  if (body.firebaseUid?.trim()) metadata.firebase_uid = body.firebaseUid.trim().slice(0, 128);
  if (body.email?.trim()) metadata.email = body.email.trim().toLowerCase().slice(0, 160);

  const payload: Record<string, unknown> = {
    product_cart: [{ product_id: productId, quantity: 1 }],
    return_url: `${origin}${successDest}?checkout=success&provider=dodo&tier=${tier}`,
    metadata,
  };
  if (body.email?.trim() || body.ownerName?.trim()) {
    const customer: Record<string, string> = {};
    if (body.email?.trim()) customer.email = body.email.trim().toLowerCase().slice(0, 160);
    if (body.ownerName?.trim()) customer.name = body.ownerName.trim().slice(0, 80);
    payload.customer = customer;
  }

  const res = await fetch(`${baseUrl}/checkouts`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = (await res.json().catch(() => ({}))) as {
    checkout_url?: string;
    session_id?: string;
    message?: string;
    error?: string;
  };

  if (!res.ok || !data.checkout_url) {
    return new Response(
      JSON.stringify({
        error: data.message || data.error || 'Unable to create Dodo Payments checkout session.',
      }),
      { status: 502, headers: { 'Content-Type': 'application/json' } }
    );
  }

  return new Response(
    JSON.stringify({
      url: data.checkout_url,
      provider: 'dodo',
      sessionId: data.session_id || null,
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
}

async function createPaddleCheckout(body: CheckoutBody, origin: string): Promise<Response> {
  const apiKey = (await readSecretEnv('PADDLE_API_KEY'))?.trim();
  const tier = body.tier === 'annual_pass' ? 'annual_pass' : 'monograph';
  const priceId = (
    tier === 'annual_pass'
      ? await readSecretEnv('PADDLE_ANNUAL_PRICE_ID')
      : await readSecretEnv('PADDLE_MONOGRAPH_PRICE_ID')
  )?.trim();

  if (!apiKey || !priceId) {
    return new Response(
      JSON.stringify({
        error: 'Paddle Billing checkout keys are not configured yet.',
        demoEligible: true,
      }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const baseUrl = await getPaddleApiBaseUrl(apiKey);
  const successDest = tier === 'annual_pass' ? '/alliance' : '/book';
  const checkoutRef = `pd_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  const customData: Record<string, string> = {
    tier,
    checkout_ref: checkoutRef,
    return_path: `${successDest}?checkout=success&provider=paddle&tier=${tier}`,
  };
  if (body.ownerName?.trim()) customData.owner_name = body.ownerName.trim().slice(0, 80);
  if (body.firebaseUid?.trim()) customData.firebase_uid = body.firebaseUid.trim().slice(0, 128);
  if (body.email?.trim()) customData.email = body.email.trim().toLowerCase().slice(0, 160);

  const res = await fetch(`${baseUrl}/transactions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      items: [{ price_id: priceId, quantity: 1 }],
      custom_data: customData,
      collection_mode: 'automatic',
    }),
  });

  const data = (await res.json().catch(() => ({}))) as {
    data?: { id?: string; checkout?: { url?: string | null } };
    error?: { detail?: string; message?: string };
  };

  const checkoutUrl = data.data?.checkout?.url;
  if (!res.ok || !checkoutUrl) {
    return new Response(
      JSON.stringify({
        error:
          data.error?.detail ||
          data.error?.message ||
          'Unable to create Paddle checkout transaction.',
      }),
      { status: 502, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const finalUrl = checkoutUrl.includes('?')
    ? checkoutUrl
    : `${checkoutUrl}?_ptxn=${encodeURIComponent(data.data?.id || '')}`;

  return new Response(
    JSON.stringify({
      url: finalUrl,
      provider: 'paddle',
      transactionId: data.data?.id || null,
      returnBase: `${origin}${successDest}`,
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
}

export const POST: APIRoute = async ({ request, url }) => {
  let body: CheckoutBody = {};
  try {
    body = (await request.json()) as CheckoutBody;
  } catch {
    body = {};
  }

  const provider = await getActiveBillingProvider();
  if (provider === 'dodo') {
    return createDodoCheckout(body, url.origin);
  }
  if (provider === 'paddle') {
    return createPaddleCheckout(body, url.origin);
  }

  const stripeKey = await readStripeKey();
  if (!stripeKey) {
    return new Response(
      JSON.stringify({
        error: 'Live billing checkout is unavailable in this environment right now.',
        demoEligible: true,
      }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const tier = body.tier === 'annual_pass' ? 'annual_pass' : 'monograph';
  const unitAmount = tier === 'annual_pass' ? '6900' : '3900';
  const productName =
    tier === 'annual_pass'
      ? 'BirthRead Annual Timing & Alliance Pass'
      : 'BirthRead Personal Operating Monograph (Complete Edition)';
  const productDesc =
    tier === 'annual_pass'
      ? 'Includes Complete 5-Chapter Monograph + Unlimited 2-Person Alliance Overlay + 90-Day Decision Simulator (.ics) + Annual Cycle Reset'
      : '5-Chapter Behavioral & Timing Dossier, 12-Arena Matrices, 12-Year Roadmap, Appendix A Audit, and Print PDF';

  const successDest = tier === 'annual_pass' ? '/alliance' : '/book';
  const params = new URLSearchParams({
    mode: 'payment',
    allow_promotion_codes: 'true',
    'line_items[0][price_data][currency]': 'usd',
    'line_items[0][price_data][unit_amount]': unitAmount,
    'line_items[0][price_data][product_data][name]': productName,
    'line_items[0][price_data][product_data][description]': productDesc,
    'line_items[0][quantity]': '1',
    success_url: `${url.origin}${successDest}?checkout=success&session_id={CHECKOUT_SESSION_ID}&tier=${tier}`,
    cancel_url: `${url.origin}/pricing?checkout=cancelled`,
    'metadata[tier]': tier,
  });

  if (body.ownerName?.trim()) {
    params.set('metadata[owner_name]', body.ownerName.trim().slice(0, 80));
  }
  if (body.email?.trim()) {
    params.set('customer_email', body.email.trim().slice(0, 160));
  }
  if (body.firebaseUid?.trim()) {
    params.set('metadata[firebase_uid]', body.firebaseUid.trim().slice(0, 128));
  }

  const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${stripeKey}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
  });

  const data = (await res.json()) as { url?: string; error?: { message?: string } };
  if (!res.ok || !data.url) {
    return new Response(
      JSON.stringify({ error: data.error?.message || 'Unable to create Stripe checkout session.' }),
      { status: 502, headers: { 'Content-Type': 'application/json' } }
    );
  }

  return new Response(JSON.stringify({ url: data.url, provider: 'stripe' }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
