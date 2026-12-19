// Parser for the subset of the Power Query M language the simulator runs:
// let/in, if/then/else, each, (x) => ..., try/otherwise, error, records, lists, field and
// item access, function calls, operators, type expressions, #date/#table/#duration.
// parse(src) -> AST; errors throw MSyntaxError with a position.

export class MSyntaxError extends Error {
  constructor(message, pos, src) {
    const { line, col } = lineCol(src, pos);
    super(`${message} (dòng ${line}, cột ${col})`);
    this.pos = pos;
    this.line = line;
    this.col = col;
    this.short = message;
  }
}

function lineCol(src, pos) {
  let line = 1;
  let col = 1;
  for (let i = 0; i < pos && i < src.length; i++) {
    if (src[i] === '\n') {
      line++;
      col = 1;
    } else col++;
  }
  return { line, col };
}

const KEYWORDS = new Set([
  'and', 'as', 'each', 'else', 'error', 'false', 'if', 'in', 'is', 'let', 'meta', 'not', 'null', 'or', 'otherwise',
  'section', 'shared', 'then', 'true', 'try', 'type',
]);

const ID_START = /[\p{L}_]/u;
const ID_PART = /[\p{L}\p{N}_]/u;
const PUNCT = ['=>', '<=', '>=', '<>', '..', '...', '??', '=', '<', '>', '+', '-', '*', '/', '&', '(', ')', '[', ']', '{', '}', ',', ';', '?', '@', '!'];
PUNCT.sort((a, b) => b.length - a.length);

// ---------------- lexer

export function lex(src, pos) {
  // skip whitespace and comments
  for (;;) {
    while (pos < src.length && /\s/.test(src[pos])) pos++;
    if (src.startsWith('//', pos)) {
      while (pos < src.length && src[pos] !== '\n') pos++;
      continue;
    }
    if (src.startsWith('/*', pos)) {
      const end = src.indexOf('*/', pos + 2);
      pos = end < 0 ? src.length : end + 2;
      continue;
    }
    break;
  }
  const start = pos;
  if (pos >= src.length) return { t: 'eof', start, end: pos };
  const c = src[pos];

  if (c === '"') {
    let v = '';
    pos++;
    for (;;) {
      if (pos >= src.length) throw new MSyntaxError('Thiếu dấu " đóng chuỗi', start, src);
      if (src[pos] === '"') {
        if (src[pos + 1] === '"') {
          v += '"';
          pos += 2;
          continue;
        }
        pos++;
        break;
      }
      v += src[pos++];
    }
    return { t: 'str', v, start, end: pos };
  }

  if (c === '#') {
    if (src[pos + 1] === '"') {
      const s = lex(src, pos + 1);
      return { t: 'id', v: s.v, quoted: true, start, end: s.end };
    }
    let p = pos + 1;
    while (p < src.length && /[A-Za-z]/.test(src[p])) p++;
    const word = src.slice(pos, p);
    if (['#date', '#datetime', '#table', '#duration', '#time', '#shared', '#sections', '#infinity', '#nan'].includes(word)) {
      return { t: 'id', v: word, start, end: p };
    }
    throw new MSyntaxError(`Ký hiệu không hợp lệ: ${word || '#'}`, start, src);
  }

  if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[pos + 1] || ''))) {
    const m = /^(?:0[xX][0-9a-fA-F]+|(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?)/.exec(src.slice(pos));
    return { t: 'num', v: Number(m[0]), start, end: pos + m[0].length };
  }

  if (ID_START.test(c)) {
    let p = pos + 1;
    for (;;) {
      while (p < src.length && ID_PART.test(src[p])) p++;
      // dotted identifiers: Table.SelectRows, Int64.Type
      if (src[p] === '.' && p + 1 < src.length && ID_START.test(src[p + 1])) {
        p += 2;
        continue;
      }
      break;
    }
    const word = src.slice(pos, p);
    if (KEYWORDS.has(word)) return { t: 'kw', v: word, start, end: p };
    return { t: 'id', v: word, start, end: p };
  }

  for (const p of PUNCT) {
    if (src.startsWith(p, pos)) return { t: 'p', v: p, start, end: pos + p.length };
  }
  throw new MSyntaxError(`Ký tự không hợp lệ: ${c}`, start, src);
}

// All tokens (used for renaming step references and for highlighting).
export function tokenize(src) {
  const out = [];
  let pos = 0;
  for (;;) {
    const t = lex(src, pos);
    if (t.t === 'eof') return out;
    out.push(t);
    pos = t.end;
  }
}

// ---------------- parser

class Parser {
  constructor(src) {
    this.src = src;
    this.pos = 0;
    this._peek = null;
  }

