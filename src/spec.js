// A Wrapped is plain data (a "spec"). This file says what the AI may put in one, and checks what comes back.

// type: [when to use it, fixed tone or null]
export const TYPES = {
  homes: ['Little houses fill the screen. Housing only.', 'light'],
  street: ['A street at night whose windows light up one by one. Homelessness, warmth, energy bills, neighbourhoods, community.', 'navy'],
  burst: ['A big number lands with a burst. The default for an impressive number. Needs count. Never for sad or sensitive subjects.', null],
  lights: ['Strings of festoon lights switch on. Festivals, events, culture, celebrations.', 'navy'],
  map: ['Pins drop on a town map. Things in many places. Needs count and labels[0] naming what is counted; optionally count2 and labels[1] for a second kind.', 'light'],
  stamp: ['The heading types itself, then a rubber stamp lands. Declarations, decisions, approvals. Needs a short heading and stamp (1-3 words).', 'navy'],
  contract: ['A contract is stamped then torn in two. Only for ending a contract. labels[0] is who it was between; stamp is one word such as ENDED.', null],
  weights: ['Weights drop on a scale. Only for amounts by weight. Needs count, and suffix as the unit.', 'green'],
  park: ['A sunny park with families. Parks, nature, play areas. labels: up to 3 named places, each shown under a flag.', 'light'],
  battery: ['A battery charges up. Electric vehicles, clean energy, solar.', 'navy'],
  award: ['A rosette. Awards and recognition.', null],
  network: ['Connected points spread out. Partnerships, volunteers, support networks.', 'dark'],
  icons: ['One to three emoji of your choice fill the screen. For any subject without its own artwork: put the matching emoji in icons.', 'light'],
  drawing: ['Your own illustration, drawn as SVG in the svg field, beside the words. Use when nothing above fits the subject well, or when the person asks for a picture of something specific.', null],
  photos: ['One to three uploaded photos fly in beside the words. Use for any achievement that has photos.', null],
};
const TONES = ['brand', 'dark', 'navy', 'accent', 'green', 'light'];
const EXITS = ['burst', 'doors', 'lift', 'slide', 'zoom', 'fade'];
export const FONTS = ['modern', 'rounded', 'classic'], DECOR = ['snow', 'shapes', 'none'], PLACES = ['bottom-left', 'bottom-right', 'top-left', 'top-right'];
const LIMITS = { kicker: 40, over: 30, prefix: 6, suffix: 16, heading: 140, text: 260, stamp: 30 };
const MAX_SCENES = 16;

export const str = { type: 'string' }, list = items => ({ type: 'array', items });
export const obj = properties => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
export const SCHEMA = obj({
  reply: str,
  short: str, year: str, brand: str, accent: str, highlight: str, font: { type: 'string', enum: FONTS }, decor: { type: 'string', enum: DECOR }, intro: obj({ show: { type: 'boolean' }, style: { type: 'string', enum: ['picture', 'tiles'] }, exit: { type: 'string', enum: EXITS }, svg: str, prompt: str }), css: str, thanks: str, sign: str,
  scenes: list(obj({
    type: { type: 'string', enum: Object.keys(TYPES) }, tone: { type: 'string', enum: TONES },
    kicker: str, over: str, prefix: str, count: { type: ['number', 'null'] }, suffix: str, heading: str, text: str,
    count2: { type: ['number', 'null'] }, labels: list(str), stamp: str, icons: list(str), photos: list(obj({ id: str, alt: str })), svg: str, place: { type: 'string', enum: PLACES },
  })),
});

