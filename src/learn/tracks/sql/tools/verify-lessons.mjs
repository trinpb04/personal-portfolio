// Checks the SQL theory lessons:
//   - every lesson in lessons.js has a markdown body and every body is listed
//   - every ```sqlrun example runs on SQLite and PostgreSQL and returns rows
//     and both engines agree (blocks meant to fail start with "-- expect-error";
//     blocks whose output differs by design contain "-- engines-differ")
//   - quizzes are valid JSON, practice slugs exist, no em dash in the text
// Run: node src/learn/tracks/sql/tools/verify-lessons.mjs [slug]

import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import initSqlJs from 'sql.js';
import { PGlite } from '@electric-sql/pglite';
import { LESSONS } from '../lessons.js';
import exercises from '../exercises.js';
import { createSqlite, createPostgres } from '../../../lib/sql/engines.js';
import { parseSqlRun } from '../../../lib/sql/sqlrun.js';
import { grade } from '../../../lib/sql/grade.js';

const DIR = join(dirname(fileURLToPath(import.meta.url)), '..');
const only = process.argv[2];

const sqlite = await createSqlite(initSqlJs, {}, readFileSync(join(DIR, 'dataset.sqlite.sql'), 'utf8'));
const pg = await createPostgres(PGlite, readFileSync(join(DIR, 'dataset.postgres.sql'), 'utf8'));
console.log(`SQLite ${sqlite.version}, PostgreSQL ${pg.version}`);

const slugs = new Set(exercises.map((e) => e.slug));
const files = new Set(readdirSync(join(DIR, 'lessons')).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3)));
let failures = 0;

for (const lesson of LESSONS) {
  if (only && lesson.slug !== only) continue;
  const problems = [];
  files.delete(lesson.slug);
  let md;
  try {
    md = readFileSync(join(DIR, 'lessons', `${lesson.slug}.md`), 'utf8').replace(/\r\n?/g, '\n');
  } catch {
    problems.push('missing markdown file');
  }
  for (const s of lesson.practice) if (!slugs.has(s)) problems.push(`unknown practice slug ${s}`);
  let blocks = 0;
  if (md) {
    if (md.includes('\u2014')) problems.push('contains an em dash');
    for (const m of md.matchAll(/```quiz\n([\s\S]*?)\n```/g)) {
      try {
        const q = JSON.parse(m[1]);
        if (!(q.answer >= 0 && q.answer < q.options.length)) problems.push(`quiz answer out of range: ${q.q}`);
      } catch (e) {
        problems.push(`bad quiz JSON: ${e.message}`);
      }
    }
    for (const m of md.matchAll(/```sqlrun\n([\s\S]*?)\n```/g)) {
      blocks++;
      const body = m[1];
      const expectError = /^--\s*expect-error/.test(body);
      const q = parseSqlRun(body);
      let a;
      let b;
      let ea;
      let eb;
      try {
        a = sqlite.run(q.sqlite);
      } catch (e) {
        ea = e.message;
      }
      try {
        b = await pg.run(q.postgres);
      } catch (e) {
        eb = e.message;
      }
      const head = body.split('\n').find((l) => l.trim() && !l.startsWith('--')) || body.split('\n')[0];
      if (expectError) {
        if (!ea || !eb) problems.push(`block #${blocks} should fail on both engines (${head})`);
        continue;
      }
      const differ = /^--\s*engines-differ/m.test(body);
      if (differ && (!ea || !eb)) continue; // one engine may reject it by design
      if (ea) problems.push(`block #${blocks} sqlite error: ${ea}  [${head}]`);
      if (eb) problems.push(`block #${blocks} postgres error: ${eb}  [${head}]`);
      if (a && !a.rows.length && !differ) problems.push(`block #${blocks} sqlite returned 0 rows  [${head}]`);
      if (b && !b.rows.length && !differ) problems.push(`block #${blocks} postgres returned 0 rows  [${head}]`);
      if (a && b && !differ) {
        const g = grade(b, a, { ordered: false });
        if (!g.ok) problems.push(`block #${blocks} engines disagree: ${g.detail}  [${head}]`);
      }
      if (only) console.log(`  #${blocks}`, JSON.stringify(a?.columns), JSON.stringify(a?.rows.slice(0, 6)));
    }
  }
  if (problems.length) failures++;
  console.log(`${problems.length ? 'FAIL' : 'ok  '} ${lesson.level.padEnd(12)} ${lesson.slug.padEnd(26)} examples=${blocks}`);
  for (const p of problems) console.log(`     ${p}`);
}
if (!only) for (const f of files) {
  failures++;
  console.log(`FAIL markdown file not listed in lessons.js: ${f}.md`);
}
console.log(failures ? `\n${failures} lesson(s) failed` : `\nall ${only ? 1 : LESSONS.length} lessons ok`);
process.exit(failures ? 1 : 0);
