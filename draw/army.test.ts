import assert from 'node:assert/strict';
import { test } from 'node:test';

import { drawArmy, PHONE, roughly, WIDE } from './army.ts';
import { words } from './letters.ts';

const days = Array.from({ length: 366 }, (_, day) => (day % 5) * 40);
const year = { days, total: 29_240 };
const ringOf = (svg: string): string => svg.slice(svg.indexOf('class="turn"'), svg.indexOf('class="agents"'));

for (const [name, layout] of Object.entries({ WIDE, PHONE })) {
  test(`${name} shows every day and the total`, () => {
    const svg = drawArmy(year, layout);
    assert.equal(ringOf(svg).match(/M[-\d]/g)?.length, days.length);
    assert.match(svg, /29,000\+ contributions in the last year/);
    assert.doesNotMatch(svg, /NaN|undefined|Infinity/);
  });

  test(`${name} only changes when the year changes`, () => {
    assert.equal(drawArmy(year, layout), drawArmy(year, layout));
    assert.notEqual(drawArmy(year, layout), drawArmy({ days: [...days.slice(1), 90], total: 29_330 }, layout));
  });
}

test('uses nothing GitHub would block', () => {
  assert.doesNotMatch(drawArmy(year, WIDE).replace('http://www.w3.org/2000/svg', ''), /<script|https?:|@import|@font-face/);
});

test('survives a year without work', () => {
  const svg = drawArmy({ days: days.map(() => 0), total: 0 }, WIDE);
  assert.doesNotMatch(svg, /NaN|undefined|Infinity|<circle r="[^"]+" fill="(#fff|undefined)/);
});

test('the number stays true when a few more come in', () => {
  assert.deepEqual([0, 999, 1000, 26_612, 27_000].map(roughly), ['0', '999', '1,000+', '26,000+', '27,000+']);
});

test('can draw every digit of the total', () => {
  assert.doesNotThrow(() => words('1,234,567,890+', { x: 0, y: 0, size: 16, weight: '500' }));
  assert.throws(() => words('?', { x: 0, y: 0, size: 16, weight: '500' }), /no "\?"/);
});
