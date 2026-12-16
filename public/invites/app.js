import example from './example.js';
import { draw as paint, palette, SIZES } from './render.js';
import { $, addPhotos, busy, copy, el, imprint, imprintBox, post, say, SCHEMES, send, signed, stamped, strip, thumb, toPreview, work } from '/shared/ui.js';
const KEY = 'invite-draft-1';
const fresh = () => ({
  told: '', exact: false, picture: { kind: '', idea: '', auto: false }, decor: { on: false, idea: '' }, size: 'poster', logo: null, photos: [], feel: '',
  look: { scheme: 'Plum', font: 'rounded' }, spec: null, made: '', past: [], changes: [], log: [], checked: [], page: null,
});
let state;
try {
  const old = JSON.parse(localStorage.getItem(KEY)), e = old?.event; state = { ...fresh(), ...old };
  // ponytail: drafts from before 16 Dec 2026 had a box for each detail. Put them in the one box; delete this in a few months.
  if (e) { state.told = [e.name, e.date && `${e.date}${e.start && `, ${e.start}`}${e.end && ` to ${e.end}`}`, e.place, old.org && `Organised by ${old.org}`, e.link, old.told].filter(Boolean).join('\n'); state.picture.kind = old.photos?.length ? 'photos' : 'graphic'; state.picture.auto = !old.photos?.length; delete state.event; delete state.org; }
} catch { state = fresh(); }
const setScheme = name => { state.look.scheme = name; if (SCHEMES[name]) [state.look.brand, state.look.accent, state.look.highlight] = SCHEMES[name]; };
if (!state.look.brand) setScheme(state.look.scheme);
// ponytail: one draft per browser, like Wrapped; give drafts ids on the server if people need to share or switch between them.
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { state.past = state.past.slice(-3); try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} } };
const working = (message, job) => work(message, job, () => { $('screen').classList.remove('busy'); $('undo').disabled = !state.past.length; });

/* ---------- the questions ---------- */
// each choice opens only the questions that go with it
function drawChoices() {
  const p = state.picture, d = state.decor;
  document.querySelectorAll('[name=picture]').forEach(r => r.checked = r.value === p.kind);
  $('photobox').hidden = p.kind !== 'photos'; $('graphicbox').hidden = p.kind !== 'graphic'; $('decorbox').hidden = !d.on;
  $('auto').checked = p.auto; $('idea').disabled = p.auto; $('idea').required = p.kind === 'graphic' && !p.auto; $('decor').checked = d.on; $('exact').checked = state.exact; $('exacthint').hidden = !state.exact;
}
document.querySelectorAll('[name=picture]').forEach(r => r.onchange = () => { state.picture.kind = r.value; save(); drawChoices(); });
$('auto').onchange = e => { state.picture.auto = e.target.checked; save(); drawChoices(); };
$('exact').onchange = e => { state.exact = e.target.checked; save(); drawChoices(); };
$('decor').onchange = e => { state.decor.on = e.target.checked; save(); drawChoices(); };
$('idea').value = state.picture.idea; $('idea').oninput = e => { state.picture.idea = e.target.value; save(); };
$('decoridea').value = state.decor.idea; $('decoridea').oninput = e => { state.decor.idea = e.target.value; save(); };
for (const f of ['told', 'feel']) { $(f).value = state[f]; $(f).oninput = e => { state[f] = e.target.value; save(); }; }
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
function restyle() { if (state.spec) keep(); if (state.spec) state.spec = styled(state.spec); save(); drawLook(); show(); drawShare(); }
$('look').addEventListener('change', e => { if (['brand', 'accent', 'highlight', 'font'].includes(e.target.name)) { state.look[e.target.name] = e.target.value; restyle(); } });

