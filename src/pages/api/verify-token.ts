import type { APIRoute } from 'astro';
import { verifyAccessToken } from '../../lib/access-token';

export const prerender = false;

export const GET: APIRoute = async ({ url }) => {
  const token = url.searchParams.get('token')?.trim();
  if (!token) {
    return new Response(JSON.stringify({ valid: false, error: 'Missing token' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const payload = await verifyAccessToken(token);
  if (!payload) {
    return new Response(JSON.stringify({ valid: false, error: 'Invalid or expired access token' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  return new Response(
    JSON.stringify({
      valid: true,
      tier: payload.tier,
      ownerName: payload.ownerName || '',
      exp: payload.exp,
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
};
