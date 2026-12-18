// Verifies the DAX track: every exercise solution runs, matches its SQLite cross-check, rejects the
// listed wrong answers; every ```daxrun block in the lessons runs; quizzes parse; no em dashes.
// Run: node src/learn/tracks/dax/tools/verify-dax.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import initSqlJs from 'sql.js';
import { createModel, runQuery, runMeasure } from '../../../lib/dax/index.js';
import { runExercise as run, judge } from '../../../lib/dax/exercise.js';
import { grade, sameValue } from '../../../lib/sql/grade.js';
import exercises from '../exercises.js';
import { LESSONS } from '../lessons.js';
import { DAX_FUNCTIONS } from '../../../lib/dax/catalog.js';
import { FN } from '../../../lib/dax/functions.js';

const DIR = join(dirname(fileURLToPath(import.meta.url)), '..');
const json = JSON.parse(readFileSync(join(DIR, 'model.json'), 'utf8'));
const model = createModel(json);

const SQL = await initSqlJs();
const db = new SQL.Database();
for (const t of json.tables) {
  db.run(`CREATE TABLE "${t.name}" (${t.columns.map((c) => `"${c.name}" ${c.type === 'int' || c.type === 'bool' ? 'INTEGER' : c.type === 'decimal' ? 'REAL' : 'TEXT'}`).join(', ')})`);
  const stmt = db.prepare(`INSERT INTO "${t.name}" VALUES (${t.columns.map(() => '?').join(',')})`);
  for (const r of t.rows) stmt.run(r.map((v) => (typeof v === 'boolean' ? (v ? 1 : 0) : v)));
  stmt.free();
}
const sql = (q) => {
  const r = db.exec(q)[0];
  return r ? r.values : [];
};

let fails = 0;
const fail = (msg) => {
  fails++;
  console.log(`FAIL ${msg}`);
};

const runExercise = (ex, code) => run(model, ex, code);

const slugs = new Set();
const LEVELS = new Set(['easy', 'medium', 'hard', 'nightmare']);
const counts = {};
for (const ex of exercises) {
  const id = ex.slug;
  if (slugs.has(id)) fail(`${id}: duplicate slug`);
  slugs.add(id);
  if (!LEVELS.has(ex.level)) fail(`${id}: bad level`);
  counts[ex.level] = (counts[ex.level] || 0) + 1;
  for (const f of ['title', 'prompt', 'solution', 'explain']) if (!ex[f]) fail(`${id}: missing ${f}`);
  if (!ex.hints?.length) fail(`${id}: no hints`);

  let want;
  const t0 = performance.now();
  try {
    want = runExercise(ex, ex.solution);
  } catch (e) {
    fail(`${id}: solution error: ${e.message}`);
    continue;
  }
  const ms = performance.now() - t0;
  if (ms > 1500) fail(`${id}: solution slow (${Math.round(ms)} ms)`);

  // the solution must actually produce something
  if (ex.kind === 'measure') {
    const vals = want.matrix.rows.map((r) => r.values.at(-1)).filter((v) => v !== null);
    if (vals.length < 2) fail(`${id}: solution gives fewer than 2 non-blank cells`);
    if (ex.kind === 'measure' && ex.measure && want.name !== ex.measure) fail(`${id}: solution measure name ${want.name} != ${ex.measure}`);
  } else if (ex.kind === 'column') {
    if (want.name !== ex.column.name) fail(`${id}: solution column name ${want.name} != ${ex.column.name}`);
  } else if (!want.rows.length) fail(`${id}: query returns no rows`);

  // self-grade
  const self = judge(ex, want, want);
  if (!self.ok) fail(`${id}: solution does not pass itself: ${self.detail}`);

  // SQLite cross-check
  if (ex.check && ex.kind === 'query') {
    const g = grade(want, { columns: want.columns, rows: sql(ex.check) }, { ordered: !!ex.ordered && !ex.checkUnordered });
    if (!g.ok) fail(`${id}: query check mismatch: ${g.detail}`);
  } else if (ex.check) {
    const rows = sql(ex.check);
    const leaf = want.matrix.rows.filter((r) => !r.total && r.level === want.matrix.cols.length);
    const byKey = new Map(leaf.map((r) => [JSON.stringify(r.keys), r.values.at(-1)]));
    const nonBlank = leaf.filter((r) => r.values.at(-1) !== null).length;
    if (rows.length !== nonBlank) fail(`${id}: check has ${rows.length} rows, DAX has ${nonBlank} non-blank leaf cells`);
    for (const r of rows) {
      const keys = r.slice(0, -1);
      const got = byKey.get(JSON.stringify(keys));
      if (got === undefined || !sameValue(got, r.at(-1))) {
        fail(`${id}: check mismatch at ${JSON.stringify(keys)}: dax=${got} sql=${r.at(-1)}`);
        break;
      }
    }
  }
  if (ex.checkTotal) {
    const tot = want.matrix.rows.find((r) => r.total);
    const s = sql(ex.checkTotal)[0][0];
    if (!tot || !sameValue(tot.values.at(-1), s)) fail(`${id}: total mismatch dax=${tot?.values.at(-1)} sql=${s}`);
  }

  // wrong answers must fail
  for (const w of ex.wrong || []) {
    let res;
    try {
      res = runExercise(ex, w);
    } catch {
      continue;
    }
    if (judge(ex, res, want).ok) fail(`${id}: wrong answer passes: ${w}`);
  }
}
console.log(`exercises: ${exercises.length} (${Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(', ')})`);

