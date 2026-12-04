// Busca as estatísticas no GitHub e atualiza index.html (dados embutidos) e assets/equation.svg (README).
// Uso: GITHUB_TOKEN=... node scripts/stats.mjs
// Só saem daqui totais: nenhum nome de repositório privado é gravado.
import { readFileSync, writeFileSync } from 'node:fs';
import { text, width } from './text.mjs';

const IGNORED_LANGUAGES = new Set(['Jupyter Notebook', 'TeX', 'CSS', 'PHP']);
const IGNORED_REPOS = new Set(['Pacman-AI']);
const TOP_LANGUAGES = 6;

const token = process.env.GITHUB_TOKEN;
if (!token) throw new Error('Defina GITHUB_TOKEN (no workflow, o segredo METRICS_TOKEN).');

async function gql(query, variables = {}) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { authorization: `bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error(`GitHub ${res.status}: ${JSON.stringify(json.errors ?? json)}`);
  return json.data.viewer;
}

// Contribuições por dia, desde o primeiro ano da conta.
const { contributionsCollection } = await gql('{viewer{contributionsCollection{contributionYears}}}');
const years = contributionsCollection.contributionYears.sort((a, b) => a - b);
const calendar = await gql(
  `{viewer{${years
    .map(
      (y) =>
        `y${y}:contributionsCollection(from:"${y}-01-01T00:00:00Z",to:"${y}-12-31T23:59:59Z"){contributionCalendar{weeks{contributionDays{date contributionCount}}}}`,
    )
    .join(' ')}}}`,
);
const days = years
  .flatMap((y) => calendar[`y${y}`].contributionCalendar.weeks.flatMap((w) => w.contributionDays))
  .filter((d) => d.contributionCount > 0)
  .map((d) => [d.date, d.contributionCount]);

// Linguagem principal de cada repositório próprio. Contar repositórios, e não bytes, evita que código de terceiros domine.
const repos = [];
for (let after = null, more = true; more; ) {
  const { repositories: page } = await gql(
    'query($after:String){viewer{repositories(first:100,after:$after,ownerAffiliations:OWNER,isFork:false){pageInfo{hasNextPage endCursor} nodes{name primaryLanguage{name}}}}}',
    { after },
  );
  repos.push(...page.nodes);
  more = page.pageInfo.hasNextPage;
  after = page.pageInfo.endCursor;
}
const tally = new Map();
for (const { name, primaryLanguage: l } of repos) {
  if (l && !IGNORED_REPOS.has(name) && !IGNORED_LANGUAGES.has(l.name)) tally.set(l.name, (tally.get(l.name) ?? 0) + 1);
}
const languages = [...tally].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, TOP_LANGUAGES);

const updated = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
const stats = { updated, years, repos: repos.length, languages, days };

const page = new URL('../index.html', import.meta.url);
const html = readFileSync(page, 'utf8');
const slot = /(<script id="stats" type="application\/json">)[\s\S]*?(<\/script>)/;
if (!slot.test(html)) throw new Error('index.html sem o bloco <script id="stats">.');
const json = JSON.stringify(stats).replaceAll('<', '\\u003c');
writeFileSync(page, html.replace(slot, (_, open, close) => open + json + close));

// A conta: o ano mais recente que superou a soma de todos os anteriores.
const total = (test) => days.reduce((n, [d, c]) => (test(Number(d.slice(0, 4))) ? n + c : n), 0);
const year = years.findLast((y) => total((x) => x === y) > total((x) => x < y));
const now = total((x) => x === year);
const before = total((x) => x < year);

// Um traço por contribuição, na mesma escala dos dois lados do operador.
const VW = 1200;
const VH = 600;
const PAD = 56;
const MARK = 168;
const GAP = 44;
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
const rightX = markX + MARK + GAP;
const fmt = (n) => n.toLocaleString('pt-BR');
const span = `de ${years[0]} a ${year - 1}`;
const scale = MARK / 515;
const bars = [
  [245, 311, 160, 58, '#0044FF'],
  [323, 391, 161, 58, '#00B359'],
  [401, 472, 164, 58, '#FFA800'],
  [323, 552, 161, 58, '#FA0064'],
  [245, 632, 160, 59, '#6818F8'],
  [598, 552, 162, 58, '#FFFFFF'],
  [598, 632, 162, 59, '#FFFFFF'],
];
const label = `Claudemir Casa: ${fmt(now)} contribuições em ${year}, mais que as ${fmt(before)} ${span} somadas.`;
const more = 'Ver todas as estatísticas';
const name = 'Claudemir Casa';
writeFileSync(
  new URL('../assets/equation.svg', import.meta.url),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VW} ${VH}" role="img" aria-label="${label}">
<style>
.cover{transform:scaleY(0);transform-origin:0 ${TOP + FIELD}px;animation:lines 1.1s steps(${rows}) both}
.bar{animation:bar .42s cubic-bezier(.2,0,0,1) both;transform-box:fill-box;transform-origin:left center}
@keyframes lines{from{transform:scaleY(1)}}
@keyframes bar{from{transform:scaleX(0);opacity:0}}
@media (prefers-reduced-motion:reduce){.cover,.bar{animation:none}}
</style>
<rect width="${VW}" height="${VH}" fill="#000"/>
${text(name, PAD, 84, 40)}
${text(more, VW - PAD - width(more, 26, 400), 84, 26, { weight: 400, fill: '#b8b8b8' })}
<path stroke="#fff" stroke-width="${(py * 0.58).toFixed(2)}" d="${mass(now, cols[0], PAD)}"/>
<path stroke="#8c8c8c" stroke-width="${(py * 0.58).toFixed(2)}" d="${mass(before, cols[1], rightX)}"/>
<rect class="cover" x="0" y="${TOP}" width="${VW}" height="${FIELD}" fill="#000"/>
<g transform="translate(${markX.toFixed(1)} ${TOP + FIELD / 2 - (380 * scale) / 2}) scale(${scale.toFixed(4)}) translate(-245 -311)">
${bars.map(([x, y, w, h, f], i) => `<rect class="bar" style="animation-delay:${1000 + i * 110 + (i > 4 ? 150 : 0)}ms" x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`).join('\n')}
</g>
${text(fmt(now), PAD - 4, 514, 84)}
${text(`contribuições em ${year}`, PAD, 558, 28, { weight: 400, fill: '#b8b8b8' })}
${text(fmt(before), rightX - 4, 514, 84)}
${text(span, rightX, 558, 28, { weight: 400, fill: '#b8b8b8' })}
</svg>
`,
);
console.log(`stats: ${fmt(now)} em ${year} >= ${fmt(before)} ${span}; ${repos.length} repositórios; ${languages.map((l) => l.join(' ')).join(', ')}`);
