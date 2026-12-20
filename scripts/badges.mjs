// Gera assets/badges/*.svg. Rode só quando mudar o desenho: node scripts/badges.mjs
// Cada badge é uma prancha em cor chapada com uma figura calculada, que explica o assunto do curso.
import { writeFileSync } from 'node:fs';
import { text, width } from './text.mjs';

const S = 400;
const PAD = 28;
const W = S - PAD * 2;
const H = 222;
const C = { blue: '#0044FF', magenta: '#FA0064', amber: '#FFA800', ink: '#000', white: '#fff' };

const n = (v) => String(Math.round(v * 10) / 10);
const range = (count) => Array.from({ length: count }, (_, i) => i);
const line = (points) => 'M' + points.map(([x, y]) => `${n(x)} ${n(y)}`).join('L');
const path = (d, stroke, w) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const dot = ([x, y], r, fill) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}"/>`;

// Sorteio com semente fixa (mulberry32): o mesmo desenho sempre.
function random(seed) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Rede em camadas: posição de cada nó e ligações entre camadas vizinhas.
function layers(sizes, height) {
  const at = (i, j) => [10 + (i * (W - 20)) / (sizes.length - 1), H / 2 + (sizes[i] > 1 ? (j / (sizes[i] - 1) - 0.5) * height(sizes[i]) : 0)];
  const edges = sizes.slice(1).flatMap((m, i) => range(sizes[i]).flatMap((a) => range(m).map((b) => line([at(i, a), at(i + 1, b)])))).join('');
  return { at, edges };
}

const art = {
  // Descida do gradiente: curvas de nível e seis passos até o fundo, um por curso do certificado.
  engineering() {
    const [cos, sin] = [Math.cos(0.3), Math.sin(0.3)];
    const place = (u, v) => [222 + u * cos - v * sin, 122 + u * sin + v * cos];
    const level = (r) => line(range(97).map((k) => place(2 * r * Math.cos((k / 48) * Math.PI), r * Math.sin((k / 48) * Math.PI))));
    const steps = [[-205, 52]];
    for (const _ of range(6)) {
      const [u, v] = steps.at(-1);
      steps.push([u - 0.42 * u, v - 0.42 * 4 * v]);
    }
    const walk = steps.map(([u, v]) => place(u, v));
    return (
      range(13).map((i) => path(level(7 + i * 13), C.white, 1.7)).join('') +
      path(line(walk), C.ink, 4.5) +
      walk.map((p) => dot(p, 5.5, C.ink)).join('') +
      dot(walk.at(-1), 9, C.amber)
    );
  },
  // Duas classes e a reta que as separa com a maior margem.
  learning() {
    const next = random(8);
    const [cos, sin] = [Math.cos(-0.5), Math.sin(-0.5)];
    const side = ([x, y]) => (x - W / 2) * sin - (y - H / 2) * cos;
    const points = [];
    for (let tries = 0; points.length < 74 && tries < 9000; tries++) {
      const p = [8 + next() * (W - 16), 8 + next() * (H - 16)];
      if (Math.abs(side(p)) > 33 && points.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 21)) points.push(p);
    }
    const edge = (d) => line([-1, 1].map((s) => [W / 2 + s * 260 * cos + d * sin, H / 2 + s * 260 * sin - d * cos]));
    return (
      path(edge(-25) + edge(25), C.white, 1.4) +
      path(edge(0), C.amber, 6) +
      points.map((p) => (side(p) > 0 ? dot(p, 6.5, C.white) : `<circle cx="${n(p[0])}" cy="${n(p[1])}" r="5.6" fill="none" stroke="${C.white}" stroke-width="2"/>`)).join('')
    );
  },
  // Autocodificador: as camadas comprimem a entrada e a reconstroem.
  keras() {
    const sizes = [11, 7, 4, 2, 4, 7, 11];
    const { at, edges } = layers(sizes, (m) => (m - 1) * 20.5);
    return path(edges, C.white, 0.9) + sizes.flatMap((m, i) => range(m).map((j) => dot(at(i, j), m === 2 ? 9 : 5.5, m === 2 ? C.amber : C.white))).join('');
  },
  // Um olho amostrado: cada ponto é um pixel, e o tamanho dele é o tom.
  vision() {
    const step = 11.1;
    return range(20)
      .flatMap((r) =>
        range(31).map((c) => {
          const [x, y] = [W / 2 + (c - 15) * step, H / 2 + (r - 9.5) * step];
          const [u, v] = [(x - W / 2) / (W / 2), (y - H / 2) / (H / 2)];
          if (Math.abs(v) > (1 - u * u) ** 0.9 * 0.98) return '';
          const d = Math.hypot(x - W / 2, y - H / 2);
          if (d < 27) return dot([x, y], 4.9, C.amber);
          if (d < 40) return '';
          if (d < 80) return dot([x, y], 4.9, C.white);
          return dot([x, y], 1.9, C.white);
        }),
      )
      .join('');
  },
  // Rede profunda, com o caminho de um sinal da entrada até a saída.
  network() {
    const sizes = [4, 6, 6, 6, 3];
    const { at, edges } = layers(sizes, (m) => (m - 1) * 38);
    const way = [1, 4, 2, 3, 1];
    return (
      path(edges, C.white, 1) +
      path(line(way.map((j, i) => at(i, j))), C.amber, 6) +
      sizes.flatMap((m, i) => range(m).map((j) => dot(at(i, j), j === way[i] ? 10 : 7.5, j === way[i] ? C.amber : C.white))).join('')
    );
  },
  // Um tensor de 4 × 4 × 4, com uma fatia em destaque.
  tensor() {
    const k = 36;
    const at = (x, y, z) => [W / 2 + (x - y) * k * 0.866, H / 2 + (x + y - 3) * k * 0.5 - (z - 1.5) * k];
    const grid = (zs) =>
      zs.flatMap((z) => range(4).flatMap((a) => [line([at(a, 0, z), at(a, 3, z)]), line([at(0, a, z), at(3, a, z)])])).join('');
    const posts = range(4).flatMap((x) => range(4).map((y) => line([at(x, y, 0), at(x, y, 3)]))).join('');
    const nodes = (zs, r, fill) => zs.flatMap((z) => range(4).flatMap((x) => range(4).map((y) => dot(at(x, y, z), r, fill)))).join('');
    return path(posts + grid([0, 1, 2]), C.white, 1.3) + nodes([0, 1, 2], 4, C.white) + path(grid([3]), C.amber, 4.5) + nodes([3], 6.5, C.amber);
  },
};

