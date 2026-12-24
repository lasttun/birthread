/**
 * Idempotent Dodo Payments bootstrap script for BirthRead.
 * Reads DODO_API_KEY, DODO_ENV, and PUBLIC_SITE_URL from `.env`,
 * creates the 2 products + webhook destination if missing,
 * and writes Product IDs + newly generated webhook secret back into `.env`
 * WITHOUT ever printing any secret value to stdout.
 */
import fs from 'node:fs';
import path from 'node:path';

const envPath = path.join(process.cwd(), '.env');
if (!fs.existsSync(envPath)) {
  console.error('ERROR: .env not found.');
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
  return map;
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

const env = readEnvMap(envPath);
const apiKey = (env.get('DODO_API_KEY') || '').trim();
if (!apiKey) {
  console.error('ERROR: DODO_API_KEY is empty in .env. Add your Dodo Payments API key first.');
  process.exit(1);
}

const dodoEnv = (env.get('DODO_ENV') || 'test').toLowerCase().trim();
const isTest = dodoEnv === 'test' || dodoEnv === 'sandbox';
const baseUrl = isTest ? 'https://test.dodopayments.com' : 'https://live.dodopayments.com';
const siteUrl = (env.get('PUBLIC_SITE_URL') || 'https://www.birthread.com').replace(/\/+$/, '');
const webhookUrl = `${siteUrl}/api/webhooks/billing`;

console.log(`Connecting to Dodo Payments (${isTest ? 'TEST' : 'LIVE'}) at ${baseUrl}...`);

async function dodoFetch(endpoint, options = {}) {
  const res = await fetch(`${baseUrl}${endpoint}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const text = await res.text();
  let json = {};
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { raw: text };
  }
  if (!res.ok) {
    const detail = json?.message || json?.error || text || `HTTP ${res.status}`;
    throw new Error(`Dodo API ${endpoint} failed: ${detail}`);
  }
  return json;
}

let monographProductId = (env.get('DODO_MONOGRAPH_PRODUCT_ID') || '').trim();
let annualProductId = (env.get('DODO_ANNUAL_PRODUCT_ID') || '').trim();

if (monographProductId && annualProductId) {
  console.log(`  [SKIP PRODUCTS]   Using existing IDs from .env (${monographProductId}, ${annualProductId})`);
} else {
  const productsRes = await dodoFetch('/products?page_size=100');
  const existingProducts = Array.isArray(productsRes?.items)
    ? productsRes.items
    : Array.isArray(productsRes)
    ? productsRes
    : [];

  async function ensureProduct(spec) {
    let prod = existingProducts.find((p) => p.name === spec.name);
    if (!prod) {
      prod = await dodoFetch('/products', {
        method: 'POST',
        body: JSON.stringify(spec.payload),
      });
      console.log(`  [CREATED PRODUCT] ${spec.name} -> ${prod.product_id}`);
    } else {
      console.log(`  [FOUND PRODUCT]   ${spec.name} -> ${prod.product_id}`);
    }
    return prod.product_id;
  }

  monographProductId = await ensureProduct({
    name: 'BirthRead Personal Monograph',
    payload: {
      name: 'BirthRead Personal Monograph',
      description:
        'One-time 5-chapter digital operating monograph for structured self-reflection and entertainment only (no predictions, medical, legal, or financial advice).',
      tax_category: 'digital_products',
      price: {
        type: 'one_time_price',
        currency: 'USD',
        price: 3900,
        discount: 0,
        purchasing_power_parity: false,
        tax_inclusive: false,
      },
    },
  });

  annualProductId = await ensureProduct({
    name: 'BirthRead Timing & Alliance Pass',
    payload: {
      name: 'BirthRead Timing & Alliance Pass',
      description:
        'Annual digital workspace pass including the Personal Monograph, 2-person collaboration overlays, planning calendar, and .ics export (self-reflection and entertainment only).',
      tax_category: 'saas',
      price: {
        type: 'recurring_price',
        currency: 'USD',
        price: 4900,
        discount: 0,
        purchasing_power_parity: false,
        tax_inclusive: false,
        payment_frequency_count: 1,
        payment_frequency_interval: 'Year',
        subscription_period_count: 1,
        subscription_period_interval: 'Year',
      },
    },
  });
}

upsertEnvValue(envPath, 'BILLING_PROVIDER', 'dodo');
upsertEnvValue(envPath, 'DODO_ENV', isTest ? 'test' : 'live');
upsertEnvValue(envPath, 'DODO_MONOGRAPH_PRODUCT_ID', monographProductId);
upsertEnvValue(envPath, 'DODO_ANNUAL_PRODUCT_ID', annualProductId);

// Ensure Webhook Destination
try {
  const hooksRes = await dodoFetch('/webhooks?limit=100');
  const existingHooks = Array.isArray(hooksRes?.data)
    ? hooksRes.data
    : Array.isArray(hooksRes?.items)
    ? hooksRes.items
    : [];
  let hook = existingHooks.find((h) => h.url === webhookUrl);
  if (!hook) {
    hook = await dodoFetch('/webhooks', {
      method: 'POST',
      body: JSON.stringify({
        url: webhookUrl,
        description: 'BirthRead Cloudflare Workers Billing Webhook',
        filter_types: ['payment.succeeded', 'subscription.active'],
      }),
    });
    console.log(`  [CREATED WEBHOOK] ${webhookUrl} -> ${hook.id}`);
    const secretRes = await dodoFetch(`/webhooks/${encodeURIComponent(hook.id)}/secret`);
    if (secretRes?.secret) {
      upsertEnvValue(envPath, 'DODO_WEBHOOK_SECRET', secretRes.secret);
      console.log('  [SAVED SECRET]    DODO_WEBHOOK_SECRET written directly to .env (hidden).');
    }
  } else {
    console.log(`  [FOUND WEBHOOK]   ${webhookUrl} -> ${hook.id}`);
    if (!env.get('DODO_WEBHOOK_SECRET')) {
      const secretRes = await dodoFetch(`/webhooks/${encodeURIComponent(hook.id)}/secret`);
      if (secretRes?.secret) {
        upsertEnvValue(envPath, 'DODO_WEBHOOK_SECRET', secretRes.secret);
        console.log('  [SAVED SECRET]    DODO_WEBHOOK_SECRET written directly to .env (hidden).');
      }
    }
  }
} catch (err) {
  console.warn(`  [NOTE] Webhook auto-setup skipped (${err.message}). You can create it manually in Dodo Dashboard -> Developer -> Webhooks.`);
}

console.log('\nDone! Next run:  npm run check:env');
