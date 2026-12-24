import type { APIRoute } from 'astro';
import { verifyAccessToken } from '../../lib/access-token';
import {
  claimOrdersForVerifiedUser,
  readFirebaseAdminConfig,
  saveVerifiedOrderToFirestore,
  verifyFirebaseIdToken,
} from '../../lib/firebase-admin';

export const prerender = false;

interface ClaimBody {
  localAccessToken?: string;
}

export const POST: APIRoute = async ({ request }) => {
  const adminCfg = await readFirebaseAdminConfig();
  if (!adminCfg) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: 'Cloud member verification is not configured in this environment yet.',
      }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const authHeader = request.headers.get('authorization') || '';
  const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i);
  const idToken = bearerMatch?.[1]?.trim();
  if (!idToken) {
    return new Response(JSON.stringify({ ok: false, error: 'Missing Bearer Firebase ID token.' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const verifiedUser = await verifyFirebaseIdToken(idToken);
  if (!verifiedUser) {
    return new Response(JSON.stringify({ ok: false, error: 'Invalid or expired Firebase session.' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let body: ClaimBody = {};
  try {
    body = (await request.json()) as ClaimBody;
  } catch {
    body = {};
  }

  // If the signed-in user already holds a valid local Guest token, attach it to their UID
  if (body.localAccessToken) {
    const localPayload = await verifyAccessToken(body.localAccessToken);
    if (localPayload) {
      await saveVerifiedOrderToFirestore({
        sessionId: `linked_${verifiedUser.uid}_${localPayload.iat}`,
        email: verifiedUser.email,
        tier: localPayload.tier,
        ownerName: localPayload.ownerName || '',
        accessToken: body.localAccessToken,
        amountTotal: localPayload.tier === 'annual_pass' ? 6900 : 3900,
        currency: 'usd',
        provider: 'stripe',
        claimedByUid: verifiedUser.uid,
        createdAt: new Date(localPayload.iat).toISOString(),
      });
    }
  }

  const claimResult = await claimOrdersForVerifiedUser(verifiedUser);

  const message = claimResult.tier
    ? `Synced ${claimResult.claimedCount} purchase record(s) — active tier: ${claimResult.tier === 'annual_pass' ? 'Annual Timing & Alliance Pass' : 'Personal Monograph'}.`
    : 'Workspace linked to your email. No prior Stripe purchase found for this address yet.';

  return new Response(
    JSON.stringify({
      ok: true,
      claimedCount: claimResult.claimedCount,
      tier: claimResult.tier,
      accessToken: claimResult.accessToken,
      ownerName: claimResult.ownerName,
      message,
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
};
