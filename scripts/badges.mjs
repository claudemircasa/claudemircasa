// Gera assets/badges/*.svg. Rode só quando mudar o desenho: node scripts/badges.mjs
// Cada desenho é feito de scanlines: uma função diz, para a linha y, quais trechos [x0, x1, opacidade] acender.
import { writeFileSync } from 'node:fs';
import { text, width } from './text.mjs';

const S = 400;
const PAD = 28;
const ROWS = 18;
const PITCH = 12;
const LINE = 7;
const W = S - PAD * 2;
const H = ROWS * PITCH;

const disc = (cx, cy, r, y) => {
  const d = r * r - (y - cy) ** 2;
  return d > 0 ? [cx - Math.sqrt(d), cx + Math.sqrt(d)] : null;
};

const art = {
  // Seis degraus, um por curso do certificado.
  engineering: (y) => {
    const step = W / 6;
    return Array.from({ length: 6 }, (_, i) => [i * step, (i + 1) * step - 8, H - y < ((i + 1) * H) / 6 ? 1 : 0]);
  },
  // Duas classes separadas por uma fronteira de decisão.
  learning: (y) => {
    const edge = W * (0.2 + 0.6 / (1 + Math.exp((y - H / 2) / 24)));
    const dots = [];
    for (let x = edge + 14; x < W; x += 18) dots.push([x, Math.min(x + 7, W)]);
    return [[0, edge - 6], ...dots];
  },
  // Camadas que comprimem e expandem.
  keras: (y) => {
    const layers = [1, 0.72, 0.44, 0.2, 0.44, 0.72, 1];
    const step = W / layers.length;
    return layers.map((h, i) => [i * step, (i + 1) * step - 10, Math.abs(y - H / 2) < (h * H) / 2 ? 1 : 0]);
  },
  // Um olho.
  vision: (y) => {
    const lid = (1 - (Math.abs(y - H / 2) / (H / 2)) ** 1.15) ** 0.62 * (W / 2);
    const iris = disc(W / 2, H / 2, 74, y);
    const pupil = disc(W / 2, H / 2, 38, y);
    if (!iris) return [[W / 2 - lid, W / 2 + lid, 0.45]];
    const white = [[W / 2 - lid, iris[0] - 8, 0.45], [iris[1] + 8, W / 2 + lid, 0.45]];
    return pupil ? [...white, [iris[0], pupil[0] - 4], [pupil[1] + 4, iris[1]]] : [...white, iris];
  },
  // Neurônios em camadas 2, 3, 3, 1.
  network: (y) =>
    [2, 3, 3, 1].flatMap((n, i) =>
      Array.from({ length: n }, (_, j) => disc(32 + i * ((W - 64) / 3), H / 2 + (j - (n - 1) / 2) * 74, 32, y)).filter(Boolean),
    ),
  // Um tensor: cubo com três faces de intensidade diferente.
  tensor: (y) => {
    const a = H / 4;
    const half = 108;
    const c = W / 2;
    if (y < a) return [[c - (half * y) / a, c + (half * y) / a]];
    const spread = y < 3 * a ? half : (half * (H - y)) / a;
    const top = y < 2 * a ? (half * (2 * a - y)) / a : 0;
    const gap = 4;
    return [[c - spread, c - top - gap, 0.35], [c - top + gap, c + top - gap], [c + top + gap, c + spread, 0.65]];
  },
};

const badges = [
  ['ai-engineering', 'engineering', '#6818F8', ['AI Engineering', 'Professional Certificate']],
  ['machine-learning-python', 'learning', '#0044FF', ['Machine Learning', 'with Python']],
  ['deep-learning-keras', 'keras', '#0044FF', ['Deep Learning', 'Essentials with Keras']],
  ['computer-vision', 'vision', '#0044FF', ['Computer Vision and', 'Image Processing']],
  ['deep-neural-networks-pytorch', 'network', '#0044FF', ['Deep Neural Networks', 'with PyTorch']],
  ['deep-learning-tensorflow', 'tensor', '#0044FF', ['Deep Learning', 'with TensorFlow']],
];

for (const [file, draw, ground, lines] of badges) {
  const rows = Array.from({ length: ROWS }, (_, r) => {
    const y = r * PITCH;
    return art[draw](y + LINE / 2)
      .filter(([x0, x1, o = 1]) => o && x1 - x0 > 1)
      .map(([x0, x1, o = 1]) => {
        const alpha = o < 1 ? ` opacity="${o}"` : '';
        return `<rect x="${(PAD + x0).toFixed(1)}" y="${PAD + y}" width="${(x1 - x0).toFixed(1)}" height="${LINE}"${alpha}/>`;
      })
      .join('');
  }).join('');
  const size = Math.min(30, ...lines.map((l) => (30 * W) / width(l, 30)));
  const label = `${lines.join(' ')}, IBM e Coursera`;
  writeFileSync(
    new URL(`../assets/badges/${file}.svg`, import.meta.url),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" role="img" aria-label="${label}">` +
      `<rect width="${S}" height="${S}" fill="${ground}"/><g fill="#fff">${rows}</g>` +
      text(lines[0], PAD, 293, size) +
      text(lines[1], PAD, 293 + size * 1.22, size) +
      text('IBM · Coursera', PAD, 374, 20, { weight: 400 }) +
      `</svg>\n`,
  );
}
console.log(`badges: ${badges.length} em assets/badges`);
