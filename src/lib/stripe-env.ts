export async function readSecretEnv(key: string): Promise<string | undefined> {
  try {
    const cf = (await import('cloudflare:workers')) as { env?: Record<string, string | undefined> };
    if (cf?.env?.[key]) return cf.env[key];
  } catch {
    // Non-Worker environment fallback below
  }
  const viteEnv = import.meta.env as Record<string, string | undefined> | undefined;
  return viteEnv?.[key] || process.env?.[key];
}

export async function readStripeKey(): Promise<string | undefined> {
  return readSecretEnv('STRIPE_SECRET_KEY');
}
