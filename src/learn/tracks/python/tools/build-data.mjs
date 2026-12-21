// Writes the data files of the Python track into public/py-data/ from the DAX model and the
// raw files of the Power BI track. Run: node src/learn/tracks/python/tools/build-data.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../../..');
const out = path.join(root, 'public/py-data');
const model = JSON.parse(fs.readFileSync(path.join(root, 'src/learn/tracks/dax/model.json'), 'utf8'));
const raw = JSON.parse(fs.readFileSync(path.join(root, 'src/learn/tracks/powerbi/files.json'), 'utf8'));

const cell = (v) => {
  if (v === null || v === undefined) return '';
  if (v === true) return 'True';
  if (v === false) return 'False';
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

function write(name, text) {
  const file = path.join(out, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text.endsWith('\n') ? text : text + '\n');
  console.log('wrote', name, text.length, 'bytes');
}

function table(name, file) {
  const t = model.tables.find((x) => x.name === name);
  const lines = [t.columns.map((c) => c.name).join(','), ...t.rows.map((r) => r.map(cell).join(','))];
  write(file, lines.join('\n'));
}

table('Sales', 'sales.csv');
table('Product', 'products.csv');
table('Customer', 'customers.csv');
table('Target', 'targets.csv');
for (const f of ['orders_2025_01.csv', 'orders_2025_02.csv', 'customers.csv', 'returns.csv', 'regions.csv']) {
  write(`raw/${f}`, raw[f].text.replace(/\r\n?/g, '\n'));
}
