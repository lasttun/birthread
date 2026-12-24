/**
 * Safe Firebase -> .env importer for BirthRead.
 * Never prints secret values (private keys or API keys) to stdout.
 *
 * Usage:
 *   node scripts/import-firebase-env.mjs --sa "C:\path\to\service-account.json" [--sdkconfig "C:\path\to\sdkconfig.json"]
 */
import fs from 'node:fs';
import path from 'node:path';

const envPath = path.join(process.cwd(), '.env');
if (!fs.existsSync(envPath)) {
  console.error('ERROR: .env not found in current folder.');
  process.exit(1);
}

const args = process.argv.slice(2);
function getArg(flag) {
  const idx = args.indexOf(flag);
  return idx !== -1 && args[idx + 1] ? args[idx + 1] : null;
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

const saPath = getArg('--sa');
const sdkPath = getArg('--sdkconfig');

if (!saPath && !sdkPath) {
  console.log('Usage:');
  console.log('  node scripts/import-firebase-env.mjs --sa "C:\\path\\to\\service-account.json"');
  console.log('  node scripts/import-firebase-env.mjs --sdkconfig "C:\\path\\to\\sdkconfig.json"');
  console.log('  (You can pass both --sa and --sdkconfig together.)');
  process.exit(1);
}

let updatedKeys = 0;

if (sdkPath) {
  if (!fs.existsSync(sdkPath)) {
    console.error(`ERROR: File not found: ${sdkPath}`);
    process.exit(1);
  }
  const raw = JSON.parse(fs.readFileSync(sdkPath, 'utf8').replace(/^\uFEFF/, ''));
  // Supports both plain firebaseConfig JSON and `firebase apps:sdkconfig WEB --json`
  const cfg = raw?.result?.sdkConfig || raw?.sdkConfig || raw;
  const mappings = [
    ['PUBLIC_FIREBASE_API_KEY', cfg?.apiKey],
    ['PUBLIC_FIREBASE_AUTH_DOMAIN', cfg?.authDomain],
    ['PUBLIC_FIREBASE_PROJECT_ID', cfg?.projectId],
    ['PUBLIC_FIREBASE_APP_ID', cfg?.appId],
  ];
  for (const [key, val] of mappings) {
    if (typeof val === 'string' && val.trim()) {
      upsertEnvValue(envPath, key, val.trim());
      console.log(`  [UPDATED] ${key}`);
      updatedKeys++;
    } else {
      console.warn(`  [SKIP]    ${key} (not found in sdkconfig JSON)`);
    }
  }
  if (typeof cfg?.projectId === 'string' && cfg.projectId.trim()) {
    upsertEnvValue(envPath, 'FIREBASE_PROJECT_ID', cfg.projectId.trim());
    console.log('  [UPDATED] FIREBASE_PROJECT_ID');
    updatedKeys++;
  }
}

if (saPath) {
  if (!fs.existsSync(saPath)) {
    console.error(`ERROR: File not found: ${saPath}`);
    process.exit(1);
  }
  const sa = JSON.parse(fs.readFileSync(saPath, 'utf8').replace(/^\uFEFF/, ''));
  if (!sa?.project_id || !sa?.client_email || !sa?.private_key) {
    console.error('ERROR: Service account JSON is missing project_id, client_email, or private_key.');
    process.exit(1);
  }
  const escapedPk = String(sa.private_key).replace(/\r?\n/g, '\\n');
  upsertEnvValue(envPath, 'FIREBASE_PROJECT_ID', String(sa.project_id).trim());
  upsertEnvValue(envPath, 'FIREBASE_CLIENT_EMAIL', String(sa.client_email).trim());
  upsertEnvValue(envPath, 'FIREBASE_PRIVATE_KEY', `"${escapedPk}"`);
  console.log('  [UPDATED] FIREBASE_PROJECT_ID');
  console.log('  [UPDATED] FIREBASE_CLIENT_EMAIL');
  console.log('  [UPDATED] FIREBASE_PRIVATE_KEY (hidden, escaped on one line)');
  updatedKeys += 3;
}

console.log(`\nDone! Updated ${updatedKeys} key(s) in .env (zero secret values printed).`);
console.log('Next: run  npm run check:env');
