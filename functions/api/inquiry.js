import { welcomeHtml } from '../../emails/welcome.mjs';

/* Cloudflare Pages Function. Fail closed unless all bindings/secrets are configured. */
const limits = {
  fullName: 120,
  email: 254,
  phone: 20,
  company: 160,
  service: 120,
  budget: 80,
  description: 5000,
};

const services = new Set([
  'Website Development',
  'Custom Software Development',
  'AI and Business Automation',
  'Sales and Digital Marketing',
  'Mobile App Development',
  'SaaS Development',
  'Cloud and Technology Solutions',
  'UI/UX and Graphic Design',
]);

function reply(status, code, extra = {}) {
  const headers = {
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
    'Referrer-Policy': 'no-referrer',
  };

  if (status === 429) {
    headers['Retry-After'] = '60';
  }

  return Response.json({ ok: status === 202, code, ...extra }, { status, headers });
}

async function digest(value) {
  const bytes = new TextEncoder().encode(value);
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function handleInquiry(request, env, transport = fetch) {
  if (request.method !== 'POST') return reply(405, 'METHOD_NOT_ALLOWED');

  let origin;
  try {
    origin = new URL(env.SITE_ORIGIN);
    if (origin.protocol !== 'https:' || origin.origin !== env.SITE_ORIGIN) {
      return reply(503, 'NOT_CONFIGURED');
    }
  } catch {
    return reply(503, 'NOT_CONFIGURED');
  }

  if (request.headers.get('Origin') !== origin.origin || new URL(request.url).origin !== origin.origin) {
    return reply(403, 'ORIGIN_REJECTED');
  }

  if (!env.TURNSTILE_SECRET || !env.RESEND_API_KEY || !env.INQUIRY_TO ||
    !env.INQUIRY_FROM || !env.GUARD_SALT || !env.INQUIRY_GUARD) {
    return reply(503, 'NOT_CONFIGURED');
  }

  const contentType = request.headers.get('Content-Type') || '';
  if (!/^application\/json(?:\s*;|$)/i.test(contentType)) {
    return reply(415, 'JSON_REQUIRED');
  }

  const maxBodyBytes = 16384;
  if (Number(request.headers.get('Content-Length')) > maxBodyBytes) {
    return reply(413, 'BODY_TOO_LARGE');
  }

  const reader = request.body?.getReader();
  if (!reader) return reply(400, 'INVALID_INPUT');

  const decoder = new TextDecoder();
  let text = '';
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    size += value.byteLength;
    if (size > maxBodyBytes) {
      await reader.cancel();
      return reply(413, 'BODY_TOO_LARGE');
    }
    text += decoder.decode(value, { stream: true });
  }
  text += decoder.decode();

  let input;
  try {
    input = JSON.parse(text);
  } catch {
    return reply(400, 'INVALID_JSON');
  }
  if (!input || Array.isArray(input) || typeof input !== 'object') {
    return reply(400, 'INVALID_INPUT');
  }

  const data = {};
  for (const [field, maxLength] of Object.entries(limits)) {
    const value = input[field] ?? '';
    if (typeof value !== 'string' || value.length > maxLength) return reply(400, 'INVALID_INPUT');

    // Allow tabs and line breaks in the description.
    const checkedValue = field === 'description' ? value.replace(/[\r\n\t]/g, ' ') : value;
    if (/[\u0000-\u001f\u007f]/.test(checkedValue)) return reply(400, 'INVALID_INPUT');
    data[field] = value.trim();
  }

  if (data.fullName.length < 2 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) ||
    data.description.length < 15 ||
    !services.has(data.service) ||
    (data.phone && !/^[+\d\s()-]{7,20}$/.test(data.phone))) {
    return reply(400, 'INVALID_INPUT');
  }

  if (typeof input.turnstileToken !== 'string' || !input.turnstileToken || input.turnstileToken.length > 2048) {
    return reply(403, 'BOT_CHECK_REQUIRED');
  }

  const key = request.headers.get('Idempotency-Key');
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(key || '')) {
    return reply(400, 'REQUEST_KEY_REQUIRED');
  }

  const ip = request.headers.get('CF-Connecting-IP');
  if (!ip) return reply(503, 'EDGE_REQUIRED');

  // KV limits are best-effort under concurrent/distributed access. Require edge rate rules for a hard cap.
  const ipHash = await digest(env.GUARD_SALT + ip);
  const bucket = 'rate:' + ipHash + ':' + Math.floor(Date.now() / 60000);
  const count = Number(await env.INQUIRY_GUARD.get(bucket) || 0);
  if (count >= 5) return reply(429, 'RATE_LIMITED');
  await env.INQUIRY_GUARD.put(bucket, String(count + 1), { expirationTtl: 120 });

  const fingerprint = await digest(JSON.stringify(data));
  const providerKey = await digest(key + fingerprint);
  const duplicate = 'accepted:' + providerKey;
  const previous = await env.INQUIRY_GUARD.get(duplicate, 'json');
  if (previous) {
    return reply(202, 'ACCEPTED', { accepted: true, reference: previous.reference, duplicate: true });
  }

  const call = (url, options) => transport(url, { ...options, signal: AbortSignal.timeout(8000) });
  try {
    const verification = await call('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        secret: env.TURNSTILE_SECRET,
        response: input.turnstileToken,
        remoteip: ip,
        idempotency_key: key,
      }),
    });
    if (!verification.ok) return reply(503, 'BOT_CHECK_UNAVAILABLE');

    const bot = await verification.json();
    if (bot.success !== true || bot.hostname !== origin.hostname || bot.action !== 'inquiry') {
      return reply(403, 'BOT_CHECK_FAILED');
    }

    const reference = 'FORU-' + providerKey.slice(0, 16).toUpperCase();

    // Send the consultation details to the FORU team.
    const email = await call('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + env.RESEND_API_KEY,
        'Content-Type': 'application/json',
        'Idempotency-Key': providerKey,
      },
      body: JSON.stringify({
        from: env.INQUIRY_FROM,
        to: [env.INQUIRY_TO],
        reply_to: data.email,
        subject: 'FORU consultation ' + reference,
        text: Object.entries(data).map(([field, value]) => field + ': ' + value).join('\n\n'),
      }),
    });
    if (!email.ok) return reply(502, 'PROVIDER_UNAVAILABLE');
    const result = await email.json();
    if (typeof result.id !== 'string' || !result.id) return reply(502, 'INVALID_PROVIDER_RESPONSE');

    // Send the welcome email to the visitor.
    const welcome = await call('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + env.RESEND_API_KEY,
        'Content-Type': 'application/json',
        'Idempotency-Key': 'welcome-' + providerKey,
      },
      body: JSON.stringify({
        from: env.INQUIRY_FROM,
        to: [data.email],
        reply_to: env.INQUIRY_TO,
        subject: 'Welcome to FORU — we received your consultation request',
        html: welcomeHtml({ fullName: data.fullName, service: data.service, reference }),
        text: `Welcome to FORU!\n\nThank you for reaching out about ${data.service}. Our team has received your consultation request and will review it.\n\nYour reference is ${reference}. If you’d like to add anything, just reply to this email.\n\nThe FORU team`
      })
    });
    if (!welcome.ok) return reply(502, 'PROVIDER_UNAVAILABLE');
    const receipt = await welcome.json();
    if (typeof receipt?.id !== 'string' || !receipt.id) return reply(502, 'INVALID_PROVIDER_RESPONSE');

    // Provider acceptance is not proof of inbox delivery. No customer data is retained in KV.
    await env.INQUIRY_GUARD.put(duplicate, JSON.stringify({ reference }), { expirationTtl: 86400 });
    return reply(202, 'ACCEPTED', { accepted: true, reference });
  } catch {
    return reply(503, 'TEMPORARILY_UNAVAILABLE');
  }
}

export async function onRequest({ request, env }) {
  try {
    return await handleInquiry(request, env);
  } catch {
    return reply(503, 'TEMPORARILY_UNAVAILABLE');
  }
}
