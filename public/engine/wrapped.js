/* Draws a Wrapped from a spec (plain data: see src/spec.js). No markup ever comes from the spec: every string goes through esc().
   Scene artwork and motion started in the Barnet Labour Wrapped. */
(() => {
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const num = (v, dp = 0) => v.toLocaleString('en-GB', { minimumFractionDigits: dp, maximumFractionDigits: dp });
const decimals = v => (String(v).split('.')[1] || '').length;

/* ---------- colours: darken whatever colour we're given until white text is readable on it ---------- */
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lum = h => rgb(h).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
const mix = (h, to, t) => '#' + rgb(h).map(v => Math.round(v + (to - v) * t).toString(16).padStart(2, '0')).join('');
const readable = (h, ratio) => { while (1.05 / (lum(h) + .05) < ratio) h = mix(h, 0, .05); return h; };
const FONTS = { modern: '"Space Grotesk"', rounded: 'Nunito', classic: 'Georgia, "Times New Roman"' };
function palette({ brand, accent, highlight, font }) {
  const teal = readable(brand, 6.2), berry = readable(accent, 4.7);
  const vars = { brand, teal, 'teal-d': mix(teal, 0, .32), berry, 'berry-d': mix(berry, 0, .24), 'berry-l': mix(berry, 255, .38), gold: highlight, font: FONTS[font],
    navy: mix(readable(brand, 6.2), 0, .62), snow: mix(brand, 255, .94), ink: mix(readable(brand, 6.2), 0, .72) };   // night and paper shades belong to the scheme too
  let glow = highlight;                                              // the highlight is used for small text on the main colour, so lighten it until that's readable
  while ((lum(glow) + .05) / (lum(teal) + .05) < 4.5 && lum(glow) < .98) glow = mix(glow, 255, .06);
  vars['gold-l'] = glow;
  for (const k in vars) document.documentElement.style.setProperty('--' + k, vars[k]);
}

/* ---------- words shared by every scene ---------- */
const rv = (a, b = a + .12) => `style="--a:${a};--b:${b}"`;
const counter = (v, a, b, lin) => `<span aria-hidden="true" data-count="${v}" data-dp="${decimals(v)}" data-a="${a}" data-b="${b}"${lin ? ' data-lin' : ''}>0</span><span class="sr">${num(v, decimals(v))}</span>`;
function words(s, { a = .25, b = .82, burst = false, count = true } = {}) {
  const long = /[a-z]{3}/i.test(s.suffix), n = (s.prefix + num(s.count ?? 0, decimals(s.count ?? 0)) + (long ? '' : s.suffix)).length;
  const c = s.count === null ? '' : counter(s.count, a, b, !burst);
  return `${s.kicker ? `<p class="kicker rv" ${rv(0)}>${esc(s.kicker)}</p>` : ''}
    ${count && s.count !== null ? `${s.over ? `<p class="over rv" ${rv(.03)}>${esc(s.over)}</p>` : ''}
    <p class="huge rv${long ? ' tonnes' : ''}" style="--a:.04;--b:.16;--n:${Math.max(n, 3)}">${esc(s.prefix)}${burst ? `<span class="hit" data-count-host>${c}</span>` : c}${long ? ` <small>${esc(s.suffix)}</small>` : esc(s.suffix)}</p>` : ''}
    ${s.heading ? `<h2 class="rv${s.heading.length > 55 ? ' long' : ''}" ${rv(.07)}>${esc(s.heading)}</h2>` : ''}
    ${s.text ? `<p class="lede rv" ${rv(.1)}>${esc(s.text)}</p>` : ''}`;
}
const CLOUD = (style, c, c2, far) => `<svg class="cloud${far ? ' far' : ''}" style="${style}" viewBox="0 0 120 60"><path d="M22 56H98a20 20 0 0 0-2-38 28 28 0 0 0-52-4 22 22 0 0 0-22 42z" fill="${c}"/><path d="M22 56H98a20 20 0 0 0 9-5H14a22 22 0 0 0 8 5z" fill="${c2}"/></svg>`;
const NIGHT = 'color-mix(in srgb, var(--navy), #fff 14%)', NIGHT2 = 'color-mix(in srgb, var(--navy), #fff 8%)';
const split = (text, art) => `<div class="stage"><div class="split"><div class="copy">${text}</div>${art}</div></div>`;
const picture = svg => `<img src="data:image/svg+xml,${encodeURIComponent(svg)}" alt="">`;
const FLAG = '<svg viewBox="0 0 80 52"><path d="M0 0h80l-12 26 12 26H0z" fill="var(--holly)"/></svg>';
const steps = (a, b, n) => Array.from({ length: n }, (_, i) => +(a + (b - a) * i).toFixed(3));

/* ---------- the scene library: type → [scroll length, stage markup, per-frame hook] ---------- */
const SCENES = {
  homes: s => [240, `<div class="stage"><div class="estate" data-estate data-from=".2" data-to=".85" aria-hidden="true"></div><div class="copy card">${words(s)}</div></div>`],
  icons: s => [230, `<div class="stage"><div class="estate" data-icons="${esc(JSON.stringify(s.icons))}" data-from=".2" data-to=".85" aria-hidden="true"></div><div class="copy card">${words(s)}</div></div>`],
  street: s => [230, `<div class="stage top"><div class="stars" data-stars="80" aria-hidden="true"></div><div class="moon" aria-hidden="true"></div><div class="sky" aria-hidden="true">
      ${CLOUD('--x:3%;--y:9%;--w:clamp(90px, 12vw, 170px);--s:12;opacity:.85', NIGHT, NIGHT2)}${CLOUD('--x:21%;--y:30%;--w:clamp(70px, 8vw, 120px);--s:-8;opacity:.7', NIGHT, NIGHT2, 1)}
      ${CLOUD('--x:58%;--y:12%;--w:clamp(80px, 9vw, 130px);--s:9;opacity:.75', NIGHT, NIGHT2, 1)}${CLOUD('--x:76%;--y:33%;--w:clamp(90px, 11vw, 160px);--s:-10;opacity:.9', NIGHT, NIGHT2)}</div>
    <div class="street" data-street data-from=".22" data-to=".85" aria-hidden="true"></div><div class="copy">${words(s)}</div></div>`],
  burst: s => [220, `<div class="stage"><div class="confetti" data-confetti="18" aria-hidden="true"></div><div class="copy">${words(s, { b: .7, burst: true })}</div></div>`, 'burst'],
  lights: s => [220, `<div class="stage"><div class="lights" data-lights="44" data-from=".25" data-to=".8" aria-hidden="true"><svg></svg></div><div class="copy">${words(s)}</div></div>`],
  map: s => {
    const stat = (v, label, cls, a, b) => v === null ? '' : `<div><p class="n">${counter(v, a, b, 1)}</p><p class="lbl"><i class="${cls}"></i>${esc(label)}</p></div>`;
    return [230, `<div class="stage"><div class="map" data-map aria-hidden="true"></div><div class="copy card mapcard">${words(s, { count: false })}
      <div class="legend rv" ${rv(.1)}>${stat(s.count, s.labels[0], '', .24, .6)}${stat(s.count2, s.labels[1], 'cam', .55, .85)}</div></div></div>`];
  },
  stamp: s => [200, `<div class="stage"><div class="dots-bg" aria-hidden="true"></div><div class="copy">${s.kicker ? `<p class="kicker rv" ${rv(0)}>${esc(s.kicker)}</p>` : ''}
    <h2 class="typed${s.heading.length > 55 ? ' long' : ''}"><span class="sr">${esc(s.heading)}</span><span aria-hidden="true"><span class="tx" data-full="${esc(s.heading)}"></span><span class="caret"></span><span class="rest" style="visibility:hidden"></span></span></h2>
    <p class="stamp">${esc(s.stamp)}</p>${s.text ? `<p class="lede rv" ${rv(.55)}>${esc(s.text)}</p>` : ''}</div></div>`, 'typed'],
  contract: s => [230, split(words(s), `<div class="contract rv" ${rv(.1)} aria-hidden="true"><div class="sheet l"><div class="doc"><h3>Contract</h3><p>${esc(s.labels[0])}</p>${[92, 80, 88, 60, 84, 72, 40].map(w => `<i style="--w:${w}%"></i>`).join('')}<span class="stampx">${esc(s.stamp || 'ENDED')}</span></div></div><div class="sheet r"></div></div>`)],
  weights: s => {
    const at = [[36, 146], [92, 146], [148, 146], [204, 146], [64, 112], [120, 112], [176, 112], [92, 78], [148, 78], [120, 44]], pi = steps(.26, .314, 10);
    const top = num(s.count ?? 0, decimals(s.count ?? 0));
    return [230, split(words(s, { a: .26, b: .8 }), `<svg class="scale rv" ${rv(.1)} viewBox="0 0 300 360" aria-hidden="true"><rect x="136" y="188" width="28" height="22" fill="#c9cfd3"/><rect x="40" y="206" width="220" height="140" rx="28" fill="var(--snow)"/><circle cx="150" cy="284" r="50" fill="#fff" stroke="var(--gold)" stroke-width="6"/>
      <g stroke="var(--ink)" stroke-width="3" stroke-linecap="round" opacity=".5">${[-120, -60, 0, 60, 120].map(r => `<line x1="150" y1="240" x2="150" y2="250" transform="rotate(${r} 150 284)"/>`).join('')}</g>
      ${top.length < 6 ? `<g font-family="Space Grotesk, sans-serif" font-weight="700" font-size="${top.length > 3 ? 10 : 12}" fill="var(--ink)" text-anchor="middle" opacity=".7"><text x="121" y="305">0</text><text x="177" y="305">${top}</text></g>` : ''}
      <g class="needle"><line x1="150" y1="284" x2="150" y2="246" stroke="var(--berry)" stroke-width="5" stroke-linecap="round"/><circle cx="150" cy="284" r="6" fill="var(--berry)"/></g>
      <g class="plat"><rect x="20" y="180" width="260" height="12" rx="6" fill="var(--snow)"/>${at.map(([x, y], i) => `<g transform="translate(${x} ${y})"><g class="wt" style="--pi:${pi[i]}"><path d="M17 1a10 9 0 0 1 20 0" fill="none" stroke="var(--ink)" stroke-width="5"/><path d="M8 0h38l8 34H0z" fill="var(--ink)"/><path d="M12 5h30" stroke="var(--gold-l)" stroke-width="3" stroke-linecap="round" opacity=".7"/></g></g>`).join('')}</g></svg>`)];
  },
  park: s => [240, `<div class="stage parkland"><div class="sky" aria-hidden="true"><svg class="sun" viewBox="-60 -60 120 120"><g class="rays" fill="var(--gold)">${steps(0, 30, 12).map(r => `<rect x="-3.5" y="-52" width="7" height="14" rx="3.5" transform="rotate(${r})"/>`).join('')}</g><circle r="30" fill="var(--gold-l)" stroke="var(--gold)" stroke-width="4"/></svg>
      ${CLOUD('--x:4%;--y:7%;--w:clamp(80px, 11vw, 150px);--s:14', '#fff', '#dcebf0')}${CLOUD('--x:22%;--y:20%;--w:clamp(60px, 7vw, 100px);--s:-9', '#fff', '#dcebf0', 1)}${CLOUD('--x:60%;--y:5%;--w:clamp(70px, 8vw, 110px);--s:10', '#fff', '#dcebf0', 1)}${CLOUD('--x:72%;--y:22%;--w:clamp(70px, 9vw, 120px);--s:-7', '#fff', '#dcebf0')}</div>
    <div class="land" data-park aria-hidden="true"><i class="hill" style="--l:-10%;--w:70%;--h:70%;--c:#c3e5b8"></i><i class="hill" style="--l:45%;--w:70%;--h:60%;--c:#c3e5b8"></i><i class="hill" style="--l:-20%;--w:140%;--h:42%;--c:#a5d79e"></i></div>
    <div class="copy">${words(s)}${s.labels.length ? `<div class="parks rv" ${rv(.08)}>${s.labels.map((l, i) => `<div class="park"><div class="pole" style="--a:${.28 + i * .14}" aria-hidden="true"><span class="flag">${FLAG}</span></div><b style="--a:${.28 + i * .14}">${esc(l)}</b></div>`).join('')}</div>` : ''}</div></div>`],
  battery: s => [220, split(words(s, { a: .28, b: .8 }), `<div class="battery rv" ${rv(.1)} aria-hidden="true"><div class="charge">${steps(.28, .384, 5).map(p => `<i style="--pi:${p}"></i>`).join('')}</div><svg class="bolt" viewBox="0 0 40 60"><path d="M24 0 2 34h15l-3 26 24-36H22Z" fill="var(--gold-l)"/></svg></div>`)],
  award: s => [210, split(words(s), `<svg class="medal" viewBox="0 0 120 150" aria-hidden="true"><g><path d="M38 70 22 146l22-14 12 18 10-76Z" fill="var(--blush)"/><path d="M82 70l16 76-22-14-12 18-10-76Z" fill="var(--snow)" stroke="var(--blush)" stroke-width="2"/><circle cx="60" cy="60" r="52" fill="var(--gold)"/><circle cx="60" cy="60" r="40" fill="var(--gold-l)" stroke="var(--gold)" stroke-width="3" stroke-dasharray="4 5"/><path transform="translate(60 61) scale(1.35)" d="M0-18 5.3-6.6 17.8-5 8.6 3.6 11 16 0 9.9-11 16-8.6 3.6-17.8-5-5.3-6.6Z" fill="var(--berry)"/></g></svg>`)],
  network: s => [220, `<div class="stage"><svg class="net" aria-hidden="true"></svg><div class="copy glow">${words(s)}</div></div>`],
  drawing: s => [220, split(words(s), `<div class="drawing rv" ${rv(.12, .3)}>${picture(s.svg)}</div>`)],
  photos: s => [220, split(words(s), `<div class="snaps n${s.photos.length}">${s.photos.map((p, i) => `<figure class="snap" style="--pi:${(.1 + i * .12).toFixed(2)};--rot:${[-2.5, 3, -1.5][i]}deg;--fx:${i % 2 ? 50 : -30}vw"><img src="/photo/${encodeURIComponent(p.id)}" alt="${esc(p.alt)}"></figure>`).join('')}</div>`)],
};
const TONES = { brand: 'teal', dark: 'deep', navy: 'navy', accent: 'berry', green: 'holly', light: 'snow' };

function markup(spec, skip) {
  const ws = spec.short.split(/\s+/).filter(Boolean), cols = Math.max(4, ...ws.map(w => [...w].length)), title = `${spec.org} Wrapped ${spec.year}`;
  const logo = spec.logo ? `<p class="lab-logo big"><img src="/photo/${encodeURIComponent(spec.logo)}" alt="${esc(spec.org)}"></p>` : `<p class="hero-org${spec.org.length > 24 ? ' long-name' : spec.org.length <= 16 ? ' short-name' : ''}">${esc(spec.org)}</p>`;
  const fall = n => spec.decor === 'snow' ? `<div class="snowfall" data-snow="${n}" aria-hidden="true"></div>` : '';
  let i = 0;
  const o = !skip && spec.intro, [cols2, rows2] = { burst: [5, 5], doors: [2, 1] }[o?.exit] || [1, 1];
  const art = !o ? '' : o.style === 'picture'
    ? `<span class="pieces ${o.exit}" style="--pic:url(&quot;data:image/svg+xml,${encodeURIComponent(o.svg)}&quot;);--c:${cols2};--r:${rows2}" aria-hidden="true">${Array.from({ length: cols2 * rows2 }, (_, k) => `<span class="tile"><i style="background-position:${cols2 > 1 ? k % cols2 / (cols2 - 1) * 100 : 0}% ${rows2 > 1 ? Math.floor(k / cols2) / (rows2 - 1) * 100 : 0}%"></i></span>`).join('')}</span>`
    : `<span class="tiles" style="--cols:${cols};--rows:${ws.length}" aria-hidden="true">${ws.map(w => `<span class="word">${[...w].map(c => `<span class="tile" style="--i:${i};--tilt:${(i++ % 2 ? 1 : -1) * (4 + i % 3)}deg"><i>${esc(c)}</i></span>`).join('')}</span>`).join('')}</span>`;
  return `${!o ? '' : `<div id="intro" class="${o.style === 'picture' ? o.exit : 'burst'}">${spec.decor === 'snow' ? '<div class="snowfall" data-snow="50" data-crystals="34" aria-hidden="true"></div>' : ''}
    <button class="unwrap" id="unwrap" aria-label="${esc(o.prompt)}: ${esc(title)}">${art}
    <span class="wr" aria-hidden="true">${o.style === 'picture' ? `<b>${esc(spec.short)}</b>` : ''}Wrapped <span>${esc(spec.year)}</span></span><span class="go-hint" aria-hidden="true">${esc(o.prompt)}</span></button></div>`}
  <main>
    <section class="scene page-1 teal" style="--len:170"><div class="stage"><div class="geo" aria-hidden="true"><i class="g1"></i><i class="g2"></i><i class="g3"></i></div>${fall(40)}<div class="hero">${logo}<h1 style="--y:${Math.max(4, spec.year.length)}"><b>Wrapped</b><span>${esc(spec.year)}</span></h1></div>
      <div class="hint" aria-hidden="true"><b>Swipe!</b><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M24 6v34M10 27l14 14 14-14"/></svg></div></div></section>
    ${spec.scenes.map((s, n) => { const [len, html, fx] = SCENES[s.type](s); return `<section class="scene page-${n + 2} ${TONES[s.tone]}" data-fx="${fx || ''}" style="--len:${len}">${s.svg && s.type !== 'drawing' ? html.replace(/<\/div>$/, `<div class="sticker ${s.place} rv" ${rv(.2, .34)} aria-hidden="true">${picture(s.svg)}</div></div>`) : html}</section>`; }).join('\n')}
    <section class="scene page-last berry" style="--len:180"><div class="stage"><div class="grow" aria-hidden="true"></div>${fall(40)}<div class="geo end" aria-hidden="true"><i class="g2"></i><i class="g3"></i></div><div class="copy finale"><h2 class="rv" ${rv(.3, .45)}>Thank you</h2><p class="lede rv" ${rv(.38, .52)}>${esc(spec.thanks)}</p><p class="sign rv" ${rv(.44, .58)}>${esc(spec.sign)}</p></div><p id="imprint"${spec.imprint ? '' : ' hidden'}>${esc(spec.imprint)}</p></div></section>
  </main>`;
}

/* opts.skip: no opening animation; opts.at: jump to this scene (0 = title). Both are for the editor's preview. */
window.renderWrapped = async (spec, opts = {}) => {
  palette(spec);
  document.title = `${spec.org} Wrapped ${spec.year}`;
  document.body.className = opts.skip || !spec.intro ? '' : 'locked';
  document.body.innerHTML = markup(spec, opts.skip);
  document.body.append(Object.assign(document.createElement('style'), { textContent: spec.css || '' }));   // the officer's own tweaks, written by the AI
  if (spec.decor === 'none') document.querySelectorAll('.confetti').forEach(c => c.remove());
  document.querySelectorAll('.drawing img, .sticker img').forEach(i => i.addEventListener('error', () => i.remove()));   // a broken drawing just doesn't show
  await document.fonts.ready;                                        // the map measures its card, so wait for the real font
  animate(spec.decor === 'snow', opts.at);
};

function animate(festive, at) {

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const easeOut = t => 1 - (1 - t) ** 3;
  const css = getComputedStyle(document.documentElement), V = n => css.getPropertyValue('--' + n).trim();   // palette lives in :root
  let seed = 2026;                                                   // seeded so the layout is the same on every visit
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const pick = a => a[Math.floor(rnd() * a.length)];
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const add = (tag, cls, parent, style) => { const e = document.createElement(tag); e.className = cls; if (style) e.style.cssText = style; parent.appendChild(e); return e; };
  const range = box => [+box.dataset.from, +box.dataset.to];
  const narrow = innerWidth < 760;
  // a random spot (in %) outside a central ellipse, so shapes frame the text rather than sit under it (phones: keep the middle band clear)
  const spot = (rx, ry) => {
    let x, y;
    do { x = 3 + rnd() * 94; y = 4 + rnd() * 92; }
    while (narrow ? y > 22 && y < 74 : ((x - 50) / rx) ** 2 + ((y - 50) / ry) ** 2 < 1);
    return [x, y];
  };

  /* ---------- falling snow ---------- */
  document.querySelectorAll('[data-snow]').forEach(box => {
    const n = Math.round(+box.dataset.snow * (narrow ? .5 : 1));
    for (let i = 0; i < n; i++) {
      const d = 7 + rnd() * 9;
      add('i', 'flake', box, `left:${(rnd() * 100).toFixed(1)}%;--z:${(3 + rnd() * 6).toFixed(1)}px;--o:${(.45 + rnd() * .5).toFixed(2)};--d:${d.toFixed(1)}s;--dx:${(-30 + rnd() * 60).toFixed(0)}px;animation-delay:${(-rnd() * d).toFixed(1)}s`);
    }
  });

  // pretty snowflakes: one arm drawn six times round the centre; a few arm designs so no two look alike
  const ARMS = ['M0 0V-10M0-6l-3-3M0-6l3-3', 'M0 0V-10M0-4l-2.6-2M0-4l2.6-2M0-7.2l-2-1.7M0-7.2l2-1.7', 'M0 0V-10M-2.6-7.4h5.2M-1.8-4h3.6', 'M0 0V-10M0-5l-3.4-1.6M0-5l3.4-1.6M0-8.2l-1.6-1.4M0-8.2l1.6-1.4'];
  document.querySelectorAll('[data-crystals]').forEach(box => {
    for (let i = 0; i < +box.dataset.crystals * (narrow ? .6 : 1); i++) {
      const d = 9 + rnd() * 10, arm = pick(ARMS), w = (1.1 + rnd() * .6).toFixed(2);
      add('div', 'xtal', box, `left:${(rnd() * 100).toFixed(1)}%;--z:${(14 + rnd() * 30).toFixed(0)}px;--o:${(.55 + rnd() * .45).toFixed(2)};--d:${d.toFixed(1)}s;--dx:${(-40 + rnd() * 80).toFixed(0)}px;--sd:${(6 + rnd() * 10).toFixed(1)}s;animation-delay:${(-rnd() * d).toFixed(1)}s`)
        .innerHTML = `<svg viewBox="-12 -12 24 24" fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="round">${[0, 60, 120, 180, 240, 300].map(a => `<path transform="rotate(${a})" d="${arm}"/>`).join('')}</svg>`;
    }
  });

  /* ---------- 3 · stars over the street: scattered over the sky, a few twinkle ---------- */
  document.querySelectorAll('[data-stars]').forEach(box => {
    for (let i = 0; i < +box.dataset.stars * (narrow ? .6 : 1); i++)
      add('i', 'star' + (rnd() < .3 ? ' tw' : ''), box, `left:${(rnd() * 100).toFixed(1)}%;top:${(rnd() * 62).toFixed(1)}%;--z:${(1 + rnd() * 2.2).toFixed(1)}px;--o:${(.35 + rnd() * .6).toFixed(2)};--d:${(1.4 + rnd() * 2.4).toFixed(1)}s;animation-delay:${(-rnd() * 3).toFixed(1)}s`);
  });

  /* ---------- 1 · snowflakes and stars ---------- */
  const SHAPES = c => [
    `<g stroke="${c}" stroke-width="2.6" stroke-linecap="round"><path d="M14 1v22M4.5 6.5l19 11M4.5 17.5l19-11"/><path d="M11 3.5 14 6l3-2.5M11 20.5 14 18l3 2.5"/></g>`,
    `<path d="M14 1l3.2 7 7.6.8-5.7 5.1 1.6 7.5L14 17.6l-6.7 3.8 1.6-7.5L3.2 8.8l7.6-.8z" fill="${c}"/>`,
    `<circle cx="14" cy="12" r="7" fill="${c}"/>`,
    `<circle cx="14" cy="12" r="7.5" fill="none" stroke="${c}" stroke-width="3.5"/>`,
  ];
  if (!festive) SHAPES.skip = 1;                                    // no snowflakes outside Christmas
  document.querySelectorAll('[data-confetti]').forEach(box => {
    const cols = [V('snow'), V('gold-l'), V('mint'), V('blush')];
    for (let i = 0; i < +box.dataset.confetti * (narrow ? .6 : 1); i++) {
      const [x, y] = spot(36, 30), size = 16 + rnd() * 28;
      add('div', 'cf', box, `left:${x}%;top:${y}%;--s:${(10 + rnd() * 60).toFixed(1)};--r:${(-180 + rnd() * 360).toFixed(0)}`)
        .innerHTML = `<svg width="${size.toFixed(0)}" height="${(size * 24 / 28).toFixed(0)}" viewBox="0 0 28 24" style="--d:${(2 + rnd() * 3).toFixed(2)}s;animation-delay:${(-rnd() * 4).toFixed(2)}s">${pick(SHAPES(pick(cols)).slice(SHAPES.skip || 0))}</svg>`;
    }
  });

  /* ---------- 2 · the estate: houses fill the screen, popping up in random order (rebuilt on resize) ---------- */
  function buildEstate(box) {
    const W = box.clientWidth, H = box.clientHeight, cell = W < 760 ? 38 : 52;
    const cols = Math.ceil(W / cell) + 1, rows = Math.ceil(H / cell) + 1, n = cols * rows, [a, b] = range(box);
    const walls = [V('teal'), V('berry'), V('holly'), V('gold'), V('berry-l'), V('holly-l')], roofs = [V('ink'), V('berry-d'), V('teal-d')];
    box.style.gridTemplateColumns = `repeat(${cols}, ${cell - 4}px)`; box.innerHTML = '';
    const rank = shuffle([...Array(n).keys()]);
    for (let k = 0; k < n; k++) add('i', 'hs', box, `--pi:${(a + (b - a) * rank[k] / n).toFixed(4)};--c:${pick(walls)};--roof:${pick(roofs)};--sz:${(.82 + rnd() * .18).toFixed(2)}`);
  }

  /* ---------- emoji filling the screen, for any achievement without its own artwork ---------- */
  function buildIcons(box) {
    const W = box.clientWidth, H = box.clientHeight, cell = W < 760 ? 46 : 60, icons = JSON.parse(box.dataset.icons);
    const cols = Math.ceil(W / cell) + 1, n = cols * (Math.ceil(H / cell) + 1), [a, b] = range(box), rank = shuffle([...Array(n).keys()]);
    box.style.gridTemplateColumns = `repeat(${cols}, ${cell - 4}px)`; box.innerHTML = '';
    for (let k = 0; k < n; k++) add('i', 'emoji', box, `height:${cell - 4}px;font-style:normal;--pi:${(a + (b - a) * rank[k] / n).toFixed(4)};--sz:${(.8 + rnd() * .3).toFixed(2)}`).textContent = pick(icons);
  }

  /* ---------- 3 · a little street at night: snowy roofs, street lamps, windows switching on one by one (rebuilt on resize) ---------- */
  function buildStreet(box) {
    const W = box.clientWidth, H = box.clientHeight, [a, b] = range(box), f = v => v.toFixed(1);
    const uid = Math.random().toString(36).slice(2);
    const doors = [V('berry'), V('teal'), V('holly'), V('gold')];
    const y0 = H * .8, pave = H * .06;                               // front gardens end at y0; pavement, then the road
    const houses = [];                                               // each: svg string + its windows, kept together so windows never sit on a neighbour
    const house = (x, base, h, k, c, back) => {
      const w = h * (1.05 + rnd() * .25), top = base - h, roof = w * .4, ws = w * .17, out = [];
      let g = '';
      const chim = rnd() < .65 ? x + w * (rnd() < .5 ? .22 : .7) : null;
      if (chim) g += `<rect x="${f(chim)}" y="${f(top - roof * .95)}" width="${f(w * .1)}" height="${f(roof * .85)}" fill="${c}"/><rect x="${f(chim - 1)}" y="${f(top - roof * .95 - 3)}" width="${f(w * .1 + 2)}" height="4" rx="2" fill="#fff" opacity="${festive ? .9 : 0}"/>`;
      g += `<path d="M${f(x - w * .06)} ${f(top + 1)}L${f(x + w / 2)} ${f(top - roof)}L${f(x + w * 1.06)} ${f(top + 1)}Z" fill="${c}"/><path d="M${f(x - w * .06)} ${f(top + 1)}L${f(x + w / 2)} ${f(top - roof)}L${f(x + w * 1.06)} ${f(top + 1)}Z" fill="#000" opacity=".16"/>`;
      g += `<path d="M${f(x - w * .06)} ${f(top + 1)}L${f(x + w / 2)} ${f(top - roof)}L${f(x + w * 1.06)} ${f(top + 1)}" fill="none" stroke="#fff" stroke-width="${f(5 * k)}" stroke-linejoin="round" stroke-linecap="round" opacity="${!festive ? 0 : back ? .55 : .92}"/>`;   // snow on the roof
      g += `<rect x="${f(x)}" y="${f(top)}" width="${f(w)}" height="${f(h)}" fill="${c}"/>`;
      const dw = w * .2, dh = h * .42;
      g += `<rect x="${f(x + w * .68 - dw / 2)}" y="${f(base - dh)}" width="${f(dw)}" height="${f(dh)}" rx="${f(dw / 2)}" fill="${pick(doors)}" opacity="${back ? .45 : .95}"/>`;
      if (!back) g += `<circle cx="${f(x + w * .68 + dw * .25)}" cy="${f(base - dh * .45)}" r="${f(1.6 * k)}" fill="${V('gold-l')}"/>`;
      for (const [cx, cy] of [[.27, .22], [.73, .22], [.27, .62]]) out.push([x + w * cx - ws / 2, top + h * cy - ws / 2, ws]);
      return { g, out, w, x, base };
    };
    const row = (base, h, k, shades, back) => {
      let x = -h * .4 * rnd();
      while (x < W) { const hs = house(x, base, h * (.92 + rnd() * .16), k, pick(shades), back); houses.push(hs); x += hs.w + h * (back ? .1 : .3 + rnd() * .25); }
    };
    const front = H * .36, k = Math.min(1.4, front / 120);
    row(y0 - H * .16, front * .72, k * .72, [.05, .08, .03].map(t => mix(V('navy'), 255, t)), true);
    const backCount = houses.length;
    row(y0, front, k, [.14, .18, .11, .21].map(t => mix(V('navy'), 255, t)), false);
    // windows get their light order across the whole street, but are drawn with their own house
    const all = houses.flatMap((hs, hi) => hs.out.map(w => [hi, w])), rank = shuffle([...all.keys()]);
    const catHouse = houses.length > backCount + 1 ? backCount + 1 : -1;   // second from the left in the front row
    const CAT = (x, y, s) => `<g transform="translate(${f(x)} ${f(y)}) scale(${f(s)})" fill="#0b0b10"><ellipse cx=".5" cy=".84" rx=".22" ry=".2"/><circle cx=".5" cy=".54" r=".16"/><path d="M.36 .5 .37 .3 .47 .42ZM.64 .5 .63 .3 .53 .42Z"/><circle cx=".44" cy=".54" r=".03" fill="#d4e86a"/><circle cx=".56" cy=".54" r=".03" fill="#d4e86a"/></g>`;
    const lit = houses.map(() => '');
    let catDone = false;
    all.forEach(([hi, [wx, wy, ws]], i) => {
      const cat = hi === catHouse && !catDone && wx > houses[hi].x + houses[hi].w / 2 && (catDone = true);   // its upstairs right window
      const pi = (cat ? a + .03 : a + (b - a) * rank[i] / all.length).toFixed(4), m = ws * .08;
      if (cat) { lit[hi] += `<rect x="${f(wx)}" y="${f(wy)}" width="${f(ws)}" height="${f(ws)}" rx="2" fill="#0d1a28"/><rect class="wg" style="--pi:${pi}" x="${f(wx - ws * .3)}" y="${f(wy - ws * .3)}" width="${f(ws * 1.6)}" height="${f(ws * 1.6)}" rx="${f(ws * .4)}"/><rect class="wl" style="--pi:${pi}" x="${f(wx)}" y="${f(wy)}" width="${f(ws)}" height="${f(ws)}" rx="2"/><clipPath id="cat${uid}"><rect x="${f(wx)}" y="${f(wy)}" width="${f(ws)}" height="${f(ws)}" rx="2"/></clipPath><g clip-path="url(#cat${uid})">${CAT(wx - ws * .125, wy + ws * .32, ws * .75)}</g><path d="M${f(wx + ws / 2)} ${f(wy)}v${f(ws)}M${f(wx)} ${f(wy + ws / 2)}h${f(ws)}" stroke="#13263a" stroke-width="${f(Math.max(1.6, m * 1.3))}"/><rect x="${f(wx - ws * .08)}" y="${f(wy + ws)}" width="${f(ws * 1.16)}" height="${f(Math.max(2, ws * .08))}" rx="1" fill="#8b98a6"/><path d="M${f(wx + ws * .34)} ${f(wy + ws * .96)}q${f(ws * .07)} ${f(ws * .12)} ${f(ws * .02)} ${f(ws * .24)}q${f(-ws * .02)} ${f(ws * .06)} ${f(ws * .07)} ${f(ws * .07)}" fill="none" stroke="#0b0b10" stroke-width="${f(Math.max(2.4, ws * .1))}" stroke-linecap="round"/>`; return; }
      lit[hi] += `<rect x="${f(wx)}" y="${f(wy)}" width="${f(ws)}" height="${f(ws)}" rx="2" fill="#0d1a28"/><rect class="wg" style="--pi:${pi}" x="${f(wx - ws * .3)}" y="${f(wy - ws * .3)}" width="${f(ws * 1.6)}" height="${f(ws * 1.6)}" rx="${f(ws * .4)}"/><rect class="wl" style="--pi:${pi}" x="${f(wx)}" y="${f(wy)}" width="${f(ws)}" height="${f(ws)}" rx="2"/><path d="M${f(wx + ws / 2)} ${f(wy)}v${f(ws)}M${f(wx)} ${f(wy + ws / 2)}h${f(ws)}" stroke="#13263a" stroke-width="${f(Math.max(1.2, m))}" opacity=".6"/>`;
    });
    let svg = houses.map((hs, i) => hs.g + lit[i]).join('');
    // hedges and garden paths in front of the front row
    houses.slice(backCount).forEach(hs => {
      if (rnd() < .7) svg += `<rect x="${f(hs.x + hs.w * .02)}" y="${f(y0 - H * .05)}" width="${f(hs.w * .48)}" height="${f(H * .055)}" rx="${f(H * .025)}" fill="#1f4a3a"/><rect x="${f(hs.x + hs.w * .06)}" y="${f(y0 - H * .05)}" width="${f(hs.w * .4)}" height="${f(H * .012)}" rx="2" fill="#fff" opacity="${festive ? .8 : 0}"/>`;
    });
    svg += `<rect x="0" y="${f(y0)}" width="${W}" height="${f(pave)}" fill="#33485e"/><rect x="0" y="${f(y0 + pave)}" width="${W}" height="${f(H - y0 - pave)}" fill="#0f1d2c"/>`;
    svg += `<path d="M0 ${f(y0 + pave + (H - y0 - pave) / 2)}H${W}" stroke="#6b7c8e" stroke-width="${f(3 * k)}" stroke-dasharray="${f(22 * k)} ${f(18 * k)}"/>`;
    // street lamps along the pavement, already on
    for (let x = W * (.08 + rnd() * .06); x < W; x += Math.max(180, W * .26) * k) {
      const ph = H * .5, lx = f(x), top = y0 + pave * .4 - ph;
      svg += `<circle cx="${lx}" cy="${f(top)}" r="${f(26 * k)}" fill="${V('gold')}" opacity=".18"/><rect x="${f(x - 2 * k)}" y="${f(top)}" width="${f(4 * k)}" height="${f(ph)}" fill="#8b98a6"/><rect x="${f(x - 8 * k)}" y="${f(top - 6 * k)}" width="${f(16 * k)}" height="${f(10 * k)}" rx="${f(3 * k)}" fill="${V('gold-l')}"/><rect x="${f(x - 10 * k)}" y="${f(top - 9 * k)}" width="${f(20 * k)}" height="${f(4 * k)}" rx="2" fill="#8b98a6"/>`;
    }
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}">${svg}</svg>`;
  }

  /* ---------- 6 · a city map: blocks, a river, main roads; pins drop onto street corners (rebuilt on resize) ---------- */
  function buildMap(box) {
    const W = box.clientWidth, H = box.clientHeight, phone = W < 760, cell = phone ? 64 : 84, road = phone ? 10 : 14;
    const th = -12 * Math.PI / 180, cx = W / 2, cy = H / 2;
    const rot = (x, y) => [cx + (x - cx) * Math.cos(th) - (y - cy) * Math.sin(th), cy + (x - cx) * Math.sin(th) + (y - cy) * Math.cos(th)];
    const f = v => v.toFixed(1), g0 = Math.floor(-.4 * W / cell), g1 = Math.ceil(1.4 * W / cell), h0 = Math.floor(-.4 * H / cell), h1 = Math.ceil(1.4 * H / cell);
    let blocks = '', cand = [];
    for (let gx = g0; gx < g1; gx++) for (let gy = h0; gy < h1; gy++) {
      const x = gx * cell + road / 2, y = gy * cell + road / 2, s = cell - road, r = rnd();
      if (r < .07) blocks += `<rect x="${f(x)}" y="${f(y)}" width="${f(s)}" height="${f(s)}" rx="8" fill="${V('mint')}" opacity=".7"/>`;
      else if (r < .3) blocks += `<rect x="${f(x)}" y="${f(y)}" width="${f(s)}" height="${f(s * .45)}" rx="5" fill="#e9e2d4"/><rect x="${f(x)}" y="${f(y + s * .55)}" width="${f(s)}" height="${f(s * .45)}" rx="5" fill="#e9e2d4"/>`;
      else blocks += `<rect x="${f(x)}" y="${f(y)}" width="${f(s)}" height="${f(s)}" rx="6" fill="#e9e2d4"/>`;
      cand.push([gx * cell, gy * cell], [gx * cell + cell / 2, gy * cell], [gx * cell, gy * cell + cell / 2]);
    }
    const river = `<path d="M${-.4 * W} ${.78 * H} C${.2 * W} ${.6 * H} ${.5 * W} ${1.05 * H} ${1.4 * W} ${.7 * H}" fill="none" stroke="#bfe0ea" stroke-width="${road * 2.6}"/>`;
    const mains = `<g fill="none" stroke="#fff" stroke-width="${road * 1.8}"><path d="M${-.4 * W} ${.28 * H} C${.3 * W} ${.36 * H} ${.7 * W} ${.2 * H} ${1.4 * W} ${.38 * H}"/><path d="M${.66 * W} ${-.4 * H} C${.56 * W} ${.3 * H} ${.62 * W} ${.7 * H} ${.5 * W} ${1.4 * H}"/></g>`;
    // keep pins on screen and out from behind the card
    const card = box.parentElement.querySelector('.card').getBoundingClientRect(), br = box.getBoundingClientRect(), m = 14;
    const cl = card.left - br.left - m, cr = card.right - br.left + m, ct = card.top - br.top - m, cb = card.bottom - br.top + m;
    const spots = shuffle(cand.map(([x, y]) => rot(x, y)).filter(([x, y]) => x > m && x < W - m && y > m && y < H - m && !(x > cl && x < cr && y > ct && y < cb)));
    const [va, vb, ca, cb2] = [.24, .6, .55, .85];
    let pins = '';
    spots.slice(0, 90).forEach(([x, y], i) => { pins += `<g class="pin" style="--pi:${(va + (vb - va) * i / 90).toFixed(4)}"><circle cx="${f(x)}" cy="${f(y)}" r="10" fill="${V('teal')}" opacity=".2"/><circle cx="${f(x)}" cy="${f(y)}" r="5" fill="${V('teal')}"/></g>`; });
    spots.slice(90, 150).forEach(([x, y], i) => { pins += `<g class="pin" style="--pi:${(ca + (cb2 - ca) * i / 60).toFixed(4)}"><circle cx="${f(x)}" cy="${f(y)}" r="10" fill="${V('berry')}"/><circle cx="${f(x)}" cy="${f(y)}" r="4" fill="#fff"/></g>`; });
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#fdfcf8"/><g transform="rotate(-12 ${f(cx)} ${f(cy)})">${blocks}${river}${mains}</g>${pins}</svg>`;
  }

  /* ---------- 5 · strings of lights (rebuilt on resize so bulbs stay round and evenly spaced) ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  function buildLights(box) {
    const svg = box.querySelector('svg'), W = box.clientWidth, H = box.clientHeight, n = +box.dataset.lights, [a, b] = range(box);
    const phone = W < 760, k = phone ? .7 : 1;
    const strings = phone ? [[.04, .07, 2], [.13, .06, 2], [.79, .06, 2], [.89, .05, 2]] : [[.05, .13, 3], [.84, .1, 2]];   // [y, sag, swags]
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = '';
    const paths = strings.map(([fy, sag, swags]) => {
      let d = `M ${-W * .03} ${fy * H}`;
      for (let i = 1; i <= swags; i++) {
        const x0 = -W * .03 + (W * 1.06) * (i - 1) / swags, x1 = -W * .03 + (W * 1.06) * i / swags;
        d += ` Q ${(x0 + x1) / 2} ${(fy + sag * 2) * H} ${x1} ${fy * H}`;
      }
      const path = document.createElementNS(NS, 'path'); path.setAttribute('d', d); path.setAttribute('class', 'wire'); path.setAttribute('pathLength', '1');
      svg.appendChild(path); return path;
    });
    const lens = paths.map(p => p.getTotalLength()), total = lens.reduce((x, y) => x + y);
    const cols = [V('gold-l'), V('berry-l'), V('mint'), V('blush')];
    let done = 0, idx = 0;
    paths.forEach((pth, si) => {
      const span = (b - a) * lens[si] / total, s0 = a + (b - a) * done / total;
      pth.style.cssText = `--s:${(s0 - .02).toFixed(3)};--e:${(s0 + span - .02).toFixed(3)}`;
      const count = si === paths.length - 1 ? n - idx : Math.round(n * lens[si] / total);
      for (let j = 0; j < count; j++, idx++) {
        const t = (j + .5) / count, pt = pth.getPointAtLength(t * lens[si]);
        const g = document.createElementNS(NS, 'g');
        g.setAttribute('class', 'bulb'); g.setAttribute('transform', `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)}) scale(${k})`);
        g.style.cssText = `--pi:${(s0 + span * t).toFixed(3)};--c:${cols[idx % cols.length]}`;
        g.innerHTML = '<circle class="glow" cy="15" r="17"/><rect class="cap" x="-3.5" y="0" width="7" height="7" rx="1.5"/><ellipse class="lamp" cy="15" rx="6.5" ry="9"/><ellipse class="lit" cy="15" rx="6.5" ry="9"/>';
        svg.appendChild(g);
      }
      done += lens[si];
    });
  }
  // size-dependent scenery, rebuilt when the width changes
  const builders = [['[data-lights]', buildLights], ['[data-estate]', buildEstate], ['[data-icons]', buildIcons], ['[data-street]', buildStreet], ['[data-map]', buildMap]]
    .flatMap(([sel, fn]) => [...document.querySelectorAll(sel)].map(box => () => fn(box)));
  builders.forEach(b => b());

  /* ---------- 8 · the contract: the right half is the same page ---------- */
  document.querySelectorAll('.contract').forEach(c => { c.querySelector('.sheet.r').innerHTML = c.querySelector('.sheet.l').innerHTML; });

  /* ---------- 10 · the park: trees rise, a picnic table pops up, families stroll in ---------- */
  const TREE = (c, c2) => `<svg viewBox="0 0 60 90"><rect x="27" y="60" width="6" height="30" fill="#8a6a4f"/><circle cx="30" cy="38" r="26" fill="${c}"/><circle cx="21" cy="30" r="12" fill="${c2}" opacity=".5"/></svg>`;
  const PINE = c => `<svg viewBox="0 0 60 90"><rect x="27" y="74" width="6" height="16" fill="#8a6a4f"/><path d="M30 4 50 36H10Z M30 22 54 56H6Z M30 40 58 78H2Z" fill="${c}"/></svg>`;
  // a person standing on y=100, scaled by s (kids ~.6); arms are drawn separately so families can hold hands
  const person = (x, s, shirt, skin, hair, hop) => {
    const f = v => v.toFixed(1), hy = 100 - 80 * s, r = 9 * s;
    const body = `<rect x="${f(x - 7 * s)}" y="${f(100 - 36 * s)}" width="${f(6 * s)}" height="${f(36 * s)}" rx="${f(2 * s)}" fill="#34424f"/><rect x="${f(x + 1 * s)}" y="${f(100 - 36 * s)}" width="${f(6 * s)}" height="${f(36 * s)}" rx="${f(2 * s)}" fill="#34424f"/>
      <rect x="${f(x - 11 * s)}" y="${f(100 - 70 * s)}" width="${f(22 * s)}" height="${f(38 * s)}" rx="${f(8 * s)}" fill="${shirt}"/>
      <circle cx="${f(x)}" cy="${f(hy)}" r="${f(r)}" fill="${skin}"/><path d="M${f(x - r)} ${f(hy)}a${f(r)} ${f(r)} 0 0 1 ${f(2 * r)} 0q${f(-r)} ${f(-r * .5)} ${f(-2 * r)} 0Z" fill="${hair}"/>`;
    return hop ? `<g class="hop" style="animation-delay:${hop}s">${body}</g>` : body;
  };
  const hand = (x, s, side) => [x + side * 14 * s, 100 - 42 * s];
  const arm = ([x1, y1], [x2, y2], s, c) => `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="${c}" stroke-width="${(5 * s).toFixed(1)}" stroke-linecap="round"/>`;
  const family = people => {                                        // people: [x, s, shirt, skin, hair, hop]; neighbours hold hands
    let arms = '', bodies = '';
    people.forEach(([x, s, , skin], i) => {
      const sh = (side) => [x + side * 10 * s, 100 - 64 * s];
      if (i === 0) arms += arm(sh(-1), hand(x, s, -1), s, skin);
      if (i === people.length - 1) arms += arm(sh(1), hand(x, s, 1), s, skin);
      if (i < people.length - 1) { const [x2, s2, , skin2] = people[i + 1], mid = [(hand(x, s, 1)[0] + hand(x2, s2, -1)[0]) / 2, (hand(x, s, 1)[1] + hand(x2, s2, -1)[1]) / 2];
        arms += arm(sh(1), mid, s, skin) + arm([x2 - 10 * s2, 100 - 64 * s2], mid, s2, skin2); }
    });
    people.forEach(pp => bodies += person(...pp));
    return arms + bodies;
  };
  const PICNIC = () => `<svg viewBox="0 0 130 70">
    <path d="M30 28 18 70M100 28l12 42M10 52v18M120 52v18" stroke="#8a5a35" stroke-width="5" stroke-linecap="round"/>
    <rect x="2" y="46" width="126" height="6" rx="2" fill="#9c6b43"/>
    <rect x="14" y="22" width="102" height="7" rx="2" fill="#b07a4f"/>
    <path d="M24 22h82l-5 13H29Z" fill="${V('berry')}"/><path d="M38 22l-2 13M52 22v13M66 22v13M80 22v13M94 22l2 13" stroke="#fff" stroke-width="3" opacity=".55"/>
    <path d="M55 9q9-12 18 0" fill="none" stroke="#8a5a35" stroke-width="3"/><rect x="51" y="8" width="26" height="14" rx="3" fill="#c9935a"/>
    <circle cx="40" cy="18" r="4.5" fill="${V('berry-l')}"/><rect x="88" y="9" width="7" height="13" rx="2" fill="${V('teal')}"/></svg>`;
  // back hills, as in the HTML: [left%, width%, height% of the land]; the height of the hill line at x, for planting trees on it
  const HILLS = [[-10, 70, 70], [45, 70, 60]];
  const hillY = x => Math.max(...HILLS.map(([l, w, h]) => { const u = (x - l - w / 2) / (w / 2); return Math.abs(u) < 1 ? h * Math.sqrt(1 - u * u) : 0; }));
  document.querySelectorAll('[data-park]').forEach(box => {
    // a path that winds from the front up onto the far hill, narrowing with distance
    box.insertAdjacentHTML('beforeend', `<svg class="trail" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M40 100C43 82 60 80 65 64C68 52 75 48 79.6 ${100 - hillY(80) + 1}L80.6 ${100 - hillY(80) + 1}C77 50 71 55 69 65C65 84 52 86 52 100Z" fill="#efe4c6"/></svg>`);
    // small, hazier trees on the back hills
    [[5, 30], [10, 38, 1], [16, 28], [33, 34, 1], [39, 26], [62, 30, 1], [68, 36], [89, 32], [94, 26, 1]].forEach(([x, w, far], i) =>
      add('div', 'tree back' + (far ? ' far' : ''), box, `--x:${x}%;--w:${narrow ? w * .7 : w}px;--pi:${(.04 + i * .015).toFixed(3)};--tb:${(hillY(x) - 5).toFixed(1)}%;opacity:.85`).innerHTML =
        i % 3 === 1 ? PINE('#5d9e78') : TREE('#7fbf8f', V('mint')));
    // the near trees, at the edges, leaving the middle for the picnic and the families
    [[1, 110, .08, 'r'], [6, 76, .12, 'p'], [12, 96, .16, 'r'], [19, 66, .2, 'p', 1], [24, 58, .24, 'r', 1],
     [76, 62, .22, 'p', 1], [82, 92, .14, 'r'], [88, 74, .18, 'p'], [94, 112, .1, 'r'], [99, 68, .16, 'p', 1]].forEach(([x, w, pi, kind, far], i) =>
      add('div', 'tree' + (far ? ' far' : ''), box, `--x:${x}%;--w:${narrow ? w * .7 : w}px;--pi:${pi}`).innerHTML =
        kind === 'p' ? PINE(i % 2 ? V('holly') : '#2f8a5c') : TREE(i % 2 ? V('holly') : V('holly-l'), V('mint')));
    add('div', 'thing picnic', box, '--x:28%;--w:clamp(90px, 11vw, 150px);--b:3%;--pi:.3;--rise:60').innerHTML = PICNIC();
    add('div', 'thing fam1', box, '--x:43%;--w:clamp(120px, 13vw, 180px);--b:1%;--pi:.4;--from:40').innerHTML =
      `<svg viewBox="0 0 150 100">${family([[20, 1, V('teal'), '#c68642', '#2b1d14'], [52, .62, V('berry'), '#c68642', '#2b1d14', 0], [82, .58, V('gold'), '#e0ac69', '#6b3e1f', -.22], [118, .96, V('holly'), '#e0ac69', '#6b3e1f']])}</svg>`;
    add('div', 'thing far fam2', box, '--x:61%;--w:clamp(70px, 7.5vw, 110px);--b:1.5%;--pi:.52;--from:-40').innerHTML =
      `<svg viewBox="0 0 90 100">${family([[26, .98, '#7b5ea7', '#8d5524', '#17212b'], [62, .6, V('mint'), '#8d5524', '#17212b', -.1]])}</svg>`;
  });
  /* ---------- 13 · Safe Havens network, growing out from the centre ---------- */
  // built to the real screen size (not a cropped fixed canvas), so it fills phones and desktops alike
  function buildNet(net) {
    const W = net.parentElement.clientWidth, H = net.parentElement.offsetHeight, k = Math.min(1, Math.max(.6, W / 1200)), sd = seed;
    seed = 777;                                                      // same network every time it's rebuilt
    const n = Math.round(Math.min(46, Math.max(20, W * H / 26000)));
    const nodes = Array.from({ length: n }, () => [W * (.04 + rnd() * .92), H * (.05 + rnd() * .9)]);
    const reach = ([x, y]) => .2 + Math.hypot(x - W / 2, y - H / 2) / Math.hypot(W / 2, H / 2) * .55;
    const seen = new Set(); let svg = '';
    nodes.forEach((a, i) => {
      nodes.map((b, j) => [Math.hypot(a[0] - b[0], a[1] - b[1]), j]).sort((x, y) => x[0] - y[0]).slice(1, 3).forEach(([, j]) => {
        const key = Math.min(i, j) + '-' + Math.max(i, j); if (seen.has(key)) return; seen.add(key);
        const b = nodes[j];
        svg += `<line x1="${a[0].toFixed(0)}" y1="${a[1].toFixed(0)}" x2="${b[0].toFixed(0)}" y2="${b[1].toFixed(0)}" pathLength="1" style="--pi:${Math.min(reach(a), reach(b)).toFixed(3)}"/>`;
      });
    });
    const cols = [V('gold-l'), V('gold'), '#ffffff', V('mint')];
    nodes.forEach(([x, y]) => {                                       // circles sit at 0,0 inside a translated group, so scaling grows them in place in every browser
      const r = (5 + rnd() * 9) * k, c = pick(cols);
      svg += `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)})"><g class="node" style="--pi:${reach([x, y]).toFixed(3)}"><circle class="halo" r="${(r * 2.6).toFixed(1)}" fill="${c}" style="--d:${(1.6 + rnd() * 2.4).toFixed(2)}s;animation-delay:${(-rnd() * 3).toFixed(2)}s"/><circle r="${r.toFixed(1)}" fill="${c}"/></g></g>`;
    });
    net.setAttribute('viewBox', `0 0 ${W} ${H}`);
    net.innerHTML = svg;
    seed = sd;
  }
  document.querySelectorAll('.net').forEach(net => { builders.push(() => buildNet(net)); buildNet(net); });

  /* ---------- impacts ---------- */
  function makeBoom(host, { bits = 40, rays = 14, rings = 2, k = 1, spread = 1, cols }) {
    const b = add('div', 'boom', host);
    for (let i = 0; i < rings; i++) add('i', 'ring', b, `--c:${cols[i % cols.length]};--dl:${(i * .12).toFixed(2)}s;--sz:${(3.5 + i * 2) * k}`);
    for (let i = 0; i < rays; i++) add('i', 'ray', b, `--a:${(i * 360 / rays + rnd() * 10).toFixed(1)}deg;--c:${pick(cols)};--k:${k}`);
    for (let i = 0; i < bits; i++) {
      const ang = rnd() * Math.PI * 2, dist = (14 + rnd() * 26) * spread;
      add('i', 'bit', b, `--dx:${(Math.cos(ang) * dist * 1.3).toFixed(1)}vmax;--dy:${(Math.sin(ang) * dist - 6).toFixed(1)}vmax;--rr:${(-360 + rnd() * 720).toFixed(0)}deg;--dl:${(rnd() * .08).toFixed(2)}s;--c:${pick(cols)}`);
    }
    return b;
  }
  const fire = el => { el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); };
  document.querySelectorAll('[data-count-host]').forEach(hit => {
    hit._boom = makeBoom(hit, { bits: 34, rays: 16, rings: 2, k: 1.6, spread: .9, cols: [V('gold-l'), V('snow'), V('blush')] });
  });

  /* ---------- opening: the pieces of the picture, or the letter tiles, leave ---------- */
  if (matchMedia('(hover: hover)').matches) document.querySelector('.hint b').textContent = 'Scroll!';   // no swiping with a mouse
  const tiles = [...document.querySelectorAll('.tile')], leaving = document.getElementById('intro')?.className;
  const EXIT = { doors: k => ({ dx: k ? '75vmax' : '-75vmax', sc: 1, op: 1 }), lift: () => ({ dy: '-130vh', sc: 1, op: 1 }), slide: () => ({ dx: '130vw', sc: 1, op: 1 }), zoom: () => ({ sc: 7 }), fade: () => ({ sc: 1.05 }) };
  document.getElementById('unwrap')?.addEventListener('click', () => {
    if (EXIT[leaving]) tiles.forEach((t, k) => { for (const [name, v] of Object.entries({ dx: '0px', dy: '0px', rot: '0deg', op: 0, ...EXIT[leaving](k) })) t.style.setProperty('--' + name, v); });
    else tiles.forEach(t => {                                        // burst: each flies outward from the middle, spinning
      const r = t.getBoundingClientRect(), fx = (r.left + r.width / 2) / innerWidth - .5, fy = (r.top + r.height / 2) / innerHeight - .5;
      t.style.setProperty('--dx', `${(fx * 120 + (rnd() - .5) * 14).toFixed(1)}vw`);
      t.style.setProperty('--dy', `${((fy || .01) * 90 + Math.sign(fy || rnd() - .5) * (25 + rnd() * 30)).toFixed(1)}vh`);
      t.style.setProperty('--rot', `${((rnd() < .5 ? -1 : 1) * (160 + rnd() * 260)).toFixed(0)}deg`);
    });
    document.body.classList.add('open');
    if (!reduce && leaving === 'burst') {
      const layer = add('div', 'boom-layer', document.body);
      fire(makeBoom(layer, { bits: 70, rays: 18, rings: 3, k: 2.2, spread: 1.3, cols: [V('brand'), V('gold'), V('gold-l'), '#ffffff', V('berry-l')] }));
      setTimeout(() => layer.remove(), 2000);
    }
    setTimeout(() => { document.body.classList.remove('locked'); document.getElementById('intro').remove(); }, reduce ? 300 : leaving === 'burst' ? 680 : 950);
  }, { once: true });

  /* ---------- per-frame hooks ---------- */
  const fx = {
    typed(s, p) {                                                    // the untyped rest is there but hidden, so lines never re-wrap
      const tx = s.querySelector('.tx'), full = tx.dataset.full, n = Math.round(clamp((p - .12) / .22) * full.length);
      if (tx.textContent.length !== n) { tx.textContent = full.slice(0, n); s.querySelector('.rest').textContent = full.slice(n); }
    },
    burst(s, p) {                                                    // fires once each time the count lands
      const landed = p >= .7, hit = s.querySelector('[data-count-host]');
      if (!hit) return;
      if (landed && !s._landed && !reduce) { fire(hit); fire(hit._boom); }
      if (!landed) { hit.classList.remove('go'); hit._boom.classList.remove('go'); }
      s._landed = landed;
    },
  };

  // decode images while the intro is still up, so none paints blank
  document.querySelectorAll('main img').forEach(img => img.decode().catch(() => {}));

  const scenes = [...document.querySelectorAll('.scene')];
  for (const s of scenes) s._counts = [...s.querySelectorAll('[data-count]')];

  let manual = false;                                                // set by the frame-check hook below
  function update() {
    queued = false;
    if (manual) return;
    for (const s of scenes) {
      const r = s.getBoundingClientRect(), on = r.bottom > 0 && r.top < vh;
      if (on !== s._on) { s._on = on; s.classList.toggle('live', on); }   // looping animations only run on screen
      if (!on) continue;
      apply(s, clamp((vh * .5 - r.top) / (r.height - vh * .5)));
    }
  }
  function apply(s, p) {
    if (p === s._p) return;
    s._p = p;
    s.style.setProperty('--p', p.toFixed(4));
    for (const c of s._counts) {
      const t = clamp((p - c.dataset.a) / (c.dataset.b - c.dataset.a));
      const from = +(c.dataset.from || 0), dp = +c.dataset.dp, v = (from + (+c.dataset.count - from) * ('lin' in c.dataset ? t : easeOut(t))).toFixed(dp);
      if (c._v !== v) { c._v = v; c.textContent = num(+v, dp); }
    }
    fx[s.dataset.fx]?.(s, p);
  }
  let queued = false;
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', queue, { passive: true });
  const hintEl = document.querySelector('.hint');
  // a small arrow on every page after the title (which has its own big hint), gone once the last page is reached
  const more = add('div', 'more', document.body), last = scenes[scenes.length - 1];
  more.setAttribute('aria-hidden', 'true');
  more.innerHTML = '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M24 10v26M12 25l12 12 12-12"/></svg>';
  const onScroll = () => {
    hintEl.classList.toggle('gone', scrollY > 60);
    more.classList.toggle('on', scrollY > 60 && last.getBoundingClientRect().top > 1);
  };
  addEventListener('scroll', onScroll, { passive: true });
  // scroll maths uses the stage height (100lvh), not innerHeight, so the address bar sliding in/out doesn't jolt every scene
  const stageH = () => document.querySelector('.stage').offsetHeight;
  let vh = stageH(), w = innerWidth;
  addEventListener('resize', () => { if (innerWidth === w) return; w = innerWidth; vh = stageH(); builders.forEach(b => b()); scenes.forEach(s => s._p = -1); queue(); });
  update();
  if (at !== undefined && scenes[at]) scrollTo(0, scenes[at].offsetTop + (scenes[at].offsetHeight - vh) * .9);   // the editor jumps to what changed
  window.__scene = (k, p) => { manual = true; apply(scenes[k], p); };  // used to check individual frames
}

const saved = document.getElementById("spec");
if (saved) renderWrapped(JSON.parse(saved.textContent));
})();
