// What every tool's page needs: talking to the server, photos, colour schemes, copying.
export const $ = id => document.getElementById(id);
export const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

export const SCHEMES = {
  'Plum': ['#4b2e83', '#c8452f', '#ffd166'], 'Lagoon': ['#00707a', '#b5472c', '#ffe08a'], 'Forest': ['#1d6b4a', '#8a4b12', '#f2c14e'], 'Seaside': ['#14598c', '#c2452d', '#ffd166'],
  'Brick': ['#9c3b24', '#2f4858', '#f4b942'], 'Midnight': ['#23395d', '#7a2048', '#8fd3c8'],
};

/* ---------- talking to the server ---------- */
export async function post(url, data, type = 'application/json') {
  let res;
  try { res = await fetch(url, { method: 'POST', headers: { 'content-type': type }, body: type === 'application/json' ? JSON.stringify(data) : data }); }
  catch { throw new Error('We couldn’t reach the internet. Please check your connection and try again.'); }
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(out.error || 'Something went wrong. Please try again.');
  return out;
}
let running = false;
export const busy = () => running;
export async function work(message, job, after) {
  if (running) return;
  running = true; say(message, 'busy');
  document.querySelectorAll('.panel button').forEach(b => b.disabled = true);
  try { await job(); say(''); } catch (e) { say(e.message, 'bad'); }
  running = false; document.querySelectorAll('.panel button').forEach(b => b.disabled = false);
  after?.();
}
export const say = (text, cls = '') => { $('status').textContent = text; $('status').className = cls; };

/* ---------- photos: shrunk here first, which also strips the location phones store in them ---------- */
async function shrink(file, max, type) {
  let bmp;
  try { bmp = await createImageBitmap(file); } catch { throw new Error(`We couldn’t open “${file.name}”. Please try a JPG or PNG.`); }
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height)), c = el('canvas', { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) });
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise(done => c.toBlob(done, type, .84));
}
export const send = async (file, max = 1400, type = 'image/jpeg') => (await post('/api/photo', await shrink(file, max, type), type)).id;
export const thumb = (id, remove) => el('div', { className: 'thumb' }, el('img', { src: '/photo/' + id, alt: 'Your photo' }), el('button', { type: 'button', textContent: '×', ariaLabel: 'Remove this photo', onclick: remove }));
export function addPhotos(input, have, max, add) {
  const files = [...input.files], room = max - have; input.value = '';
  return work(files.length > 1 ? 'Adding your photos…' : 'Adding your photo…', async () => {
    for (const f of files.slice(0, room)) add(await send(f));
    if (files.length > room) throw new Error(`You can add up to ${max} photos here.`);
  });
}

/* ---------- sharing ---------- */
export async function copy(button, text) {
  const was = button.textContent;
  try { await navigator.clipboard.writeText(text); button.textContent = 'Copied'; } catch { $('link').select(); button.textContent = 'Press Ctrl+C'; }
  setTimeout(() => button.textContent = was, 2000);
}