const badges = [
  ['ai-engineering', 'engineering', C.blue, ['AI Engineering', 'Professional Certificate']],
  ['machine-learning-python', 'learning', C.ink, ['Machine Learning', 'with Python']],
  ['deep-learning-keras', 'keras', C.blue, ['Deep Learning', 'Essentials with Keras']],
  ['computer-vision', 'vision', C.magenta, ['Computer Vision and', 'Image Processing']],
  ['deep-neural-networks-pytorch', 'network', C.blue, ['Deep Neural Networks', 'with PyTorch']],
  ['deep-learning-tensorflow', 'tensor', C.ink, ['Deep Learning', 'with TensorFlow']],
];

for (const [file, draw, ground, lines] of badges) {
  const font = { font: 'stix' };
  const size = Math.min(33, ...lines.map((l) => (33 * W) / width(l, 33, font)));
  const label = `${lines.join(' ')}, IBM e Coursera`;
  writeFileSync(
    new URL(`../assets/badges/${file}.svg`, import.meta.url),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" role="img" aria-label="${label}">` +
      `<rect width="${S}" height="${S}" fill="${ground}"/>` +
      `<svg x="${PAD}" y="${PAD}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${art[draw]()}</svg>` +
      text(lines[0], PAD, 297, size, font) +
      text(lines[1], PAD, 297 + size * 1.14, size, font) +
      text('IBM · Coursera', PAD, 374, 18, { weight: 400 }) +
      `</svg>\n`,
  );
}
console.log(`badges: ${badges.length} em assets/badges`);
