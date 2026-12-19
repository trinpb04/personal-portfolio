// Culture-aware conversions and type detection (en-US is the default culture, like an
// English Power BI Desktop; "vi-VN" is the "Using Locale..." option most learners need).
import { MDate, MErrorValue, MTable, MRecord, exprError, typeOfValue, displayValue } from './values.js';

export const DEFAULT_CULTURE = 'en-US';

const CULTURES = {
  'en-US': { group: ',', decimal: '.', dateOrder: 'MDY' },
  'en-GB': { group: ',', decimal: '.', dateOrder: 'DMY' },
  'vi-VN': { group: '.', decimal: ',', dateOrder: 'DMY' },
  'fr-FR': { group: ' ', decimal: ',', dateOrder: 'DMY' },
  'de-DE': { group: '.', decimal: ',', dateOrder: 'DMY' },
};

export const CULTURE_OPTIONS = [
  { id: 'en-US', label: 'English (United States)' },
  { id: 'vi-VN', label: 'Vietnamese (Vietnam)' },
  { id: 'en-GB', label: 'English (United Kingdom)' },
  { id: 'de-DE', label: 'German (Germany)' },
];

export function cultureOf(c) {
  if (c && typeof c === 'object' && c instanceof MRecord) c = c.has('Culture') ? c.values[c.index('Culture')] : null;
  return CULTURES[c] ? c : DEFAULT_CULTURE;
}

const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTHS_VI = ['Tháng Giêng', 'Tháng Hai', 'Tháng Ba', 'Tháng Tư', 'Tháng Năm', 'Tháng Sáu', 'Tháng Bảy', 'Tháng Tám', 'Tháng Chín', 'Tháng Mười', 'Tháng Mười Một', 'Tháng Mười Hai'];
const DAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DAYS_VI = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

export const monthName = (m, culture) => (cultureOf(culture) === 'vi-VN' ? MONTHS_VI : MONTHS_EN)[m - 1];
export const dayName = (dow, culture) => (cultureOf(culture) === 'vi-VN' ? DAYS_VI : DAYS_EN)[dow];

// ---- numbers

export function parseNumber(text, culture) {
  const { group, decimal } = CULTURES[cultureOf(culture)];
  let s = String(text).trim();
  if (!s) return null;
  let pct = false;
  if (s.endsWith('%')) {
    pct = true;
    s = s.slice(0, -1).trim();
  }
  const g = group === '.' ? '\\.' : group === ' ' ? ' ' : ',';
  const d = decimal === '.' ? '\\.' : ',';
  const re = new RegExp(`^[+-]?(?:\\d{1,3}(?:${g}\\d{3})+|\\d+)?(?:${d}\\d+)?(?:[eE][+-]?\\d+)?$`);
  if (!re.test(s) || !/\d/.test(s)) return undefined;
  const normalized = s.split(group).join('').replace(decimal, '.');
  const n = Number(normalized);
  if (Number.isNaN(n)) return undefined;
  return pct ? n / 100 : n;
}

export function roundHalfEven(x, digits = 0) {
  const f = 10 ** digits;
  const y = x * f;
  const r = Math.round(y);
  const diff = Math.abs(y - Math.trunc(y));
  if (Math.abs(diff - 0.5) < 1e-9) {
    const lo = Math.floor(y);
    return (lo % 2 === 0 ? lo : lo + 1) / f;
  }
  return r / f;
}

export function numberToText(n) {
  if (Number.isInteger(n)) return String(n);
  return String(Number(n.toPrecision(15)));
}

// ---- dates

export function parseDate(text, culture) {
  const s = String(text).trim();
  if (!s) return null;
  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T ]\d{1,2}:\d{2}(?::\d{2}(?:\.\d+)?)?)?$/.exec(s);
  if (m) return MDate.of(+m[1], +m[2], +m[3]) || undefined;
  m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})(?: \d{1,2}:\d{2}(?::\d{2})?(?: ?[AP]M)?)?$/i.exec(s);
  if (m) {
    const order = CULTURES[cultureOf(culture)].dateOrder;
    const [a, b, y] = [+m[1], +m[2], +m[3]];
    return (order === 'MDY' ? MDate.of(y, a, b) : MDate.of(y, b, a)) || undefined;
  }
  // 15 March 2025 / March 15, 2025
  m = /^(\d{1,2}) ([A-Za-z]+),? (\d{4})$/.exec(s) || /^([A-Za-z]+) (\d{1,2}),? (\d{4})$/.exec(s);
  if (m) {
    const nameFirst = /^[A-Za-z]/.test(m[1]);
    const name = nameFirst ? m[1] : m[2];
    const day = nameFirst ? +m[2] : +m[1];
    const mi = MONTHS_EN.findIndex((x) => x.toLowerCase().startsWith(name.toLowerCase().slice(0, 3)));
    if (mi >= 0) return MDate.of(+m[3], mi + 1, day) || undefined;
  }
  return undefined;
}

