// DAX scalar values: BLANK is null; numbers, strings, booleans; dates are DDate (day serial).
import { DaxError } from './parser.js';

const EPOCH = Date.UTC(1899, 11, 30); // DAX / Excel day 0
const DAY_MS = 86400000;

export class DDate {
  constructor(serial) {
    this.s = Math.floor(serial);
  }
  static fromYMD(y, m, d) {
    return new DDate((Date.UTC(y, m - 1, d) - EPOCH) / DAY_MS);
  }
  static parse(iso) {
    const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
    return DDate.fromYMD(y, m, d);
  }
  js() {
    return new Date(EPOCH + this.s * DAY_MS);
  }
  get y() {
    return this.js().getUTCFullYear();
  }
  get m() {
    return this.js().getUTCMonth() + 1;
  }
  get d() {
    return this.js().getUTCDate();
  }
  // 0 = Sunday ... 6 = Saturday
  get dow() {
    return this.js().getUTCDay();
  }
  iso() {
    const j = this.js();
    return `${j.getUTCFullYear()}-${String(j.getUTCMonth() + 1).padStart(2, '0')}-${String(j.getUTCDate()).padStart(2, '0')}`;
  }
  toString() {
    return this.iso();
  }
}

export const isDate = (v) => v instanceof DDate;

