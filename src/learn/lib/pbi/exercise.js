// Build the starting queries and the solution queries of a Power Query exercise.
// A query spec is one of:
//   { name, file, sheet? , steps? }  imported like New Source (Source, Promoted Headers, Changed Type)
//                                    then renamed to `name`; `steps` = [[stepName, expr], ...] appended
//   { name, code }                   literal M code
//   { name, steps }                  (solution only) extra steps appended to the start query `name`
import { newSourceQuery, renameQuery } from '../pq/editor.js';
import { parseQuery, buildQuery } from '../pq/query.js';
import { mName } from '../pq/values.js';

function appendSteps(code, steps) {
  if (!steps?.length) return code;
  const p = parseQuery(code);
  if (p.error) throw p.error;
  const all = [...p.steps, ...steps.map(([name, expr]) => ({ name, expr }))];
  return buildQuery(all, mName(all[all.length - 1].name));
}

function build(specs, files, base = []) {
  let qs = base.map((q) => ({ ...q }));
  for (const s of specs) {
    if (s.code) {
      qs = [...qs.filter((q) => q.name !== s.name), { name: s.name, code: s.code.trim() }];
    } else if (s.file) {
      const r = newSourceQuery(qs, files, s.file, s.sheet);
      qs = renameQuery(r.queries, r.name, s.name);
      qs = qs.map((q) => (q.name === s.name ? { ...q, code: appendSteps(q.code, s.steps) } : q));
    } else {
      const q = qs.find((x) => x.name === s.name);
      if (!q) throw new Error(`Spec ${s.name}: không có query gốc để thêm bước.`);
      qs = qs.map((x) => (x.name === s.name ? { ...x, code: appendSteps(x.code, s.steps) } : x));
    }
  }
  return qs;
}

export function startQueries(ex, files) {
  return build(ex.start || [], files);
}

export function solutionQueries(ex, files) {
  return build(ex.solution || [], files, startQueries(ex, files));
}

// Files used by an exercise (from its start / solution specs and File.Contents calls).
export function filesOf(ex) {
  const set = new Set();
  for (const s of [...(ex.start || []), ...(ex.solution || [])]) {
    if (s.file) set.add(s.file);
    for (const m of (s.code || '').matchAll(/File\.Contents\("([^"]+)"\)/g)) set.add(m[1]);
  }
  return [...set];
}
