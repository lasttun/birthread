/**
 * Uploads only server-side non-empty secrets from `.env` to Cloudflare Worker
 * via `wrangler secret bulk` over stdin (no temp file, no secret printing).
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const envPath = path.join(process.cwd(), '.env');
if (!fs.existsSync(envPath)) {
  console.error('ERROR: .env not found.');
  process.exit(1);
}

const allowedKeys = [
  'ACCESS_TOKEN_SECRET',
  'BILLING_PROVIDER',
  'DODO_ENV',
  'DODO_API_KEY',
  'DODO_WEBHOOK_SECRET',
  'DODO_MONOGRAPH_PRODUCT_ID',
  'DODO_ANNUAL_PRODUCT_ID',
  'PADDLE_ENV',
  'PADDLE_API_KEY',
  'PADDLE_WEBHOOK_SECRET',
  'PADDLE_MONOGRAPH_PRICE_ID',
  'PADDLE_ANNUAL_PRICE_ID',
  'FIREBASE_PROJECT_ID',
  'FIREBASE_CLIENT_EMAIL',
  'FIREBASE_PRIVATE_KEY',
  'STRIPE_SECRET_KEY',
  'STRIPE_WEBHOOK_SECRET',
];

const payload = {};
for (const rawLine of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
  const line = rawLine.trim();
  if (!line || line.startsWith('#')) continue;
  const eq = line.indexOf('=');
  if (eq === -1) continue;
  const key = line.slice(0, eq).trim();
  if (!allowedKeys.includes(key)) continue;
  let val = line.slice(eq + 1).trim();
  if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
    val = val.slice(1, -1);
  }
  if (!val) continue;
  if (key === 'FIREBASE_PRIVATE_KEY') {
    val = val.replace(/\\n/g, '\n');
  }
  payload[key] = val;
}

const keys = Object.keys(payload);
if (keys.length === 0) {
  console.error('ERROR: No server secrets found in .env.');
  process.exit(1);
}

console.log(`Uploading ${keys.length} secret(s) to Cloudflare Worker via stdin:`);
console.log('  ' + keys.join(', '));

const wranglerCmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const result = spawnSync(wranglerCmd, ['wrangler', 'secret', 'bulk'], {
  input: JSON.stringify(payload),
  stdio: ['pipe', 'inherit', 'inherit'],
  shell: process.platform === 'win32',
});

process.exit(result.status ?? 1);
