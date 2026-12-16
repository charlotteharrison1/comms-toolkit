import example, { OPENING } from './example.js';
import { $, addPhotos, busy, copy, el, imprint, imprintBox, post, say, SCHEMES, send, signed, stamped, strip, thumb, toPreview, undoKey, work } from '/shared/ui.js';
const KEY = 'wrapped-draft-3';
const working = (message, job) => work(message, job, () => { $('screen').classList.remove('busy'); $('undo').disabled = !state.past.length; });
const fresh = () => ({
  org: '', logo: null, told: '', photos: [], feel: '',
  look: { scheme: 'Plum', font: 'rounded', decor: 'shapes' }, opening: { on: false, text: '', made: null },
  spec: null, past: [], changes: [], log: [], flagged: [], page: null,
});
let state;
try { state = { ...fresh(), ...JSON.parse(localStorage.getItem(KEY)) }; } catch { state = fresh(); }
if (!state.look.brand) setScheme(state.look.scheme);
// Saved in this browser only, so a refresh or a closed tab loses nothing.
// ponytail: one draft per browser; give drafts ids on the server if people need to share or switch between them.
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { state.past = state.past.slice(-3); try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} } };
function setScheme(name) { state.look.scheme = name; if (SCHEMES[name]) [state.look.brand, state.look.accent, state.look.highlight] = SCHEMES[name]; }

/* ---------- the questions ---------- */
function drawPhotos() {
  $('photos').replaceChildren(...state.photos.map((p, i) => el('div', { className: 'labelled' },
    thumb(p.id, () => { state.photos.splice(i, 1); save(); drawPhotos(); }),
    el('label', {}, 'Which achievement is this?', el('input', { value: p.label, maxLength: 200, placeholder: 'For example: the new playgrounds', oninput: e => { p.label = e.target.value; save(); } })))));
  $('photohint').hidden = !state.photos.length; $('addphotos').textContent = state.photos.length ? 'Add more photos' : 'Add photos';
}
$('photofile').onchange = e => { const n = state.photos.length; addPhotos(e.target, n, 12, id => { state.photos.push({ id, label: '' }); save(); drawPhotos(); }).then(() => $('photos').children[n]?.querySelector('input').focus()); };
$('told').value = state.told; $('told').oninput = e => { state.told = e.target.value; save(); };
$('org').value = state.org; $('org').oninput = e => { state.org = e.target.value; save(); };
$('feel').value = state.feel; $('feel').oninput = e => { state.feel = e.target.value; save(); };
const drawLogo = () => $('logobox').replaceChildren(...(state.logo ? [thumb(state.logo, () => { state.logo = null; save(); drawLogo(); })] : []));
$('logo').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) working('Adding your logo…', async () => { state.logo = await send(f, 700, 'image/png'); save(); drawLogo(); }); };

/* ---------- colours and style: straight onto the preview, no AI needed ---------- */
function drawLook() {
  const l = state.look;
  $('schemes').replaceChildren(...[...Object.keys(SCHEMES), 'My own colours', ...(state.spec ? [] : ['Choose for me'])].map(name => el('label', { className: 'scheme' },
    el('input', { type: 'radio', name: 'scheme', checked: l.scheme === name, onchange: () => { setScheme(name); restyle(); } }), name,
    ...(SCHEMES[name] ? [el('span', { className: 'dots' }, ...SCHEMES[name].map(c => { const i = el('i'); i.style.background = c; return i; }))] : []))));
  $('own').hidden = l.scheme !== 'My own colours'; $('feelbox').hidden = !!state.spec;
  document.querySelectorAll('#own input').forEach(i => i.value = l[i.name]);
  document.querySelectorAll('#look [name=font], #look [name=decor]').forEach(i => i.checked = l[i.name] === i.value);
  $('openon').checked = state.opening.on; $('openbox').hidden = !state.opening.on; $('openmake').hidden = !state.spec;
}
const styled = spec => ({ ...spec, ...(({ brand, accent, highlight, font, decor }) => ({ brand, accent, highlight, font, decor }))(state.look) });
function restyle() { if (state.spec) state.past = [...state.past, { spec: state.spec, changes: state.changes }].slice(-20); $('undo').disabled = !state.past.length; if (state.spec) state.spec = styled(state.spec); save(); drawLook(); show(viewing()); drawShare(); }
$('look').addEventListener('change', e => { if (['brand', 'accent', 'highlight', 'font', 'decor'].includes(e.target.name)) { state.look[e.target.name] = e.target.value; restyle(); } });

