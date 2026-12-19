// Verify the Power BI track: every exercise's start and solution run, the solution differs
// from the start, lessons' ```pqrun blocks run, quizzes parse, no em dash in text.
// Usage: node src/learn/tracks/powerbi/tools/verify-pq.mjs [--show slug]
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const lib = (p) => pathToFileURL(path.resolve(root, '../../lib', p)).href;
const { MDate, MTable, displayValue } = await import(lib('pq/values.js'));
const { Workspace, errorText } = await import(lib('pq/query.js'));
const { grade } = await import(lib('pq/grade.js'));
const { startQueries, solutionQueries } = await import(lib('pbi/exercise.js'));
const exercises = (await import(pathToFileURL(path.join(root, 'exercises.js')).href)).default;

const raw = JSON.parse(readFileSync(path.join(root, 'files.json'), 'utf8'));
const decode = (v) => (typeof v === 'string' && v.startsWith('@d:') ? MDate.fromISO(v.slice(3)) : v);
const files = Object.fromEntries(Object.entries(raw).map(([k, f]) => [k, f.kind === 'xlsx' ? { ...f, sheets: f.sheets.map((s) => ({ ...s, rows: s.rows.map((r) => r.map(decode)) })) } : f]));

const show = process.argv.includes('--show') ? process.argv[process.argv.indexOf('--show') + 1] : null;
const fmt = (t, n = 8) => [t.columns.map((c) => `${c.name}:${c.type}`).join(' | '), ...t.rows.slice(0, n).map((r) => r.map(displayValue).join(' | ')), `(${t.rows.length} dòng)`].join('\n');

let bad = 0;
const fail = (msg) => {
  bad++;
  console.log('  ✗ ' + msg);
};
const EMDASH = /\u2014/;
const slugs = new Set();
for (const ex of exercises) {
  if (slugs.has(ex.slug)) fail(`trùng slug ${ex.slug}`);
  slugs.add(ex.slug);
  let start;
  let sol;
  try {
    start = startQueries(ex, files);
    sol = solutionQueries(ex, files);
  } catch (e) {
    fail(`${ex.slug}: không dựng được query: ${e.message}`);
    continue;
  }
  const ws = new Workspace(sol, files);
  const r = ws.result(ex.target);
  if (r.error || !(r.value instanceof MTable)) {
    fail(`${ex.slug}: lời giải lỗi: ${r.error ? errorText(r.error) : 'không phải bảng'}`);
    continue;
  }
  const errCells = r.value.rows.reduce((s, row) => s + row.filter((v) => v && v.constructor?.name === 'MErrorValue').length, 0);
  if (errCells) fail(`${ex.slug}: lời giải còn ${errCells} ô Error`);
  const g = grade(start, files, ex, sol);
  if (g.ok) fail(`${ex.slug}: trạng thái ban đầu đã đúng sẵn`);
  const self = grade(sol, files, ex, sol);
  if (!self.ok) fail(`${ex.slug}: lời giải không qua chấm: ${self.message}`);
  for (const t of [ex.title, ex.prompt, ex.explain, ...(ex.hints || [])]) if (EMDASH.test(t || '')) fail(`${ex.slug}: có em dash`);
  console.log(`✓ ${ex.slug.padEnd(24)} ${r.value.rows.length} dòng × ${r.value.columns.length} cột · ban đầu: ${g.verdict}`);
  if (show === ex.slug || show === 'all') console.log(fmt(r.value, 40));
}

// lessons
const lessonsDir = path.join(root, 'lessons');
let files_ = [];
try {
  files_ = readdirSync(lessonsDir).filter((f) => f.endsWith('.md'));
} catch {
  // no lessons yet
}
const { parsePqRunBody } = { parsePqRunBody: (body) => {
  const parts = body.split(/^\/\/\s*query:\s*(.+)$/m);
  if (parts.length === 1) return [{ name: 'Ví dụ', code: body.trim() }];
  const blocks = [];
  for (let i = 1; i < parts.length; i += 2) blocks.push({ name: parts[i].trim(), code: parts[i + 1].trim() });
  return blocks;
} };
for (const f of files_) {
  const md = readFileSync(path.join(lessonsDir, f), 'utf8').replace(/\r\n?/g, '\n');
  if (EMDASH.test(md)) fail(`${f}: có em dash`);
  let n = 0;
  for (const m of md.matchAll(/```pqrun\n([\s\S]*?)```/g)) {
    n++;
    const qs = parsePqRunBody(m[1]);
    const r = new Workspace(qs, files).result(qs[qs.length - 1].name);
    if (r.error) fail(`${f} pqrun #${n}: ${errorText(r.error)}`);
  }
  let qn = 0;
  for (const m of md.matchAll(/```quiz\n([\s\S]*?)```/g)) {
    qn++;
    try {
      const q = JSON.parse(m[1]);
      if (!Array.isArray(q.options) || typeof q.answer !== 'number' || !q.options[q.answer]) fail(`${f} quiz #${qn}: thiếu options/answer`);
    } catch (e) {
      fail(`${f} quiz #${qn}: JSON lỗi ${e.message}`);
    }
  }
  console.log(`✓ ${f.padEnd(24)} ${n} pqrun · ${qn} quiz`);
}
console.log(bad ? `\n${bad} lỗi` : '\nTất cả ổn.');
process.exit(bad ? 1 : 0);
