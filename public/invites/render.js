// Draws an invite (src/invite.js says what's in one) on a canvas.
import { strip } from '/shared/ui.js';
export const SIZES = { poster: 1414, square: 1000, story: 1778 };
const FONTS = { modern: 'Space Grotesk', rounded: 'Nunito', classic: 'Georgia' }, WEIGHT = { regular: 500, bold: 700, heavy: 800 };

/* ---------- colours (the same rules as public/engine/wrapped.js: darken until white text is readable) ---------- */
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lumOf = c => c.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
const mix = (h, to, t) => '#' + rgb(h).map(v => Math.round(v + (to - v) * t).toString(16).padStart(2, '0')).join('');
const readable = (h, ratio) => { while (1.05 / (lumOf(rgb(h)) + .05) < ratio) h = mix(h, 0, .05); return h; };
const contrast = (a, b) => (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
export const palette = s => ({ main: readable(s.brand, 5.6), second: readable(s.accent, 4.7), highlight: s.highlight, pale: mix(s.brand, 255, .92), dark: mix(readable(s.brand, 5.6), 0, .6), white: '#ffffff' });

const loaded = new Map();                                            // pictures, kept so redrawing is instant
function image(src) {
  if (!loaded.has(src)) loaded.set(src, new Promise(done => { const i = new Image(); i.onload = () => done(i); i.onerror = () => { loaded.delete(src); done(null); }; i.src = src; }));
  return loaded.get(src);
}
// Safari and Firefox need a size on an SVG before they'll draw it
const sized = (svg, w, h) => { const open = svg.match(/^<svg[^>]*>/)[0]; return 'data:image/svg+xml,' + encodeURIComponent(svg.replace(open, open.replace(/\s(width|height)="[^"]*"/g, '').replace('<svg', `<svg width="${Math.round(w * 2)}" height="${Math.round(h * 2)}"`))); };

/* ---------- text: wrap it, and shrink it until it fits its box ---------- */
function fit(x, e, family) {
  let size = e.size, lines, lh;
  for (; ; size *= .96) {
    x.font = `${WEIGHT[e.weight]} ${size}px "${family}", sans-serif`; lh = size * (size > 70 ? 1.04 : 1.22); lines = []; let wide = false;
    for (const para of e.text.split('\n')) {
      let line = '';
      for (const word of para.split(' ')) {
        const next = line ? line + ' ' + word : word;
        if (line && x.measureText(next).width > e.w) { lines.push(line); line = word; } else line = next;
        if (x.measureText(word).width > e.w) wide = true;
      }
      lines.push(line);
    }
    if ((!wide && (e.mine || lines.length * lh <= e.h * 1.02)) || size < 15) return { size, lines, lh };
  }
}
// If the boxes of two pieces of text overlap, the upper one gives way, so words never land on words.
function separate(texts) {
  for (const a of texts) for (const b of texts) if (a !== b && a.y < b.y && a.y + a.h > b.y && a.x < b.x + b.w && b.x < a.x + a.w && b.y - a.y > a.h * .3) a.h = b.y - a.y - 8;
}

export async function draw(spec, scale = 1) {
  const W = 1000, H = SIZES[spec.size], c = document.createElement('canvas'); c.width = W * scale; c.height = H * scale;
  const x = c.getContext('2d', { willReadFrequently: true }), colours = palette(spec), hex = v => colours[v] || v, family = e => FONTS[e.font === 'same' || !e.font ? spec.font : e.font];
  const items = spec.elements.map((e, at) => ({ ...e, at, panel: '' }));
  const isText = e => e.kind === 'text';
  items.sort((a, b) => isText(a) - isText(b));                       // words always go on top, so nothing can cover a date
  for (const q of items.filter(e => e.kind === 'code' && !e.mine)) for (const t of items.filter(e => isText(e) && !e.mine)) {   // and words make room for a code, or it won't scan
    if (t.y < q.y + q.h && q.y < t.y + t.h && t.x < q.x + q.w && q.x < t.x + t.w) { if (q.x - t.x > 200) t.w = q.x - t.x - 20; else { const right = t.x + t.w; t.x = q.x + q.w + 20; t.w = Math.max(120, right - t.x); } }
  }
  const small = { W, H, size: 21, font: `"${FONTS[spec.font]}"` }; await document.fonts.load(`500 21px ${small.font}`).catch(() => {});
  const k = 1 - strip(x, spec.imprint, small) / H;                   // the whole design closes up a little to leave room for the imprint
  for (const e of items) { e.y *= k; e.h *= k; e.size *= k; if (e.kind === 'circle') { e.x += e.w * (1 - k) / 2; e.w *= k; } }
  separate(items.filter(e => isText(e) && !e.rotate && !e.mine));   // anything they placed themselves (mine) stays just as they left it
  await Promise.all([...new Set(items.filter(e => e.kind === 'text').map(e => `${WEIGHT[e.weight]} 40px "${family(e)}"`))].map(f => document.fonts.load(f).catch(() => {})));
  await Promise.all(items.map(async e => { if (e.kind === 'photo') e.img = await image('/photo/' + e.photo); if (e.kind === 'picture') e.img = await image(sized(e.svg, e.w, e.h)); }));
  x.scale(scale, scale); x.fillStyle = hex(spec.background); x.fillRect(0, 0, W, H);
  for (const e of items) {
    let words; e.box = [e.x, e.y, e.w, e.h];
    if (e.kind === 'text') {
      if (e.mine && !e.rotate) { const right = Math.min(980, e.x + e.w); e.x = Math.min(Math.max(20, e.x), 860); e.w = Math.max(120, right - e.x); }   // wrap at the edge of the page: words are never cut off
      words = fit(x, e, family(e)); const tall = words.lines.length * words.lh;
      e.top = e.y + (e.valign === 'middle' ? (e.h - tall) / 2 : e.valign === 'bottom' ? e.h - tall : 0); e.tall = tall; Object.assign(e, words);
      if (e.mine) { if (!e.rotate) e.y = Math.max(10, Math.min(e.y, H * k - tall - 10)); e.top = e.y; e.h = tall; }
      const wide = Math.max(20, ...e.lines.map(l => x.measureText(l).width)); e.box = [e.align === 'left' ? e.x : e.align === 'right' ? e.x + e.w - wide : e.x + (e.w - wide) / 2, e.top, wide, tall];
      const behind = look(c, scale, e), lum = v => lumOf(rgb(hex(v)));
      const worst = v => { const s = behind.map(b => contrast(lum(v), b)).sort((a, b) => a - b); return s[Math.floor(s.length * .15)] ?? 21; };
      if (e.mine) { if (worst(e.colour) < 3) e.panel = contrast(lum(e.colour), lum('white')) > contrast(lum(e.colour), lum('dark')) ? 'white' : 'dark'; }   // their colour, with something behind it if it can't be read
      else if (worst(e.colour) < 3) {                                     // unreadable here, so use whichever of white or dark works, and a panel if neither does
        e.colour = worst('white') >= worst('dark') ? 'white' : 'dark';
        if (worst(e.colour) < 3) { e.panel = e.colour === 'white' ? 'dark' : 'white'; }
      }
    }
    x.save(); x.globalAlpha = e.opacity; x.translate(e.x + e.w / 2, e.y + e.h / 2); x.rotate(e.rotate * Math.PI / 180); x.translate(-e.x - e.w / 2, -e.y - e.h / 2);
    if (e.panel) { x.globalAlpha = .82; x.fillStyle = hex(e.panel); x.beginPath(); x.roundRect(e.box[0] - 16, e.top - 10, e.box[2] + 32, e.tall + 20, 14); x.fill(); x.globalAlpha = e.opacity; }
    x.fillStyle = hex(e.colour);
    if (e.kind === 'text') { x.textAlign = e.align; x.textBaseline = 'alphabetic'; const at = e.align === 'left' ? e.x : e.align === 'right' ? e.x + e.w : e.x + e.w / 2; e.lines.forEach((l, i) => x.fillText(l, at, e.top + i * e.lh + e.lh / 2 + e.size * .35)); }
    if (e.kind === 'box') { x.beginPath(); x.roundRect(e.x, e.y, e.w, e.h, Math.min(e.radius, e.w / 2, e.h / 2)); x.fill(); }
    if (e.kind === 'circle') { x.beginPath(); x.ellipse(e.x + e.w / 2, e.y + e.h / 2, e.w / 2, e.h / 2, 0, 0, 7); x.fill(); }
    if (e.kind === 'code') code(x, spec.event.link, e);
    if (e.img) {
      const r = e.img.naturalWidth / e.img.naturalHeight, cover = e.kind === 'photo' && e.fit === 'cover', wide = r > e.w / e.h;
      const w = wide === cover ? e.h * r : e.w, h = wide === cover ? e.h : e.w / r;
      if (cover || e.radius) { x.beginPath(); x.roundRect(e.x, e.y, e.w, e.h, Math.min(e.radius, e.w / 2, e.h / 2)); x.clip(); }
      x.drawImage(e.img, e.x + (e.w - w) / 2, e.y + (e.h - h) / 2, w, h);
    }
    x.restore();
  }
  const paper = hex(spec.background), l = lumOf(rgb(paper));
  strip(x, spec.imprint, { ...small, paper, ink: contrast(l, 1) >= contrast(l, lumOf(rgb(colours.dark))) ? '#ffffff' : colours.dark });
  return { canvas: c, k, items };
}
// brightness of what's already drawn where some text will go, as a small grid
function look(c, scale, e) {
  const s = document.createElement('canvas'); s.width = 16; s.height = 8; const x = s.getContext('2d', { willReadFrequently: true });
  const x0 = Math.max(0, e.x), y0 = Math.max(0, e.top), w = Math.min(1000, e.x + e.w) - x0, h = Math.min(c.height / scale, e.top + e.tall) - y0;
  if (w < 2 || h < 2) return [];
  x.drawImage(c, x0 * scale, y0 * scale, w * scale, h * scale, 0, 0, 16, 8);
  const d = x.getImageData(0, 0, 16, 8).data, out = [];
  for (let i = 0; i < d.length; i += 4) out.push(lumOf([d[i], d[i + 1], d[i + 2]]));
  return out;
}
function code(x, link, e) {
  const qr = qrcode(0, 'M'); qr.addData(link); qr.make();
  const n = qr.getModuleCount(), side = Math.min(e.w, e.h), cell = side / (n + 8);
  x.fillStyle = '#fff'; x.fillRect(e.x, e.y, side, side); x.fillStyle = '#000';
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (qr.isDark(r, k)) x.fillRect(e.x + (k + 4) * cell, e.y + (r + 4) * cell, cell + .3, cell + .3);
}