/* ---------- preview ---------- */
let picked = -1, shown = { items: [], k: 1 }, painting = false, again = false;   // shown: what was really drawn, and how far it closed up (k) for the imprint
async function show() {                                              // one at a time, always finishing on the latest, so dragging stays smooth
  if (painting) { again = true; return; }
  painting = true;
  do {
    again = false;
    const spec = state.spec || stamped(styled(example(state.size))), out = await paint(spec, 1.5), p = $('preview');
    p.width = out.canvas.width; p.height = out.canvas.height; p.getContext('2d').drawImage(out.canvas, 0, 0); shown = out;
    p.parentElement.style.setProperty('--ratio', 1000 / SIZES[spec.size]);
    p.setAttribute('aria-label', `Preview: ${spec.elements.filter(e => e.kind === 'text').map(e => e.text.replace(/\n/g, ' ')).join('. ')}`);
    $('label').textContent = state.spec ? 'Your invite' : 'An example. Yours will appear here'; frame();
  } while (again);
  painting = false;
}
const nameOf = e => e.kind === 'text' ? `the words “${e.text.replace(/\n/g, ' ').slice(0, 60)}”` : { picture: 'the drawing', photo: 'the photo', code: 'the code to scan', box: 'a coloured shape', circle: 'a coloured circle' }[e.kind];
function frame() {                                                   // the outline round the part they've picked
  const e = picked >= 0 && !editing && shown.items.find(i => i.at === picked); $('picked').hidden = !e; if (!e) return;
  const H = SIZES[state.spec.size], s = $('picked').style, [l, t, bw, bh] = e.box, big = !e.rotate;   // a part that runs off the page is outlined only where it shows
  const x = big ? Math.max(8, l) : l, y = big ? Math.max(8, t) : t, w = big ? Math.max(20, Math.min(992, l + bw) - x) : bw, h = big ? Math.max(20, Math.min(H - 8, t + bh) - y) : bh;
  s.left = x / 10 + '%'; s.top = y / H * 100 + '%'; s.width = w / 10 + '%'; s.height = h / H * 100 + '%';
  $('hard').hidden = !e.hard;
  s.transform = e.rotate ? `rotate(${e.rotate}deg)` : ''; s.transformOrigin = `${(e.x + e.w / 2 - x) / w * 100}% ${(e.y + e.h / 2 - y) / h * 100}%`;
}

