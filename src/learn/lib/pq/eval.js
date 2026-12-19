// Evaluator for the M AST produced by parser.js.
import {
  MDate, MDuration, MRecord, MTable, MFunction, MType, MErrorValue, MException,
  exprError, typeOfValue, valueEquals, isError, displayValue,
} from './values.js';

export class Env {
  constructor(parent, vars = new Map()) {
    this.parent = parent;
    this.vars = vars;
  }
  lookup(name) {
    for (let e = this; e; e = e.parent) {
      if (e.vars.has(name)) {
        const slot = e.vars.get(name);
        return slot instanceof Thunk ? slot.force() : slot;
      }
      if (e.resolve) {
        const v = e.resolve(name);
        if (v !== undefined) return v;
      }
    }
    exprError(`The name '${name}' wasn't recognized. Make sure it's spelled correctly.`);
  }
}

// Lazy binding of a let step (steps may be listed in any order).
export class Thunk {
  constructor(fn, name) {
    this.fn = fn;
    this.name = name;
    this.state = 0; // 0 pending, 1 running, 2 done, 3 failed
  }
  force() {
    if (this.state === 2) return this.value;
    if (this.state === 3) throw this.error;
    if (this.state === 1) exprError(`A cyclic reference was encountered during evaluation (${this.name}).`);
    this.state = 1;
    try {
      this.value = this.fn();
      this.state = 2;
      return this.value;
    } catch (e) {
      this.state = 3;
      this.error = e;
      throw e;
    }
  }
}

const TYPE_ALIASES = {
  text: 'text', number: 'number', date: 'date', logical: 'logical', any: 'any', anynonnull: 'any', table: 'table',
  record: 'record', list: 'list', function: 'function', null: 'null', datetime: 'date', datetimezone: 'date',
  time: 'any', duration: 'any', binary: 'any', type: 'any',
};

export function typeFromSpec(spec, env) {
  const n = spec.name;
  if (TYPE_ALIASES[n]) return new MType(TYPE_ALIASES[n], !!spec.nullable);
  // Int64.Type and friends are values in the environment
  const v = env.lookup(n);
  if (v instanceof MType) return spec.nullable ? new MType(v.name, true) : v;
  exprError(`'${n}' is not a type.`);
}

// Read a field of a record (or a column of a table) and surface cell errors.
export function fieldOf(target, name, optional) {
  if (target instanceof MRecord) {
    const i = target.index(name);
    if (i < 0) {
      if (optional) return null;
      exprError(`The field '${name}' of the record wasn't found.`);
    }
    const v = target.values[i];
    if (v instanceof MErrorValue) throw new MException(v);
    return v;
  }
  if (target instanceof MTable) {
    const i = target.col(name);
    if (i < 0) {
      if (optional) return null;
      exprError(`The column '${name}' of the table wasn't found.`);
    }
    return target.rows.map((r) => r[i]);
  }
  if (target === null && optional) return null;
  exprError(`We cannot apply field access to the type ${typeOfValue(target)}.`);
}

export function rowRecord(table, row) {
  return new MRecord(table.names, row);
}

function itemOf(target, key, optional) {
  if (Array.isArray(target)) {
    if (typeof key !== 'number') exprError(`We cannot convert a value of type ${typeOfValue(key)} to type Number.`);
    if (key < 0 || key >= target.length) {
      if (optional) return null;
      exprError("There weren't enough elements in the enumeration to complete the operation.");
    }
    return target[key];
  }
  if (target instanceof MTable) {
    if (typeof key === 'number') {
      if (key < 0 || key >= target.rows.length) {
        if (optional) return null;
        exprError("There weren't enough elements in the enumeration to complete the operation.");
      }
      return rowRecord(target, target.rows[key]);
    }
    if (key instanceof MRecord) {
      const idx = key.names.map((n) => target.col(n));
      if (idx.some((i) => i < 0)) exprError('The key didn\'t match any rows in the table.');
      const hits = target.rows.filter((r) => idx.every((ci, k) => valueEquals(r[ci], key.values[k])));
      if (hits.length === 0) {
        if (optional) return null;
        exprError("The key didn't match any rows in the table.", key);
      }
      if (hits.length > 1) exprError('The key matched more than one row in the table.', key);
      return rowRecord(target, hits[0]);
    }
  }
  exprError(`We cannot apply item access to the type ${typeOfValue(target)}.`);
}

export function asLogical(v, what = 'condition') {
  if (v === true || v === false) return v;
  if (v === null) return null;
  exprError(`We cannot convert the value ${displayValue(v)} to type Logical.`, what);
}

