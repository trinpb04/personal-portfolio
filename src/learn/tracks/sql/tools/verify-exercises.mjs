// Runs every reference solution on SQLite and PostgreSQL and checks that
// (1) it runs, (2) it returns rows, (3) both engines agree under the grader.
// Run: node src/learn/tracks/sql/tools/verify-exercises.mjs [slug]

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import initSqlJs from 'sql.js';
import { PGlite } from '@electric-sql/pglite';
import exercises, { solutionFor } from '../exercises.js';
import { createSqlite, createPostgres } from '../../../lib/sql/engines.js';
import { grade } from '../../../lib/sql/grade.js';

const DIR = join(dirname(fileURLToPath(import.meta.url)), '..');
const only = process.argv[2];

const sqlite = await createSqlite(initSqlJs, {}, readFileSync(join(DIR, 'dataset.sqlite.sql'), 'utf8'));
const pg = await createPostgres(PGlite, readFileSync(join(DIR, 'dataset.postgres.sql'), 'utf8'));
console.log(`SQLite ${sqlite.version}, PostgreSQL ${pg.version}`);

const slugs = new Set();
let failures = 0;
for (const ex of exercises) {
  if (only && ex.slug !== only) continue;
  const problems = [];
  if (slugs.has(ex.slug)) problems.push('duplicate slug');
  slugs.add(ex.slug);
  let a;
  let b;
  try {
    a = sqlite.run(solutionFor(ex, 'sqlite'));
  } catch (e) {
    problems.push(`sqlite error: ${e.message}`);
  }
  try {
    b = await pg.run(solutionFor(ex, 'postgres'));
  } catch (e) {
    problems.push(`postgres error: ${e.message}`);
  }
  if (a && !a.rows.length) problems.push('sqlite returned 0 rows');
  if (b && !b.rows.length) problems.push('postgres returned 0 rows');
  if (a && b) {
    const g = grade(b, a, { ordered: ex.ordered });
    if (!g.ok) problems.push(`engines disagree: ${g.detail} got=${JSON.stringify(g.got)} want=${JSON.stringify(g.want)}`);
    if (g.nameWarning) problems.push(`column names differ: ${a.columns} vs ${b.columns}`);
  }
  const tag = problems.length ? 'FAIL' : 'ok  ';
  if (problems.length) failures++;
  console.log(`${tag} ${ex.level.padEnd(9)} ${ex.slug.padEnd(28)} rows=${a?.rows.length ?? '-'} cols=${a?.columns.join(',') ?? '-'}`);
  for (const p of problems) console.log(`     ${p}`);
  if (only && a) console.log(JSON.stringify(a.rows.slice(0, 15)), '\n', JSON.stringify(b?.rows.slice(0, 15)));
}
console.log(failures ? `\n${failures} exercise(s) failed` : `\nall ${slugs.size} exercises ok`);
process.exit(failures ? 1 : 0);