/* ---------- the opening: described in their words, drawn by the AI ---------- */
$('opentext').value = state.opening.text; $('opentext').oninput = e => { state.opening.text = e.target.value; save(); };
$('openon').onchange = e => {                                        // off keeps the drawing, so ticking it again brings it back
  const o = state.opening; o.on = e.target.checked; $('openeg').hidden = true;
  if (state.spec) { if (!o.on) o.made = state.spec.intro; state.spec = { ...state.spec, intro: o.on ? o.made : null }; }
  save(); drawLook(); drawShare(); show(o.on && state.spec?.intro ? undefined : viewing());
  if (o.on) $('opentext').focus();
};
$('egtext').textContent = OPENING.text;
$('openshow').onclick = () => { $('openeg').hidden = false; show(undefined, OPENING.intro); };
$('openhide').onclick = () => { $('openeg').hidden = true; show(); };
$('openuse').onclick = () => {
  $('openeg').hidden = true; state.opening.text = $('opentext').value = OPENING.text;
  if (state.spec) { state.past = [...state.past, { spec: state.spec, changes: state.changes }].slice(-20); state.spec = { ...state.spec, intro: OPENING.intro }; }
  save(); draw(true); show(undefined, OPENING.intro);
};
$('openmake').onclick = () => {
  const text = state.opening.text.trim(); if (!text) { say('Please describe the opening first.', 'bad'); $('opentext').focus(); return; }
  change(`Change only the opening, and leave every page as it is. The opening should be: ${text}`, `New opening: ${text}`);
};

/* ---------- preview ---------- */
const frame = $('preview');
let turn = 0;
function show(at, opening) {                                                  // at: page to jump to; nothing plays the opening from the start
  const mine = ++turn;
  frame.onload = () => { if (mine === turn) { frame.contentWindow.renderWrapped({ ...(state.spec || stamped(styled(example))), ...(opening && { intro: opening }) }, at === undefined ? {} : { skip: true, at }); frame.contentWindow.addEventListener('scroll', where, { passive: true }); frame.contentWindow.addEventListener('keydown', undoKey); } };
  frame.src = '/preview?' + mine;
  $('label').textContent = state.spec ? 'Your Wrapped' : 'An example. Yours will appear here';
  where();
}
function viewing() {                                                 // which page is on screen: 0 is the title
  const d = frame.contentDocument; if (!d || d.getElementById('intro')) return undefined;
  const i = [...d.querySelectorAll('.scene')].findIndex(s => s.getBoundingClientRect().bottom > frame.clientHeight * .5);
  return i < 0 ? undefined : i;
}
const pageName = i => { const n = state.spec?.scenes.length; return i === undefined || !n ? '' : i === 0 ? 'the first page' : i > n ? 'the thank-you page' : `page ${i + 1}: ${state.spec.scenes[i - 1].heading || state.spec.scenes[i - 1].kicker}`; };
let shownPage;
function where() { const v = viewing(); if (v !== shownPage || !$('where').textContent) { shownPage = v; $('where').textContent = pageName(v) ? `You’re looking at ${pageName(v)}. Say “this page” to change it.` : 'Scroll the preview to the page you want to change.'; } }
$('replay').onclick = () => show();
document.querySelectorAll('[name=view]').forEach(r => r.onchange = () => { $('screen').classList.toggle('phone', r.value === 'phone'); show(viewing()); });

/* ---------- make it, change it ---------- */
const newPhotos = [];
const drawNew = () => $('newphotos').replaceChildren(...newPhotos.map((id, i) => thumb(id, () => { newPhotos.splice(i, 1); drawNew(); })));
$('changephoto').onchange = e => addPhotos(e.target, newPhotos.length, 3, id => { newPhotos.push(id); drawNew(); });
const ask = extra => post('/api/make', { org: state.org, year: String(new Date().getFullYear()), logo: state.logo, feel: state.feel, told: state.told, photos: state.photos,
  opening: state.opening.on ? state.opening.text : null, look: { ...state.look, auto: state.look.scheme === 'Choose for me' }, ...extra });
