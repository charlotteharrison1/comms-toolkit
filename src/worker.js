import { Buffer } from 'node:buffer';
import { clean, isId, isSlug, slugFor, SCHEMA, SYSTEM, text, unknownFigures } from './spec.js';
import { cleanEvent, cleanInvite, exactly, ics, inviteChecks, invitePage, INVITE_SCHEMA, INVITE_SYSTEM, recheck, SIZES, when } from './invite.js';

class Oops extends Error { constructor(status, message) { super(message); this.status = status; } }   // message is shown to the officer
const AI_DOWN = 'The AI service didn’t answer properly. Nothing is lost: please try again in a minute.';

export default {
  async fetch(req, env) {
    const { pathname: path, origin } = new URL(req.url);
    try {
      // public: finished pages, their photos and the code that draws them
      const pub = path.match(/^\/(w|i|photo)\/([a-z0-9-]+)(\.ics)?\/?$/);
      if (pub && ['GET', 'HEAD'].includes(req.method)) return pub[1] === 'w' ? await published(env, pub[2], origin) : pub[1] === 'i' ? await invited(env, pub[2], origin, pub[3]) : await photo(env, pub[2]);
      if (path.startsWith('/engine/')) return env.ASSETS.fetch(req);

      // everything else needs the password, because it spends money and changes pages
      if (!env.APP_PASSWORD) throw new Oops(500, 'No password has been set up. Set APP_PASSWORD.');
      if (!await allowed(req, env)) return new Response('Please enter the password.', { status: 401, headers: { 'www-authenticate': 'Basic realm="Comms toolkit", charset="UTF-8"' } });
      if (path === '/preview') return page(null);
      if (req.method === 'GET') return env.ASSETS.fetch(req);
      if (req.headers.get('origin') !== origin) throw new Oops(403, 'Request blocked.');
      if (path === '/api/photo' && req.method === 'POST') return Response.json(await upload(req, env));
      if (path === '/api/make' && req.method === 'POST') return Response.json(await make(await body(req), env));
      if (path === '/api/invite' && req.method === 'POST') return Response.json(await makeInvite(await body(req), env));
      if (path === '/api/check' && req.method === 'POST') { const b = await body(req); try { return Response.json(recheck(b)); } catch { return Response.json({ checks: [] }); } }   // no AI, so free
      if (path === '/api/publish' && req.method === 'POST') return Response.json(await publish(await body(req), env));
      if (path === '/api/unpublish' && req.method === 'POST') return Response.json(await unpublish(await body(req), env));
      throw new Oops(404, 'Not found.');
    } catch (e) {
      if (!(e instanceof Oops)) console.error(e);
      return Response.json({ error: e instanceof Oops ? e.message : 'Something went wrong. Please try again.' }, { status: e.status || 500 });
    }
  },
};

async function allowed(req, env) {
  const m = (req.headers.get('authorization') || '').match(/^Basic (.+)$/);
  if (!m) return false;
  const given = Buffer.from(m[1], 'base64').toString(), hash = s => crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return crypto.subtle.timingSafeEqual(await hash(given.slice(given.indexOf(':') + 1)), await hash(env.APP_PASSWORD));
}

async function body(req) {
  const t = await req.text();
  if (t.length > 300_000) throw new Oops(413, 'That’s too much text for one Wrapped.');
  try { return JSON.parse(t); } catch { throw new Oops(400, 'Something went wrong sending that. Please try again.'); }
}