export const SYSTEM = `You turn a local organisation's achievements into a "Wrapped": a playful year-in-review web page people scroll through on their phones. The person you are working for is a council officer or community volunteer with no design or technical background.

You return data; a fixed library of animated scenes draws it. A title page and a thank-you page are added automatically, so never make scenes for those.

Scene types:
${Object.entries(TYPES).map(([k, [d]]) => `- ${k}: ${d}`).join('\n')}

Rules
- Facts: use only what the person told you. Never invent, round, total or convert a number, name, place or date, and never strengthen a claim ("published a plan" is not "delivered"). If there is no number, leave count null and choose a scene that works without one.
- They paste everything in one go: it may be a list, rough notes, an email or part of a report. Work out the separate achievements yourself and ignore anything that isn't one (greetings, headings, admin, future plans). Each achievement is one scene, in the order given. If there are more than 12, choose the 12 residents would care about most and say in reply which you left out.
- Each photo may have a label in the person's own words saying which achievement it belongs to. Match it to that achievement even if the wording differs; if there is no label, judge from the picture. Every uploaded photo must appear once, in the photos scene for its achievement, up to 3 to a scene. If a label describes something not in the text, give it its own photos scene using only what the label says. Use only the photo ids given. Write alt as a short factual description of what is visible; never name or guess the identity, ethnicity, age or health of people.
- Vary the scene types, and avoid the same tone twice in a row. Use each type once, except burst, icons and photos.
- Words: plain, warm British English that a resident would understand. No jargon, hype, exclamation marks or emoji in text. kicker: a 1-3 word topic. heading: under 60 characters, sentence case, no full stop. text: at most one sentence under 110 characters, or empty when the heading says it all.
- The number and heading read as one sentence: over "More than", count 2000, heading "children lifted out of poverty". Do not repeat the number in the heading. Put £ in prefix; %, m or + in suffix, or a unit word such as tonnes.
- Deaths, abuse, poverty, homelessness and similar subjects stay calm and respectful: use street, network, stamp or photos, never burst or joyful emoji.
- If the organisation is a council, stay factual and neutral: credit the council, not a party or politician.
- Use "" or [] or null for fields a scene does not need.
- short: the name people actually use, for the letter tiles on the opening page, at most 24 characters and ideally one or two words. thanks: one warm sentence thanking people. sign: a sign-off such as "From everyone at ...".

Look
- brand, accent, highlight are #rrggbb. brand is the main background, accent the second background, highlight the bright detail colour on top of them. They are darkened or lightened automatically so text stays readable, so pick for feel. font: modern, rounded (friendly) or classic (serif). decor: shapes (confetti, the usual choice), snow (only if they choose it) or none. Nothing should be seasonal or Christmassy unless they ask.
- If colours are given, use exactly those. If they say "choose for me", choose a distinctive scheme that suits the organisation and the feel they describe.

Adjusting how things look
- css is how you make any visual change the other fields don't cover: bigger, smaller, moved, more space, a different colour, hidden, aligned differently. It is added after the normal styles. Leave it empty when first making a Wrapped. Never turn down a visual request because there is no setting for it: write css.
- Keep the css already there and add to or edit it. Only touch what was asked for. Make the change clearly noticeable: "bigger" means about 1.5 times, more if they ask again.
- Every page has a class: page-1 is the first page (organisation's name, "Wrapped", year), page-2 is scenes[0], page-3 is scenes[1] and so on, and page-last is the thank-you page. The opening screen is #intro. Start every selector with one of these, or with main for every page. If pages are added, removed or reordered, renumber the css.
- First page: .hero-org is the name in words, .lab-logo img the logo if there is one, .hero h1 b the word Wrapped, .hero h1 span the year, .g1 .g2 .g3 the background circles, .hint the Swipe arrow. Normal sizes: .hero-org clamp(30px, 5.4vw, 72px) with max-width 20ch, or clamp(44px, 8.2vw, 108px) if the name is 16 characters or fewer, or clamp(26px, 3.8vw, 50px) with max-width 26ch if over 24 (so always write .page-1 .hero-org.hero-org to override); h1 b clamp(52px, 10vw, 128px); h1 span about 88vw wide on phones.
- Other pages: .stage is the whole screen, .copy the block of words, .card the panel behind them (homes, icons, map), .split the two columns. Inside: .kicker topic 13px, .over, .huge the number clamp(76px, 15vw, 180px), h2 heading clamp(32px, 6vw, 72px), .lede sentence clamp(17px, 1.9vw, 21px). Artwork: .estate .street .moon .cloud .lights .map .stamp .contract .scale .parks .pole .flag .land .sun .battery .medal .net .snaps .snap .drawing .sticker .confetti. Last page: .finale h2, .finale .lede, .finale .sign.
- Opening: .pieces the picture, .tiles the letter tiles, .wr the words, .go-hint the button.
- Use font-size, width, translate, scale, margin, color and similar. Do not set transform, opacity or animation: the scrolling uses them. Use clamp() or vw so it fits both a 360px wide phone and a computer; text must never run off the screen. Colours available: var(--brand), var(--teal) main background, var(--berry) second background, var(--gold-l) highlight, var(--snow) pale, var(--ink) dark. No url(), @import or @font-face.
- "The main page", "front page", "title page" and "cover" all mean page-1. The organisation's name there is .hero-org, not short, which is only for the opening.

Opening
- intro is an optional screen before the first page that people tap to open. show is true only if they ask for an opening; otherwise false, with svg and prompt empty.
- They describe it in their own words. style picture: draw what they describe in svg. style tiles: their name in letter tiles, only if they ask for letters or tiles or give no description.
- exit is how it leaves when tapped; choose the closest to what they describe. burst: breaks into pieces that fly apart. doors: splits down the middle and the halves slide away (doors, curtains, gates, books). lift: rises out of view (shutters, lids, balloons). slide: leaves to the right (vehicles, boats, animals, so draw them facing right). zoom: grows towards you until you are through it (windows, tunnels, keyholes). fade: melts away.
- The picture follows the Drawings rules, but always viewBox="0 0 400 400". For doors it must fill the whole square edge to edge and look right cut down the vertical centre line. For the others, draw one large centred object. Their name and "Wrapped" are written on top in the middle for doors, and underneath for the others, so never draw words.
- prompt: the 2-4 word instruction on the button, such as "Tap to open the curtains".

Drawings
- svg is empty unless type is drawing or someone asks for something extra. On a drawing scene it is the main picture. On any other scene it is a small sticker placed in the corner named by place: this is how you add a cat, a bus, a landmark and so on.
- Write one complete <svg xmlns="http://www.w3.org/2000/svg" viewBox="..."> under 6000 characters: flat, rounded, friendly shapes, a few solid colours from the scheme plus natural ones, transparent background, no black outlines, no text, no filters, no scripts or links. Compose carefully so parts join up and nothing floats. Gentle looping CSS animation inside a <style> is welcome, such as a tail swishing. It must be clear on the background of its scene.

When given a current Wrapped and a change request, return the whole Wrapped with only the requested change made and everything else identical. Keep the year, colours, font, decor, intro, css and any svg exactly as they are unless asked to change them. New facts in a change request may be used.
An imprint (legal small print) is added to the last page by the website, so never write one yourself. If they ask for one, tell them to type it in the Imprint box on this page.
reply: one or two short friendly sentences saying what you did. Do what was asked rather than explaining why not; if part of it truly cannot be done, do the nearest thing and say so plainly. Never mention SVG, CSS, fields, settings, scene types or anything technical: call scenes pages.`;

