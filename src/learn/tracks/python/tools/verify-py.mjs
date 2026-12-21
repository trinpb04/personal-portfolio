// Checks the Python track with the local Python (needs pandas, numpy, matplotlib):
//   - every ```pyrun cell of every ready lesson runs in order without error
//     (cells fenced as ```pyrun error must fail), quizzes parse, no em dash, references present
//   - every exercise: the solution passes the grader, the starter fails, `accept` variants pass,
//     `reject` variants fail
// Run: node src/learn/tracks/python/tools/verify-py.mjs [--show <lesson-slug>]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../../..');
const learn = path.join(root, 'src/learn');
const { LESSONS, isReady } = await import(pathToFileURL(path.join(learn, 'tracks/python/lessons.js')).href);
const exercises = (await import(pathToFileURL(path.join(learn, 'tracks/python/exercises.js')).href)).default;
const { splitFences } = await import(pathToFileURL(path.join(learn, 'lib/py/ipynb.js')).href);

const show = process.argv.includes('--show') ? process.argv[process.argv.indexOf('--show') + 1] : null;
const problems = [];
const slugs = new Set(exercises.map((e) => e.slug));

// ---------------------------------------------------------------- static checks
const lessons = [];
for (const l of LESSONS.filter(isReady)) {
  const file = path.join(learn, 'tracks/python/lessons', `${l.slug}.md`);
  if (!fs.existsSync(file)) {
    problems.push(`${l.slug}: thiếu tệp bài học`);
    continue;
  }
  const md = fs.readFileSync(file, 'utf8').replace(/\r\n?/g, '\n');
  if (md.includes('\u2014')) problems.push(`${l.slug}: có em dash`);
  if (!md.includes('Tham khảo:')) problems.push(`${l.slug}: thiếu "Tham khảo:"`);
  for (const p of l.practice) if (!slugs.has(p)) problems.push(`${l.slug}: bài luyện ${p} không tồn tại`);
  const cells = [];
  let quizzes = 0;
  for (const part of splitFences(md)) {
    if (part.kind !== 'fence') continue;
    if (part.lang === 'pyrun') cells.push({ code: part.body, expectError: /\berror\b/.test(part.meta) });
    if (part.lang === 'quiz') {
      quizzes++;
      try {
        const q = JSON.parse(part.body);
        if (!q.q || !Array.isArray(q.options) || !(q.answer >= 0 && q.answer < q.options.length)) throw new Error('thiếu trường');
      } catch (e) {
        problems.push(`${l.slug}: quiz lỗi ${e.message}`);
      }
    }
  }
  lessons.push({ slug: l.slug, cells, quizzes });
}
for (const e of exercises) {
  for (const k of ['slug', 'title', 'level', 'skills', 'prompt', 'starter', 'solution', 'hints', 'explain']) if (!e[k]) problems.push(`${e.slug}: thiếu ${k}`);
  for (const k of ['prompt', 'explain', 'title', ...(e.hints || [])]) if (String(e[k] ?? k).includes('\u2014')) problems.push(`${e.slug}: có em dash`);
}

// ---------------------------------------------------------------- run with Python
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'verify-py-'));
fs.copyFileSync(path.join(learn, 'lib/py/kernel.py'), path.join(tmp, '_kernel.py'));
fs.copyFileSync(path.join(learn, 'lib/py/grader.py'), path.join(tmp, '_grader.py'));
fs.writeFileSync(path.join(tmp, 'job.json'), JSON.stringify({ lessons, exercises, show }));
fs.writeFileSync(
  path.join(tmp, 'run.py'),
  `
import json, sys, os
sys.path.insert(0, ${JSON.stringify(tmp)})
import _kernel, _grader
job = json.load(open(os.path.join(${JSON.stringify(tmp)}, "job.json"), encoding="utf8"))
out = {"lessons": [], "exercises": []}
for l in job["lessons"]:
    ns = "lesson:" + l["slug"]
    _kernel.reset(ns)
    errs = []
    for i, c in enumerate(l["cells"]):
        r = json.loads(_kernel.run_cell(ns, c["code"]))
        if job["show"] == l["slug"]:
            print("=" * 20, "cell", i + 1, "=" * 20)
            print(c["code"])
            print("-" * 8)
            for o in r["outputs"]:
                print(o.get("text") if o["type"] != "image" else "[hình]")
            if r["error"]:
                print("LỖI:", r["error"]["traceback"])
        if bool(r["error"]) != c["expectError"]:
            errs.append(f"cell {i + 1}: " + (r["error"]["ename"] + ": " + r["error"]["evalue"] if r["error"] else "cần lỗi nhưng chạy được"))
    out["lessons"].append({"slug": l["slug"], "cells": len(l["cells"]), "quizzes": l["quizzes"], "errors": errs})
for e in job["exercises"]:
    spec = e.get("check") or {}
    def grade(code, tag):
        r = json.loads(_grader.check("verify:" + e["slug"], e["slug"], e.get("setup") or "", code, e["solution"], json.dumps(spec)))
        return r
    errs = []
    try:
        r = grade(e["solution"], "solution")
        if not r["ok"]:
            errs.append("lời giải không qua: " + r["message"])
        r0 = grade(e["starter"], "starter")
        if r0["ok"]:
            errs.append("code ban đầu đã qua")
        start_msg = r0["message"]
        for i, a in enumerate(e.get("accept") or []):
            ra = grade(a, "accept")
            if not ra["ok"]:
                errs.append(f"accept {i + 1} không qua: " + ra["message"])
        for i, a in enumerate(e.get("reject") or []):
            rr = grade(a, "reject")
            if rr["ok"]:
                errs.append(f"reject {i + 1} lại qua")
    except Exception as ex:
        errs.append("lỗi: " + str(ex))
        start_msg = ""
    out["exercises"].append({"slug": e["slug"], "errors": errs, "start": start_msg})
print("@@JSON@@" + json.dumps(out, ensure_ascii=False))
`,
);
const run = spawnSync('python', [path.join(tmp, 'run.py')], {
  cwd: path.join(root, 'public/py-data'),
  encoding: 'utf8',
  env: { ...process.env, PYTHONIOENCODING: 'utf8', PYTHONUTF8: '1' },
  maxBuffer: 64 * 1024 * 1024,
});
const stdout = run.stdout || '';
const at = stdout.lastIndexOf('@@JSON@@');
if (at < 0) {
  console.error(stdout, run.stderr);
  process.exit(1);
}
if (show) console.log(stdout.slice(0, at));
const res = JSON.parse(stdout.slice(at + 8));
for (const l of res.lessons) {
  const mark = l.errors.length ? '✗' : '✓';
  console.log(`${mark} ${l.slug.padEnd(20)} ${l.cells} cell · ${l.quizzes} quiz`);
  for (const e of l.errors) problems.push(`${l.slug}: ${e}`);
}
for (const e of res.exercises) {
  const mark = e.errors.length ? '✗' : '✓';
  console.log(`${mark} ${e.slug.padEnd(22)} ban đầu: ${e.start}`);
  for (const x of e.errors) problems.push(`${e.slug}: ${x}`);
}
fs.rmSync(tmp, { recursive: true, force: true });
if (problems.length) {
  console.log(`\n${problems.length} vấn đề:`);
  for (const p of problems) console.log(' -', p);
  process.exit(1);
}
console.log(`\nTất cả ổn: ${res.lessons.length} bài học, ${res.exercises.length} bài luyện.`);
