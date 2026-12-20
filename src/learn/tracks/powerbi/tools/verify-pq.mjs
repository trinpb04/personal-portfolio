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
const M = await import(lib('pbi/model.js'));
const R = await import(lib('pbi/report.js'));
const daxJson = JSON.parse(readFileSync(path.resolve(root, '../dax/model.json'), 'utf8'));
const base = M.augmentBase(daxJson);
const isPq = (ex) => !ex.kind || ex.kind === 'pq';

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
  for (const t of [ex.title, ex.prompt, ex.explain, ...(ex.hints || [])]) if (EMDASH.test(t || '')) fail(`${ex.slug}: có em dash`);
  if (ex.kind === 'report') {
    verifyReportExercise(ex);
    continue;
  }
  if (!isPq(ex)) {
    verifyModelExercise(ex);
    continue;
  }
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
  console.log(`✓ ${ex.slug.padEnd(24)} ${r.value.rows.length} dòng × ${r.value.columns.length} cột · ban đầu: ${g.verdict}`);
  if (show === ex.slug || show === 'all') console.log(fmt(r.value, 40));
}

// report exercises: every solution visual computes, the solution passes, the start fails,
// and leaving out each graded feature fails.
function verifyReportExercise(ex) {
  try {
    if (!ex.title || !ex.prompt || !ex.explain || !ex.hints?.length) fail(`${ex.slug}: thiếu title/prompt/explain/hints`);
    const sol = R.makeReport(ex.solution);
    const start = R.makeReport(ex.start);
    for (const v of sol.visuals) {
      const res = R.computeVisual(base, sol, v);
      if (res.kind === 'empty') fail(`${ex.slug}: visual ${v.id} của lời giải thiếu field`);
      if (res.kind !== 'slicer' && R.gridOf(res).length === 0) fail(`${ex.slug}: visual ${v.id} của lời giải không có dữ liệu`);
    }
    const self = R.gradeReport(base, sol, sol, ex.expect);
    if (!self.ok) fail(`${ex.slug}: lời giải không qua chấm: ${self.message}`);
    const st = R.gradeReport(base, start, sol, ex.expect);
    if (st.ok) fail(`${ex.slug}: trạng thái ban đầu đã đúng sẵn`);
    const strip = { analytics: { analytics: [] }, cf: { cf: [] }, altText: { altText: '' }, title: { title: '' }, labels: { labels: false }, tooltips: { fields: null }, ordered: { sort: { by: 0, desc: true } }, axis: {} };
    const wrong = [];
    for (const e of ex.expect.visuals || []) {
      for (const [k, patch] of Object.entries(strip)) {
        if (!e[k]) continue;
        const broken = { ...sol, visuals: sol.visuals.map((v) => (v.id !== e.visual ? v : k === 'tooltips' ? { ...v, fields: { ...v.fields, tooltips: [] } } : k === 'axis' ? { ...v, fields: { ...v.fields, axis: v.fields.axis.slice(0, 1) } } : k === 'ordered' ? { ...v, sort: v.sort?.by === 'axis' ? { by: 'axis', desc: !v.sort.desc } : { by: 'axis', desc: true } } : { ...v, ...patch })) };
        const g = R.gradeReport(base, broken, sol, ex.expect);
        if (g.ok) fail(`${ex.slug}: bỏ ${k} vẫn được chấm đúng`);
        else wrong.push(k);
      }
    }
    if (ex.expect.theme) {
      if (R.gradeReport(base, { ...sol, theme: 'default' }, sol, ex.expect).ok) fail(`${ex.slug}: sai theme vẫn đúng`);
      else wrong.push('theme');
    }
    console.log(`✓ ${ex.slug.padEnd(24)} ${sol.visuals.length} visual · ban đầu: ${st.message.slice(0, 60)}${wrong.length ? ` · thiếu ${wrong.join('/')} bị bắt` : ''}`);
  } catch (e) {
    fail(`${ex.slug}: ${e.message}`);
  }
}

