// Runtime values of the Power Query M simulator.
// text = JS string, number = JS number, logical = boolean, null = null, list = JS array.
// Everything else is one of the classes below.

const DAY = 86400000;

export class MDate {
  constructor(days) {
    this.days = days; // days since 1970-01-01 (UTC)
  }
  static of(y, m, d) {
    const t = Date.UTC(y, m - 1, d);
    const dt = new Date(t);
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
    return new MDate(Math.round(t / DAY));
  }
  static fromISO(s) {
    const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
    return m ? MDate.of(+m[1], +m[2], +m[3]) : null;
  }
  get parts() {
    const d = new Date(this.days * DAY);
    return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), dow: d.getUTCDay() };
  }
  toISO() {
    const { y, m, d } = this.parts;
    return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }
}

export class MDuration {
  constructor(days) {
    this.days = days;
  }
}

export class MRecord {
  constructor(names, values) {
    this.names = names;
    this.values = values;
  }
  index(name) {
    return this.names.indexOf(name);
  }
  has(name) {
    return this.names.includes(name);
  }
}

// columns: [{ name, type }]; rows: arrays of cell values in column order.
export class MTable {
  constructor(columns, rows) {
    this.columns = columns;
    this.rows = rows;
  }
  get names() {
    return this.columns.map((c) => c.name);
  }
  col(name) {
    return this.columns.findIndex((c) => c.name === name);
  }
}

export class MFunction {
  constructor(fn, name = null, arity = null) {
    this.fn = fn; // (args: any[]) => value
    this.name = name;
    this.arity = arity;
  }
  call(args) {
    return this.fn(args);
  }
}

// A type value: type text, Int64.Type ... name is the column type used by tables.
export class MType {
  constructor(name, nullable = false) {
    this.name = name;
    this.nullable = nullable;
  }
}

export class MBinary {
  constructor(file) {
    this.file = file;
  }
}

// An error value. Thrown inside MException; stored as-is in a table cell.
export class MErrorValue {
  constructor(reason, message, detail = null) {
    this.reason = reason;
    this.message = message;
    this.detail = detail;
  }
  toString() {
    return `${this.reason}: ${this.message}${this.detail != null ? `\nChi tiết: ${typeof this.detail === 'string' ? this.detail : displayValue(this.detail)}` : ''}`;
  }
}

export class MException extends Error {
  constructor(err) {
    super(err.toString());
    this.err = err;
  }
}

export const fail = (reason, message, detail) => {
  throw new MException(new MErrorValue(reason, message, detail));
};
export const exprError = (message, detail) => fail('Expression.Error', message, detail);

export function typeOfValue(v) {
  if (v === null || v === undefined) return 'Null';
  if (typeof v === 'string') return 'Text';
  if (typeof v === 'number') return 'Number';
  if (typeof v === 'boolean') return 'Logical';
  if (Array.isArray(v)) return 'List';
  if (v instanceof MDate) return 'Date';
  if (v instanceof MDuration) return 'Duration';
  if (v instanceof MRecord) return 'Record';
  if (v instanceof MTable) return 'Table';
  if (v instanceof MFunction) return 'Function';
  if (v instanceof MType) return 'Type';
  if (v instanceof MBinary) return 'Binary';
  if (v instanceof MErrorValue) return 'Error';
  return 'Unknown';
}

export function isError(v) {
  return v instanceof MErrorValue;
}

// Structural equality used by =, <>, Distinct, joins and grading.
export function valueEquals(a, b, ignoreCase = false) {
  if (a === b) return true;
  if (a === null || b === null || a === undefined || b === undefined) return false;
  if (typeof a === 'string' && typeof b === 'string') return ignoreCase ? a.toLowerCase() === b.toLowerCase() : false;
  if (typeof a === 'number' && typeof b === 'number') return a === b || (Number.isNaN(a) && Number.isNaN(b));
  if (a instanceof MDate && b instanceof MDate) return a.days === b.days;
  if (a instanceof MDuration && b instanceof MDuration) return a.days === b.days;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => valueEquals(x, b[i], ignoreCase));
  if (a instanceof MRecord && b instanceof MRecord) {
    return a.names.length === b.names.length && a.names.every((n, i) => b.has(n) && valueEquals(a.values[i], b.values[b.index(n)], ignoreCase));
  }
  if (a instanceof MTable && b instanceof MTable) {
    return (
      a.columns.length === b.columns.length &&
      a.rows.length === b.rows.length &&
      a.columns.every((c, i) => c.name === b.columns[i].name) &&
      a.rows.every((r, i) => r.every((x, j) => valueEquals(x, b.rows[i][j], ignoreCase)))
    );
  }
  return false;
}

