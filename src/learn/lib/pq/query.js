// Queries and applied steps: a query is M code, usually "let <steps> in <last step>".
// The editor works on the step list; evaluation resolves queries that reference each other.
import { parse, tokenize, MSyntaxError } from './parser.js';
import { Env, Thunk, evaluate } from './eval.js';
import { makeGlobals } from './library.js';
import { MException, MErrorValue, mName } from './values.js';

// code -> { steps: [{ name, expr }], result, isLet } or { error }
export function parseQuery(code) {
  let ast;
  try {
    ast = parse(code);
  } catch (e) {
    if (e instanceof MSyntaxError) return { error: e, steps: [] };
    throw e;
  }
  if (ast.t !== 'let') {
    return { ast, isLet: false, steps: [{ name: 'Source', expr: code.trim() }], result: 'Source' };
  }
  const steps = ast.bindings.map((b) => ({ name: b.name, expr: code.slice(b.exprStart, b.exprEnd) }));
  const result = code.slice(ast.bodyStart, ast.bodyEnd).trim();
  return { ast, isLet: true, steps, result };
}

export function buildQuery(steps, result) {
  const last = result ?? mName(steps[steps.length - 1].name);
  const body = steps.map((s) => `    ${mName(s.name)} = ${indentContinuation(s.expr)}`).join(',\n');
  return `let\n${body}\nin\n    ${last}`;
}

// keep multi-line step expressions indented under their step
function indentContinuation(expr) {
  const lines = expr.split('\n');
  if (lines.length === 1) return expr;
  const rest = lines.slice(1);
  const minIndent = Math.min(...rest.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length));
  const shift = Math.max(0, 8 - (Number.isFinite(minIndent) ? minIndent : 8));
  return [lines[0], ...rest.map((l) => (l.trim() ? ' '.repeat(shift) + l : l))].join('\n');
}

// Is the result expression just a reference to one of the steps?
export function resultStepIndex(parsed) {
  if (!parsed.steps?.length) return -1;
  const r = parsed.result;
  return parsed.steps.findIndex((s) => r === s.name || r === mName(s.name));
}

// Replace references to a step or query name inside an expression (tokens only, so text
// inside strings is left alone; [Field] names are skipped).
export function renameRefs(expr, oldName, newName) {
  let tokens;
  try {
    tokens = tokenize(expr);
  } catch {
    return expr;
  }
  let out = '';
  let last = 0;
  tokens.forEach((t, i) => {
    if (t.t !== 'id' || t.v !== oldName) return;
    const prev = tokens[i - 1];
    const next = tokens[i + 1];
    if (prev && prev.t === 'p' && prev.v === '[') return;
    if (next && next.t === 'p' && next.v === '=') return;
    out += expr.slice(last, t.start) + mName(newName);
    last = t.end;
  });
  return out + expr.slice(last);
}

export function referencesName(expr, name) {
  try {
    return tokenize(expr).some((t, i, all) => t.t === 'id' && t.v === name && !(all[i - 1]?.t === 'p' && all[i - 1].v === '['));
  } catch {
    return false;
  }
}

export function uniqueStepName(steps, base) {
  const names = new Set(steps.map((s) => s.name));
  if (!names.has(base)) return base;
  let i = 1;
  while (names.has(`${base}${i}`)) i++;
  return `${base}${i}`;
}

export function uniqueQueryName(queries, base) {
  const names = new Set(queries.map((q) => q.name));
  if (!names.has(base)) return base;
  let i = 1;
  while (names.has(`${base} (${i})`)) i++;
  return `${base} (${i})`;
}

export function errorText(e) {
  if (e instanceof MException) return e.err.toString();
  if (e instanceof MErrorValue) return e.toString();
  if (e instanceof MSyntaxError) return `Expression.SyntaxError: ${e.message}`;
  return `Lỗi: ${e?.message || e}`;
}

// A workspace evaluates a set of queries [{ name, code }] against the course files.
// Results are cached per workspace; create a new one after any edit.
export class Workspace {
  constructor(queries, files) {
    this.queries = new Map(queries.map((q) => [q.name, q]));
    this.files = files;
    this.parsed = new Map();
    this.values = new Map();
    this.globals = makeGlobals({ files });
    this.root = new Env(null);
    this.root.resolve = (name) => {
      if (this.queries.has(name)) return this.query(name);
      return this.globals(name);
    };
    this.queryThunks = new Map();
  }

  parsedOf(name) {
    if (!this.parsed.has(name)) this.parsed.set(name, parseQuery(this.queries.get(name).code));
    return this.parsed.get(name);
  }

  query(name) {
    if (!this.queryThunks.has(name)) {
      this.queryThunks.set(name, new Thunk(() => {
        const p = this.parsedOf(name);
        if (p.error) throw new MException(new MErrorValue('Expression.SyntaxError', p.error.message));
        return evaluate(p.ast, this.root);
      }, name));
    }
    return this.queryThunks.get(name).force();
  }

  // Value of every applied step of a query: [{ name, expr, value } | { name, expr, error }]
  steps(name) {
    const p = this.parsedOf(name);
    if (p.error) return { error: p.error, steps: [] };
    if (!p.isLet) {
      return { steps: [{ ...p.steps[0], ...this.tryValue(() => this.query(name)) }], parsed: p };
    }
    const scope = new Env(this.root);
    for (const b of p.ast.bindings) scope.vars.set(b.name, new Thunk(() => evaluate(b.expr, scope), b.name));
    const steps = p.steps.map((s) => ({ ...s, ...this.tryValue(() => scope.vars.get(s.name).force()) }));
    const resultIdx = resultStepIndex(p);
    let result = null;
    if (resultIdx < 0) result = this.tryValue(() => evaluate(p.ast.body, scope));
    return { steps, parsed: p, result };
  }

  tryValue(fn) {
    try {
      return { value: fn() };
    } catch (e) {
      if (e instanceof MException || e instanceof MSyntaxError) return { error: e };
      if (e instanceof RangeError) return { error: new MException(new MErrorValue('Expression.Error', 'Biểu thức quá sâu hoặc tự gọi lại chính nó.')) };
      throw e;
    }
  }

  result(name) {
    return this.tryValue(() => this.query(name));
  }
}

// Evaluate a standalone expression (custom column validation, lesson widgets).
export function evaluateExpression(code, queries = [], files = {}) {
  const ws = new Workspace([...queries, { name: '__expr__', code }], files);
  return ws.result('__expr__');
}