// ---- lessons
let lessonFiles = [];
try {
  lessonFiles = readdirSync(join(DIR, 'lessons')).filter((f) => f.endsWith('.md'));
} catch {
  /* no lessons yet */
}
let blocks = 0;
for (const f of lessonFiles) {
  const md = readFileSync(join(DIR, 'lessons', f), 'utf8').replace(/\r\n?/g, '\n');
  for (const m of md.matchAll(/```daxrun\n([\s\S]*?)```/g)) {
    blocks++;
    const code = m[1].trim();
    try {
      if (/^\s*(DEFINE|EVALUATE)\b/i.test(code)) runQuery(model, code);
      else {
        const [first, ...rest] = code.split('\n');
        const visual = /^\/\/\s*visual:/.test(first) ? JSON.parse(first.replace(/^\/\/\s*visual:/, '')) : null;
        if (!visual) throw new Error('measure block needs a "// visual: {...}" first line');
        let err = null;
        try {
          runMeasure(model, rest.join('\n'), visual);
        } catch (e) {
          err = e;
        }
        if (visual.expectError && !err) throw new Error('block marked expectError runs without error');
        if (err && !visual.expectError) throw err;
      }
    } catch (e) {
      fail(`${f}: daxrun block error: ${e.message}\n${code.slice(0, 200)}`);
    }
  }
  for (const m of md.matchAll(/```quiz\n([\s\S]*?)```/g)) {
    try {
      const q = JSON.parse(m[1]);
      if (!q.q || !Array.isArray(q.options) || typeof q.answer !== 'number' || !q.options[q.answer]) throw new Error('bad shape');
    } catch (e) {
      fail(`${f}: quiz ${e.message}`);
    }
  }
}
console.log(`lessons: ${lessonFiles.length} files, ${blocks} daxrun blocks`);

// ---- lesson registry vs files and exercises
const lessonSlugs = new Set(lessonFiles.map((f) => f.replace(/\.md$/, '')));
const covered = new Set();
for (const l of LESSONS) {
  if (!lessonSlugs.has(l.slug)) fail(`lesson ${l.slug}: no lessons/${l.slug}.md`);
  for (const s of l.practice) {
    if (!slugs.has(s)) fail(`lesson ${l.slug}: unknown practice slug ${s}`);
    covered.add(s);
  }
}
for (const f of lessonSlugs) if (!LESSONS.some((l) => l.slug === f)) fail(`lessons/${f}.md is not registered in lessons.js`);
const orphans = exercises.filter((e) => !covered.has(e.slug)).map((e) => e.slug);
if (orphans.length) fail(`exercises not linked from any lesson: ${orphans.join(', ')}`);

// ---- autocomplete catalog matches the simulator's functions
{
  const listed = new Set(DAX_FUNCTIONS.map((f) => f.name));
  for (const name of Object.keys(FN)) if (!listed.has(name)) fail(`lib/dax/catalog.js: missing ${name}`);
  for (const name of listed) if (!FN[name]) fail(`lib/dax/catalog.js: ${name} is not in functions.js`);
}

// ---- em dashes
const DASH = '\u2014';
const files = [join(DIR, 'exercises.js'), join(DIR, 'exercises-hard.js'), join(DIR, 'lessons.js'), ...lessonFiles.map((f) => join(DIR, 'lessons', f))];
for (const f of files) {
  let s;
  try {
    s = readFileSync(f, 'utf8');
  } catch {
    continue;
  }
  if (s.includes(DASH)) fail(`${f}: contains an em dash`);
}

console.log(fails ? `\n${fails} problem(s)` : '\nall DAX content ok');
process.exit(fails ? 1 : 0);
