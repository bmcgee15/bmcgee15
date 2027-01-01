import outlines from './letters.json' with { type: 'json' };

/*
 * GitHub shows pictures without their fonts, so the words are drawn as shapes.
 * letters.json holds the outlines of the letters used here, from Manrope (SIL Open Font License),
 * on a grid of 1000 units.
 */
type Weight = keyof typeof outlines;
type Letter = { readonly width: number; readonly outline: string };

export interface Words {
  readonly x: number;
  readonly y: number;
  readonly size: number;
  readonly weight: Weight;
  readonly colour?: string;
  readonly centred?: boolean;
  /** Space between the letters, as a share of the size. */
  readonly spacing?: number;
}

export function words(text: string, { x, y, size, weight, colour = '#fff', centred = false, spacing = -0.03 }: Words): string {
  const letters: Readonly<Record<string, Letter>> = outlines[weight];
  let width = 0;
  const shapes = [...text].map((character) => {
    const letter = letters[character];
    if (!letter) throw new Error(`letters.json has no "${character}" in weight ${weight}.`);
    const shape = letter.outline && `<path transform="translate(${width})" d="${letter.outline}"/>`;
    width += letter.width + spacing * 1000;
    return shape;
  });
  const scale = size / 1000;
  const start = centred ? x - ((width - spacing * 1000) * scale) / 2 : x;
  return `<g fill="${colour}" transform="translate(${start.toFixed(1)} ${y}) scale(${scale})">${shapes.join('')}</g>`;
}
