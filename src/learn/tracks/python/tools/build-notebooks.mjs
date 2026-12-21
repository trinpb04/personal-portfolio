// Writes one Jupyter notebook per ready Python lesson to public/notebooks/python/<slug>.ipynb,
// the files "Mở trong Colab" opens from GitHub (so run this before committing new lessons).
// Run: node src/learn/tracks/python/tools/build-notebooks.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SITE = 'https://trinpb04.vercel.app/learn/';
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../../..');
const learn = path.join(root, 'src/learn');
const { LESSONS, isReady } = await import(pathToFileURL(path.join(learn, 'tracks/python/lessons.js')).href);
const { lessonToIpynb, ipynbText } = await import(pathToFileURL(path.join(learn, 'lib/py/ipynb.js')).href);

const out = path.join(root, 'public/notebooks/python');
fs.mkdirSync(out, { recursive: true });
const keep = new Set();
for (const l of LESSONS.filter(isReady)) {
  const source = fs.readFileSync(path.join(learn, 'tracks/python/lessons', `${l.slug}.md`), 'utf8');
  const nb = lessonToIpynb({ title: l.title, summary: l.summary, source, url: `${SITE}#/python/learn/${l.slug}` });
  fs.writeFileSync(path.join(out, `${l.slug}.ipynb`), ipynbText(nb));
  keep.add(`${l.slug}.ipynb`);
}
for (const f of fs.readdirSync(out)) if (f.endsWith('.ipynb') && !keep.has(f)) fs.rmSync(path.join(out, f));
console.log(`Đã ghi ${keep.size} notebook vào public/notebooks/python`);