  peek() {
    if (!this._peek || this._peek.at !== this.pos) this._peek = { at: this.pos, tok: lex(this.src, this.pos) };
    return this._peek.tok;
  }

  next() {
    const t = this.peek();
    this.pos = t.end;
    return t;
  }

  is(t, v) {
    const k = this.peek();
    return k.t === t && (v === undefined || k.v === v);
  }

  isP(v) {
    return this.is('p', v);
  }

  isKw(v) {
    return this.is('kw', v);
  }

  expectP(v) {
    const t = this.peek();
    if (t.t !== 'p' || t.v !== v) throw new MSyntaxError(`Cần "${v}" nhưng gặp ${describe(t)}`, t.start, this.src);
    return this.next();
  }

  expectKw(v) {
    const t = this.peek();
    if (t.t !== 'kw' || t.v !== v) throw new MSyntaxError(`Cần "${v}" nhưng gặp ${describe(t)}`, t.start, this.src);
    return this.next();
  }

  skipWs() {
    // whitespace and comments only, for the raw scanning of generalized identifiers
    for (;;) {
      while (this.pos < this.src.length && /\s/.test(this.src[this.pos])) this.pos++;
      if (this.src.startsWith('//', this.pos)) {
        while (this.pos < this.src.length && this.src[this.pos] !== '\n') this.pos++;
        continue;
      }
      if (this.src.startsWith('/*', this.pos)) {
        const end = this.src.indexOf('*/', this.pos + 2);
        this.pos = end < 0 ? this.src.length : end + 2;
        continue;
      }
      return;
    }
  }

  // Name inside [ ] or before = in a record: "Order Date", #"Unit Price", Delimiter
  generalizedName() {
    this.skipWs();
    const start = this.pos;
    if (this.src.startsWith('#"', this.pos)) {
      const t = lex(this.src, this.pos);
      this.pos = t.end;
      return t.v;
    }
    const m = /^[\p{L}_][\p{L}\p{N}_]*(?:[ .]+[\p{L}\p{N}_]+)*/u.exec(this.src.slice(this.pos));
    if (!m) throw new MSyntaxError('Cần tên cột hoặc tên trường', start, this.src);
    this.pos += m[0].length;
    return m[0];
  }

  parseDocument() {
    const e = this.parseExpression();
    const t = this.peek();
    if (t.t !== 'eof') throw new MSyntaxError(`Thừa ${describe(t)} sau biểu thức`, t.start, this.src);
    return e;
  }

  parseExpression() {
    const t = this.peek();
    if (t.t === 'kw') {
      if (t.v === 'let') return this.parseLet();
      if (t.v === 'if') return this.parseIf();
      if (t.v === 'each') {
        this.next();
        return { t: 'fn', params: [{ name: '_' }], body: this.parseExpression(), each: true };
      }
      if (t.v === 'try') {
        this.next();
        const e = this.parseExpression();
        if (this.isKw('otherwise')) {
          this.next();
          return { t: 'try', e, otherwise: this.parseExpression() };
        }
        return { t: 'try', e, otherwise: null };
      }
      if (t.v === 'error') {
        this.next();
        return { t: 'error', e: this.parseExpression() };
      }
    }
    if (t.t === 'p' && t.v === '(') {
      const fn = this.tryFunction();
      if (fn) return fn;
    }
    return this.parseLogical();
  }

  tryFunction() {
    const save = this.pos;
    try {
      this.expectP('(');
      const params = [];
      if (!this.isP(')')) {
        for (;;) {
          let optional = false;
          if (this.is('id', 'optional')) {
            this.next();
            optional = true;
          }
          const n = this.next();
          if (n.t !== 'id') throw new Error('no');
          if (this.isKw('as')) {
            this.next();
            this.parseTypeName();
          }
          params.push({ name: n.v, optional });
          if (this.isP(',')) {
            this.next();
            continue;
          }
          break;
        }
      }
      this.expectP(')');
      if (this.isKw('as')) {
        this.next();
        this.parseTypeName();
      }
      if (!this.isP('=>')) throw new Error('no');
      this.next();
      return { t: 'fn', params, body: this.parseExpression() };
    } catch (e) {
      if (e instanceof MSyntaxError && this.pos > save && this.src.slice(save, this.pos).includes('=>')) throw e;
      this.pos = save;
      return null;
    }
  }

  parseLet() {
    const letTok = this.expectKw('let');
    const bindings = [];
    for (;;) {
      const n = this.peek();
      if (n.t !== 'id') throw new MSyntaxError(`Cần tên bước nhưng gặp ${describe(n)}`, n.start, this.src);
      this.next();
      this.expectP('=');
      const exprStart = this.peek().start;
      const expr = this.parseExpression();
      const exprEnd = this.lastEnd();
      bindings.push({ name: n.v, expr, nameStart: n.start, nameEnd: n.end, exprStart, exprEnd });
      if (this.isP(',')) {
        this.next();
        continue;
      }
      break;
    }
    this.expectKw('in');
    const bodyStart = this.peek().start;
    const body = this.parseExpression();
    return { t: 'let', bindings, body, start: letTok.start, bodyStart, bodyEnd: this.lastEnd() };
  }

