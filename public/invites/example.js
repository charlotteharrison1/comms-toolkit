// Shown in the preview before anything has been made. A made-up event.
const e = o => ({ kind: 'text', x: 0, y: 0, w: 100, h: 100, rotate: 0, colour: 'white', opacity: 1, radius: 0, text: '', size: 44, weight: 'bold', font: 'same', align: 'left', valign: 'top', svg: '', photo: '', fit: 'cover', ...o });
const CAKE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 460"><ellipse cx="300" cy="424" rx="270" ry="26" fill="#000" opacity=".14"/><rect x="262" y="380" width="76" height="44" fill="#e9eef2"/><ellipse cx="300" cy="384" rx="250" ry="26" fill="#fff"/>
<rect x="110" y="236" width="380" height="140" rx="22" fill="#f3c98b"/><rect x="110" y="292" width="380" height="26" fill="#d7263d"/><path d="M96 246q0-64 64-64h280q64 0 64 64v14q0 26-24 26t-24-22q0-12-14-12t-14 14v30q0 22-22 22t-22-22v-26q0-16-16-16t-16 16v6q0 20-20 20t-20-20v-8q0-16-16-16t-16 16v40q0 22-22 22t-22-22v-36q0-18-16-18t-16 18v8q0 20-22 20t-22-20v-6q0-14-14-14t-14 14q0 20-18 20-22 0-22-32z" fill="#fff6ea"/>
<g fill="#d7263d"><circle cx="200" cy="160" r="30"/><circle cx="300" cy="148" r="34"/><circle cx="400" cy="160" r="30"/></g><g fill="none" stroke="#2f7d4f" stroke-width="7" stroke-linecap="round"><path d="M200 132q4-26 22-34M300 116q4-28 24-38M400 132q4-26 22-34"/></g><g fill="#fff" opacity=".55"><circle cx="190" cy="150" r="8"/><circle cx="289" cy="137" r="9"/><circle cx="390" cy="150" r="8"/></g></svg>`;
const event = { name: 'The Big Village Bake Off', date: '2027-06-12', start: '14:00', end: '17:00', place: 'Exampleton Village Hall', link: '' };
export default size => {
  const k = { poster: 0, square: -330, story: 300 }[size], tight = size === 'square';
  return { org: 'Exampleton Parish Council', size, event, summary: '', background: 'main', elements: [
    e({ kind: 'circle', x: 120, y: 560 + k, w: 1100, h: 1100, colour: 'second' }),
    e({ x: 70, y: 70, w: 860, h: tight ? 330 : 560 + k / 2, text: tight ? 'The Big Village\nBake Off' : 'The Big\nVillage\nBake Off', size: tight ? 132 : 188, weight: 'heavy', colour: 'highlight' }),
    e({ kind: 'picture', x: tight ? 440 : 330, y: tight ? 400 : 640 + k, w: tight ? 520 : 620, h: tight ? 399 : 475, svg: CAKE }),
    e({ x: 70, y: tight ? 430 : 1130 + k, w: tight ? 350 : 860, h: tight ? 190 : 70, text: tight ? 'Saturday\n12 June\n2pm to 5pm' : 'Saturday 12 June, 2pm to 5pm', size: 56, weight: 'heavy' }),
    e({ x: 70, y: tight ? 850 : 1215 + k, w: 860, h: 60, text: 'Exampleton Village Hall', size: 48 }),
    e({ x: 70, y: tight ? 915 : 1290 + k, w: 860, h: 46, text: 'Bring a cake, or just come and eat some', size: 36, weight: 'regular' }),
  ] };
};
