import example from './example.js';
import { draw as paint, powerpoint, SIZES } from './render.js';
import { $, addPhotos, busy, copy, el, post, say, SCHEMES, send, thumb, work } from '/shared/ui.js';
const KEY = 'invite-draft-1', FIELDS = ['name', 'date', 'start', 'end', 'place', 'link'];
const fresh = () => ({
  event: { name: '', date: '', start: '', end: '', place: '', link: '' }, told: '', org: '', size: 'poster', logo: null, photos: [], feel: '',
  look: { scheme: 'Plum', font: 'rounded' }, spec: null, past: [], changes: [], log: [], checked: [], page: null,
});
let state;
try { state = { ...fresh(), ...JSON.parse(localStorage.getItem(KEY)) }; } catch { state = fresh(); }
const setScheme = name => { state.look.scheme = name; if (SCHEMES[name]) [state.look.brand, state.look.accent, state.look.highlight] = SCHEMES[name]; };
if (!state.look.brand) setScheme(state.look.scheme);
// ponytail: one draft per browser, like Wrapped; give drafts ids on the server if people need to share or switch between them.
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { state.past = state.past.slice(-3); try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} } };
const working = (message, job) => work(message, job, () => { $('screen').classList.remove('busy'); $('undo').disabled = !state.past.length; });

/* ---------- the questions ---------- */
for (const f of FIELDS) $(f).oninput = e => { state.event[f] = e.target.value; save(); };
for (const f of ['told', 'org', 'feel']) { $(f).value = state[f]; $(f).oninput = e => { state[f] = e.target.value; save(); }; }
document.querySelectorAll('[name=size]').forEach(r => { r.checked = r.value === state.size; r.onchange = () => { state.size = r.value; save(); if (!state.spec) show(); }; });
function drawPhotos() {
  $('photos').replaceChildren(...state.photos.map((p, i) => el('div', { className: 'labelled' }, thumb(p.id, () => { state.photos.splice(i, 1); save(); drawPhotos(); }),
    el('label', {}, 'What does it show?', el('input', { value: p.label, maxLength: 200, placeholder: 'For example: last year’s fair', oninput: e => { p.label = e.target.value; save(); } })))));
}
$('photofile').onchange = e => { const n = state.photos.length; addPhotos(e.target, n, 4, id => { state.photos.push({ id, label: '' }); save(); drawPhotos(); }).then(() => $('photos').children[n]?.querySelector('input').focus()); };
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
  document.querySelectorAll('#look [name=font]').forEach(i => i.checked = l.font === i.value);
}
const styled = spec => ({ ...spec, brand: state.look.brand, accent: state.look.accent, highlight: state.look.highlight, font: state.look.font });
function restyle() { if (state.spec) state.spec = styled(state.spec); save(); drawLook(); show(); drawShare(); }
$('look').addEventListener('change', e => { if (['brand', 'accent', 'highlight', 'font'].includes(e.target.name)) { state.look[e.target.name] = e.target.value; restyle(); } });

/* ---------- preview. Clicking something picks it, so "this" means something ---------- */
let turn = 0, picked = -1;
async function show() {
  const mine = ++turn, spec = state.spec || styled(example(state.size)), { canvas } = await paint(spec, 1.5);
  if (mine !== turn) return;
  const p = $('preview'); p.width = canvas.width; p.height = canvas.height; p.getContext('2d').drawImage(canvas, 0, 0);
  p.parentElement.style.setProperty('--ratio', 1000 / SIZES[spec.size]);
  p.setAttribute('aria-label', `Preview: ${spec.elements.filter(e => e.kind === 'text').map(e => e.text.replace(/\n/g, ' ')).join('. ')}`);
  $('label').textContent = state.spec ? 'Your invite' : 'An example. Yours will appear here'; pick(picked);
}
const nameOf = e => e.kind === 'text' ? `the words “${e.text.replace(/\n/g, ' ').slice(0, 60)}”` : { picture: 'the drawing', photo: 'the photo', code: 'the code to scan', box: 'a coloured shape', circle: 'a coloured circle' }[e.kind];
function pick(i) {
  const e = state.spec?.elements[i]; picked = e ? i : -1; $('picked').hidden = !e;
  if (e) { const H = SIZES[state.spec.size], s = $('picked').style, x = Math.max(0, e.x), y = Math.max(0, e.y); s.left = x / 10 + '%'; s.top = y / H * 100 + '%'; s.width = (Math.min(1000, e.x + e.w) - x) / 10 + '%'; s.height = (Math.min(H, e.y + e.h) - y) / H * 100 + '%'; }
  $('where').textContent = e ? `You’ve picked ${nameOf(e)}. Say “this” to change it.` : 'Click something on the invite to pick it, then say “this”.';
}
$('preview').onclick = ev => {
  if (!state.spec) return;
  const r = ev.target.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * 1000, y = (ev.clientY - r.top) / r.height * SIZES[state.spec.size];
  const i = state.spec.elements.findLastIndex(e => x >= e.x && x <= e.x + e.w && y >= e.y && y <= e.y + e.h); pick(i === picked ? -1 : i);
};