/* ---------- changing it by hand: no AI, so it's instant. A part they've touched is marked "mine" and nothing tidies it afterwards ---------- */
const part = () => state.spec?.elements[picked], change = (i, to) => { state.spec = { ...state.spec, elements: state.spec.elements.map((e, n) => n === i ? { ...e, ...to } : e) }; };
const keep = () => { state.past = [...state.past, { spec: state.spec, changes: state.changes }].slice(-20); $('undo').disabled = false; };
const edited = () => { save(); drawShare(); show(); };
function own(i) {                                                    // fix it exactly as it looks now, before changing it
  const e = state.spec.elements[i], d = shown.items.find(n => n.at === i), k = shown.k; if (e.mine || !d) return;
  if (e.kind !== 'text') return change(i, { mine: true });
  const turn = e.rotate * Math.PI / 180, off = d.top + d.tall / 2 - (d.y + d.h / 2);   // it turns around its middle, which has just moved
  change(i, { mine: true, x: d.x - Math.sin(turn) * off, w: d.w, y: (d.top + (Math.cos(turn) - 1) * off) / k, h: d.tall / k, size: d.size / k, colour: d.colour, panel: d.panel || '', valign: 'top' });
}
function resize(i, by) {
  const e = state.spec.elements[i]; by = Math.max(by, 16 / (e.kind === 'text' ? e.size : Math.min(e.w, e.h))); by = Math.min(by, 600 / (e.kind === 'text' ? e.size : 1), 2900 / Math.max(e.w, e.h));
  change(i, { w: e.w * by, h: e.h * by, ...(e.kind === 'text' && { size: e.size * by }), radius: e.radius * by, ...(e.kind === 'text' && e.align !== 'left' && { x: e.x - e.w * (by - 1) / (e.align === 'right' ? 1 : 2) }) });
}
function pick(i) {
  picked = !editing && state.spec?.elements[i] ? i : -1; const e = part();
  $('where').textContent = e ? `You’ve picked ${nameOf(e)}. Say “this” to change it.` : 'For anything bigger, such as a new drawing or a different layout.';
  $('part').replaceChildren(el('option', { value: -1, textContent: 'Choose a part…' }), ...(state.spec?.elements || []).map((p, n) => el('option', { value: n, textContent: p.kind === 'text' ? p.text.replace(/\n/g, ' ').slice(0, 40) : nameOf(p).replace(/^./, c => c.toUpperCase()), selected: n === picked })));
  $('tools').hidden = !e; frame(); if (!e) return;
  const words = e.kind === 'text'; $('wordsbox').hidden = $('letters').hidden = !words; $('inkbox').hidden = !['text', 'box', 'circle'].includes(e.kind);
  if (words) { if (document.activeElement !== $('words2')) $('words2').value = e.text; $('face').value = e.font; $('weight').value = e.weight; $('align').value = e.align; }
  $('inkname').textContent = words ? 'Text colour' : 'Colour'; $('panelbox').hidden = !words;
  const inks = palette(state.spec), d = shown.items.find(n => n.at === i), used = e.mine ? e.colour : d?.colour || e.colour; $('ink').value = inks[used] || used;
  swatches($('inks'), used, Object.entries(inks), 'colour');
  const back = e.mine ? e.panel || '' : d?.panel || ''; $('panel').value = inks[back] || back || '#ffffff'; swatches($('panels'), back, [['', ''], ...Object.entries(inks)], 'panel');
}
function swatches(box, used, options, key) {
  box.replaceChildren(...options.map(([name, hex]) => { const b = el('button', { type: 'button', className: name ? '' : 'none', title: { main: 'Main colour', second: 'Second colour', highlight: 'Highlight', pale: 'Pale', dark: 'Dark', white: 'White', '': 'None' }[name], onclick: () => set({ [key]: name }) }); b.ariaLabel = b.title; b.ariaPressed = used === name; if (hex) b.style.background = hex; return b; }));
}
function set(to) { if (busy() || !part()) return; keep(); own(picked); change(picked, to); edited(); pick(picked); }
const step = by => { if (busy() || !part()) return; keep(); own(picked); resize(picked, by); edited(); };
$('bigger').onclick = () => step(1.1); $('smaller').onclick = () => step(1 / 1.1);
$('face').onchange = e => set({ font: e.target.value }); $('weight').onchange = e => set({ weight: e.target.value });
$('align').onchange = e => set({ align: e.target.value }); $('ink').onchange = e => set({ colour: e.target.value }); $('panel').onchange = e => set({ panel: e.target.value });
$('part').onchange = e => pick(+e.target.value); $('unpick').onclick = () => pick(-1);
const remove = () => { change(picked, { gone: true }); state.spec = { ...state.spec, elements: state.spec.elements.filter(e => !e.gone) }; pick(-1); };
$('remove').onclick = () => { if (busy()) return; const before = state.spec; if (part().kind === 'text' && before.elements.filter(e => e.kind === 'text').length < 2) return say('An invite needs some words on it.', 'bad'); say(''); keep(); remove(); edited(); check(before); };
$('zap').onclick = () => $('remove').click();
$('addwords').onclick = () => {
  if (busy()) return; keep(); state.spec = { ...state.spec, elements: [...state.spec.elements, { kind: 'text', x: 100, y: SIZES[state.spec.size] * .45, w: 800, h: 60, rotate: 0, colour: 'white', opacity: 1, radius: 0, text: 'Your words', size: 50, weight: 'bold', font: 'same', align: 'left', valign: 'top', svg: '', photo: '', fit: 'cover', panel: '', mine: true }] };
  edited(); pick(state.spec.elements.length - 1); $('words2').focus(); $('words2').select();
};
let typing = null;                                                   // how it was before they started typing, so undo takes back the whole edit
$('words2').oninput = e => { if (busy() || !part()) return; if (!typing) { typing = { spec: state.spec, at: picked }; keep(); own(picked); } change(picked, { text: e.target.value }); edited(); };
$('words2').onblur = () => {
  if (!typing) return; const before = typing.spec, e = state.spec.elements[typing.at]; typing = null;
  if (e && !e.text.trim()) { const was = before.elements.find((b, n) => state.spec.elements[n] === e); change(state.spec.elements.indexOf(e), { text: was.text }); say('To take words off, use “Remove it”.', 'bad'); edited(); }
  pick(picked); check(before);
};
// does the invite still agree with the calendar details?
async function check(before) {
  const slim = s => ({ ...s, elements: s.elements.filter(e => e.kind === 'text') });
  const out = await post('/api/check', { before: slim(before), after: slim(state.spec), told: [state.told, ...state.changes].join('\n'), exact: state.exact }).catch(() => ({ checks: [] }));
  if (out.summary !== undefined && out.summary !== state.spec.summary && state.exact && before.summary === state.spec.summary) state.spec = { ...state.spec, summary: out.summary };
  if (out.checks.length) { state.log.push(...out.checks.map(text => ({ cls: 'check', text })), { cls: 'check', text: 'If the event’s details have changed, choose “Correct them” too, so the calendar button is right.' }); drawLog(); }
  save(); drawShare(); fillFacts();
}