function opError(op, a, b) {
  exprError(`We cannot apply operator ${op} to types ${typeOfValue(a)} and ${typeOfValue(b)}.`);
}

function compare(op, a, b) {
  if (a === null || b === null) return null;
  const ta = typeOfValue(a);
  const tb = typeOfValue(b);
  if (ta !== tb) opError(op, a, b);
  let c;
  if (ta === 'Number') c = a - b;
  else if (ta === 'Text') c = a < b ? -1 : a > b ? 1 : 0;
  else if (ta === 'Date' || ta === 'Duration') c = a.days - b.days;
  else if (ta === 'Logical') c = (a ? 1 : 0) - (b ? 1 : 0);
  else opError(op, a, b);
  if (op === '<') return c < 0;
  if (op === '>') return c > 0;
  if (op === '<=') return c <= 0;
  return c >= 0;
}

export function binary(op, a, b) {
  switch (op) {
    case '=':
      return valueEquals(a, b);
    case '<>':
      return !valueEquals(a, b);
    case '<':
    case '>':
    case '<=':
    case '>=':
      return compare(op, a, b);
    case '&':
      if (a === null || b === null) {
        if ((a === null || typeof a === 'string') && (b === null || typeof b === 'string')) return null;
      }
      if (typeof a === 'string' && typeof b === 'string') return a + b;
      if (Array.isArray(a) && Array.isArray(b)) return [...a, ...b];
      if (a instanceof MRecord && b instanceof MRecord) {
        const names = [...a.names];
        const values = [...a.values];
        b.names.forEach((n, i) => {
          const k = names.indexOf(n);
          if (k >= 0) values[k] = b.values[i];
          else {
            names.push(n);
            values.push(b.values[i]);
          }
        });
        return new MRecord(names, values);
      }
      return opError('&', a, b);
    case '+':
    case '-':
    case '*':
    case '/': {
      if (a === null || b === null) return null;
      if (typeof a === 'number' && typeof b === 'number') {
        if (op === '+') return a + b;
        if (op === '-') return a - b;
        if (op === '*') return a * b;
        return a / b;
      }
      if (a instanceof MDate && b instanceof MDuration && (op === '+' || op === '-')) {
        return new MDate(a.days + (op === '+' ? 1 : -1) * Math.trunc(b.days));
      }
      if (a instanceof MDuration && b instanceof MDate && op === '+') return new MDate(b.days + Math.trunc(a.days));
      if (a instanceof MDate && b instanceof MDate && op === '-') return new MDuration(a.days - b.days);
      if (a instanceof MDuration && b instanceof MDuration && (op === '+' || op === '-')) {
        return new MDuration(op === '+' ? a.days + b.days : a.days - b.days);
      }
      if (a instanceof MDuration && typeof b === 'number' && (op === '*' || op === '/')) return new MDuration(op === '*' ? a.days * b : a.days / b);
      return opError(op, a, b);
    }
    default:
      return exprError(`Unknown operator ${op}`);
  }
}

export function callFunction(f, args) {
  if (!(f instanceof MFunction)) exprError(`We cannot convert a value of type ${typeOfValue(f)} to type Function.`);
  return f.call(args);
}