/* ---------- photos: already shrunk by the browser ---------- */
async function upload(req, env) {
  if (+req.headers.get('content-length') > 3e6) throw new Oops(413, 'That photo is too big.');
  const buf = Buffer.from(await req.arrayBuffer());
  if (buf.length > 3e6) throw new Oops(413, 'That photo is too big.');
  const type = buf.subarray(0, 3).toString('hex') === 'ffd8ff' ? 'image/jpeg' : buf.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' ? 'image/png' : null;
  if (!type) throw new Oops(400, 'That file isn’t a photo we can use. Please try a JPG or PNG.');
  const id = crypto.randomUUID();
  await env.STORE.put('photo:' + id, buf, { metadata: { type } });
  return { id };
}
async function photo(env, id) {
  const { value, metadata } = await env.STORE.getWithMetadata('photo:' + id, 'arrayBuffer');
  if (!value) return new Response('Not found', { status: 404 });
  return new Response(value, { headers: { 'content-type': metadata.type, 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' } });
}

/* ---------- the AI ---------- */
// photos, in the form the AI can look at
async function seen(env, ids, photos) {
  const parts = [];
  for (const id of ids) {
    const { value, metadata } = await env.STORE.getWithMetadata('photo:' + id, 'arrayBuffer');
    if (value) parts.push({ type: 'text', text: `Photo ${id}: ${photos.find(p => p.id === id)?.label || '(no label)'}` }, { type: 'image_url', image_url: { url: `data:${metadata.type};base64,${Buffer.from(value).toString('base64')}` } });
  }
  return parts;
}
// check turns the raw answer into something safe to use, and throws if it can't
async function ask(env, { system, schema, content }, check) {
  if (!env.OPENROUTER_API_KEY) throw new Oops(500, 'The AI isn’t connected yet. Set OPENROUTER_API_KEY.');
  try {
    const res = await fetch(env.AI_URL || 'https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST', signal: AbortSignal.timeout(150_000),
      headers: { authorization: `Bearer ${env.OPENROUTER_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        model: env.MODEL, max_tokens: 24000, provider: { require_parameters: true },
        messages: [{ role: 'system', content: system }, { role: 'user', content }],
        response_format: { type: 'json_schema', json_schema: { name: 'design', strict: true, schema } },
      }),
    });
    if (!res.ok) throw new Error(`AI ${res.status}: ${(await res.text()).slice(0, 500)}`);
    const answer = await res.json(), u = answer.usage || {};
    console.log(`AI: ${env.MODEL}, ${u.prompt_tokens} tokens in, ${u.completion_tokens} out, $${u.cost ?? '?'}`);   // costs only, never what people wrote
    if (answer.choices[0].finish_reason === 'length') throw new Error('AI answer was cut short');
    return check(JSON.parse(answer.choices[0].message.content));
  } catch (e) { if (e instanceof Oops) throw e; console.error(e); throw new Oops(502, AI_DOWN); }
}

/* ---------- a new Wrapped, or a change to one ---------- */
async function make(b, env) {
  const org = String(b.org || '').trim(), changes = (Array.isArray(b.changes) ? b.changes : []).map(c => String(c).slice(0, 1000)).slice(-60);
  const told = String(b.told || '').trim();
  const photos = (Array.isArray(b.photos) ? b.photos : []).filter(p => isId(p?.id)).slice(0, 12).map(p => ({ id: p.id, label: String(p.label || '').trim().slice(0, 200) }));
  if (!org) throw new Oops(400, 'Please tell us the name of your organisation.');
  if (!told) throw new Oops(400, 'Please tell us what you achieved this year.');
  if (told.length > 20_000) throw new Oops(413, 'That’s a bit too much text. Please paste just the achievements, up to about 3,000 words.');
  const extra = (Array.isArray(b.newPhotos) ? b.newPhotos : []).filter(isId).slice(0, 3);
  const given = photos.map(p => p.id), shown = (b.spec?.scenes || []).flatMap(s => s.photos || []).map(p => p.id).filter(isId);
  const changing = !!b.spec && changes.length > 0, look = changing ? extra : given;   // only show it photos it hasn't seen

  const brief = { organisation: org, year: b.year, colours: b.look?.auto ? 'choose for me' : { brand: b.look?.brand, accent: b.look?.accent, highlight: b.look?.highlight }, font: b.look?.font, decor: b.look?.decor, opening: b.opening === null || b.opening === undefined ? 'no opening' : String(b.opening).trim().slice(0, 1000) || 'their name in letter tiles that burst apart', feel: String(b.feel || '').slice(0, 500), photos };
  const content = [{ type: 'text', text: `About them:\n${JSON.stringify(brief, null, 1)}\n\nWhat they achieved, in their words:\n<achievements>\n${told}\n</achievements>` }];
  content.push(...await seen(env, look, photos));
  content.push({ type: 'text', text: changing
    ? `Current Wrapped:\n${JSON.stringify({ ...b.spec, imprint: undefined, intro: b.spec.intro ? { show: true, ...b.spec.intro } : { show: false } })}\n\nEarlier change requests, already done:\n${JSON.stringify(changes.slice(0, -1))}\n${extra.length ? `\nNew photos added with this request: ${extra.join(', ')}\n` : ''}${b.viewing ? `\nPage they are looking at now (what "this page" means): ${String(b.viewing).slice(0, 300)}\n` : ''}\nMake this change now:\n${changes.at(-1)}`
    : 'Make their Wrapped.' });

  const out = await ask(env, { system: SYSTEM, schema: SCHEMA, content }, a => ({ ...a, spec: clean(a, { org, logo: b.logo, allowed: [...given, ...shown, ...extra] }) }));

  const used = new Set(out.spec.scenes.flatMap(s => s.photos.map(p => p.id)));
  return {
    spec: out.spec, reply: String(out.reply || 'Done.').slice(0, 600),
    figures: unknownFigures(out.spec, [org, b.year, told, ...photos.map(p => p.label), ...changes].join('\n')),
    unusedPhotos: look.filter(id => !used.has(id)).length,
  };
}

/* ---------- a new event invite, or a change to one ---------- */
async function makeInvite(b, env) {
  const changes = (Array.isArray(b.changes) ? b.changes : []).map(c => String(c).slice(0, 1000)).slice(-60), told = String(b.told || '').trim().slice(0, 6000);
  const changing = !!b.spec && changes.length > 0, size = SIZES[b.size] ? b.size : 'poster', ownPhotos = b.picture?.kind === 'photos', idea = text(b.picture?.idea, 1000);
  if (!told) throw new Oops(400, 'Please describe your event.');
  if (!changing && b.exact && told.length > 1200) throw new Oops(400, 'That’s a lot of words to fit on an invite. Please cut it down to about 200 words, or untick “Use my exact wording”.');
  const photos = (ownPhotos && Array.isArray(b.photos) ? b.photos : []).filter(p => isId(p?.id)).slice(0, 4).map(p => ({ id: p.id, label: text(p.label, 200) }));
  const extra = (Array.isArray(b.newPhotos) ? b.newPhotos : []).filter(isId).slice(0, 3), logo = isId(b.logo) ? b.logo : null;
  const shown = (b.spec?.elements || []).map(e => e.photo).filter(isId), look = changing ? extra : photos.map(p => p.id);
  if (!changing && ownPhotos && !photos.length) throw new Oops(400, 'Please add at least one photo, or choose to generate a graphic.');
  if (!changing && !ownPhotos && !idea && !b.picture?.auto) throw new Oops(400, 'Please describe the graphic you’d like, or tick “Choose a graphic for me”.');
  const brief = { wording: b.exact ? 'exact' : 'yours: write it well, from what they tell you', today: when({ date: new Date().toISOString().slice(0, 10) }), main_picture: ownPhotos ? 'their photos' : { graphic: b.picture?.auto || !idea ? 'your own idea' : idea }, decorations: b.decor?.on ? text(b.decor.idea, 500) || 'yes, your own idea' : 'none', size: { name: size, width: 1000, height: SIZES[size] }, logo: logo || 'none',
    colours: b.look?.auto ? 'choose for me' : { brand: b.look?.brand, accent: b.look?.accent, highlight: b.look?.highlight }, font: b.look?.font, feel: text(b.feel, 500), photos };
  const content = [{ type: 'text', text: `What they chose:\n${JSON.stringify(brief, null, 1)}\n\nTheir event, in their words:\n<event>\n${told}\n</event>` }, ...await seen(env, look, photos),
    { type: 'text', text: changing
      ? `Current invite:\n${JSON.stringify({ ...b.spec, imprint: undefined })}\n\nEarlier change requests, already done:\n${JSON.stringify(changes.slice(0, -1))}\n${extra.length ? `\nNew photos added with this request: ${extra.join(', ')}\n` : ''}${b.viewing ? `\nThe part they have picked (what "this" means): ${text(b.viewing, 300)}\n` : ''}\nMake this change now:\n${changes.at(-1)}`
      : 'Design their invite.' }];
  const out = await ask(env, { system: INVITE_SYSTEM, schema: INVITE_SCHEMA, content },
    a => {
      const e = cleanEvent(a.event), missing = [!e.name && 'what the event is', !e.date && 'the date', !e.place && 'where it is'].filter(Boolean);
      if (missing.length) throw new Oops(400, `We couldn’t tell ${missing.join(' or ')}. Please add it ${changing ? 'to your request' : 'to your description'} and try again.`);
      return { reply: a.reply, spec: cleanInvite(a, { size, allowed: [...photos.map(p => p.id), ...shown, ...extra, logo] }) };
    });
  if (!changing) for (const e of out.spec.elements) e.mine = false;  // nobody has touched it yet
  const wording = b.exact ? exactly(out.spec, told, changing && [...changes, ...(b.spec.elements || []).map(e => String(e.text || ''))]) : [];
  const used = new Set(out.spec.elements.map(e => e.photo));
  return { spec: out.spec, reply: String(out.reply || 'Done.').slice(0, 600), checks: [...wording, ...inviteChecks(out.spec, [told, ...photos.map(p => p.label), ...changes].join('\n'), undefined, !!b.exact)], unusedPhotos: look.filter(id => !used.has(id)).length };
}

/* ---------- share links. The key stays in the browser that published, so only it can change or remove the page ---------- */
const SHELF = { wrapped: 'page:', invite: 'invite:' };
async function owned(env, { kind = 'wrapped', id, key }) {
  if (!Object.hasOwn(SHELF, kind)) throw new Oops(400, 'Something went wrong. Please try again.');
  const old = isSlug(id) && await env.STORE.get(SHELF[kind] + id, 'json');
  if (!old) return null;
  if (old.key !== key) throw new Oops(403, 'This page was published from a different computer, so it can’t be changed from here.');
  return old;
}
async function publish(b, env) {
  const old = await owned(env, b), key = old ? old.key : crypto.randomUUID(), kind = b.kind || 'wrapped';
  let spec, id = b.id;
  try {
    spec = kind === 'invite' ? cleanInvite(b.spec, { size: b.spec.size, allowed: b.spec.elements.map(e => e.photo).filter(isId) })
      : clean(b.spec, { org: b.spec.org, logo: b.spec.logo, allowed: b.spec.scenes.flatMap(s => s.photos.map(p => p.id)).filter(isId) });
    if (kind === 'invite' && !isId(b.image)) throw new Error('no picture');
  } catch { throw new Oops(400, 'There’s nothing to publish yet.'); }
  const name = kind === 'invite' ? { short: spec.event.name, year: spec.event.date.slice(0, 4) } : spec;
  // a readable address from their name; -2, -3... if someone already has it. An update keeps the address it has, even if the name changes.
  // ponytail: two people claiming the same name in the same minute could collide, because KV isn't transactional; use a Durable Object if this gets busy.
  if (!old) for (let n = 1; id = slugFor(name) + (n > 1 ? `-${n}` : ''), await env.STORE.get(SHELF[kind] + id); n++);
  await env.STORE.put(SHELF[kind] + id, JSON.stringify({ key, spec, card: isId(b.card) ? b.card : null, ...(kind === 'invite' && { image: b.image }) }));
  return { id, key };
}
async function unpublish(b, env) {
  if (await owned(env, b)) await env.STORE.delete(SHELF[b.kind || 'wrapped'] + b.id);
  return { ok: true };
}
const gone = () => new Response('This page isn’t available any more.', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
async function published(env, id, origin) {
  const p = await env.STORE.get('page:' + id, 'json');
  return p ? page(p.spec, p.card && `${origin}/photo/${p.card}`, `${origin}/w/${id}`) : gone();
}
async function invited(env, id, origin, calendar) {
  const p = await env.STORE.get('invite:' + id, 'json'), url = `${origin}/i/${id}`;
  if (!p) return gone();
  return calendar ? new Response(ics(p.spec, url), { headers: { 'content-type': 'text/calendar; charset=utf-8', 'content-disposition': `attachment; filename="${id}.ics"` } })
    : new Response(invitePage(p, url, origin), { headers: pageHeaders });
}

const esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const page = (spec, card, url) => new Response(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${spec ? esc(`${spec.org} Wrapped ${spec.year}`) : 'Preview'}</title>${spec ? `<meta property="og:title" content="${esc(`${spec.org} Wrapped ${spec.year}`)}"><meta property="og:description" content="Our year, all in one scroll."><meta property="og:url" content="${esc(url)}">${card ? `<meta property="og:image" content="${esc(card)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">` : ''}` : ''}
<link rel="icon" href="data:,"><link rel="stylesheet" href="/engine/wrapped.css"></head><body>
${spec ? `<script type="application/json" id="spec">${JSON.stringify(spec).replace(/</g, '\\u003c')}</script>` : ''}<script src="/engine/wrapped.js"></script></body></html>`, { headers: pageHeaders });
const pageHeaders = {
  'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff',
  'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'",
};
