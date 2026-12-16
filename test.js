// Run with: npm test. Checks the rules that stop a bad AI answer reaching the page.
import assert from 'node:assert/strict';
import { clean, isSlug, slugFor, unknownFigures } from './src/spec.js';
const id = '11111111-1111-4111-8111-111111111111', other = id.replace(/1/g, '2');
const make = (...scenes) => clean({ scenes }, { org: 'Test', logo: null, allowed: [id] });
const one = s => make({ heading: 'x', ...s }).scenes[0];

assert.equal(one({ type: 'nonsense' }).type, 'icons');
assert.equal(one({ type: 'constructor' }).type, 'icons');
assert.equal(one({ type: 'burst', count: null }).type, 'icons');
assert.equal(one({ type: 'burst', count: 5, tone: 'light' }).tone, 'brand');
assert.equal(one({ type: 'map', count: 5, labels: [] }).type, 'network');
assert.equal(one({ type: 'photos', photos: [{ id: other }] }).type, 'icons');          // someone else's photo
assert.deepEqual(one({ type: 'photos', photos: [{ id, alt: 'A park' }] }).photos, [{ id, alt: 'A park' }]);
assert.deepEqual(one({ type: 'icons', icons: ['<b>', 'hello', '🚲'] }).icons, ['🚲']);
assert.equal(one({ type: 'drawing', svg: '<script>1</script>' }).type, 'icons');
assert.match(one({ type: 'drawing', svg: '<svg viewBox="0 0 1 1"></svg>' }).svg, /xmlns=/);
assert.equal(make({ heading: 'x' }).brand, '#4b2e83');
const css = css => clean({ scenes: [{ heading: 'x' }], css }, { org: 'x', allowed: [] }).css;
assert.equal(css('.page-1 .hero-org { font-size: 20vw }'), '.page-1 .hero-org { font-size: 20vw }');
assert.equal(css('main { background: url(https://x.example/a.png) }'), '');
assert.equal(css(undefined), '');
const open = intro => clean({ scenes: [{ heading: 'x' }], intro }, { org: 'x', allowed: [] }).intro;
assert.equal(open(undefined), null);
assert.equal(open({ show: false, style: 'picture', svg: '<svg></svg>' }), null);
assert.equal(open({ show: true, style: 'picture', svg: 'not a picture', exit: 'explode' }).style, 'tiles');
assert.equal(open({ show: true, style: 'picture', svg: '<svg></svg>', exit: 'doors' }).exit, 'doors');
assert.throws(() => clean({}, { org: 'x', allowed: [] }));

const told = 'We planted 1,200 trees in three parks and spent £2.5 million';
const spec = (s, extra) => Object.assign(make({ heading: 'x', ...s }), { year: '2026' }, extra);
assert.deepEqual(unknownFigures(spec({ type: 'burst', count: 1200, text: 'In 3 parks, for £2.5 million, in 2026' }), told), []);
assert.deepEqual(unknownFigures(spec({ type: 'burst', count: 1500 }), told), [1500]);
assert.deepEqual(unknownFigures(spec({}, { thanks: 'To all 40 volunteers' }), told), [40]);
assert.equal(slugFor({ short: 'St Mary’s & Ynys Môn', year: '2025/26' }), 'st-marys-and-ynys-mon-2025-26');
assert.ok(isSlug(slugFor({ short: '日本', year: '' })) && !isSlug('../x'));
console.log('ok');

