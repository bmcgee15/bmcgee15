import { words } from './letters.ts';
import type { Year } from './year.ts';

const FULL_TURN = Math.PI * 2;
/** A small gap at the top separates the newest day from the oldest. */
const GAP = 0.094;

/** What differs between the computer and the phone. */
export interface Layout {
  readonly width: number;
  readonly height: number;
  readonly centre: readonly [x: number, y: number];
  readonly radius: number;
  /** Length of the busiest day. */
  readonly reach: number;
  readonly agents: number;
  readonly glow: number;
  readonly text: (caption: string) => string;
}

const QUIET = '#B9B2DC';

export const WIDE: Layout = {
  width: 880,
  height: 380,
  centre: [676, 190],
  radius: 88,
  reach: 74,
  agents: 34,
  glow: 528,
  text: (caption) =>
    words('Bret McGee', { x: 48, y: 166, size: 66, weight: '800', spacing: -0.045 }) +
    words('One engineer.', { x: 50, y: 216, size: 28, weight: '600' }) +
    words('An army of AI agents.', { x: 50, y: 252, size: 28, weight: '600' }) +
    words(caption, { x: 50, y: 326, size: 16.5, weight: '500', colour: QUIET, spacing: -0.01 }),
};

export const PHONE: Layout = {
  width: 400,
  height: 540,
  centre: [200, 182],
  radius: 84,
  reach: 68,
  agents: 20,
  glow: 330,
  text: (caption) =>
    words('Bret McGee', { x: 200, y: 404, size: 50, weight: '800', centred: true, spacing: -0.045 }) +
    words('One engineer. An army of AI agents.', { x: 200, y: 446, size: 20.5, weight: '600', centred: true }) +
    words(caption, { x: 200, y: 496, size: 16, weight: '500', colour: QUIET, centred: true, spacing: -0.01 }),
};

/** Always the same numbers, so the picture only changes when the year does. */
function chance(seed: number): (from: number, to: number) => number {
  let state = seed;
  return (from, to) => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return from + (((t ^ (t >>> 14)) >>> 0) / 2 ** 32) * (to - from);
  };
}

/** 0 for an empty day, 1 for the busiest. In between it grows slowly, so one huge day does not flatten the rest. */
const busyness = (count: number, busiest: number): number =>
  count === 0 ? 0 : (Math.log1p(count) / Math.log1p(busiest)) ** 1.6;

const colourOf = (busy: number): string =>
  busy === 0 ? '#34304F' : busy <= 0.34 ? '#4B46F0' : busy <= 0.62 ? '#8A4BFF' : '#D9C4FF';

interface Day {
  readonly busy: number;
  /** The point at this distance from the centre, in the direction of the day. */
  readonly at: (distance: number) => string;
  readonly sideways: (distance: number, aside: number) => string;
  readonly end: number;
}

function placeDays({ days }: Year, { radius, reach }: Layout): readonly Day[] {
  const busiest = Math.max(...days);
  return days.map((count, index) => {
    const angle = -Math.PI / 2 + GAP / 4 + ((index + 0.5) / days.length) * (FULL_TURN - GAP);
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const busy = busyness(count, busiest);
    return {
      busy,
      at: (distance) => `${(cos * distance).toFixed(1)} ${(sin * distance).toFixed(1)}`,
      sideways: (distance, aside) => `${(cos * distance - sin * aside).toFixed(1)} ${(sin * distance + cos * aside).toFixed(1)}`,
      end: radius + 2.5 + busy * reach,
    };
  });
}

/** One line per day. Each week is a group of its own, so the ring can grow week by week. */
function ring(days: readonly Day[], radius: number): string {
  const weeks = Math.ceil(days.length / 7);
  return Array.from({ length: weeks }, (_, week) => {
    const lines = new Map<string, string>();
    for (const { busy, at, end } of days.slice(week * 7, week * 7 + 7)) {
      const colour = colourOf(busy);
      lines.set(colour, `${lines.get(colour) ?? ''}M${at(radius)}L${at(end)}`);
    }
    const paths = [...lines].map(([colour, d]) => `<path stroke="${colour}" d="${d}"/>`).join('');
    return `<g class="week" style="animation-delay:${(week * 0.028).toFixed(2)}s">${paths}</g>`;
  }).join('');
}