export function daysInMonth(y, m) {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

// Shift a date by n months keeping the day when possible (clamped to the month end).
export function addMonths(dt, n) {
  const total = dt.y * 12 + (dt.m - 1) + n;
  const y = Math.floor(total / 12);
  const m = (total % 12) + 1;
  return DDate.fromYMD(y, m, Math.min(dt.d, daysInMonth(y, m)));
}

export function endOfMonth(dt) {
  return DDate.fromYMD(dt.y, dt.m, daysInMonth(dt.y, dt.m));
}

export function valueKey(v) {
  if (v === null || v === undefined) return 'b';
  if (typeof v === 'number') return 'n' + v;
  if (typeof v === 'string') return 's' + v;
  if (typeof v === 'boolean') return v ? 'l1' : 'l0';
  if (v instanceof DDate) return 'd' + v.s;
  return 'x' + String(v);
}

function typeName(v) {
  if (v === null) return 'Blank';
  if (typeof v === 'number') return 'Number';
  if (typeof v === 'string') return 'Text';
  if (typeof v === 'boolean') return 'True/False';
  if (v instanceof DDate) return 'Date';
  return typeof v;
}

export function toNumber(v) {
  if (v === null) return 0;
  if (typeof v === 'number') return v;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (v instanceof DDate) return v.s;
  if (typeof v === 'string') {
    const t = v.trim();
    if (t !== '' && !Number.isNaN(Number(t))) return Number(t);
  }
  throw new DaxError(`Không thể chuyển giá trị '${v}' kiểu ${typeName(v)} sang kiểu Number.`);
}

export function toText(v) {
  if (v === null) return '';
  if (typeof v === 'string') return v;
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  if (v instanceof DDate) return v.iso();
  if (typeof v === 'number') return numberText(v);
  return String(v);
}

function numberText(n) {
  if (!Number.isFinite(n)) return Number.isNaN(n) ? 'NaN' : n > 0 ? 'Infinity' : '-Infinity';
  return String(Math.round(n * 1e10) / 1e10);
}

export function toBool(v) {
  if (v === null) return false;
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return v !== 0;
  if (typeof v === 'string') {
    const u = v.trim().toUpperCase();
    if (u === 'TRUE') return true;
    if (u === 'FALSE' || u === '') return false;
    throw new DaxError(`Không thể chuyển chuỗi '${v}' sang kiểu True/False.`);
  }
  if (v instanceof DDate) return v.s !== 0;
  return !!v;
}

export function arith(op, a, b) {
  if (op === '+' || op === '-') {
    if (a === null && b === null) return null;
    if (a instanceof DDate && b instanceof DDate && op === '-') return a.s - b.s;
    if (a instanceof DDate && !(b instanceof DDate)) return new DDate(op === '+' ? a.s + toNumber(b) : a.s - toNumber(b));
    if (b instanceof DDate && op === '+') return new DDate(b.s + toNumber(a));
    const x = toNumber(a);
    const y = toNumber(b);
    return op === '+' ? x + y : x - y;
  }
  if (op === '*') {
    if (a === null || b === null) return null;
    return toNumber(a) * toNumber(b);
  }
  if (op === '/') {
    if (a === null) return null;
    const x = toNumber(a);
    const y = b === null ? 0 : toNumber(b);
    if (y === 0) return x === 0 ? NaN : x > 0 ? Infinity : -Infinity;
    return x / y;
  }
  if (op === '^') {
    if (a === null && b === null) return null;
    return Math.pow(toNumber(a), toNumber(b));
  }
  throw new DaxError(`Toán tử ${op} không hợp lệ.`);
}

function rank(v) {
  if (typeof v === 'string') return 2;
  if (typeof v === 'boolean') return 3;
  return 1; // number or date
}

// DAX comparison (case-insensitive text, BLANK behaves as 0 / "" / FALSE). Returns -1, 0, 1.
export function compare(a, b) {
  if (a === null && b === null) return 0;
  if (a === null) a = typeof b === 'string' ? '' : typeof b === 'boolean' ? false : 0;
  if (b === null) b = typeof a === 'string' ? '' : typeof a === 'boolean' ? false : 0;
  const ra = rank(a);
  const rb = rank(b);
  if (ra !== rb) {
    throw new DaxError(`DAX không so sánh được giá trị kiểu ${typeName(a)} với giá trị kiểu ${typeName(b)}. Dùng VALUE() hoặc FORMAT() để đưa về cùng kiểu.`);
  }
  if (ra === 2) {
    const x = a.toLowerCase();
    const y = b.toLowerCase();
    return x < y ? -1 : x > y ? 1 : 0;
  }
  const x = toNumber(a);
  const y = toNumber(b);
  return x < y ? -1 : x > y ? 1 : 0;
}

export function strictEqual(a, b) {
  if (a === null || b === null) return a === b;
  if (rank(a) !== rank(b)) return false;
  return compare(a, b) === 0;
}

// Sort order used for VALUES, ORDER BY and display: BLANK first, then numbers/dates, text, booleans.
export function sortCompare(a, b) {
  if (a === null || b === null) return a === b ? 0 : a === null ? -1 : 1;
  const ra = rank(a);
  const rb = rank(b);
  if (ra !== rb) return ra - rb;
  if (ra === 2) {
    const c = a.localeCompare(b, 'vi', { sensitivity: 'base' });
    return c !== 0 ? c : a < b ? -1 : a > b ? 1 : 0;
  }
  const x = toNumber(a);
  const y = toNumber(b);
  return x < y ? -1 : x > y ? 1 : 0;
}

// ---- FORMAT(value, format_string): the common Power BI patterns.
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function groupThousands(intPart) {
  return intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function formatNumber(n, fmt) {
  const named = fmt.toLowerCase();
  if (named === 'percent') fmt = '0.00%';
  else if (named === 'fixed') fmt = '0.00';
  else if (named === 'standard') fmt = '#,##0.00';
  else if (named === 'general number' || fmt === '') return numberText(n);
  const sections = fmt.split(';');
  let f = sections[0];
  if (n < 0 && sections[1]) {
    f = sections[1];
    n = -n;
  } else if (n === 0 && sections[2]) f = sections[2];
  const pct = f.includes('%');
  if (pct) n *= 100;
  const m = /([#0,]*0[#0,]*|#[#,]*)(?:\.(0+|#+))?/.exec(f);
  if (!m) return f;
  const decimals = m[2] ? m[2].length : 0;
  const optional = m[2] && m[2][0] === '#';
  const neg = n < 0;
  let s = Math.abs(n).toFixed(decimals);
  if (optional) s = s.replace(/\.?0+$/, '');
  let [ip, dp] = s.split('.');
  if (m[1].includes(',')) ip = groupThousands(ip);
  const body = (neg ? '-' : '') + ip + (dp ? '.' + dp : '');
  return f.slice(0, m.index) + body + f.slice(m.index + m[0].length);
}

function formatDate(dt, fmt) {
  const named = fmt.toLowerCase();
  if (named === 'short date') return `${dt.m}/${dt.d}/${dt.y}`;
  if (named === 'long date') return `${DAYS[dt.dow]}, ${MONTHS[dt.m - 1]} ${dt.d}, ${dt.y}`;
  return fmt.replace(/yyyy|yy|mmmm|mmm|mm|m|dddd|ddd|dd|d|q|"[^"]*"/gi, (tok) => {
    if (tok[0] === '"') return tok.slice(1, -1);
    const t = tok.toLowerCase();
    switch (t) {
      case 'yyyy':
        return String(dt.y);
      case 'yy':
        return String(dt.y).slice(2);
      case 'mmmm':
        return MONTHS[dt.m - 1];
      case 'mmm':
        return MONTHS[dt.m - 1].slice(0, 3);
      case 'mm':
        return String(dt.m).padStart(2, '0');
      case 'm':
        return String(dt.m);
      case 'dddd':
        return DAYS[dt.dow];
      case 'ddd':
        return DAYS[dt.dow].slice(0, 3);
      case 'dd':
        return String(dt.d).padStart(2, '0');
      case 'd':
        return String(dt.d);
      case 'q':
        return String(Math.ceil(dt.m / 3));
      default:
        return tok;
    }
  });
}

export function formatValue(v, fmt) {
  if (v === null) return '';
  if (v instanceof DDate) return formatDate(v, fmt);
  if (typeof v === 'number') return formatNumber(v, fmt);
  if (typeof v === 'boolean') return v ? 'True' : 'False';
  return String(v);
}

// Display helper for result grids (Vietnamese grouping).
export function displayValue(v) {
  if (v === null || v === undefined) return '';
  if (v instanceof DDate) return v.iso();
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) return Number.isNaN(v) ? 'NaN' : v > 0 ? '∞' : '-∞';
    const abs = Math.abs(v);
    const digits = Number.isInteger(v) ? 0 : abs >= 1000 ? 0 : abs >= 1 ? 2 : 4;
    return v.toLocaleString('vi-VN', { maximumFractionDigits: digits, minimumFractionDigits: 0 });
  }
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  return String(v);
}
