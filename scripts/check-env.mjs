import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const envPath = path.join(root, '.env');

function parseEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return null;
  const map = new Map();
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    map.set(key, val);
  }
  return map;
}

const env = parseEnvFile(envPath);
if (!env) {
  console.log('MISSING FILE: .env (copy .env.example to .env and fill in your values)');
  process.exit(1);
}

const rawProvider = (env.get('BILLING_PROVIDER') || 'dodo').toLowerCase().trim();
const provider = rawProvider === 'paddle' ? 'paddle' : rawProvider === 'stripe' ? 'stripe' : 'dodo';
const isDodo = provider === 'dodo';
const isPaddle = provider === 'paddle';
const isStripe = provider === 'stripe';

const checks = [
  { key: 'PUBLIC_SITE_URL', required: true, hint: (v) => (v.startsWith('https://') || v.startsWith('http://localhost') ? null : 'should start with https://') },
  { key: 'ACCESS_TOKEN_SECRET', required: true, hint: (v) => (v.length >= 32 ? null : 'recommend >= 32 random chars') },
  { key: 'PUBLIC_FIREBASE_API_KEY', required: true },
  { key: 'PUBLIC_FIREBASE_AUTH_DOMAIN', required: true },
  { key: 'PUBLIC_FIREBASE_PROJECT_ID', required: true },
  { key: 'PUBLIC_FIREBASE_APP_ID', required: true },
  { key: 'FIREBASE_PROJECT_ID', required: true },
  { key: 'FIREBASE_CLIENT_EMAIL', required: true, hint: (v) => (v.includes('@') ? null : 'should be a service account email') },
  { key: 'FIREBASE_PRIVATE_KEY', required: true, hint: (v) => (v.includes('BEGIN PRIVATE KEY') ? null : 'missing BEGIN PRIVATE KEY header') },
  { key: 'BILLING_PROVIDER', required: true, hint: (v) => (['dodo', 'paddle', 'stripe'].includes(v.toLowerCase()) ? null : 'expected dodo, paddle, or stripe') },
  { key: 'DODO_ENV', required: isDodo, hint: (v) => (['test', 'sandbox', 'live'].includes(v.toLowerCase()) ? null : 'expected test or live') },
  { key: 'DODO_API_KEY', required: isDodo },
  { key: 'DODO_WEBHOOK_SECRET', required: isDodo, hint: (v) => (v.startsWith('whsec_') ? null : 'expected whsec_...') },
  { key: 'DODO_MONOGRAPH_PRODUCT_ID', required: isDodo, hint: (v) => (v.startsWith('pdt_') ? null : 'expected pdt_...') },
  { key: 'DODO_ANNUAL_PRODUCT_ID', required: isDodo, hint: (v) => (v.startsWith('pdt_') ? null : 'expected pdt_...') },
  { key: 'PADDLE_ENV', required: isPaddle, hint: (v) => (v === 'sandbox' || v === 'live' ? null : 'expected sandbox or live') },
  { key: 'PADDLE_API_KEY', required: isPaddle, hint: (v) => (v.startsWith('pdl_') ? null : 'expected pdl_sdbx_... or pdl_live_...') },
  { key: 'PADDLE_WEBHOOK_SECRET', required: isPaddle, hint: (v) => (v.startsWith('pdl_ntfset_') ? null : 'expected pdl_ntfset_...') },
  { key: 'PADDLE_MONOGRAPH_PRICE_ID', required: isPaddle, hint: (v) => (v.startsWith('pri_') ? null : 'expected pri_...') },
  { key: 'PADDLE_ANNUAL_PRICE_ID', required: isPaddle, hint: (v) => (v.startsWith('pri_') ? null : 'expected pri_...') },
  { key: 'STRIPE_SECRET_KEY', required: isStripe, hint: (v) => (v.startsWith('sk_test_') || v.startsWith('sk_live_') ? null : 'expected sk_test_... or sk_live_...') },
  { key: 'STRIPE_WEBHOOK_SECRET', required: isStripe, hint: (v) => (v.startsWith('whsec_') ? null : 'expected whsec_...') },
];

let errors = 0;
console.log(`BirthRead .env check (provider: ${provider} — values are never printed):`);
for (const c of checks) {
  const val = env.get(c.key) || '';
  if (!val) {
    if (c.required) {
      console.log(`  [MISSING]  ${c.key}`);
      errors++;
    } else {
      console.log(`  [OPTIONAL] ${c.key} (empty)`);
    }
    continue;
  }
  const warning = c.hint ? c.hint(val) : null;
  if (warning) {
    console.log(`  [WARN]     ${c.key} — ${warning}`);
  } else {
    console.log(`  [OK]       ${c.key}`);
  }
}

const fbPub = env.get('PUBLIC_FIREBASE_PROJECT_ID') || '';
const fbAdm = env.get('FIREBASE_PROJECT_ID') || '';
if (fbPub && fbAdm && fbPub !== fbAdm) {
  console.log('  [WARN]     PUBLIC_FIREBASE_PROJECT_ID and FIREBASE_PROJECT_ID do not match');
}

if (isDodo) {
  const dEnv = (env.get('DODO_ENV') || '').toLowerCase();
  if (dEnv === 'test' || dEnv === 'sandbox') {
    console.log('\nMode note: Dodo Payments is in TEST mode (safe for test checkouts).');
  } else if (dEnv === 'live') {
    console.log('\nMode note: Dodo Payments is in LIVE mode (real charges).');
  }
} else if (isPaddle) {
  const pEnv = (env.get('PADDLE_ENV') || '').toLowerCase();
  const pKey = env.get('PADDLE_API_KEY') || '';
  if (pEnv === 'sandbox' || pKey.startsWith('pdl_sdbx_')) {
    console.log('\nMode note: Paddle Billing is in SANDBOX mode (safe for test checkouts).');
  } else if (pEnv === 'live' && pKey.startsWith('pdl_live_')) {
    console.log('\nMode note: Paddle Billing is in LIVE mode (real charges).');
  }
} else {
  const stripeKey = env.get('STRIPE_SECRET_KEY') || '';
  if (stripeKey.startsWith('sk_test_')) {
    console.log('\nMode note: STRIPE_SECRET_KEY is in TEST mode (safe for sandbox card 4242...).');
  } else if (stripeKey.startsWith('sk_live_')) {
    console.log('\nMode note: STRIPE_SECRET_KEY is in LIVE mode (real charges).');
  }
}

if (errors > 0) {
  console.log(`\nResult: ${errors} required key(s) missing.`);
  process.exit(1);
}
console.log('\nResult: All required keys are present.');
