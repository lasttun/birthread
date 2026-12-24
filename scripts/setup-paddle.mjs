/**
 * Idempotent Paddle Billing bootstrap script for BirthRead.
 * Reads PADDLE_API_KEY, PADDLE_ENV, and PUBLIC_SITE_URL from `.env`,
 * creates the 2 products/prices + webhook destination if missing,
 * and writes non-sensitive Price IDs + newly generated webhook secret back into `.env`
 * WITHOUT ever printing any secret value to stdout.
 */
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const envPath = path.join(root, '.env');

if (!fs.existsSync(envPath)) {
  console.error('ERROR: .env not found. Run: Copy-Item .env.example .env and add PADDLE_API_KEY first.');
  process.exit(1);
}

function readEnvMap(filePath) {
  const map = new Map();
  const raw = fs.readFileSync(filePath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const k = trimmed.slice(0, eq).trim();
    let v = trimmed.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    map.set(k, v);
  }
  return { map, raw };
}

function upsertEnvValue(filePath, key, value) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const lines = raw.split(/\r?\n/);
  const prefix = `${key}=`;
  let updated = false;
  const nextLines = lines.map((line) => {
    if (line.trim().startsWith(prefix)) {
      updated = true;
      return `${key}=${value}`;
    }
    return line;
  });
  if (!updated) nextLines.push(`${key}=${value}`);
  fs.writeFileSync(filePath, nextLines.join('\n'), 'utf8');
}

const { map: env } = readEnvMap(envPath);
const apiKey = (env.get('PADDLE_API_KEY') || '').trim();
if (!apiKey) {
  console.error('ERROR: PADDLE_API_KEY is empty in .env. Paste your pdl_sdbx_... or pdl_live_... key into .env first.');
  process.exit(1);
}

const paddleEnv = (env.get('PADDLE_ENV') || '').toLowerCase().trim();
const isSandbox = paddleEnv === 'sandbox' || apiKey.startsWith('pdl_sdbx_');
const baseUrl = isSandbox ? 'https://sandbox-api.paddle.com' : 'https://api.paddle.com';
const siteUrl = (env.get('PUBLIC_SITE_URL') || 'https://www.birthread.com').replace(/\/+$/, '');
const webhookUrl = `${siteUrl}/api/webhooks/billing`;

console.log(`Connecting to Paddle Billing (${isSandbox ? 'SANDBOX' : 'LIVE'}) at ${baseUrl}...`);

