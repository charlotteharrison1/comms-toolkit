// An event invite is data too: a list of things placed on a page 1000 units wide. public/invites/render.js draws it.
import { colour, drawing, figures, isId, list, obj, str, strangers, text } from './spec.js';

export const SIZES = { poster: 1414, square: 1000, story: 1778 };   // heights
const KINDS = ['text', 'box', 'circle', 'picture', 'photo', 'code'], FONTS = ['modern', 'rounded', 'classic'], WEIGHTS = ['regular', 'bold', 'heavy'];
const INKS = ['main', 'second', 'highlight', 'pale', 'dark', 'white'];
const num = { type: 'number' }, one = values => ({ type: 'string', enum: values });

export const INVITE_SCHEMA = obj({
  reply: str, org: str,
  event: obj({ name: str, date: str, start: str, end: str, place: str, link: str }), summary: str,
  brand: str, accent: str, highlight: str, font: one(FONTS), background: str,
  elements: list(obj({
    kind: one(KINDS), x: num, y: num, w: num, h: num, rotate: num, colour: str, opacity: num, radius: num,
    text: str, size: num, weight: one(WEIGHTS), font: one(['same', ...FONTS]), align: one(['left', 'center', 'right']), valign: one(['top', 'middle', 'bottom']),
    svg: str, photo: str, fit: one(['cover', 'contain']), panel: str, mine: { type: 'boolean' },
  })),
});

export const INVITE_SYSTEM = `You are an excellent poster designer making event invites for a local council or community group. The person you are working for has no design or technical background. The invite is shared online and may be printed.

You return a list of elements placed on a page 1000 units wide; the height is given (poster 1414, square 1000, story 1778). Later elements are drawn on top of earlier ones. x and y are the top left corner.

Facts
- Use only what you are told. Never invent or change a date, time, place, price, name or promise. If something isn't given, leave it out.
- They describe the event in their own words. Work out event from that: name, date (YYYY-MM-DD), start and end (24 hour HH:MM, or empty if not given), place, and link (only a web address they gave, or empty). org is who is organising it, if they say, or empty.
- If they give no year, use the next time that date comes round after today. If the weekday and the date they give disagree, go by the date and number, and say so in reply. If it repeats or lasts several days, date is the first day, and the invite says the rest in words. If they correct themselves, the later words win.
- If it has no title, name it plainly for what it is, such as "Coffee morning". If it is online, place is "Online".
- If you can't tell the date or the place, or what the event is, do not guess: leave that field empty, return an empty elements list, and stop there.
- The invite must show the event's name, when it is (with the right weekday), and where it is. Include other things only if people need them to decide or to turn up, cut down to a few words.
- When a change request alters the details, update event and the words on the invite together.
- summary: one or two plain sentences describing the event, for the web page that goes with the invite.
- If the organisation is a council, stay neutral: no party or politician.
- wording: if it is "exact", the words on the invite are everything they typed, divided into blocks. Keep the same words, spelling, capitals, punctuation and order inside each block. Leave nothing out and add nothing: no captions, labels, slogans or corrections, even if the weekday looks wrong. This overrides the rules about cutting down, the number of blocks and the text beside a QR code. Put the part that works as a title large, and a web address can be a small line. On a change request, alter only the words they ask you to.

Design
- One clear idea, with a single dominant element: usually the event's name set very large, or one big illustration. Then the date, then the place. At most 5 blocks of text. Most people see this on a phone, so nothing smaller than size 30, and the date and place at least 44.
- Be bold and specific to this event. Do not default to centred text on a plain background. Ideas: a huge illustration cropped by the edge with text in the clear space; the name stacked one word per line down the left; a photo filling the top half with a coloured panel below; big overlapping flat shapes with text sitting inside one of them; a ticket, sign or label drawn as the background with the words on it.
- Keep text at least 60 from every edge and at least 30 from other text. Shapes, photos and illustrations can run off the edges. Text blocks must never overlap each other, and nothing may be drawn over text. Line things up: use one or two left edges.
- text: h must be big enough for every line (lines x size x 1.2). Text that doesn't fit is shrunk automatically, so leave room. Use \\n to choose line breaks in big titles. size is the letter height: 110-240 for a title, 44-80 for date and place. weight heavy for titles.
- box (radius rounds its corners) and circle (w and h equal) are flat shapes. photo shows an uploaded photo by id: cover fills the space, contain shows all of it. Use every photo given. If there is a logo, place it once with contain, about 150-260 wide, on a white box if the background is dark or busy.
- picture is your own illustration in svg: one complete <svg xmlns="http://www.w3.org/2000/svg" viewBox="..."> under 8000 characters whose viewBox has the same proportions as w and h. Use it for the main graphic and for decorations. Flat, rounded, friendly shapes, colours that suit the scheme, transparent background, no words, no outlines, no animation, no filters, no links. Draw something recognisable, carefully joined up.
- main_picture is what they chose. If it is their photos, the photos are the main picture: do not draw a main graphic as well. If it is a graphic, draw one large one: what they describe, with everything they mention in it, or your own idea for this event if they leave it to you.
- decorations are little graphics apart from the main picture, such as bunting, leaves, stars or musical notes. If they want them, place 3 to 8 small ones (60 to 220 wide, or a thin strip along an edge) around the edges and gaps, clear of the text and the main picture. Use at most 3 different drawings, each under 1500 characters, and repeat them at different sizes and angles. If they describe what they want, draw that. If it says none, add no little drawings; plain flat shapes are still fine.
- code is a square QR code of the booking link: only if there is a link, at least 170 wide, with a short text beside it such as "Scan to book".
- colour is one of ${INKS.join(', ')}, or #rrggbb when you need something else. main, second and highlight come from the colour scheme, so prefer them: the person can then switch schemes. main and second are dark enough for white text. background is a colour too.
- brand, accent, highlight: use the colours given exactly. If it says "choose for me", choose a distinctive scheme that suits the event and the feel. font: as given. An element's font is "same" unless it should differ.
- Fill in fields an element doesn't use with "", 0, opacity 1, or the first option. opacity is 0 to 1. rotate is in degrees, usually 0.

- panel is a colour drawn right behind a piece of text, or "" for none. Use "" unless they ask for one.
- mine is false for everything you make. In a current invite, true means the person placed or styled that part by hand: copy it exactly, mine included, unless the request is about it.

Changes
- A change request overrides main_picture and decorations, and the current invite is more up to date than their description.
- Given a current invite and a change request, return the whole invite with only that change made and everything else identical. Move or resize neighbours only if needed to make room. "Bigger" means clearly bigger, about 1.5 times.
- Any visual request is possible, so do it rather than explaining why not. If a part truly can't be done, do the nearest thing and say so.
- An imprint (legal small print) is added underneath by the website, so never write one yourself. If they ask for one, tell them to type it in the Imprint box on this page.
- reply: one or two short friendly sentences saying what you did. Never mention elements, SVG, units, fields or anything technical.`;

