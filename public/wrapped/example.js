// Shown in the preview before anything has been made. A made-up place.
const s = o => ({ tone: 'brand', kicker: '', over: '', prefix: '', count: null, suffix: '', heading: '', text: '', count2: null, labels: [], stamp: '', icons: [], photos: [], svg: '', place: 'bottom-right', ...o });
const BUS = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 150"><style>.b{animation:b .5s ease-in-out infinite alternate}@keyframes b{to{transform:translateY(-3px)}}</style>
<rect x="6" y="134" width="228" height="6" rx="3" fill="#fff" opacity=".35"/><g class="b"><rect x="18" y="26" width="204" height="94" rx="18" fill="#ffd166"/><rect x="18" y="84" width="204" height="10" fill="#fff"/>
<g fill="#23395d"><rect x="32" y="42" width="34" height="32" rx="6"/><rect x="74" y="42" width="34" height="32" rx="6"/><rect x="116" y="42" width="34" height="32" rx="6"/><rect x="160" y="42" width="50" height="66" rx="6"/></g>
<g fill="#f2b08c"><circle cx="49" cy="62" r="8"/><circle cx="91" cy="62" r="8"/><circle cx="133" cy="62" r="8"/></g><circle cx="214" cy="104" r="5" fill="#fff"/></g>
<g fill="#1b2330"><circle cx="66" cy="120" r="18"/><circle cx="172" cy="120" r="18"/></g><g fill="#cfd6dc"><circle cx="66" cy="120" r="7"/><circle cx="172" cy="120" r="7"/></g></svg>`;
// The example opening. Good because it says what you see first and what happens when you tap.
const folds = (from, dir) => Array.from({ length: 8 }, (_, i) => `<rect x="${from + dir * i * 25 - (dir < 0 ? 25 : 0)}" width="25" height="400" fill="${['#a3182d', '#c22339', '#8c1226', '#b51d33'][i % 4]}"/>`).join('');
export const OPENING = {
  text: 'Red theatre curtains, closed, with a gold trim. When you tap, they swing open like the start of a show.',
  intro: { style: 'picture', exit: 'doors', prompt: 'Tap to start the show', svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="#a3182d"/>${folds(200, -1)}${folds(200, 1)}
    <rect y="292" width="400" height="10" fill="#ffd166"/><g fill="#e0a92e">${Array.from({ length: 40 }, (_, i) => `<rect x="${i * 10 + 2}" y="302" width="6" height="14" rx="3"/>`).join('')}</g><rect x="192" width="6" height="400" fill="#ffd166"/><rect x="202" width="6" height="400" fill="#ffd166"/></svg>` },
};
export default {
  org: 'Exampleton Council', short: 'Exampleton', logo: null, year: String(new Date().getFullYear()),
  thanks: 'To everyone who made it a year to remember.', sign: 'From all of us in Exampleton',
  scenes: [
    s({ type: 'drawing', tone: 'accent', kicker: 'Getting around', heading: 'The evening bus is back', text: 'It runs until 11pm, seven days a week.', svg: BUS }),
    s({ type: 'icons', tone: 'light', kicker: 'Growing', count: 64, heading: 'new allotment plots', icons: ['🥕', '🌻', '🍅'] }),
    s({ type: 'burst', tone: 'brand', kicker: 'Young people', over: 'More than', count: 1200, heading: 'free swimming lessons' }),
    s({ type: 'network', tone: 'dark', kicker: 'Volunteers', heading: 'Neighbours looked out for each other', text: 'Our volunteers reached every ward.' }),
    s({ type: 'award', tone: 'accent', kicker: 'Libraries', heading: 'Best small library in the county' }),
  ],
};
