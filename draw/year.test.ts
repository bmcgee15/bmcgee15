import assert from 'node:assert/strict';
import { test } from 'node:test';

import { readChart } from './year.ts';

/** A chart like GitHub's, with the cells out of order as they are in its table. */
function chart(counts: readonly number[], total = counts.reduce((a, b) => a + b, 0)): string {
  const cells = counts.map((count, day) => {
    const date = new Date(Date.UTC(2026, 0, 1 + day)).toISOString().slice(0, 10);
    const label = count === 0 ? 'No contributions' : `${count.toLocaleString('en-US')} contribution${count === 1 ? '' : 's'}`;
    return `<td tabindex="0" data-date="${date}" id="day-${day}" class="Day"></td>\n<tool-tip id="tip-${day}" for="day-${day}">${label} on some day.</tool-tip>`;
  });
  return `<h2>\n ${total.toLocaleString('en-US')}\n contributions\n in the last year</h2>${cells.reverse().join('')}`;
}

const counts = Array.from({ length: 366 }, (_, day) => [0, 1, 7, 1621][day % 4]!);

test('reads every day, oldest first', () => {
  assert.deepEqual(readChart(chart(counts)), { days: counts, total: counts.reduce((a, b) => a + b, 0) });
});

test('refuses a chart that does not add up', () => {
  assert.throws(() => readChart(chart(counts, 5)), /does not add up/);
  assert.throws(() => readChart(chart(counts.slice(0, 200))), /does not add up/);
  assert.throws(() => readChart('<p>Something else</p>'), /does not add up/);
});