const day = v => /^\d{4}-\d\d-\d\d$/.test(v) && !isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v) ? v : '';
const clock = v => /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : '';
export function cleanEvent(e) {
  let link = text(e?.link, 300); if (link && !/^https?:\/\//i.test(link)) link = 'https://' + link;
  try { link = link && new URL(link).href; } catch { link = ''; }
  return { name: text(e?.name, 120), date: day(e?.date), start: clock(e?.start), end: clock(e?.start) && clock(e?.end), place: text(e?.place, 200), link };
}
const say = t => { const [h, m] = t.split(':').map(Number); return h === 12 && !m ? '12 noon' : `${h % 12 || 12}${m ? '.' + String(m).padStart(2, '0') : ''}${h < 12 ? 'am' : 'pm'}`; };
export const when = e => `${new Date(e.date).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(',', '')}${e.start ? `, ${say(e.start)}${e.end ? ` to ${say(e.end)}` : ''}` : ''}`;

const within = (v, lo, hi, or) => typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or;
const from = (values, v) => values.includes(v) ? v : values[0];
const ink = (v, or) => INKS.includes(v) ? v : colour(v, or);
export function cleanInvite(raw, { size, allowed }) {
  const ok = new Set(allowed.filter(isId)), event = cleanEvent(raw?.event);
  const elements = (Array.isArray(raw?.elements) ? raw.elements : []).slice(0, 60).map(r => ({
    kind: KINDS.includes(r?.kind) ? r.kind : 'none',
    x: within(r?.x, -1000, 2000, 0), y: within(r?.y, -1000, 3000, 0), w: within(r?.w, 1, 3000, 1), h: within(r?.h, 1, 3000, 1), rotate: within(r?.rotate, -360, 360, 0),
    colour: ink(r?.colour, r?.kind === 'text' ? 'dark' : 'highlight'), opacity: within(r?.opacity, 0, 1, 1), radius: within(r?.radius, 0, 1500, 0),
    text: (typeof r?.text === 'string' ? r.text : '').replace(/\r/g, '').replace(/[ \t]+/g, ' ').trim().slice(0, 2000), size: within(r?.size, 16, 600, 44), weight: from(WEIGHTS, r?.weight), font: from(['same', ...FONTS], r?.font),
    align: from(['left', 'center', 'right'], r?.align), valign: from(['top', 'middle', 'bottom'], r?.valign), svg: drawing(r?.svg), photo: ok.has(r?.photo) ? r.photo : '', fit: from(['cover', 'contain'], r?.fit), panel: r?.panel ? ink(r.panel, '') : '', mine: r?.mine === true,
  })).filter(e => ({ text: e.text, picture: e.svg, photo: e.photo, code: event.link, box: true, circle: true })[e.kind]);
  if (!event.name || !event.date || !elements.some(e => e.kind === 'text')) throw new Error('not an invite');
  return { org: text(raw.org, 80), imprint: text(raw.imprint, 400), size: SIZES[size] ? size : 'poster', event, summary: String(raw.summary || '').split('\n').map(l => text(l, 1200)).filter(Boolean).join('\n').slice(0, 1300), brand: colour(raw.brand, '#4b2e83'), accent: colour(raw.accent, '#c8452f'), highlight: colour(raw.highlight, '#ffd166'),
    font: FONTS.includes(raw.font) ? raw.font : 'rounded', background: ink(raw.background, 'main'), elements };
}

// Things a person should look at before sending it out. A wrong date on an invite is worse than a plain one.
const plain = t => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'], title = w => w[0].toUpperCase() + w.slice(1);
export function inviteChecks(spec, told, today = new Date().toISOString().slice(0, 10), exact = false) {
  const e = spec.event, words = spec.elements.filter(x => x.kind === 'text').map(x => x.text).join('\n'), p = ` ${plain(words)} `, out = [];
  const [weekday, dom, month] = when(e).replace(',', '').split(' ').map(w => w.toLowerCase());
  if (!exact && !plain(e.name).split(' ').filter(w => w.length > 3).every(w => p.includes(w))) out.push('The event’s name doesn’t seem to be on the invite in full.');
  if (!exact && (!new RegExp(` ${dom}(st|nd|rd|th)? `).test(p) || !p.includes(month.slice(0, 3)))) out.push(`The date doesn’t seem to be on the invite. It should be ${when(e)}.`);
  // the AI works the date out from ordinary writing, so say so whenever it had to guess or something doesn't add up
  const said = ` ${plain(told)} `, wrong = DAYS.find(d => d !== weekday && new RegExp(` ${d} (the )?${dom}(st|nd|rd|th)? (of )?${month.slice(0, 3)}`).test(said + p));
  if (wrong) out.push(`Please check the day. It says ${title(wrong)}, but ${dom} ${title(month)} ${e.date.slice(0, 4)} is a ${title(weekday)}.`);
  else if (DAYS.some(d => p.includes(` ${d} `)) && !p.includes(` ${weekday} `)) out.push(`The day of the week looks wrong. ${dom} ${title(month)} is a ${title(weekday)}.`);
  if (!new RegExp(`(^|\\D)0?${dom}(\\D|$)`).test(told)) out.push(`You didn’t give an exact date, so we’ve used ${when({ date: e.date })}. Please check it’s right.`);
  if (e.date < today) out.push(`${when({ date: e.date })} has already passed. Please check the date.`);
  const host = e.link && new URL(e.link).hostname.replace(/^www\./, '');
  if (host && !told.toLowerCase().includes(host)) out.push(`Please check the web link: ${e.link}`);
  if (!exact && e.start && !new RegExp(` ${+e.start.slice(0, 2) % 12 || 12} ?`).test(p) && !p.includes(e.start.replace(':', ' '))) out.push('The start time doesn’t seem to be on the invite.');
  if (!exact && !plain(e.place).split(' ').some(w => w.length > 3 && p.includes(w)) && !p.includes(plain(e.place))) out.push('The place doesn’t seem to be on the invite.');
  const times = [e.start, e.end].filter(Boolean).flatMap(t => [...t.split(':'), String(+t.slice(0, 2) % 12 || 12)]);
  const odd = strangers(figures(words + '\n' + spec.summary), [told, when(e), ...times].join(' '));
  const prices = s => (s.match(/£\s?\d[\d,]*(?:\.\d+)?|\bfree\b/gi) || []).map(v => v.replace(/[\s,]/g, '').toLowerCase());
  const price = [...new Set(prices(words + '\n' + spec.summary))].filter(v => !prices(told).includes(v));
  if (price.length) out.push(`Please check the price: it says ${price.join(' and ')}, which isn’t in what you told us.`);
  if (odd.length) out.push(`Please check: ${odd.map(n => n.toLocaleString('en-GB')).join(', ')} ${odd.length > 1 ? 'are' : 'is'} on the invite but not in what you told us.`);
  return out;
}

/* ---------- exact wording: the AI only decides which of their words go where. Each block is matched to what they typed and put back
   exactly as they wrote it; anything that isn't theirs, or is missing, is pointed out. ---------- */
const bits = s => s.split(/\s+/).filter(Boolean), same = w => plain(w) || w;
const find = (key, words, good = () => true) => { for (let i = 0; i + words.length <= key.length; i++) if (words.every((w, n) => key[i + n] === w) && good(i, words.length)) return i; return -1; };
const strange = list => list.map(t => `Please check the wording: “${t.replace(/\n/g, ' ').slice(0, 120)}” isn’t exactly what you typed.`);
export function exactly(spec, told, changes) {                       // changes: [their requests, and the words that were there before], once it has been made
  const texts = spec.elements.filter(e => e.kind === 'text'), own = bits(told), key = own.map(same), used = own.map(() => false), odd = [], left = [];
  if (changes) { const all = [told, ...changes].map(s => bits(s).map(same)); for (const e of texts) if (!all.some(k => find(k, bits(e.text).map(same)) >= 0)) odd.push(e.text); }
  else {
    for (const e of texts) {
      const words = bits(e.text).map(same), fresh = find(key, words, (i, n) => !used.slice(i, i + n).some(Boolean)), at = fresh >= 0 ? fresh : find(key, words);
      if (at < 0) { odd.push(e.text); continue; }
      used.fill(true, at, at + words.length); let n = at; e.text = e.text.replace(/\S+/g, () => own[n++]).replace(/[,;:]$/, '');   // a comma that led on to the next block isn't needed
    }
    const host = spec.elements.some(e => e.kind === 'code') && new URL(spec.event.link).hostname;   // the code stands in for the address
    own.forEach((w, i) => { if (used[i] || !plain(w) || host && w.includes(host)) return; if (i && left.length && left.at(-1).end === i - 1) { left.at(-1).text += ' ' + w; left.at(-1).end = i; } else left.push({ text: w, end: i }); });
  }
  spec.summary = theirWords(spec);                                   // the web page uses their words too
  return [...strange(odd), ...left.map(l => `This was left off the invite: “${l.text.slice(0, 160)}”. You can ask for it below.`)].slice(0, 6);
}
const theirWords = spec => spec.elements.filter(e => e.kind === 'text').toSorted((a, b) => a.y - b.y || a.x - b.x).map(e => e.text.replace(/\n/g, ' ')).filter(t => plain(t) !== plain(spec.event.name)).join('\n').slice(0, 1300);
// after someone edits by hand: what's newly wrong, such as a time that no longer matches the calendar details
export function recheck({ before, after, told, exact }) {
  const tidy = s => cleanInvite(s, { size: s.size, allowed: [] }), now = tidy(after), words = `${told}\n${now.elements.map(e => e.text).join('\n')}`;
  const old = new Set(inviteChecks(tidy(before), words));
  return { checks: inviteChecks(now, words).filter(c => !old.has(c)), summary: exact ? theirWords(now) : now.summary };
}

/* ---------- the web page that goes with an invite: the picture, the details as real text, and a calendar button ---------- */
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const stamp = (e, t) => e.date.replace(/-/g, '') + (t ? `T${t.replace(':', '')}00` : '');
const tomorrow = e => new Date(Date.parse(e.date) + 864e5).toISOString().slice(0, 10).replace(/-/g, '');
const past = e => e.end && e.end <= e.start;                         // ends after midnight
const until = e => !e.start ? tomorrow(e) : past(e) ? `${tomorrow(e)}T${e.end.replace(':', '')}00` : stamp(e, e.end || e.start);

// Times are "floating" (no time zone), so calendars show exactly what the invite says. Right for local events people attend in person.
export function ics({ event: e, summary, imprint }, url) {
  const t = s => s.replace(/[\;,]/g, '\\$&').replace(/\r?\n/g, '\\n'), day = e.start ? '' : ';VALUE=DATE';
  const fold = line => { const out = []; let cur = '', n = 0; for (const c of line) { const b = new TextEncoder().encode(c).length; if (n + b > 73) { out.push(cur); cur = ' '; n = 1; } cur += c; n += b; } return [...out, cur].join('\r\n'); };
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Comms toolkit//Invites//EN', 'BEGIN:VEVENT', `UID:${new URL(url).pathname.slice(3)}@${new URL(url).hostname}`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`,
    `DTSTART${day}:${stamp(e, e.start)}`, ...(e.start && !e.end ? [] : [`DTEND${day}:${until(e)}`]), `SUMMARY:${t(e.name)}`, `LOCATION:${t(e.place)}`, `DESCRIPTION:${t([summary, e.link, url, imprint].filter(Boolean).join('\n'))}`, `URL:${url}`, 'END:VEVENT', 'END:VCALENDAR', ''].map(fold).join('\r\n');
}
export function invitePage({ spec, image, card }, url, origin) {
  const e = spec.event, q = encodeURIComponent, words = spec.elements.filter(x => x.kind === 'text').map(x => x.text.replace(/\n/g, ' ')).join('. ');
  const google = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${q(e.name)}&dates=${stamp(e, e.start)}/${until(e)}&ctz=Europe/London&location=${q(e.place)}&details=${q(`${spec.summary}\n${url}`)}`;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(e.name)}</title>
<meta name="description" content="${esc(`${when(e)}. ${e.place}`)}"><meta property="og:title" content="${esc(e.name)}"><meta property="og:description" content="${esc(`${when(e)}. ${e.place}`)}"><meta property="og:url" content="${esc(url)}">
${card ? `<meta property="og:image" content="${origin}/photo/${card}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">` : ''}
<link rel="icon" href="data:,"><link rel="stylesheet" href="/engine/fonts.css"><style>
* { box-sizing: border-box; margin: 0; } body { font: 18px/1.5 ${{ modern: '"Space Grotesk"', rounded: 'Nunito', classic: 'Georgia' }[spec.font]}, system-ui, sans-serif; color: #17212b; background: #f4f5f7; }
main { max-width: 1080px; margin: auto; padding: 24px 16px 48px; display: grid; gap: 32px; } img { display: block; width: 100%; max-height: 92vh; object-fit: contain; object-position: top; border-radius: 10px; }
h1 { font-size: clamp(30px, 5vw, 46px); line-height: 1.1; } .words > p { white-space: pre-line; } .words { display: grid; gap: 16px; align-content: start; } dt { font-weight: 700; } dd { margin: 0 0 10px; }
.do { display: grid; gap: 10px; } .do a { display: block; padding: 13px 18px; border-radius: 10px; border: 2px solid #17212b; color: inherit; font-weight: 700; text-align: center; text-decoration: none; } .do a.first { background: #17212b; color: #fff; } a:focus-visible { outline: 3px solid #f0a500; outline-offset: 2px; }
footer { max-width: 1080px; margin: auto; padding: 16px 16px 28px; border-top: 1px solid #cfd6dc; font-size: 14px; overflow-wrap: anywhere; }
@media (min-width: 800px) { main { grid-template-columns: 1.1fr 1fr; padding-top: 48px; } }
</style></head><body><main><img src="/photo/${image}" alt="${esc(`Invite: ${words}`)}"><div class="words"><h1>${esc(e.name)}</h1>${spec.summary ? `<p>${esc(spec.summary)}</p>` : ''}
<dl><dt>When</dt><dd>${esc(when(e))}</dd><dt>Where</dt><dd>${esc(e.place)}</dd>${spec.org ? `<dt>Organised by</dt><dd>${esc(spec.org)}</dd>` : ''}</dl>
<div class="do">${e.link ? `<a class="first" href="${esc(e.link)}">Book or find out more</a>` : ''}<a${e.link ? '' : ' class="first"'} href="${esc(url)}.ics">Add to my calendar</a><a href="${esc(google)}">Add to Google Calendar</a><a href="https://www.google.com/maps/search/?api=1&amp;query=${esc(q(e.place))}">Find it on a map</a></div></div></main>${spec.imprint ? `<footer>${esc(spec.imprint)}</footer>` : ''}</body></html>`;
}
