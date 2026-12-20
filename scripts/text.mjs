// Texto convertido em contornos: um SVG aberto por <img> (README) não carrega fontes.
// STIX Two Text nos títulos e números, Poppins no resto, como no site da Governor.
import { readFileSync } from 'node:fs';

const load = (name) => JSON.parse(readFileSync(new URL(`../assets/fonts/${name}-outlines.json`, import.meta.url), 'utf8'));
const fonts = { poppins: load('poppins'), stix: load('stix') };
const glyph = (c, font, weight) => fonts[font][weight][c] ?? fonts[font][weight]['-'];

export const width = (str, size, { weight = 600, font = 'poppins' } = {}) =>
  [...str].reduce((w, c) => w + glyph(c, font, weight)[0], 0) * (size / 1000);

export function text(str, x, y, size, { weight = 600, font = 'poppins', fill = '#fff' } = {}) {
  const k = size / 1000;
  let dx = 0;
  const paths = [...str].map((c) => {
    const [advance, d] = glyph(c, font, weight);
    const out = d ? `<path transform="translate(${dx})" d="${d}"/>` : '';
    dx += advance;
    return out;
  });
  return `<g fill="${fill}" transform="translate(${x} ${y}) scale(${k} ${-k})">${paths.join('')}</g>`;
}