function verifyModelExercise(ex) {
  try {
    if (!ex.title || !ex.prompt || !ex.explain || !ex.hints?.length) fail(`${ex.slug}: thiếu title/prompt/explain/hints`);
    if (ex.kind === 'table') {
      const model = M.buildModel(base, M.fullState(base));
      const want = M.runCalcTable(model, ex.solution);
      if (want.name !== ex.tableName) fail(`${ex.slug}: tên bảng lời giải ${want.name} khác ${ex.tableName}`);
      const self = M.gradeTable(want, want, { ordered: ex.ordered });
      if (!self.ok) fail(`${ex.slug}: lời giải không qua chấm`);
      const start = M.runCalcTable(model, ex.start);
      if (M.gradeTable(start, want, { ordered: ex.ordered }).ok) fail(`${ex.slug}: code ban đầu đã đúng sẵn`);
      for (const w of ex.wrong || []) if (M.gradeTable(M.runCalcTable(model, w), want).ok) fail(`${ex.slug}: đáp án sai vẫn qua: ${w}`);
      console.log(`✓ ${ex.slug.padEnd(24)} bảng ${want.rows.length} dòng × ${want.columns.length} cột (${want.columns.join(', ')})`);
      if (show === ex.slug || show === 'all') console.log(want.rows.slice(0, 5).map((r) => r.join(' | ')).join('\n'));
      return;
    }
    const start = M.makeState(base, ex.kind === 'rls' ? {} : ex.start);
    const sol = M.makeState(base, ex.kind === 'rls' ? ex.solution : ex.solution);
    if (ex.kind === 'model') {
      if (!ex.check?.length) fail(`${ex.slug}: thiếu check`);
      const amb = M.findAmbiguity(sol.rels);
      if (amb) fail(`${ex.slug}: lời giải nhập nhằng: ${amb.message}`);
      for (const r of sol.rels) {
        const a = M.analyzeRel(base, r.from, r.to);
        if (!a.ok || a.from !== r.from || a.to !== r.to) fail(`${ex.slug}: quan hệ lời giải ${r.from} → ${r.to} không hợp lệ hoặc ngược chiều`);
      }
      const self = M.gradeModel(base, sol, sol, ex.check);
      if (!self.ok) fail(`${ex.slug}: lời giải không qua chấm: ${self.message}`);
      const g = M.gradeModel(base, start, sol, ex.check);
      if (g.ok) fail(`${ex.slug}: trạng thái ban đầu đã đúng sẵn`);
      const outs = (ex.visuals || []).map((v) => {
        const want = M.runVisual(M.buildModel(base, sol), v).matrix.rows;
        let got;
        try {
          got = M.runVisual(M.buildModel(base, start), v).matrix.rows;
        } catch {
          return 'lỗi';
        }
        return JSON.stringify(want) === JSON.stringify(got) ? 'giống' : 'khác';
      });
      console.log(`✓ ${ex.slug.padEnd(24)} ban đầu: ${g.message} · visual ban đầu so với đáp án: ${outs.join(', ') || '(không có)'}`);
    } else if (ex.kind === 'rls') {
      if (!ex.role || !ex.users?.length) fail(`${ex.slug}: thiếu role/users`);
      const self = M.gradeRls(base, sol, sol, ex.role, ex.users);
      if (!self.ok) fail(`${ex.slug}: lời giải không qua chấm: ${self.message}`);
      if (M.gradeRls(base, start, sol, ex.role, ex.users).ok) fail(`${ex.slug}: trạng thái ban đầu đã đúng sẵn`);
      for (const w of ex.wrong || []) {
        const st = { ...sol, roles: [{ name: ex.role, filters: w }] };
        if (M.gradeRls(base, st, sol, ex.role, ex.users).ok) fail(`${ex.slug}: đáp án sai vẫn qua: ${JSON.stringify(w)}`);
      }
      const counts = ex.users.map((u) => `${u.split('@')[0]}:${M.securityFilter(base, sol, ex.role, u).counts.Sales[0]}`);
      for (const v of ex.visuals || []) M.runVisual(M.viewModel(base, sol, ex.role, ex.users[0]), v);
      console.log(`✓ ${ex.slug.padEnd(24)} dòng Sales thấy được: ${counts.join(' ')}`);
    } else fail(`${ex.slug}: kind lạ ${ex.kind}`);
  } catch (e) {
    fail(`${ex.slug}: ${e.message}`);
  }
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
  let mn = 0;
  for (const m of md.matchAll(/```pbimodel\n([\s\S]*?)```/g)) {
    mn++;
    try {
      const cfg = JSON.parse(m[1]);
      const st = M.makeState(base, cfg.start || {});
      for (const v of cfg.visuals || []) M.runVisual(M.buildModel(base, st), v);
      for (const r of st.roles) for (const u of M.STAFF_EMAILS) M.securityFilter(base, st, r.name, u);
      if (M.findAmbiguity(st.rels)) fail(`${f} pbimodel #${mn}: mô hình nhập nhằng`);
    } catch (e) {
      fail(`${f} pbimodel #${mn}: ${e.message}`);
    }
  }
  let rn = 0;
  for (const m of md.matchAll(/```pbireport\n([\s\S]*?)```/g)) {
    rn++;
    try {
      const cfg = JSON.parse(m[1]);
      const rep = R.makeReport(cfg.start || {});
      for (const v of rep.visuals) {
        const res = R.computeVisual(base, rep, v);
        if (res.kind === 'empty' && !cfg.allowEmpty) fail(`${f} pbireport #${rn}: visual ${v.id} thiếu field`);
      }
    } catch (e) {
      fail(`${f} pbireport #${rn}: ${e.message}`);
    }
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
  console.log(`✓ ${f.padEnd(24)} ${n} pqrun · ${mn} pbimodel · ${rn} pbireport · ${qn} quiz`);
}
const { LESSONS } = await import(pathToFileURL(path.join(root, 'lessons.js')).href);
for (const l of LESSONS) for (const p of l.practice) if (!slugs.has(p)) fail(`bài học ${l.slug}: không có bài luyện ${p}`);
console.log(bad ? `\n${bad} lỗi` : '\nTất cả ổn.');
process.exit(bad ? 1 : 0);
