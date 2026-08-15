import { readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const distDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const assetsDir = join(distDir, 'assets');

let urls = [];
try {
  urls = readdirSync(assetsDir)
    .filter((f) => /\.(js|css|svg|png|webp|json|woff2?|ico)$/.test(f))
    .map((f) => '/assets/' + f);
} catch {
  // no dist/assets yet
}

writeFileSync(join(distDir, 'assets-manifest.json'), JSON.stringify({ urls }));
console.log(`[manifest] wrote ${urls.length} precache URLs`);