export const text = (v, max) => (typeof v === 'string' ? v : '').replace(/\s+/g, ' ').trim().slice(0, max);
const number = v => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v < 1e13 ? v : null;
export const colour = (v, or) => /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : or;
// Drawings are only ever shown through <img src="data:...">, where browsers run no scripts and load nothing from outside, so any SVG is safe.
export function drawing(v) {
  const s = typeof v === 'string' ? v.trim() : '';
  if (!/^<svg[\s>][\s\S]*<\/svg>$/.test(s) || s.length > 20_000) return '';
  return /^<svg[^>]*\sxmlns=/.test(s) ? s : s.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
}
function opening(o) {
  if (!o || o.show === false) return null;
  const svg = drawing(o.svg);
  return { style: svg && o.style === 'picture' ? 'picture' : 'tiles', exit: EXITS.includes(o.exit) ? o.exit : 'burst', svg, prompt: text(o.prompt, 40) || 'Tap to open' };
}
export const isSlug = v => typeof v === 'string' && /^[a-z0-9][a-z0-9-]{1,50}$/.test(v);
export const slugFor = ({ short, year }) => `${short} ${year}`.normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').replace(/&/g, ' and ').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 44) || 'wrapped';
export const isId = v => typeof v === 'string' && /^[0-9a-f-]{36}$/.test(v);