/* ---------- make it, change it ---------- */
const newPhotos = [];
const drawNew = () => $('newphotos').replaceChildren(...newPhotos.map((id, i) => thumb(id, () => { newPhotos.splice(i, 1); drawNew(); })));
$('changephoto').onchange = e => addPhotos(e.target, newPhotos.length, 3, id => { newPhotos.push(id); drawNew(); });
const ask = extra => post('/api/invite', { event: state.event, told: state.told, org: state.org, size: state.size, logo: state.logo, photos: state.photos, feel: state.feel, look: { ...state.look, auto: state.look.scheme === 'Choose for me' }, ...extra });
function adopt(spec) {                                               // the AI may have changed the colours or the event's details, so keep the form in step
  state.spec = spec; state.event = { ...spec.event }; picked = -1;
  const { brand, accent, highlight, font } = spec, match = Object.keys(SCHEMES).find(k => SCHEMES[k].join() === [brand, accent, highlight].join());
  state.look = { scheme: match || 'My own colours', brand, accent, highlight, font };
}
function take(out) {
  adopt(out.spec); state.log.push({ text: out.reply });
  for (const c of out.checks.filter(c => !state.checked.includes(c))) state.log.push({ cls: 'check', text: c });
  state.checked = out.checks;
  if (out.unusedPhotos) state.log.push({ cls: 'check', text: 'Not all of your photos have been used. You can ask for them below.' });
}
$('form').onsubmit = e => {
  e.preventDefault(); if (busy()) return; $('screen').classList.add('busy');
  working('Designing your invite. This can take a minute…', async () => {
    const out = await ask({}); state.log = []; state.changes = []; state.checked = []; take(out); state.past = []; editing = false; save(); draw(); show();
  });
};
$('change').onsubmit = e => {
  e.preventDefault(); const wish = $('ask').value.trim(); if (!wish || busy()) return;
  const before = { spec: state.spec, changes: state.changes }; $('screen').classList.add('busy');
  working('Making your change…', async () => {
    const out = await ask({ spec: state.spec, size: state.spec.size, changes: [...state.changes, wish], newPhotos, viewing: picked < 0 ? '' : `${nameOf(state.spec.elements[picked])} (item ${picked + 1} in the list)` });
    state.past = [...state.past, before].slice(-20); state.changes = [...state.changes, wish]; state.log.push({ cls: 'me', text: wish }); take(out);
    $('ask').value = ''; newPhotos.length = 0; drawNew(); save(); draw(); show();
  });
};
$('undo').onclick = () => { const last = state.past.pop(); if (!last) return; adopt(last.spec); state.changes = last.changes; state.log.push({ text: 'Okay, that’s undone.' }); save(); draw(); show(); };
$('back').onclick = () => { editing = true; draw(); $('name').focus(); };