export function evaluate(node, env) {
  switch (node.t) {
    case 'num':
    case 'str':
      return node.v;
    case 'lit':
      return node.v;
    case 'id':
      return env.lookup(node.name);
    case 'let': {
      const scope = new Env(env);
      for (const b of node.bindings) scope.vars.set(b.name, new Thunk(() => evaluate(b.expr, scope), b.name));
      return evaluate(node.body, scope);
    }
    case 'if': {
      const c = evaluate(node.c, env);
      if (c !== true && c !== false) exprError(`We cannot convert the value ${displayValue(c)} to type Logical.`);
      return evaluate(c ? node.a : node.b, env);
    }
    case 'fn': {
      const { params, body } = node;
      return new MFunction((args) => {
        const vars = new Map();
        params.forEach((p, i) => vars.set(p.name, i < args.length ? args[i] : null));
        if (args.length > params.length) exprError(`${args.length} arguments were passed to a function which expects ${params.length}.`);
        return evaluate(body, new Env(env, vars));
      }, null, params.length);
    }
    case 'call': {
      const f = evaluate(node.f, env);
      const args = node.args.map((a) => evaluate(a, env));
      return callFunction(f, args);
    }
    case 'field': {
      const target = node.target ? evaluate(node.target, env) : env.lookup('_');
      return fieldOf(target, node.name, node.optional);
    }
    case 'proj': {
      const target = node.target ? evaluate(node.target, env) : env.lookup('_');
      if (target instanceof MRecord) return new MRecord(node.names, node.names.map((n) => fieldOf(target, n)));
      if (target instanceof MTable) {
        const idx = node.names.map((n) => {
          const i = target.col(n);
          if (i < 0) exprError(`The column '${n}' of the table wasn't found.`);
          return i;
        });
        return new MTable(idx.map((i) => target.columns[i]), target.rows.map((r) => idx.map((i) => r[i])));
      }
      return exprError(`We cannot apply field access to the type ${typeOfValue(target)}.`);
    }
    case 'item': {
      const target = evaluate(node.target, env);
      return itemOf(target, evaluate(node.key, env), node.optional);
    }
    case 'list': {
      const out = [];
      for (const it of node.items) {
        if (it.range) {
          const a = evaluate(it.range[0], env);
          const b = evaluate(it.range[1], env);
          if (typeof a !== 'number' || typeof b !== 'number') exprError('List ranges need whole numbers.');
          for (let i = a; i <= b; i++) out.push(i);
        } else out.push(evaluate(it, env));
      }
      return out;
    }
    case 'record':
      return new MRecord(node.fields.map((f) => f.name), node.fields.map((f) => evaluate(f.expr, env)));
    case 'bin': {
      if (node.op === 'and' || node.op === 'or') {
        const a = asLogical(evaluate(node.l, env));
        if (node.op === 'and' && a === false) return false;
        if (node.op === 'or' && a === true) return true;
        const b = asLogical(evaluate(node.r, env));
        if (node.op === 'and') return a === null ? (b === false ? false : null) : b;
        return a === null ? (b === true ? true : null) : b;
      }
      if (node.op === '??') {
        const a = evaluate(node.l, env);
        return a === null ? evaluate(node.r, env) : a;
      }
      return binary(node.op, evaluate(node.l, env), evaluate(node.r, env));
    }
    case 'un': {
      const v = evaluate(node.e, env);
      if (node.op === 'not') {
        const b = asLogical(v);
        return b === null ? null : !b;
      }
      if (v === null) return null;
      if (typeof v !== 'number') exprError(`We cannot apply operator ${node.op} to type ${typeOfValue(v)}.`);
      return node.op === '-' ? -v : v;
    }
    case 'try': {
      try {
        const v = evaluate(node.e, env);
        if (node.otherwise) return v;
        return new MRecord(['HasError', 'Value'], [false, v]);
      } catch (e) {
        if (!(e instanceof MException)) throw e;
        if (node.otherwise) return evaluate(node.otherwise, env);
        const err = new MRecord(['Reason', 'Message', 'Detail'], [e.err.reason, e.err.message, e.err.detail]);
        return new MRecord(['HasError', 'Error'], [true, err]);
      }
    }
    case 'error': {
      const v = evaluate(node.e, env);
      if (typeof v === 'string') throw new MException(new MErrorValue('Expression.Error', v));
      if (v instanceof MRecord) {
        const get = (n) => (v.has(n) ? v.values[v.index(n)] : null);
        throw new MException(new MErrorValue(get('Reason') || 'Expression.Error', get('Message') || '', get('Detail')));
      }
      return exprError('error needs a text or a record.');
    }
    case 'type':
      return typeFromSpec(node.type, env);
    case 'is': {
      const v = evaluate(node.e, env);
      const t = typeFromSpec(node.type, env);
      return conformsTo(v, t);
    }
    case 'as': {
      const v = evaluate(node.e, env);
      const t = typeFromSpec(node.type, env);
      if (!conformsTo(v, t)) exprError(`We cannot convert the value ${displayValue(v)} to type ${t.name}.`);
      return v;
    }
    default:
      return exprError(`Unsupported expression ${node.t}`);
  }
}

export function conformsTo(v, t) {
  if (v === null) return t.nullable || t.name === 'any' || t.name === 'null';
  switch (t.name) {
    case 'any':
      return true;
    case 'text':
      return typeof v === 'string';
    case 'number':
    case 'currency':
    case 'percentage':
      return typeof v === 'number';
    case 'int64':
      return typeof v === 'number' && Number.isInteger(v);
    case 'date':
      return v instanceof MDate;
    case 'logical':
      return typeof v === 'boolean';
    case 'list':
      return Array.isArray(v);
    case 'record':
      return v instanceof MRecord;
    case 'table':
      return v instanceof MTable;
    case 'function':
      return v instanceof MFunction;
    default:
      return false;
  }
}

export { isError };