// Total order for sorting: null first, then numbers, dates, text, logicals.
const RANK = { Null: 0, Number: 1, Duration: 1, Date: 2, Text: 3, Logical: 4 };
export function compareValues(a, b) {
  const ta = typeOfValue(a);
  const tb = typeOfValue(b);
  if (ta !== tb) return (RANK[ta] ?? 9) - (RANK[tb] ?? 9);
  if (a === null || a === undefined) return 0;
  if (ta === 'Number') return a - b;
  if (ta === 'Date' || ta === 'Duration') return a.days - b.days;
  if (ta === 'Text') return a < b ? -1 : a > b ? 1 : 0;
  if (ta === 'Logical') return (a ? 1 : 0) - (b ? 1 : 0);
  return 0;
}

// ---- display

function numberText(n) {
  if (!Number.isFinite(n)) return Number.isNaN(n) ? 'NaN' : n > 0 ? 'Infinity' : '-Infinity';
  if (Number.isInteger(n)) return String(n);
  return String(Number(n.toPrecision(15)));
}

export function displayValue(v) {
  if (v === null || v === undefined) return 'null';
  if (typeof v === 'string') return v;
  if (typeof v === 'number') return numberText(v);
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  if (v instanceof MDate) return v.toISO();
  if (v instanceof MDuration) return `${v.days}.00:00:00`;
  if (Array.isArray(v)) return 'List';
  if (v instanceof MRecord) return 'Record';
  if (v instanceof MTable) return 'Table';
  if (v instanceof MFunction) return 'Function';
  if (v instanceof MType) return `type ${v.name}`;
  if (v instanceof MBinary) return 'Binary';
  if (v instanceof MErrorValue) return 'Error';
  return String(v);
}

// ---- M source literals (used by the editor when it writes steps)

export function mString(s) {
  return `"${String(s).replace(/"/g, '""')}"`;
}

const KEYWORDS = new Set([
  'and', 'as', 'each', 'else', 'error', 'false', 'if', 'in', 'is', 'let', 'meta', 'not', 'null', 'or', 'otherwise',
  'section', 'shared', 'then', 'true', 'try', 'type',
]);

// Name of a step or query: bare when it is a plain identifier, #"..." otherwise.
export function mName(name) {
  return /^[A-Za-z_][A-Za-z0-9_]*$/.test(name) && !KEYWORDS.has(name) ? name : `#${mString(name)}`;
}

// Field access inside [ ]: generalized identifiers may contain spaces and dots.
export function mField(name) {
  return /^[\p{L}_][\p{L}\p{N}_]*(?:[ .][\p{L}\p{N}_]+)*$/u.test(name) && !KEYWORDS.has(name) ? `[${name}]` : `[#${mString(name)}]`;
}

export function mLiteral(v) {
  if (v === null || v === undefined) return 'null';
  if (typeof v === 'string') return mString(v);
  if (typeof v === 'number') return numberText(v);
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (v instanceof MDate) {
    const { y, m, d } = v.parts;
    return `#date(${y}, ${m}, ${d})`;
  }
  return mString(displayValue(v));
}

export const mList = (items) => `{${items.join(', ')}}`;
export const mTextList = (names) => mList(names.map(mString));

// Column types as M type expressions (what the editor writes).
export const TYPE_M = {
  any: 'type any',
  text: 'type text',
  number: 'type number',
  int64: 'Int64.Type',
  currency: 'Currency.Type',
  percentage: 'Percentage.Type',
  date: 'type date',
  logical: 'type logical',
};

export const TYPE_LABEL = {
  any: 'Any',
  text: 'Text',
  number: 'Decimal Number',
  int64: 'Whole Number',
  currency: 'Fixed Decimal Number',
  percentage: 'Percentage',
  date: 'Date',
  logical: 'True/False',
  table: 'Table',
  record: 'Record',
  list: 'List',
};