/** Agents fly from the centre to the busy days, and light them up when they arrive. */
function agents(days: readonly Day[], { radius, agents: count }: Layout): string {
  const busyDays = days.filter(({ busy }) => busy > 0.3);
  const between = chance(9);
  return Array.from({ length: busyDays.length === 0 ? 0 : count }, () => {
    const { at, sideways, end } = busyDays[Math.floor(between(0, busyDays.length))]!;
    const colour = ['#fff', '#E3D4FF', '#9DA5FF'][Math.floor(between(0, 3))];
    const time = `dur="${between(2.6, 5.4).toFixed(1)}s" begin="${between(1.4, 6.4).toFixed(1)}s" repeatCount="indefinite"`;
    const flight = `M0 0Q${sideways(end * 0.55, between(-34, 34))} ${at(end)}`;
    return (
      `<circle r="${between(1.5, 2.6).toFixed(1)}" fill="${colour}" opacity="0">` +
      `<animateMotion ${time} path="${flight}" calcMode="spline" keyPoints="0;1" keyTimes="0;1" keySplines=".4 0 .3 1"/>` +
      `<animate attributeName="opacity" ${time} values="0;1;1;0" keyTimes="0;.15;.85;1"/></circle>` +
      `<path stroke="#fff" stroke-width="2.4" opacity="0" d="M${at(radius)}L${at(end)}">` +
      `<animate attributeName="opacity" ${time} values="0;0;1;0" keyTimes="0;.78;.9;1"/></path>`
    );
  }).join('');
}

/**
 * GitHub prints the exact number right below this picture, and that one is always newer.
 * Rounded down to the thousand, the two never disagree.
 */
export const roughly = (total: number): string =>
  total < 1000 ? String(total) : `${(Math.floor(total / 1000) * 1000).toLocaleString('en-US')}+`;

const STYLE = `
.week{animation:grow .9s cubic-bezier(.2,.9,.2,1) both}
.turn{animation:turn 260s linear infinite}
.core{animation:breathe 3.6s ease-in-out infinite}
@keyframes grow{from{transform:scale(.72);opacity:0}}
@keyframes turn{to{transform:rotate(360deg)}}
@keyframes breathe{50%{transform:scale(1.16)}}
@media(prefers-reduced-motion:reduce){*{animation:none!important}.agents{display:none}}
`;

/** One engineer in the middle, a year of work around them. */
export function drawArmy(year: Year, layout: Layout): string {
  const { width, height, centre, radius, glow, text } = layout;
  const [x, y] = centre;
  const days = placeDays(year, layout);
  const caption = `${roughly(year.total)} contributions in the last year`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="Bret McGee. One engineer. An army of AI agents. ${caption}.">
<style>${STYLE}</style>
<defs>
<radialGradient id="night" gradientUnits="userSpaceOnUse" cx="${x}" cy="${y}" r="${glow}"><stop stop-color="#2A1470"/><stop offset="1" stop-color="#08070F"/></radialGradient>
<radialGradient id="light"><stop stop-color="#fff"/><stop offset=".16" stop-color="#E3D4FF"/><stop offset=".34" stop-color="#8A3BFF" stop-opacity=".75"/><stop offset="1" stop-color="#7527E8" stop-opacity="0"/></radialGradient>
</defs>
<rect width="${width}" height="${height}" rx="16" fill="url(#night)"/>
<g transform="translate(${x} ${y})">
<g class="turn" fill="none" stroke-linecap="round" stroke-width="1.35">${ring(days, radius)}<g class="agents">${agents(days, layout)}</g></g>
<circle class="core" r="50" fill="url(#light)"/>
</g>
${text(caption)}
</svg>
`;
}