function take(out, remember) {
  if (remember) state.past = [...state.past, remember].slice(-20);
  state.spec = stamped(out.spec);
  readLook();
  state.log.push({ text: out.reply });
  const news = out.figures.filter(n => !state.flagged.includes(n)); state.flagged = out.figures;   // warn once about each figure, not after every change
  if (news.length) state.log.push({ cls: 'check', text: `Please check: ${news.map(n => n.toLocaleString('en-GB')).join(', ')} ${news.length > 1 ? 'are' : 'is'} on the page but not in what you told us.` });
  if (out.unusedPhotos) state.log.push({ cls: 'check', text: `${out.unusedPhotos === 1 ? 'One photo hasn’t' : out.unusedPhotos + ' photos haven’t'} been used. You can ask for ${out.unusedPhotos === 1 ? 'it' : 'them'} below.` });
}
function readLook() {                                                // the AI may have changed the colours, so show what's really in use
  const { brand, accent, highlight, font, decor } = state.spec, match = Object.keys(SCHEMES).find(k => SCHEMES[k].join() === [brand, accent, highlight].join());
  state.look = { scheme: match || 'My own colours', brand, accent, highlight, font, decor };
  state.opening.on = !!state.spec.intro;
}
$('form').onsubmit = e => {
  e.preventDefault(); $('screen').classList.add('busy');
  working('Making your Wrapped. This can take a minute or two…', async () => {
    const out = await ask({});
    state.log = []; state.changes = []; state.flagged = []; if (state.opening.on && state.opening.text === OPENING.text) out.spec.intro = OPENING.intro;   // they chose the example, so use it exactly
    take(out, null); state.past = []; editing = false;
    save(); draw(); show(); toPreview();
  });
};
$('change').onsubmit = e => { e.preventDefault(); const wish = $('ask').value.trim(); if (wish) change(wish); };
function change(wish, shown = wish) {                                // shown: how it appears in the conversation
  if (busy()) return;
  const before = { spec: state.spec, changes: state.changes }, at = viewing();
  $('screen').classList.add('busy');
  working('Making your change…', async () => {
    const out = await ask({ spec: state.spec, changes: [...state.changes, wish], newPhotos, viewing: pageName(at) });
    state.changes = [...state.changes, wish]; state.log.push({ cls: 'me', text: shown });
    take(out, before);
    if (wish === shown) $('ask').value = '';
    newPhotos.length = 0; drawNew();
    const i = out.spec.scenes.findIndex((s, k) => JSON.stringify(s) !== JSON.stringify(before.spec.scenes[k]));
    const opened = out.spec.intro && JSON.stringify(out.spec.intro) !== JSON.stringify(before.spec.intro);
    save(); draw(wish !== shown); show(opened ? undefined : i < 0 ? at ?? 0 : i + 1); toPreview();
  });
}
$('undo').onclick = () => {
  const last = state.past.pop(); if (!last) return;
  const at = viewing(); Object.assign(state, last); state.spec = stamped(state.spec); readLook(); state.log.push({ text: 'Okay, that’s undone.' }); save(); draw(); show(at ?? 0); toPreview();
};
$('back').onclick = () => { editing = true; draw(); $('org').focus(); };

/* ---------- sharing: they never choose or set up an address, it comes from their name ---------- */
const address = () => `${location.origin}/w/${state.page.id}`, title = () => `${state.spec.org} Wrapped ${state.spec.year}`;
const current = () => state.page?.sent === JSON.stringify(state.spec);
function drawShare() {
  $('publish').textContent = !state.page || current() ? 'Share it' : 'Update my shared page';
  if (!state.page) return;
  const url = address(), words = `See what we got up to this year: ${title()}`, q = encodeURIComponent;
  $('link').value = url;
  $('facebook').href = `https://www.facebook.com/sharer/sharer.php?u=${q(url)}`;
  $('whatsapp').href = `https://wa.me/?text=${q(signed(`${words} ${url}`))}`;
  $('email').href = `mailto:?subject=${q(title())}&body=${q(signed(`${words}\n\n${url}`))}`;
  $('native').hidden = !navigator.share; $('native').onclick = () => navigator.share({ title: title(), text: signed(words), url }).catch(() => {});
}
$('publish').onclick = () => current() ? $('sharing').showModal() : working('Putting your page online…', async () => {
  const sent = JSON.stringify(state.spec), card = await send(await picture(1200, 630), 1200), first = !state.page;
  const { id, key } = await post('/api/publish', { spec: state.spec, card, id: state.page?.id, key: state.page?.key });
  state.page = { id, key, sent }; state.log.push({ text: first ? 'Your page is online.' : 'Your shared page is updated. It can take a minute to show everywhere.' }); save(); draw();
  if (first) $('sharing').showModal();
});
$('copy').onclick = e => copy(e.target, address());
$('webteam').onclick = e => copy(e.target, `Hello,\n\nPlease could you add a link to our year in review on our website?\n\nLink text: ${title()}\nAddress: ${address()}\n\nThank you`);
$('unpublish').onclick = () => { if (confirm('Take your page down? The link and any posters will stop working.')) { $('sharing').close(); working('Taking it down…', async () => { await post('/api/unpublish', state.page); state.page = null; state.log.push({ text: 'Your page has been taken down. It can take a minute to disappear everywhere.' }); save(); draw(); }); } };
$('poster').onclick = async () => {
  const a = el('a', { href: URL.createObjectURL(await picture(1240, 1754, address())), download: `${state.page.id}-poster.png` });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};