/* dragging. A mouse can drag straight away; on a touch screen tap first, then drag, so the page can still be scrolled */
const at = ev => { const r = $('preview').getBoundingClientRect(); return [(ev.clientX - r.left) / r.width * 1000, (ev.clientY - r.top) / r.height * SIZES[state.spec.size]]; };
const under = ([px, py]) => shown.items.findLast(e => {
  const a = -e.rotate * Math.PI / 180, cx = e.x + e.w / 2, cy = e.y + e.h / 2, x = cx + (px - cx) * Math.cos(a) - (py - cy) * Math.sin(a), y = cy + (px - cx) * Math.sin(a) + (py - cy) * Math.cos(a), [l, t, w, h] = e.box;
  return x >= l - 8 && x <= l + w + 8 && y >= t - 8 && y <= t + h + 8;
})?.at ?? -1;
let drag = null;
$('preview').parentElement.onpointerdown = ev => {
  if (!state.spec || editing || busy() || ev.button || ev.target === $('zap')) return;
  if (ev.pointerType !== 'mouse' && !$('picked').contains(ev.target)) return;   // a tap picks when it's finished: see onclick
  const start = at(ev), onBox = $('picked').contains(ev.target), hit = onBox ? picked : under(start), was = picked === hit;
  if (document.activeElement === $('words2')) $('words2').blur();
  if (!was) pick(hit); if (hit < 0) return;
  const e = part(), big = e.w * e.h > 500 * SIZES[state.spec.size];  // a background only moves once it's been picked, so it isn't dragged by accident
  drag = { start, grip: ev.target === $('grip'), was, onBox, can: was || !big, moved: false };
  ev.preventDefault(); $('preview').parentElement.setPointerCapture(ev.pointerId); $('picked').focus({ preventScroll: true });
};
$('preview').onclick = ev => {                                       // by now the tap is over, so it can't land on the controls as they slide in
  if (ev.pointerType === 'mouse' || !state.spec || editing || busy()) return;
  pick(under(at(ev))); const r = $('picked').getBoundingClientRect();
  if (picked >= 0 && innerWidth <= 860 && r.bottom > innerHeight * .5) scrollBy({ top: r.top - innerHeight * .2, behavior: 'smooth' });   // clear of the controls
};
$('preview').parentElement.onpointermove = ev => {
  if (!drag?.can) return;
  const [x, y] = at(ev), dx = x - drag.start[0], dy = y - drag.start[1];
  if (!drag.moved) { if (Math.hypot(dx, dy) < 6) return; drag.moved = true; keep(); own(picked); drag.from = part(); }
  const f = drag.from; state.spec = { ...state.spec, elements: state.spec.elements.map((e, n) => n === picked ? f : e) };
  if (drag.grip) { const d = shown.items.find(n => n.at === picked).box; drag.wide ??= d[2]; resize(picked, Math.max(.1, (drag.wide + dx) / drag.wide)); }
  else if (f.kind === 'text' && !f.rotate) change(picked, { x: Math.min(860, Math.max(20, f.x + dx)), y: Math.min(SIZES[state.spec.size] - f.h, Math.max(0, f.y + dy / shown.k)) });
  else change(picked, { x: Math.min(980, Math.max(20 - f.w, f.x + dx)), y: Math.min(SIZES[state.spec.size] - 20, Math.max(20 - f.h, f.y + dy / shown.k)) });   // never quite off the page
  show();
};
$('preview').parentElement.onpointerup = ev => {
  const d = drag; drag = null; if (!d) return;
  if (d.moved) return edited();
  if (d.was && !d.grip) { const i = under(at(ev)); if (i !== picked) pick(i); else if (part().kind === 'text') { $('words2').focus(); $('words2').select(); } }   // a second click on words is for changing them
};
$('preview').parentElement.onpointercancel = () => { if (drag?.moved) edited(); drag = null; };
$('picked').onkeydown = ev => {
  const move = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[ev.key]; if (ev.key === 'Escape') return pick(-1);
  if (['Delete', 'Backspace'].includes(ev.key) && ev.target === $('picked')) { ev.preventDefault(); return $('remove').click(); }
  if (!move || !part() || busy()) return; ev.preventDefault(); if (!ev.repeat) keep(); own(picked); change(picked, { x: part().x + move[0], y: part().y + move[1] }); edited();
};

