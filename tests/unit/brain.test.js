// The rules behind outfits, packing and missing pieces, tested on the drawn sample closet.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { colourName, count, day, formOf, gaps, looks, match, pack } from '../../app/js/brain.js';

const read = (f) => readFileSync(new URL('../../app/' + f, import.meta.url), 'utf8');
const closet = JSON.parse(read('samples.json')).map(([path, d]) => ({ ...d, id: path.split('/')[1] }));
const byId = (id) => closet.find((i) => i.id === id);
const cats = (look) => look.items.map((id) => byId(id).cat);

describe('colours', () => {
  it('have plain names', () => {
    const names = {
      '#232426': 'Black',
      '#f1f2f3': 'White',
      '#a3a6a8': 'Gray',
      '#2f4563': 'Navy',
      '#b4c8de': 'Light blue',
      '#b9a585': 'Beige',
      '#6b4630': 'Brown',
      '#5b6250': 'Olive',
      '#3c5647': 'Green',
    };
    for (const [hex, name] of Object.entries(names)) assert.equal(colourName(hex), name);
  });
  it('go together better when one of them is quiet', () => {
    assert.ok(match('#2f4563', '#b9a585') > match('#c0392b', '#27ae60'));
  });
});

describe('an occasion', () => {
  it('is read in English and in Arabic', () => {
    assert.equal(formOf('My cousin’s wedding'), 4);
    assert.equal(formOf('فرح صاحبي'), 4);
    assert.equal(formOf('Job interview'), 3);
    assert.equal(formOf('عشاء'), 3);
    assert.equal(formOf('gym'), 1);
    assert.equal(formOf('coffee'), 2);
  });
});

describe('an outfit', () => {
  it('is whole: something on top, something below, or one piece, and never two of a kind', () => {
    for (const weather of ['hot', 'mild', 'cold'])
      for (const form of [1, 2, 3, 4])
        for (const look of looks(closet, { form, weather })) {
          const c = cats(look);
          assert.ok(c.includes('full') || (c.includes('top') && c.includes('bottom')), c.join());
          assert.equal(new Set(c).size, c.length, c.join());
        }
  });
  it('has a jacket on a cold day', () => {
    assert.ok(cats(looks(closet, { form: 2, weather: 'cold' })[0]).includes('outer'));
  });
  it('says so when the closet has nothing formal enough', () => {
    const casual = closet.filter((i) => i.form === 2);
    assert.match(looks(casual, { form: 4 })[0].why, /closest/);
  });
  it('is not made up when there is nothing to wear', () => {
    assert.deepEqual(looks([], {}), []);
    assert.equal(count([], 'mild', 2), 0);
  });
});

describe('a bag', () => {
  const trip = { dest: 'Dahab', from: '2027-01-08', to: '2027-01-11', weather: 'mild', plan: '' };
  it('has an outfit for each day, and swimwear for the sea', () => {
    const bag = pack(closet, trip);
    assert.deepEqual(
      bag.days.map((d) => d.date),
      ['2027-01-08', '2027-01-09', '2027-01-10', '2027-01-11'],
    );
    assert.ok(bag.extras.includes('Swimwear'));
    assert.ok(!pack(closet, { ...trip, dest: 'Berlin' }).extras.includes('Swimwear'));
  });
  it('counts days by the calendar, also across the night the clocks change', () => {
    assert.equal(day(new Date(2027, 0, 8, 23, 59)), '2027-01-08');
    assert.equal(pack(closet, { ...trip, from: '2027-04-29', to: '2027-05-01' }).days.length, 3);
  });
});

describe('missing pieces', () => {
  it('names what no outfit can do without', () => {
    const none = gaps(closet.filter((i) => i.cat === 'top')).map((g) => g.piece);
    assert.ok(none.includes('Pants') && none.includes('Shoes or sneakers'));
  });
  it('stays quiet about what is there', () => {
    assert.ok(!gaps(closet).some((g) => g.piece === 'Pants'));
  });
});