  // end of the last consumed token (whitespace after it excluded)
  lastEnd() {
    let p = this.pos;
    while (p > 0 && /\s/.test(this.src[p - 1])) p--;
    return p;
  }

  parseIf() {
    this.expectKw('if');
    const c = this.parseExpression();
    this.expectKw('then');
    const a = this.parseExpression();
    this.expectKw('else');
    const b = this.parseExpression();
    return { t: 'if', c, a, b };
  }

  parseLogical() {
    let l = this.parseAnd();
    while (this.isKw('or') || this.isP('??')) {
      const op = this.next().v;
      l = { t: 'bin', op, l, r: this.parseAnd() };
    }
    return l;
  }

  parseAnd() {
    let l = this.parseIs();
    while (this.isKw('and')) {
      this.next();
      l = { t: 'bin', op: 'and', l, r: this.parseIs() };
    }
    return l;
  }

  parseIs() {
    let l = this.parseEquality();
    while (this.isKw('is') || this.isKw('as')) {
      const op = this.next().v;
      l = { t: op, e: l, type: this.parseTypeName() };
    }
    return l;
  }

  parseEquality() {
    let l = this.parseRelational();
    while (this.isP('=') || this.isP('<>')) {
      const op = this.next().v;
      l = { t: 'bin', op, l, r: this.parseRelational() };
    }
    return l;
  }

  parseRelational() {
    let l = this.parseAdditive();
    while (this.isP('<') || this.isP('>') || this.isP('<=') || this.isP('>=')) {
      const op = this.next().v;
      l = { t: 'bin', op, l, r: this.parseAdditive() };
    }
    return l;
  }

  parseAdditive() {
    let l = this.parseMultiplicative();
    while (this.isP('+') || this.isP('-') || this.isP('&')) {
      const op = this.next().v;
      l = { t: 'bin', op, l, r: this.parseMultiplicative() };
    }
    return l;
  }

  parseMultiplicative() {
    let l = this.parseUnary();
    while (this.isP('*') || this.isP('/')) {
      const op = this.next().v;
      l = { t: 'bin', op, l, r: this.parseUnary() };
    }
    return l;
  }

  parseUnary() {
    if (this.isP('-') || this.isP('+')) {
      const op = this.next().v;
      return { t: 'un', op, e: this.parseUnary() };
    }
    if (this.isKw('not')) {
      this.next();
      return { t: 'un', op: 'not', e: this.parseUnary() };
    }
    return this.parsePostfix();
  }

  parsePostfix() {
    let e = this.parsePrimary();
    for (;;) {
      if (this.isP('(')) {
        this.next();
        const args = [];
        if (!this.isP(')')) {
          for (;;) {
            args.push(this.parseExpression());
            if (this.isP(',')) {
              this.next();
              continue;
            }
            break;
          }
        }
        this.expectP(')');
        e = { t: 'call', f: e, args };
        continue;
      }
      if (this.isP('[')) {
        this.next();
        if (this.isP('[')) {
          e = { t: 'proj', target: e, names: this.parseProjectionNames() };
        } else {
          const name = this.generalizedName();
          this.expectP(']');
          e = { t: 'field', target: e, name, optional: this.optionalMark() };
        }
        continue;
      }
      if (this.isP('{')) {
        this.next();
        const key = this.parseExpression();
        this.expectP('}');
        e = { t: 'item', target: e, key, optional: this.optionalMark() };
        continue;
      }
      return e;
    }
  }

  optionalMark() {
    if (this.isP('?')) {
      this.next();
      return true;
    }
    return false;
  }

  // after the outer "[" with the next token being "[": [[A], [B]]
  parseProjectionNames() {
    const names = [];
    for (;;) {
      this.expectP('[');
      names.push(this.generalizedName());
      this.expectP(']');
      if (this.isP(',')) {
        this.next();
        continue;
      }
      break;
    }
    this.expectP(']');
    return names;
  }