export function dateToText(d, culture, format) {
  const { y, m, d: day, dow } = d.parts;
  if (format) return formatDate(format, y, m, day, dow, culture);
  if (cultureOf(culture) === 'en-US') return `${m}/${day}/${y}`;
  return `${String(day).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
}

function formatDate(fmt, y, m, d, dow, culture) {
  return fmt.replace(/yyyy|yy|MMMM|MMM|MM|M|dddd|ddd|dd|d|'[^']*'/g, (tok) => {
    switch (tok) {
      case 'yyyy': return String(y);
      case 'yy': return String(y).slice(-2);
      case 'MMMM': return monthName(m, culture);
      case 'MMM': return monthName(m, culture).slice(0, cultureOf(culture) === 'vi-VN' ? 99 : 3);
      case 'MM': return String(m).padStart(2, '0');
      case 'M': return String(m);
      case 'dddd': return dayName(dow, culture);
      case 'ddd': return dayName(dow, culture).slice(0, 3);
      case 'dd': return String(d).padStart(2, '0');
      case 'd': return String(d);
      default: return tok.slice(1, -1);
    }
  });
}

// ---- generic conversions (Number.From, Text.From ... and Changed Type)

const TYPE_TITLE = { number: 'Number', currency: 'Number', percentage: 'Number', int64: 'Number', date: 'Date', logical: 'Logical', text: 'Text' };

function failConvert(type, v) {
  return new MErrorValue('DataFormat.Error', `We couldn't convert to ${TYPE_TITLE[type] || type}.`, v);
}

// Returns the converted value or an MErrorValue (cell error); never throws.
export function convertCell(v, type, culture) {
  if (v instanceof MErrorValue) return v;
  if (v === null || v === undefined) return null;
  switch (type) {
    case 'any':
      return v;
    case 'text':
      if (typeof v === 'string') return v;
      if (typeof v === 'number') return numberToText(v);
      if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
      if (v instanceof MDate) return dateToText(v, culture);
      return failConvert('text', v);
    case 'number':
    case 'currency':
    case 'percentage':
    case 'int64': {
      let n;
      if (typeof v === 'number') n = v;
      else if (typeof v === 'boolean') n = v ? 1 : 0;
      else if (typeof v === 'string') {
        n = parseNumber(v, culture);
        if (n === null) return null;
        if (n === undefined) return failConvert(type, v);
      } else if (v instanceof MDate) n = v.days + 25569;
      else return failConvert(type, v);
      if (type === 'int64') return roundHalfEven(n);
      if (type === 'currency') return roundHalfEven(n, 4);
      return n;
    }
    case 'date': {
      if (v instanceof MDate) return v;
      if (typeof v === 'string') {
        const d = parseDate(v, culture);
        if (d === null) return null;
        return d === undefined ? failConvert('date', v) : d;
      }
      if (typeof v === 'number') return new MDate(Math.floor(v) - 25569);
      return failConvert('date', v);
    }
    case 'logical':
      if (typeof v === 'boolean') return v;
      if (typeof v === 'string') {
        const s = v.trim().toLowerCase();
        if (s === 'true') return true;
        if (s === 'false') return false;
        if (s === '') return null;
        return failConvert('logical', v);
      }
      if (typeof v === 'number') return v !== 0;
      return failConvert('logical', v);
    default:
      return v;
  }
}

// Same conversion, but throws (for Number.From and friends used inside expressions).
export function convertOrThrow(v, type, culture) {
  const r = convertCell(v, type, culture);
  if (r instanceof MErrorValue) {
    if (v instanceof MErrorValue) throw r;
    exprError(`We cannot convert the value ${typeof v === 'string' ? `"${v}"` : displayValue(v)} to type ${TYPE_TITLE[type] || type}.`, v);
  }
  return r;
}

// ---- detection used by "Changed Type" after Promote Headers / Split, and Detect Data Type.
// Like Power Query, only the first 200 rows are looked at.

export function detectType(values) {
  const sample = values.slice(0, 200).filter((v) => v !== null && v !== undefined && !(v instanceof MErrorValue) && v !== '');
  if (!sample.length) return 'text';
  if (sample.some((v) => typeof v !== 'string')) {
    const kinds = new Set(sample.map(typeOfValue));
    if (kinds.size === 1) {
      const k = [...kinds][0];
      if (k === 'Number') return sample.every(Number.isInteger) ? 'int64' : 'number';
      if (k === 'Date') return 'date';
      if (k === 'Logical') return 'logical';
      if (k === 'Table') return 'table';
    }
    if (sample.every((v) => typeof v === 'number' || typeof v === 'string')) {
      // mixed Excel cells: fall through with text forms
      return detectType(sample.map((v) => (typeof v === 'number' ? numberToText(v) : v)));
    }
    return 'any';
  }
  const nums = sample.map((s) => parseNumber(s, 'en-US'));
  if (nums.every((n) => typeof n === 'number') && sample.every((s) => !s.trim().endsWith('%'))) {
    return nums.every(Number.isInteger) && sample.every((s) => !/[.eE]/.test(s)) ? 'int64' : 'number';
  }
  if (sample.every((s) => /^\s*(true|false)\s*$/i.test(s))) return 'logical';
  if (sample.every((s) => /[/-]/.test(s) && parseDate(s, 'en-US') instanceof MDate)) return 'date';
  return 'text';
}

export function detectTableTypes(table, names) {
  return names.map((n) => {
    const i = table.col(n);
    return [n, detectType(table.rows.map((r) => r[i]))];
  });
}

export function isTable(v) {
  return v instanceof MTable;
}