async function paddleFetch(endpoint, options = {}) {
  const res = await fetch(`${baseUrl}${endpoint}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = json?.error?.detail || json?.error?.message || `HTTP ${res.status}`;
    throw new Error(`Paddle API ${endpoint} failed: ${detail}`);
  }
  return json;
}

const productsRes = await paddleFetch('/products?status=active&per_page=100');
const existingProducts = Array.isArray(productsRes?.data) ? productsRes.data : [];

const pricesRes = await paddleFetch('/prices?status=active&per_page=100');
const existingPrices = Array.isArray(pricesRes?.data) ? pricesRes.data : [];

async function ensureProductAndPrice(spec) {
  let product = existingProducts.find((p) => p.name === spec.name);
  if (!product) {
    const created = await paddleFetch('/products', {
      method: 'POST',
      body: JSON.stringify({
        name: spec.name,
        description: spec.description,
        tax_category: spec.taxCategory,
        custom_data: { app: 'birthread', tier: spec.tier },
      }),
    });
    product = created.data;
    console.log(`  [CREATED PRODUCT] ${spec.name} -> ${product.id}`);
  } else {
    console.log(`  [FOUND PRODUCT]   ${spec.name} -> ${product.id}`);
  }

  let price = existingPrices.find(
    (pr) =>
      pr.product_id === product.id &&
      pr.unit_price?.amount === spec.amount &&
      pr.unit_price?.currency_code === 'USD' &&
      (spec.billingCycle
        ? pr.billing_cycle?.interval === spec.billingCycle.interval &&
          pr.billing_cycle?.frequency === spec.billingCycle.frequency
        : pr.billing_cycle === null)
  );

  if (!price) {
    const createdPrice = await paddleFetch('/prices', {
      method: 'POST',
      body: JSON.stringify({
        product_id: product.id,
        description: spec.priceDescription,
        unit_price: {
          amount: spec.amount,
          currency_code: 'USD',
        },
        billing_cycle: spec.billingCycle,
        tax_mode: 'external',
        quantity: { minimum: 1, maximum: 1 },
        custom_data: { app: 'birthread', tier: spec.tier },
      }),
    });
    price = createdPrice.data;
    console.log(`  [CREATED PRICE]   ${spec.priceDescription} -> ${price.id}`);
  } else {
    console.log(`  [FOUND PRICE]     ${spec.priceDescription} -> ${price.id}`);
  }

  return price.id;
}

const monographPriceId = await ensureProductAndPrice({
  tier: 'monograph',
  name: 'BirthRead Personal Monograph',
  description:
    'Deterministic behavioral blueprint and 5-chapter digital operating monograph with full causal trace logic for personal reflection and education.',
  taxCategory: 'standard',
  priceDescription: 'One-time Personal Monograph ($39 USD)',
  amount: '3900',
  billingCycle: null,
});

const annualPriceId = await ensureProductAndPrice({
  tier: 'annual_pass',
  name: 'BirthRead Timing & Alliance Pass',
  description:
    'Annual digital workspace pass including the Personal Monograph, unlimited 2-person collaboration overlays, timing calendar, and .ics export.',
  taxCategory: 'saas',
  priceDescription: 'Annual Timing & Alliance Pass ($69 USD/year)',
  amount: '6900',
  billingCycle: { interval: 'year', frequency: 1 },
});

upsertEnvValue(envPath, 'BILLING_PROVIDER', 'paddle');
upsertEnvValue(envPath, 'PADDLE_ENV', isSandbox ? 'sandbox' : 'live');
upsertEnvValue(envPath, 'PADDLE_MONOGRAPH_PRICE_ID', monographPriceId);
upsertEnvValue(envPath, 'PADDLE_ANNUAL_PRICE_ID', annualPriceId);

// Ensure Webhook Destination
const hooksRes = await paddleFetch('/notification-settings?per_page=100');
const existingHooks = Array.isArray(hooksRes?.data) ? hooksRes.data : [];
let hook = existingHooks.find((h) => h.type === 'url' && h.destination === webhookUrl);

if (!hook) {
  const createdHook = await paddleFetch('/notification-settings', {
    method: 'POST',
    body: JSON.stringify({
      description: 'BirthRead Cloudflare Workers Billing Webhook',
      type: 'url',
      destination: webhookUrl,
      subscribed_events: ['transaction.completed', 'transaction.paid'],
    }),
  });
  hook = createdHook.data;
  console.log(`  [CREATED WEBHOOK] ${webhookUrl} -> ${hook.id}`);
  if (hook.endpoint_secret_key) {
    upsertEnvValue(envPath, 'PADDLE_WEBHOOK_SECRET', hook.endpoint_secret_key);
    console.log('  [SAVED SECRET]    PADDLE_WEBHOOK_SECRET written directly to .env (hidden).');
  }
} else {
  console.log(`  [FOUND WEBHOOK]   ${webhookUrl} -> ${hook.id}`);
  if (!env.get('PADDLE_WEBHOOK_SECRET') && hook.endpoint_secret_key) {
    upsertEnvValue(envPath, 'PADDLE_WEBHOOK_SECRET', hook.endpoint_secret_key);
    console.log('  [SAVED SECRET]    PADDLE_WEBHOOK_SECRET written directly to .env (hidden).');
  }
}

console.log('\nDone! Remember ONE manual setting in Paddle Dashboard:');
console.log(`  Checkout -> Checkout settings -> Default payment link -> set to: ${siteUrl}/book`);
console.log('Then run: npm run check:env');