if (matchMedia('(pointer: coarse)').matches) $('handhint').textContent = 'Tap something on the invite to change it. Once it’s outlined, drag it to move it.';
// iPhones slide the keyboard over the page, so lift the controls above it
window.visualViewport?.addEventListener('resize', () => document.documentElement.style.setProperty('--keyboard', `${Math.max(0, innerHeight - visualViewport.height - visualViewport.offsetTop)}px`));

/* the details behind the calendar button and web page */
const fillFacts = () => { $('facts').textContent = facts(); document.querySelectorAll('#correct [name]').forEach(i => { if (i !== document.activeElement) i.value = i.name === 'summary' ? state.spec.summary : state.spec.event[i.name]; }); };
$('correct').addEventListener('change', ({ target: i }) => {
  const v = i.value.trim(), before = state.spec;
  if (!v && ['name', 'date', 'place'].includes(i.name)) { i.value = state.spec.event[i.name]; return say('This can’t be empty.', 'bad'); }
  say(''); keep(); state.spec = i.name === 'summary' ? { ...state.spec, summary: v } : { ...state.spec, event: { ...state.spec.event, [i.name]: v } }; $('facts').textContent = facts(); edited(); check(before);
});

/* ---------- make it, change it ---------- */
const newPhotos = [];
const drawNew = () => $('newphotos').replaceChildren(...newPhotos.map((id, i) => thumb(id, () => { newPhotos.splice(i, 1); drawNew(); })));
$('changephoto').onchange = e => addPhotos(e.target, newPhotos.length, 3, id => { newPhotos.push(id); drawNew(); });
const ask = extra => post('/api/invite', { told: state.told, exact: state.exact, picture: state.picture, decor: state.decor, size: state.size, logo: state.logo, photos: state.photos, feel: state.feel, look: { ...state.look, auto: state.look.scheme === 'Choose for me' }, ...extra });
function adopt(spec) {                                               // the AI may have changed the colours, so keep the choices in step
  state.spec = stamped(spec); picked = -1;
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
  e.preventDefault(); if (busy()) return;
  if (state.picture.kind === 'photos' && !state.photos.length) return say('Please add at least one picture, or choose “Generate a graphic”.', 'bad');
  $('screen').classList.add('busy');
  working('Designing your invite. This can take a minute…', async () => {
    const out = await ask({}); state.log = []; state.changes = []; state.checked = []; take(out); state.made = facts(); state.past = []; editing = false; save(); draw(); show(); toPreview();
  });
};
$('change').onsubmit = e => {
  e.preventDefault(); const wish = $('ask').value.trim(); if (!wish || busy()) return;
  const before = { spec: state.spec, changes: state.changes }; $('screen').classList.add('busy');
  working('Making your change…', async () => {
    const out = await ask({ spec: state.spec, size: state.spec.size, changes: [...state.changes, wish], newPhotos, viewing: picked < 0 ? '' : `${nameOf(state.spec.elements[picked])} (item ${picked + 1} in the list)` });
    state.past = [...state.past, before].slice(-20); state.changes = [...state.changes, wish]; state.log.push({ cls: 'me', text: wish }); take(out);
    $('ask').value = ''; newPhotos.length = 0; drawNew(); save(); draw(); show(); toPreview();
  });
};
$('undo').onclick = () => { const last = state.past.pop(); if (!last || drag) return; typing = null; $('words2').blur(); const was = picked; adopt(last.spec); picked = was; state.changes = last.changes; if (state.log.at(-1)?.text !== 'Okay, that’s undone.') state.log.push({ text: 'Okay, that’s undone.' }); save(); draw(); show(); toPreview(); };
$('back').onclick = () => {                                          // starting again reads the description, so it has to know about details changed since
  if (state.exact && state.past.length) {                         // their exact words are now whatever the invite says
    state.told = $('told').value = state.spec.elements.filter(e => e.kind === 'text').sort((a, b) => a.y - b.y || a.x - b.x).map(e => e.text.replace(/\n/g, ' ')).join('\n'); state.changes = []; state.made = facts(); save();
  } else if (state.made && facts() !== state.made) { state.told = `${state.told.trim()}\n\nUpdate: it’s now ${facts()}.`; $('told').value = state.told; state.made = facts(); save(); }
  editing = true; draw(); $('told').focus();
};