// ---------- invites
const { cleanEvent, cleanInvite, exactly, recheck, ics, inviteChecks, invitePage, when } = await import('./src/invite.js');
const fair = { name: 'Spring Fair', date: '2027-04-10', start: '14:00', end: '16:30', place: 'Village Hall, Mill Lane', link: 'example.org/book' };
assert.equal(when(cleanEvent(fair)), 'Saturday 10 April 2027, 2pm to 4.30pm');
assert.equal(cleanEvent({ ...fair, date: '2027-02-31' }).date, '');
assert.equal(cleanEvent({ ...fair, link: 'javascript:alert(1)' }).link.startsWith('javascript'), false);
const invite = (words, event = fair, more = []) => cleanInvite({ event, elements: [...words.map(text => ({ kind: 'text', text })), ...more] }, { size: 'poster', allowed: [id] });
const typed = 'Spring Fair, 10 April, 2pm to 4.30pm, Village Hall on Mill Lane. Book at example.org/book', check = (words, more = '', today = '2027-01-01') => inviteChecks(invite(words), typed + more, today);
const good = ['Spring\nFair', 'Saturday 10 April, 2pm to 4.30pm', 'Village Hall'];
assert.deepEqual(check(good), []);
assert.match(check(['Spring Fair', 'Sunday 10 April, 2pm', 'Village Hall']).join(), /is a Saturday/);
assert.match(check(['Spring Fair', 'Village Hall']).join(), /date doesn’t/);
assert.match(check([...good, 'Only £5']).join(), /Please check: 5 is/);
assert.equal(invite(good, fair, [{ kind: 'photo', photo: other }, { kind: 'picture', svg: 'no' }, { kind: 'banana' }]).elements.length, 3);
assert.throws(() => invite([]));
const cal = ics({ event: cleanEvent({ ...fair, name: 'Fair; tea, cake' }), summary: 'é'.repeat(80) }, 'https://x.org/i/fair');
assert.ok(cal.includes(String.raw`SUMMARY:Fair\; tea\, cake`) && cal.includes('DTSTART:20270410T140000\r\nDTEND:20270410T163000')); assert.ok(cal.split('\r\n').every(l => Buffer.byteLength(l) <= 75));
assert.match(ics({ event: cleanEvent({ ...fair, start: '21:00', end: '01:00' }), summary: '' }, 'https://x.org/i/fair'), /DTEND:20270411T010000/);
assert.ok(!invitePage({ spec: { ...invite(good), summary: '<script>' }, image: id }, 'https://x.org/i/fair', 'https://x.org').includes('<script>'));
assert.match(check([...good, 'Tickets £2']).join(), /check the price: it says £2/); assert.deepEqual(check([...good, 'Free entry'], '. It is free'), []);
assert.match(check(good, '. So that is Sunday 10th April').join(), /It says Sunday, but 10 April 2027 is a Saturday/);
assert.deepEqual(check([...good, 'Book by Friday']), []);
assert.match(check(good, '', '2027-04-11').join(), /already passed/);
assert.match(inviteChecks(invite(good), 'Spring Fair next Saturday at 2pm, example.org', '2027-01-01').join(), /didn’t give an exact date/);
assert.match(inviteChecks(invite(good), '10 April, 2pm to 4.30pm', '2027-01-01').join(), /check the web link/);
const signedOff = { ...invite(good), imprint: 'Promoted by <b>A & B</b>' };
assert.equal(cleanInvite(signedOff, { size: 'poster', allowed: [] }).imprint, signedOff.imprint);   // survives publishing, word for word
assert.ok(invitePage({ spec: signedOff, image: id }, 'https://x.org/i/fair', 'https://x.org').includes('<footer>Promoted by &#60;b&#62;A &#38; B'));
assert.ok(ics(signedOff, 'https://x.org/i/fair').replace(/\r\n /g, '').includes('Promoted by'));
// exact wording
const mine = 'Come to the Spring Fair!\nSaturday 10 April, 2pm - 4.30pm\nVillage Hall. Dogs welcome';
const ex1 = invite(['Come to the\nSPRING FAIR', 'Saturday 10 April', '2pm - 4.30pm', 'village hall.', 'Dogs welcome']);
assert.deepEqual(exactly(ex1, mine), []);
assert.deepEqual(ex1.elements.map(e => e.text), ['Come to the\nSpring Fair!', 'Saturday 10 April', '2pm - 4.30pm', 'Village Hall.', 'Dogs welcome']);
assert.ok(ex1.summary.includes('Dogs welcome'));
assert.match(exactly(invite(['Come to the Spring Fair!', 'Saturday 10 April, 2pm - 4.30pm', 'Village Hall.', 'Fun for all']), mine).join(), /“Fun for all” isn’t exactly.*left off the invite: “Dogs welcome”/);
assert.deepEqual(exactly(invite(['SPRING FAIR', 'Dogs welcome']), mine, ['make the title capitals']), []);   // a change may restyle or remove
assert.match(exactly(invite(['Cats welcome']), mine, ['cats not dogs']).join(), /Cats welcome/);
// editing by hand
const at3 = invite(['Spring\nFair', 'Saturday 10 April, 3pm to 4.30pm', 'Village Hall']);
assert.match(recheck({ before: invite(good), after: at3, told: typed }).checks.join(), /start time/);
assert.deepEqual(recheck({ before: invite(good), after: invite(['SPRING FAIR', ...good.slice(1), 'Tickets £4']), told: typed }).checks, []);
console.log('invites ok');
