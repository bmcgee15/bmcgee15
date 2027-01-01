import { mkdir, writeFile } from 'node:fs/promises';

import { drawArmy, PHONE, WIDE } from './army.ts';
import { fetchYear } from './year.ts';

const year = await fetchYear('bmcgee15');
const pictures = new URL('../pictures/', import.meta.url);
await mkdir(pictures, { recursive: true });
await writeFile(new URL('army.svg', pictures), drawArmy(year, WIDE));
await writeFile(new URL('army-phone.svg', pictures), drawArmy(year, PHONE));
console.log(`${year.total.toLocaleString('en-US')} contributions on ${year.days.length} days.`);
