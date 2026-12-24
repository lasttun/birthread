import type { APIRoute } from 'astro';
import { computeBirthReadChart } from '../../engine/index';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  try {
    const body = await request.json();
    const chart = computeBirthReadChart({
      utcIso: String(body.utcIso),
      ianaTimezone: String(body.ianaTimezone || 'UTC'),
      latitude: Number(body.latitude),
      longitude: Number(body.longitude),
      birthTimeKnown: Boolean(body.birthTimeKnown ?? true),
      ageYears: typeof body.ageYears === 'number' ? body.ageYears : undefined,
      ephemeris: body.ephemeris === 'lahiri' ? 'lahiri' : 'suriyayat',
    });

    return new Response(JSON.stringify(chart), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Invalid birth input' }),
      { status: 400, headers: { 'content-type': 'application/json' } }
    );
  }
};
