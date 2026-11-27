import { readFile, writeFile } from 'node:fs/promises';

const envText = await readFile('.env', 'utf8').catch(() => '');
const entry = envText.match(/^\s*TMDB_API_KEY\s*=\s*(.*?)\s*$/m);
let apiKey = entry?.[1] || '';
if (
  (apiKey.startsWith('"') && apiKey.endsWith('"')) ||
  (apiKey.startsWith("'") && apiKey.endsWith("'"))
) {
  apiKey = apiKey.slice(1, -1);
}

await writeFile(
  'src/js/data/local-config.js',
  `export const TMDB_API_KEY = ${JSON.stringify(apiKey)};\n`,
);
console.log(apiKey ? 'TMDb key configured for this local build.' : 'No TMDb key found in .env.');
