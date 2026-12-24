import type { APIRoute } from 'astro';
import { saveLeadToFirestore } from '../../lib/firebase-admin';

export const prerender = false;

interface LeadBody {
  email?: string;
  source?: string;
  dominantDomain?: string;
  cycleYear?: number | null;
  blueprintUrl?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const POST: APIRoute = async ({ request }) => {
  let body: LeadBody = {};
  try {
    body = (await request.json()) as LeadBody;
  } catch {
    return new Response(JSON.stringify({ ok: false, error: 'Invalid request body.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const email = (body.email || '').trim().toLowerCase();
  if (!email || email.length > 160 || !EMAIL_RE.test(email)) {
    return new Response(JSON.stringify({ ok: false, error: 'Please enter a valid email address.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let saved = false;
  try {
    saved = await saveLeadToFirestore({
      email,
      source: body.source || 'app_explorer_alert',
      dominantDomain: body.dominantDomain || '',
      cycleYear: typeof body.cycleYear === 'number' ? body.cycleYear : null,
      blueprintUrl: body.blueprintUrl || '',
    });
  } catch {
    saved = false;
  }

  return new Response(
    JSON.stringify({
      ok: true,
      saved,
      message: saved
        ? 'Saved. Your email is registered for your blueprint recovery link and major cycle shift alerts.'
        : 'Recorded locally. Copy your private recovery link above to open this blueprint on any device.',
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
};
