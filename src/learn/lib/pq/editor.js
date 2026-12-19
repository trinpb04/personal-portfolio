// Pure helpers behind the Power Query editor: every action takes the query list
// [{ name, code }] and returns a new one (plus what to select next).
import { parseQuery, buildQuery, renameRefs, uniqueStepName, uniqueQueryName, resultStepIndex, Workspace } from './query.js';
import { OPS, autoTypes } from './ops.js';
import { mName, mString, MTable } from './values.js';

export function stepsOf(code) {
  const p = parseQuery(code);
  if (p.error) return null;
  return p;
}

function replaceQuery(queries, name, code) {
  return queries.map((q) => (q.name === name ? { ...q, code } : q));
}

// Insert steps after index `at` (the selected step) and rewire the step that used to follow it.
export function insertSteps(code, at, newSteps) {
  const p = parseQuery(code);
  if (p.error) throw p.error;
  const steps = p.steps.map((s) => ({ ...s }));
  const resIdx = resultStepIndex(p);
  const anchor = steps[at];
  const added = [];
  let prevName = anchor.name;
  for (const s of newSteps) {
    const name = uniqueStepName([...steps, ...added], s.base);
    const expr = s.expr.split(`\u0000PREV\u0000`).join(mName(prevName));
    added.push({ name, expr });
    prevName = name;
  }
  const lastNew = added[added.length - 1].name;
  if (at + 1 < steps.length) steps[at + 1].expr = renameRefs(steps[at + 1].expr, anchor.name, lastNew);
  steps.splice(at + 1, 0, ...added);
  const result = !p.isLet || resIdx === at ? mName(lastNew) : p.result;
  return { code: buildQuery(steps, result), selected: at + added.length };
}

// Run an operation from OPS on the selected step of a query.
export function applyOp(queries, files, queryName, stepIndex, opId, selected, args) {
  const q = queries.find((x) => x.name === queryName);
  const ws = new Workspace(queries, files);
  const info = ws.steps(queryName);
  const step = info.steps[stepIndex];
  const table = step?.value;
  const PREV = '\u0000PREV\u0000';
  const res = OPS[opId]({ prev: PREV, table, selected, args: args || {} });
  let { code, selected: sel } = insertSteps(q.code, stepIndex, res.steps);
  // Promote headers and Split write a "Changed Type" step right after, like Power Query does.
  if (res.thenAutoType) {
    const next = replaceQuery(queries, queryName, code);
    const ws2 = new Workspace(next, files);
    const after = ws2.steps(queryName).steps[sel];
    if (after?.value instanceof MTable) {
      const names = Array.isArray(res.thenAutoType) ? res.thenAutoType : after.value.names;
      const typed = autoTypes(PREV, after.value, names);
      if (typed.length) ({ code, selected: sel } = insertSteps(code, sel, typed));
    }
  }
  return { queries: replaceQuery(queries, queryName, code), selected: sel };
}

export function deleteStep(queries, queryName, index, untilEnd = false) {
  const q = queries.find((x) => x.name === queryName);
  const p = parseQuery(q.code);
  if (p.error || p.steps.length <= 1 || (untilEnd && index === 0)) return { queries, selected: index };
  const steps = p.steps.map((s) => ({ ...s }));
  const removed = untilEnd ? steps.slice(index) : [steps[index]];
  if (untilEnd) steps.splice(index);
  else {
    const gone = steps[index];
    const before = steps[index - 1];
    if (before && index + 1 < steps.length) steps[index + 1].expr = renameRefs(steps[index + 1].expr, gone.name, before.name);
    steps.splice(index, 1);
  }
  if (!steps.length) return { queries, selected: index };
  const resIdx = resultStepIndex(p);
  const result = resIdx >= 0 && removed.some((r) => r.name === p.steps[resIdx].name) ? mName(steps[steps.length - 1].name) : resIdx < 0 ? p.result : mName(p.steps[resIdx].name);
  return { queries: replaceQuery(queries, queryName, buildQuery(steps, result)), selected: steps.length - 1 };
}