/* ---------- sharing ---------- */
const address = () => `${location.origin}/i/${state.page.id}`, current = () => state.page?.sent === JSON.stringify(state.spec);
const clock = t => { const [h, m] = t.split(':').map(Number); return h === 12 && !m ? '12 noon' : `${h % 12 || 12}${m ? '.' + String(m).padStart(2, '0') : ''}${h < 12 ? 'am' : 'pm'}`; };
const when = e => `${new Date(e.date).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).replace(',', '')}${e.start ? `, ${clock(e.start)}${e.end ? ` to ${clock(e.end)}` : ''}` : ''}`;
const facts = () => `${state.spec.event.name}, ${when(state.spec.event)}, ${state.spec.event.place}`;
const blob = (canvas, type = 'image/png') => new Promise(done => canvas.toBlob(done, type, .9));
const saveFile = (file, name) => { const a = el('a', { href: URL.createObjectURL(file), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); };
async function card() {                                              // the wide picture social media shows with the link
  const { canvas } = await paint({ ...state.spec, imprint: '' }, .8), c = el('canvas', { width: 1200, height: 630 }), x = c.getContext('2d');
  const small = { W: 1200, H: 630, size: 20, font: '"Space Grotesk"', paper: '#17212b', ink: '#fff' }, tall = 630 - strip(x, state.spec.imprint, { ...small, paper: '' }), w = tall * canvas.width / canvas.height;
  x.filter = 'blur(28px)'; x.drawImage(canvas, -60, -60, 1320, 1320 * canvas.height / canvas.width); x.filter = 'none'; x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, 0, 1200, 630); x.drawImage(canvas, (1200 - w) / 2, 0, w, tall); strip(x, state.spec.imprint, small);
  return blob(c, 'image/jpeg');
}
function drawShare() {
  $('publish').textContent = !state.page || current() ? 'Share it' : 'Update my shared invite';
  if (!state.page || !state.spec) return;
  const e = state.spec.event, url = address(), q = encodeURIComponent, details = `${e.name}\n${when(e)}\n${e.place}`;
  $('linkout').value = url; $('facebook').href = `https://www.facebook.com/sharer/sharer.php?u=${q(url)}`; $('whatsapp').href = `https://wa.me/?text=${q(signed(`${details}\n\n${url}`))}`; $('email').href = `mailto:?subject=${q(`You’re invited: ${e.name}`)}&body=${q(signed(`${details}\n\n${state.spec.summary}\n\nDetails, and a button to add it to your calendar:\n${url}`))}`;
  $('native').hidden = !navigator.share; $('native').onclick = () => navigator.share({ title: e.name, text: signed(details), url }).catch(() => {});
  $('words').onclick = ev => copy(ev.target, [details, state.spec.summary, e.link && `Book or find out more: ${e.link}`, url, imprint()].filter(Boolean).join('\n\n'));
}
$('publish').onclick = () => current() ? $('sharing').showModal() : working('Putting your invite online…', async () => {
  const sent = JSON.stringify(state.spec), { canvas } = await paint(state.spec, 1.4), first = !state.page;
  const [image, wide] = await Promise.all([blob(canvas, 'image/jpeg').then(b => post('/api/photo', b, 'image/jpeg')), card().then(b => post('/api/photo', b, 'image/jpeg'))]);
  const { id, key } = await post('/api/publish', { kind: 'invite', spec: state.spec, image: image.id, card: wide.id, id: state.page?.id, key: state.page?.key });
  state.page = { id, key, sent }; state.log.push({ text: first ? 'Your invite is online.' : 'Your shared invite is updated. It can take a minute to show everywhere.' }); save(); draw(); if (first) $('sharing').showModal();
});
$('copy').onclick = e => copy(e.target, address());
$('download').onclick = async () => { const { canvas } = await paint(state.spec, state.spec.size === 'poster' ? 2.48 : 1.08); saveFile(await blob(canvas), `${state.page.id}.png`); };   // A4 at 300 dots per inch, or the size social media uses
$('unpublish').onclick = () => { if (confirm('Take your page down? The link will stop working.')) { $('sharing').close(); working('Taking it down…', async () => { await post('/api/unpublish', { kind: 'invite', ...state.page }); state.page = null; state.log.push({ text: 'Your page has been taken down. It can take a minute to disappear everywhere.' }); save(); draw(); }); } };

/* ---------- which half of the panel is showing ---------- */
let editing = !state.spec;
function drawLog() { $('log').replaceChildren(...state.log.slice(-12).map(m => el('p', { className: m.cls || '', textContent: m.text }))); $('log').scrollTop = $('log').scrollHeight; }
function draw() {
  $('form').hidden = !editing; $('makeit').hidden = !editing; $('chat').hidden = editing; $('share').hidden = editing; $('privacy').hidden = !editing; $('look').open = editing; $('undo').disabled = !state.past.length;
  if (state.spec) fillFacts();
  drawLog();
  drawChoices(); drawPhotos(); drawLogo(); drawLook(); drawShare(); pick(picked);
}
imprintBox(() => { state.spec = stamped(state.spec); save(); drawShare(); show(); });
state.spec = stamped(state.spec);                                    // it may have been changed in another tool
draw(); show();
