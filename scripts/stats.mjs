// Busca as estatísticas no GitHub e atualiza index.html (dados embutidos) e assets/equation.svg (README).
// Uso: GITHUB_TOKEN=... node scripts/stats.mjs
// Só saem daqui totais: nenhum nome de repositório privado é gravado.
import { readFileSync, writeFileSync } from 'node:fs';
import { drawEquation } from './equation.mjs';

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

const sum = drawEquation(stats);
console.log(`stats: ${sum}; ${repos.length} repositórios; ${languages.map((l) => l.join(' ')).join(', ')}`);
