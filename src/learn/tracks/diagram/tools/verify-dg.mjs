// Checks the diagram track (no browser needed):
//   - lessons: file exists, every ```diagram and ```mermaid block parses, quizzes are valid,
//     practice slugs exist, no em dash, ends with "Tham khảo:"
//   - exercises: fields present; solution and `accept` pass the grader; starter and `reject` fail;
//     the solution survives a draw.io round trip and a Mermaid export round trip
//   - templates of the drawing page parse
// Run: node src/learn/tracks/diagram/tools/verify-dg.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const learn = path.resolve(here, '../../..');
const load = (p) => import(pathToFileURL(path.join(learn, p)).href);
const { LESSONS, isReady } = await load('tracks/diagram/lessons.js');
const exercises = (await load('tracks/diagram/exercises.js')).default;
const { TEMPLATES } = await load('tracks/diagram/templates.js');
const { splitFences } = await load('lib/py/ipynb.js');
const { mermaidToDiagram, diagramToMermaid } = await load('lib/diagram/mermaid.js');
const { gradeDiagram } = await load('lib/diagram/check.js');
const { toDrawio, fromDrawio } = await load('lib/diagram/drawio.js');
const { emptyDiagram } = await load('lib/diagram/model.js');

const problems = [];
const slugs = new Set(exercises.map((e) => e.slug));
const EM = '\u2014';

// ---------------------------------------------------------------- lessons
let figures = 0;
let live = 0;
let quizzes = 0;
for (const l of LESSONS.filter(isReady)) {
  const file = path.join(learn, 'tracks/diagram/lessons', `${l.slug}.md`);
  if (!fs.existsSync(file)) {
    problems.push(`${l.slug}: thiếu tệp bài học`);
    continue;
  }
  const md = fs.readFileSync(file, 'utf8').replace(/\r\n?/g, '\n');
  if (md.includes(EM)) problems.push(`${l.slug}: có em dash`);
  if (!/\nTham khảo: .+\n?$/.test(md)) problems.push(`${l.slug}: dòng cuối phải là "Tham khảo: ..."`);
  for (const p of l.practice) if (!slugs.has(p)) problems.push(`${l.slug}: bài luyện ${p} không tồn tại`);
  for (const part of splitFences(md)) {
    if (part.kind !== 'fence') continue;
    if (part.lang === 'diagram' || part.lang === 'mermaid') {
      part.lang === 'diagram' ? (figures += 1) : (live += 1);
      try {
        const { diagram } = mermaidToDiagram(part.body);
        if (!diagram.nodes.length) throw new Error('sơ đồ rỗng');
      } catch (e) {
        problems.push(`${l.slug}: khối ${part.lang} lỗi: ${e.message}`);
      }
    }
    if (part.lang === 'quiz') {
      quizzes += 1;
      try {
        const q = JSON.parse(part.body);
        if (!q.q || !Array.isArray(q.options) || !(q.answer >= 0 && q.answer < q.options.length) || !q.explain) throw new Error('thiếu trường');
      } catch (e) {
        problems.push(`${l.slug}: quiz lỗi ${e.message}`);
      }
    }
  }
}
const inLessons = new Set(LESSONS.flatMap((l) => l.practice));
for (const e of exercises) if (!inLessons.has(e.slug)) problems.push(`${e.slug}: không thuộc bài học nào`);

// ---------------------------------------------------------------- exercises
const grade = (text, e) => {
  const { diagram, graph } = mermaidToDiagram(text);
  return gradeDiagram(diagram, e.check, { direction: e.type === 'mermaid' ? graph.direction : undefined });
};
const layoutFree = (check) => {
  const c = { ...check };
  delete c.flow;
  delete c.noCrossing;
  delete c.noOverlap;
  delete c.direction;
  return c;
};
for (const e of exercises) {
  for (const k of ['slug', 'title', 'level', 'skills', 'type', 'prompt', 'solution', 'check', 'hints', 'explain']) if (!e[k]) problems.push(`${e.slug}: thiếu ${k}`);
  if (typeof e.starter !== 'string') problems.push(`${e.slug}: starter phải là chuỗi ('' = bảng trống)`);
  if (e.type === 'mermaid' && !e.starter) problems.push(`${e.slug}: bài Mermaid cần code khởi đầu`);
  for (const t of [e.prompt, e.explain, e.title, ...(e.hints || [])]) if (String(t).includes(EM)) problems.push(`${e.slug}: có em dash`);
  try {
    const sol = grade(e.solution, e);
    if (!sol.ok) problems.push(`${e.slug}: lời giải bị chấm sai: ${sol.problems.join(' | ')}`);
    const start = e.starter ? grade(e.starter, e) : gradeDiagram(emptyDiagram(), e.check);
    if (start.ok) problems.push(`${e.slug}: đề có sẵn đã được chấm đúng`);
    for (const a of e.accept || []) {
      const r = grade(a, e);
      if (!r.ok) problems.push(`${e.slug}: cách làm đúng khác bị chấm sai: ${r.problems.join(' | ')}`);
    }
    for (const a of e.reject || []) if (grade(a, e).ok) problems.push(`${e.slug}: cách làm sai lại được chấm đúng`);
    // draw.io keeps positions, so the full rules must still pass
    const { diagram } = mermaidToDiagram(e.solution);
    const back = await fromDrawio(toDrawio(diagram, e.title));
    const viaDrawio = gradeDiagram(back, e.check);
    if (!viaDrawio.ok) problems.push(`${e.slug}: lời giải sau khi qua draw.io bị chấm sai: ${viaDrawio.problems.join(' | ')}`);
    // Mermaid export is laid out again, so only the content rules are checked
    const viaMermaid = gradeDiagram(mermaidToDiagram(diagramToMermaid(diagram)).diagram, layoutFree(e.check));
    if (!viaMermaid.ok) problems.push(`${e.slug}: lời giải sau khi xuất Mermaid bị chấm sai: ${viaMermaid.problems.join(' | ')}`);
  } catch (err) {
    problems.push(`${e.slug}: lỗi ${err.message}`);
  }
}

// ---------------------------------------------------------------- templates
for (const t of TEMPLATES) {
  try {
    mermaidToDiagram(t.source);
  } catch (err) {
    problems.push(`mẫu ${t.id}: ${err.message}`);
  }
}

const ready = LESSONS.filter(isReady).length;
console.log(`${ready} bài học (${figures} hình, ${live} ô Mermaid, ${quizzes} quiz), ${exercises.length} bài luyện, ${TEMPLATES.length} mẫu`);
if (problems.length) {
  for (const p of problems) console.log(`  ✗ ${p}`);
  process.exit(1);
}
console.log('Tất cả ổn.');
