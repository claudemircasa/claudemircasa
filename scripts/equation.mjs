// Desenha assets/equation.svg (README) a partir dos dados embutidos em index.html.
// O workflow chama pelo stats.mjs. Para só redesenhar, sem buscar dados: node scripts/equation.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { text, width } from './text.mjs';

const C = { blue: '#0044FF', amber: '#FFA800', ink: '#000', white: '#fff' };

export function drawEquation({ years, days }) {
  // A conta: o ano mais recente que superou a soma de todos os anteriores.
  const total = (test) => days.reduce((n, [d, c]) => (test(Number(d.slice(0, 4))) ? n + c : n), 0);
  const year = years.findLast((y) => total((x) => x === y) > total((x) => x < y));
  const now = total((x) => x === year);
  const before = total((x) => x < year);

  // Um traço por contribuição, na mesma escala dos dois lados do sinal.
  const VW = 1200;
  const VH = 600;
  const PAD = 56;
  const MARK = 120;
  const GAP = 56;
  const TOP = 128;
  const FIELD = 300;
  const room = VW - PAD * 2 - MARK - GAP * 2;
  let rows = 10;
  while ((Math.ceil(now / rows) + Math.ceil(before / rows)) * (FIELD / rows) * 1.7 > room) rows++;
  const cols = [Math.ceil(now / rows), Math.ceil(before / rows)];
  const px = room / (cols[0] + cols[1]);
  const py = FIELD / rows;
  const mass = (n, c, x0) => {
    let d = '';
    for (let i = 0; i < n; i++) {
      d += `M${(x0 + (i % c) * px).toFixed(1)} ${(TOP + Math.floor(i / c) * py + py / 2).toFixed(1)}h${(px * 0.72).toFixed(1)}`;
    }
    return d;
  };
  const markX = PAD + cols[0] * px + GAP;
  const markY = TOP + FIELD / 2 - 65;
  const rightX = markX + MARK + GAP;
  const fmt = (n) => n.toLocaleString('pt-BR');
  const span = `de ${years[0]} a ${year - 1}`;
  const label = `Claudemir Casa: ${fmt(now)} contribuições em ${year}, mais que as ${fmt(before)} ${span} somadas.`;
  const more = 'Ver todas as estatísticas';
  const ui = { weight: 400 };
  const title = { font: 'stix' };
  writeFileSync(
    new URL('../assets/equation.svg', import.meta.url),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VW} ${VH}" role="img" aria-label="${label}">
<style>
.cover{transform:scaleY(0);transform-origin:0 ${TOP + FIELD}px;animation:lines 1.1s steps(${rows}) both}
.sign{animation:sign .5s 1s cubic-bezier(.2,0,0,1) both}
@keyframes lines{from{transform:scaleY(1)}}
@keyframes sign{from{opacity:0}}
@media (prefers-reduced-motion:reduce){.cover,.sign{animation:none}}
</style>
<rect width="${VW}" height="${VH}" fill="${C.blue}"/>
${text('Claudemir Casa', PAD, 86, 48, title)}
${text(more, VW - PAD - width(more, 24, ui), 84, 24, ui)}
<path stroke="${C.white}" stroke-width="${(py * 0.58).toFixed(2)}" d="${mass(now, cols[0], PAD)}"/>
<path stroke="${C.ink}" stroke-width="${(py * 0.58).toFixed(2)}" d="${mass(before, cols[1], rightX)}"/>
<rect class="cover" x="0" y="${TOP}" width="${VW}" height="${FIELD}" fill="${C.blue}"/>
<path class="sign" transform="translate(${markX.toFixed(1)} ${markY})" d="M4 8 112 49 4 90M4 122H116" fill="none" stroke="${C.amber}" stroke-width="16" stroke-linejoin="round"/>
${text(fmt(now), PAD - 3, 512, 88, title)}
${text(`contribuições em ${year}`, PAD, 556, 26, ui)}
${text(fmt(before), rightX - 3, 512, 88, title)}
${text(span, rightX, 556, 26, ui)}
</svg>
`,
  );
  return `${fmt(now)} em ${year} >= ${fmt(before)} ${span}`;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  console.log(drawEquation(JSON.parse(html.match(/<script id="stats" type="application\/json">([\s\S]*?)<\/script>/)[1])));
}
