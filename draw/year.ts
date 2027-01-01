/** The last year of public contributions, one number per day, oldest first. */
export interface Year {
  readonly days: readonly number[];
  readonly total: number;
}

const toNumber = (text: string): number => Number(text.replaceAll(',', ''));
const attribute = (tag: string, name: string): string | undefined => new RegExp(`\\b${name}="([^"]+)"`).exec(tag)?.[1];

/**
 * Reads the chart every visitor of a GitHub profile sees. Each day is a table cell with a date,
 * and a tooltip that points to the cell and says "12 contributions on ...".
 * The days have to add up to the total above the chart. If they don't, GitHub changed the page,
 * and an old picture is better than a wrong one.
 */
export function readChart(html: string): Year {
  const dates = new Map<string, string>();
  for (const [cell] of html.matchAll(/<td\b[^>]*>/g)) {
    const id = attribute(cell, 'id');
    const date = attribute(cell, 'data-date');
    if (id && date) dates.set(id, date);
  }

  const counts = new Map<string, number>();
  for (const [, tag = '', count = ''] of html.matchAll(/<tool-tip\b([^>]*)>\s*(No|[\d,]+) contributions?\b/g)) {
    const date = dates.get(attribute(tag, 'for') ?? '');
    if (date) counts.set(date, count === 'No' ? 0 : toNumber(count));
  }

  const days = [...counts].sort(([a], [b]) => a.localeCompare(b)).map(([, count]) => count);
  const total = toNumber(/([\d,]+)\s+contributions?\s+in the last year/.exec(html)?.[1] ?? 'missing');
  const sum = days.reduce((a, b) => a + b, 0);
  if (days.length < 365 || days.length !== dates.size || sum !== total) {
    throw new Error(`The chart does not add up: ${days.length} of ${dates.size} days, ${sum} of ${total} contributions.`);
  }
  return { days, total };
}

export async function fetchYear(user: string): Promise<Year> {
  const response = await fetch(`https://github.com/users/${user}/contributions`, {
    headers: { 'X-Requested-With': 'XMLHttpRequest' },
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new Error(`GitHub answered ${response.status}.`);
  return readChart(await response.text());
}