/* the picture social media shows with the link, and (given an address) the A4 poster with a code to scan */
async function picture(W, H, url) {
  const css = frame.contentWindow.getComputedStyle(frame.contentDocument.documentElement), V = n => css.getPropertyValue('--' + n).trim();
  const c = el('canvas', { width: W, height: H }), x = c.getContext('2d'), m = W * .07, font = V('font');
  await Promise.all([700, 800].map(w => document.fonts.load(`${w} 40px ${font}`)));
  const disc = (cx, cy, r, colour) => { x.fillStyle = colour; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); };
  const write = (text, y, size, colour, weight = 800, width = W - 2 * m) => { do x.font = `${weight} ${size}px ${font}, sans-serif`; while (x.measureText(text).width > width && (size -= 2) > 12); x.fillStyle = colour; x.fillText(text, m, y); return size; };
  x.fillStyle = V('teal'); x.fillRect(0, 0, W, H);
  disc(W * .95, H * 1.02, W * .46, V('berry')); disc(W * .86, W * .12, W * .075, V('gold'));
  const top = url ? W * .16 : H * .2, u = url ? W * .1 : H * .16;
  write(state.spec.org, top, u * .56, '#fff', 700, W * .68);
  write('Wrapped', top + u * 1.5, u * 1.35, '#fff');
  write(state.spec.year, top + u * 4.05, u * 3, V('gold-l'));
  if (url) {
    const qr = qrcode(0, 'M'); qr.addData(url); qr.make();
    const n = qr.getModuleCount(), cell = Math.floor(W * .5 / (n + 8)), side = cell * (n + 8), qy = H * .5;
    x.fillStyle = '#fff'; x.fillRect(m, qy, side, side); x.fillStyle = '#000';
    for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (qr.isDark(r, k)) x.fillRect(m + (k + 4) * cell, qy + (r + 4) * cell, cell, cell);
    write('Scan to see our year', qy + side + 80, 58, '#fff');
    write(url.replace(/^https?:\/\//, ''), qy + side + 135, 34, '#fff', 700);
  }
  strip(x, imprint(), { W, H, size: url ? 22 : 20, font, paper: V('berry-d'), ink: '#fff' });
  return new Promise(done => c.toBlob(done, 'image/png'));
}

/* ---------- which half of the panel is showing ---------- */
let editing = !state.spec;
function draw(keepLook) {
  $('form').hidden = !editing; $('makeit').hidden = !editing; $('chat').hidden = editing; $('share').hidden = editing;
  if (!keepLook) $('look').open = editing; $('undo').disabled = !state.past.length;
  $('log').replaceChildren(...state.log.slice(-12).map(m => el('p', { className: m.cls || '', textContent: m.text })));
  $('log').scrollTop = $('log').scrollHeight; $('privacy').hidden = !editing;
  drawPhotos(); drawLogo(); drawLook(); drawShare();
}
$('screen').classList.add('phone');
imprintBox(() => {                                                   // put it straight in the preview, and go to it
  state.spec = stamped(state.spec); save(); drawShare();
  const p = frame.contentDocument?.getElementById('imprint'); if (!p) return;
  p.textContent = imprint(); p.hidden = !imprint(); frame.contentWindow.scrollTo(0, 1e7);
});
state.spec = stamped(state.spec);                                    // it may have been changed in another tool
draw(); show(state.spec ? 0 : undefined);