export function renameStep(queries, queryName, index, newName) {
  const q = queries.find((x) => x.name === queryName);
  const p = parseQuery(q.code);
  const old = p.steps[index].name;
  if (!newName.trim() || newName === old || p.steps.some((s) => s.name === newName)) return queries;
  const steps = p.steps.map((s, i) => ({ name: i === index ? newName : s.name, expr: i > index ? renameRefs(s.expr, old, newName) : s.expr }));
  const result = renameRefs(p.result, old, newName);
  return replaceQuery(queries, queryName, buildQuery(steps, result));
}

export function setStepExpr(queries, queryName, index, expr) {
  const q = queries.find((x) => x.name === queryName);
  const p = parseQuery(q.code);
  if (!p.isLet) return replaceQuery(queries, queryName, expr);
  const steps = p.steps.map((s, i) => (i === index ? { ...s, expr } : s));
  return replaceQuery(queries, queryName, buildQuery(steps, p.result));
}

export function setQueryCode(queries, queryName, code) {
  return replaceQuery(queries, queryName, code);
}

export function renameQuery(queries, oldName, newName) {
  newName = newName.trim();
  if (!newName || newName === oldName || queries.some((q) => q.name === newName)) return queries;
  return queries.map((q) => {
    const code = q.name === oldName ? q.code : renameRefs(q.code, oldName, newName);
    return { ...q, name: q.name === oldName ? newName : q.name, code };
  });
}

export function duplicateQuery(queries, name) {
  const q = queries.find((x) => x.name === name);
  const n = uniqueQueryName(queries, name);
  return { queries: [...queries, { name: n, code: q.code }], name: n };
}

export function referenceQuery(queries, name) {
  const n = uniqueQueryName(queries, name);
  return { queries: [...queries, { name: n, code: `let\n    Source = ${mName(name)}\nin\n    Source` }], name: n };
}

export function deleteQuery(queries, name) {
  return queries.filter((q) => q.name !== name);
}

export function blankQuery(queries) {
  const n = uniqueQueryName(queries, 'Query1');
  return { queries: [...queries, { name: n, code: 'let\n    Source = ""\nin\n    Source' }], name: n };
}

// New Source: CSV -> Source, Promoted Headers, Changed Type; Excel sheet -> navigation step too.
export function newSourceQuery(queries, files, fileName, sheet) {
  const file = files[fileName];
  const base = sheet || fileName.replace(/\.[^.]+$/, '');
  const name = uniqueQueryName(queries, base);
  let steps;
  if (file.kind === 'csv') {
    const header = file.text.split('\n')[0];
    const n = header.split(',').length;
    steps = [{ name: 'Source', expr: `Csv.Document(File.Contents(${mString(fileName)}),[Delimiter=",", Columns=${n}, Encoding=65001, QuoteStyle=QuoteStyle.None])` }];
  } else {
    const nav = `${sheet}_Sheet`.replace(/[^\p{L}\p{N}_]+/gu, '_');
    steps = [
      { name: 'Source', expr: `Excel.Workbook(File.Contents(${mString(fileName)}), null, true)` },
      { name: nav, expr: `Source{[Item=${mString(sheet)},Kind="Sheet"]}[Data]` },
    ];
  }
  let next = [...queries, { name, code: buildQuery(steps) }];
  const r = applyOp(next, files, name, steps.length - 1, 'promoteHeaders', [], {});
  next = r.queries;
  return { queries: next, name };
}

// Merge / Append "as New": a new query whose Source is the combined table.
export function newQueryFromOp(queries, base, expr) {
  const name = uniqueQueryName(queries, base);
  return { queries: [...queries, { name, code: buildQuery([{ name: 'Source', expr }]) }], name };
}