  parsePrimary() {
    const t = this.peek();
    if (t.t === 'num') {
      this.next();
      return { t: 'num', v: t.v };
    }
    if (t.t === 'str') {
      this.next();
      return { t: 'str', v: t.v };
    }
    if (t.t === 'kw') {
      if (t.v === 'true' || t.v === 'false') {
        this.next();
        return { t: 'lit', v: t.v === 'true' };
      }
      if (t.v === 'null') {
        this.next();
        return { t: 'lit', v: null };
      }
      if (t.v === 'type') {
        this.next();
        return { t: 'type', type: this.parseTypeName() };
      }
      if (['let', 'if', 'each', 'try', 'error'].includes(t.v)) return this.parseExpression();
      throw new MSyntaxError(`Không dùng được "${t.v}" ở đây`, t.start, this.src);
    }
    if (t.t === 'id') {
      this.next();
      return { t: 'id', name: t.v, start: t.start, end: t.end };
    }
    if (t.t === 'p') {
      if (t.v === '@') {
        this.next();
        const n = this.next();
        return { t: 'id', name: n.v, start: n.start, end: n.end };
      }
      if (t.v === '(') {
        this.next();
        const e = this.parseExpression();
        this.expectP(')');
        return e;
      }
      if (t.v === '{') return this.parseList();
      if (t.v === '[') return this.parseBracket();
    }
    throw new MSyntaxError(`Không mong đợi ${describe(t)}`, t.start, this.src);
  }

  parseList() {
    this.expectP('{');
    const items = [];
    if (!this.isP('}')) {
      for (;;) {
        const a = this.parseExpression();
        if (this.isP('..')) {
          this.next();
          items.push({ range: [a, this.parseExpression()] });
        } else items.push(a);
        if (this.isP(',')) {
          this.next();
          continue;
        }
        break;
      }
    }
    this.expectP('}');
    return { t: 'list', items };
  }

  // [ ] : empty record, record literal [a = 1, b = 2], implicit field access [Col], projection [[A],[B]]
  parseBracket() {
    const open = this.expectP('[');
    this.skipWs();
    if (this.src[this.pos] === ']') {
      this.pos++;
      return { t: 'record', fields: [] };
    }
    if (this.src[this.pos] === '[') {
      return { t: 'proj', target: null, names: this.parseProjectionNames() };
    }
    const name = this.generalizedName();
    this.skipWs();
    if (this.src[this.pos] === ']') {
      this.pos++;
      return { t: 'field', target: null, name, optional: this.optionalMark(), start: open.start };
    }
    if (this.src[this.pos] !== '=' || this.src[this.pos + 1] === '>') {
      throw new MSyntaxError('Cần "]" hoặc "="', this.pos, this.src);
    }
    this.pos++;
    const fields = [{ name, expr: this.parseExpression() }];
    while (this.isP(',')) {
      this.next();
      const n = this.generalizedName();
      this.skipWs();
      if (this.src[this.pos] !== '=') throw new MSyntaxError('Cần "="', this.pos, this.src);
      this.pos++;
      fields.push({ name: n, expr: this.parseExpression() });
    }
    this.expectP(']');
    return { t: 'record', fields };
  }

  // type text, nullable number, table [A = text], {number}, Int64.Type is an identifier instead
  parseTypeName() {
    const t = this.peek();
    if (t.t === 'id' && t.v === 'nullable') {
      this.next();
      const inner = this.parseTypeName();
      return { ...inner, nullable: true };
    }
    if (t.t === 'kw' && t.v === 'null') {
      this.next();
      return { name: 'null' };
    }
    if (t.t === 'id' && t.v === 'table' && this.src.slice(t.end).trimStart().startsWith('[')) {
      this.next();
      this.skipBalanced('[', ']');
      return { name: 'table' };
    }
    if (t.t === 'id' && t.v === 'record' && this.src.slice(t.end).trimStart().startsWith('[')) {
      this.next();
      this.skipBalanced('[', ']');
      return { name: 'record' };
    }
    if (t.t === 'p' && t.v === '[') {
      this.skipBalanced('[', ']');
      return { name: 'record' };
    }
    if (t.t === 'p' && t.v === '{') {
      this.skipBalanced('{', '}');
      return { name: 'list' };
    }
    if (t.t === 'id') {
      this.next();
      return { name: t.v };
    }
    throw new MSyntaxError(`Cần tên kiểu dữ liệu nhưng gặp ${describe(t)}`, t.start, this.src);
  }

  skipBalanced(open, close) {
    this.expectP(open);
    let depth = 1;
    while (depth > 0) {
      const t = this.next();
      if (t.t === 'eof') throw new MSyntaxError(`Thiếu "${close}"`, t.start, this.src);
      if (t.t === 'p' && t.v === open) depth++;
      if (t.t === 'p' && t.v === close) depth--;
    }
  }
}

function describe(t) {
  if (t.t === 'eof') return 'cuối đoạn code';
  if (t.t === 'str') return `chuỗi "${t.v}"`;
  if (t.t === 'num') return `số ${t.v}`;
  return `"${t.v}"`;
}

export function parse(src) {
  return new Parser(src).parseDocument();
}
