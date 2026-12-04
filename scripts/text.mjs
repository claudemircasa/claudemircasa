// Texto em Poppins convertido em contornos: um SVG aberto por <img> (README) não carrega fontes.
import { readFileSync } from 'node:fs';

const fonts = JSON.parse(readFileSync(new URL('../assets/fonts/poppins-outlines.json', import.meta.url), 'utf8'));
const glyph = (c, weight) => fonts[weight][c] ?? fonts[weight]['-'];

export const width = (str, size, weight = 600) =>
  [...str].reduce((w, c) => w + glyph(c, weight)[0], 0) * (size / 1000);

export function text(str, x, y, size, { weight = 600, fill = '#fff' } = {}) {
  const k = size / 1000;
  let dx = 0;
  const paths = [...str].map((c) => {
    const [advance, d] = glyph(c, weight);
    const out = d ? `<path transform="translate(${dx})" d="${d}"/>` : '';
    dx += advance;
    return out;
  });
  return `<g fill="${fill}" transform="translate(${x} ${y}) scale(${k} ${-k})">${paths.join('')}</g>`;
}