/* ---------- sharing ---------- */
const address = () => `${location.origin}/i/${state.page.id}`, current = () => state.page?.sent === JSON.stringify(state.spec);
const clock = t => { const [h, m] = t.split(':').map(Number); return h === 12 && !m ? '12 noon' : `${h % 12 || 12}${m ? '.' + String(m).padStart(2, '0') : ''}${h < 12 ? 'am' : 'pm'}`; };
const when = e => `${new Date(e.date).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(',', '')}${e.start ? `, ${clock(e.start)}${e.end ? ` to ${clock(e.end)}` : ''}` : ''}`;
const blob = (canvas, type = 'image/png') => new Promise(done => canvas.toBlob(done, type, .9));
const saveFile = (file, name) => { const a = el('a', { href: URL.createObjectURL(file), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); };
async function card() {                                              // the wide picture social media shows with the link
  const { canvas } = await paint(state.spec, .8), c = el('canvas', { width: 1200, height: 630 }), x = c.getContext('2d'), w = 630 * canvas.width / canvas.height;
  x.filter = 'blur(28px)'; x.drawImage(canvas, -60, -60, 1320, 1320 * canvas.height / canvas.width); x.filter = 'none'; x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, 0, 1200, 630); x.drawImage(canvas, (1200 - w) / 2, 0, w, 630);
  return blob(c, 'image/jpeg');
}
function drawShare() {
  $('publish').textContent = !state.page || current() ? 'Share it' : 'Update my shared invite';
  if (!state.page || !state.spec) return;
  const e = state.spec.event, url = address(), q = encodeURIComponent, details = `${e.name}\n${when(e)}\n${e.place}`;
  $('linkout').value = url; $('facebook').href = `https://www.facebook.com/sharer/sharer.php?u=${q(url)}`; $('whatsapp').href = `https://wa.me/?text=${q(`${details}\n\n${url}`)}`; $('email').href = `mailto:?subject=${q(`You’re invited: ${e.name}`)}&body=${q(`${details}\n\n${state.spec.summary}\n\nDetails, and a button to add it to your calendar:\n${url}`)}`;
  $('native').hidden = !navigator.share; $('native').onclick = () => navigator.share({ title: e.name, text: details, url }).catch(() => {});
  $('words').onclick = ev => copy(ev.target, [details, state.spec.summary, e.link && `Book or find out more: ${e.link}`, url].filter(Boolean).join('\n\n'));
}
$('publish').onclick = () => current() ? $('sharing').showModal() : working('Putting your invite online…', async () => {
  const sent = JSON.stringify(state.spec), { canvas } = await paint(state.spec, 1.4), first = !state.page;
  const [image, wide] = await Promise.all([blob(canvas, 'image/jpeg').then(b => post('/api/photo', b, 'image/jpeg')), card().then(b => post('/api/photo', b, 'image/jpeg'))]);
  const { id, key } = await post('/api/publish', { kind: 'invite', spec: state.spec, image: image.id, card: wide.id, id: state.page?.id, key: state.page?.key });
  state.page = { id, key, sent }; state.log.push({ text: first ? 'Your invite is online.' : 'Your shared invite is updated. It can take a minute to show everywhere.' }); save(); draw(); if (first) $('sharing').showModal();
});
$('copy').onclick = e => copy(e.target, address());
$('download').onclick = async () => { const { canvas } = await paint(state.spec, state.spec.size === 'poster' ? 2.48 : 1.08); saveFile(await blob(canvas), `${state.page.id}.png`); };   // A4 at 300 dots per inch, or the size social media uses
$('canva').onclick = async e => { const b = e.target, was = b.textContent; b.disabled = true; b.textContent = 'Getting it ready…'; try { saveFile(await powerpoint(state.spec), `${state.page.id}-for-canva.pptx`); b.textContent = 'Downloaded'; } catch { b.textContent = 'That didn’t work. Try again'; } b.disabled = false; setTimeout(() => b.textContent = was, 3000); };
$('unpublish').onclick = () => { if (confirm('Take your page down? The link will stop working.')) { $('sharing').close(); working('Taking it down…', async () => { await post('/api/unpublish', { kind: 'invite', ...state.page }); state.page = null; state.log.push({ text: 'Your page has been taken down. It can take a minute to disappear everywhere.' }); save(); draw(); }); } };

/* ---------- which half of the panel is showing ---------- */
let editing = !state.spec;
function draw() {
  $('form').hidden = !editing; $('makeit').hidden = !editing; $('chat').hidden = editing; $('share').hidden = editing; $('privacy').hidden = !editing; $('look').open = editing; $('undo').disabled = !state.past.length;
  for (const f of FIELDS) $(f).value = state.event[f];
  if (state.spec) $('facts').textContent = `${when(state.spec.event)}, ${state.spec.event.place}`;
  $('log').replaceChildren(...state.log.slice(-12).map(m => el('p', { className: m.cls || '', textContent: m.text }))); $('log').scrollTop = $('log').scrollHeight;
  drawPhotos(); drawLogo(); drawLook(); drawShare(); pick(picked);
}
draw(); show();