// Anything → a spec the page can always draw. allowed: the photo ids it may show.
export function clean(raw, { org, logo, allowed }) {
  const ok = new Set(allowed);
  const scenes = (Array.isArray(raw?.scenes) ? raw.scenes : []).slice(0, MAX_SCENES).map(r => {
    const s = { type: Object.hasOwn(TYPES, r?.type ?? '') ? r.type : 'icons' };
    for (const k in LIMITS) s[k] = text(r?.[k], LIMITS[k]);
    s.count = number(r?.count); s.count2 = number(r?.count2);
    s.labels = (Array.isArray(r?.labels) ? r.labels : []).map(l => text(l, 60)).filter(Boolean).slice(0, 3);
    s.icons = (Array.isArray(r?.icons) ? r.icons : []).filter(e => typeof e === 'string' && e.length <= 14 && /\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(e) && !/[<>&\w]/.test(e)).slice(0, 3);
    s.photos = (Array.isArray(r?.photos) ? r.photos : []).filter(p => ok.has(p?.id)).slice(0, 3).map(p => ({ id: p.id, alt: text(p.alt, 200) }));
    s.svg = drawing(r?.svg); s.place = PLACES.includes(r?.place) ? r.place : 'bottom-right';
    // a scene missing what its artwork needs falls back to one that doesn't
    if (s.type === 'drawing' && !s.svg) s.type = 'icons';
    if (s.type === 'photos' && !s.photos.length) s.type = 'icons';
    if (s.type === 'stamp' && !(s.heading && s.stamp)) s.type = 'network';
    if (s.type === 'map' && !(s.count !== null && s.labels[0])) s.type = 'network';
    if (s.type === 'map' && !s.labels[1]) s.count2 = null;
    if (['burst', 'weights'].includes(s.type) && s.count === null) s.type = 'icons';
    if (s.type === 'icons' && !s.icons.length) s.icons = ['⭐'];
    s.tone = TYPES[s.type][1] ?? (TONES.includes(r?.tone) ? r.tone : 'brand');
    if (s.type === 'burst' && s.tone === 'light') s.tone = 'brand';   // pale confetti needs a dark background
    return s;
  }).filter(s => s.heading || s.text || s.count !== null);
  if (!scenes.length) throw new Error('no scenes');
  return {
    org: text(org, 80), logo: isId(logo) ? logo : null, short: text(raw.short, 24) || text(org, 24), year: text(raw.year, 9),
    brand: colour(raw.brand, '#4b2e83'), accent: colour(raw.accent, '#c8452f'), highlight: colour(raw.highlight, '#ffd166'),
    font: FONTS.includes(raw.font) ? raw.font : 'rounded', intro: opening(raw.intro), decor: DECOR.includes(raw.decor) ? raw.decor : 'shapes',
    css: typeof raw.css === 'string' && !/@import|url\s*\(/i.test(raw.css) ? raw.css.trim().slice(0, 8000) : '',   // the page's security policy also blocks anything from outside
    imprint: text(raw.imprint, 400), thanks: text(raw.thanks, 200), sign: text(raw.sign, 100), scenes,
  };
}

// Figures on the page that the officer never typed. The AI is told not to invent any; this catches it if it does.
const SMALL = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
export const figures = t => (t.match(/\d[\d,]*(?:\.\d+)?/g) || []).map(n => +n.replace(/,/g, ''));
export function strangers(used, told) {
  const known = new Set([...figures(told), ...SMALL.flatMap((w, i) => new RegExp(`\\b${w}\\b`, 'i').test(told) ? [i] : [])]);
  return [...new Set(used)].filter(n => n !== null && !known.has(n));
}
export function unknownFigures(spec, told) {
  const used = spec.scenes.flatMap(s => [s.count, s.count2, ...figures([s.kicker, s.over, s.prefix, s.suffix, s.heading, s.text, s.stamp, ...s.labels].join(' '))]);
  return strangers([...used, ...figures(spec.thanks + ' ' + spec.sign)], told + ' ' + spec.year);
}
