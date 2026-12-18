// DAX lexer and parser for the in-browser DAX simulator.
// parseExpression(text) -> AST, parseQuery(text) -> { defines, evaluates }.
//
// AST nodes:
//   { t: 'num', v } | { t: 'str', v } | { t: 'empty' }
//   { t: 'col', table: string|null, col }        'Sales'[Amount] or [Name]
//   { t: 'name', v }                              bare identifier: table, variable or keyword (ASC, MONTH...)
//   { t: 'call', name, args }                      name is upper-cased
//   { t: 'bin', op, l, r } | { t: 'un', op, e }
//   { t: 'in', l, r }                              l IN r
//   { t: 'let', vars: [{ name, expr }], body }    VAR ... RETURN
//   { t: 'ctor', rows: [[expr]] }                  { 1, 2 } or { (1, "a"), (2, "b") }

export class DaxError extends Error {
  constructor(message, pos) {
    super(message);
    this.name = 'DaxError';
    this.pos = pos;
  }
}

const KEYWORDS = new Set(['VAR', 'RETURN', 'EVALUATE', 'DEFINE', 'MEASURE', 'ORDER', 'BY', 'NOT', 'IN', 'COLUMN', 'TABLE', 'START', 'AT']);

export function tokenize(src) {
  const out = [];
  let i = 0;
  const n = src.length;
  const push = (type, value, pos) => out.push({ type, value, pos });
  while (i < n) {
    const c = src[i];
    if (c === ' ' || c === '\t' || c === '\n' || c === '\r' || c === ' ') {
      i++;
      continue;
    }
    if ((c === '/' && src[i + 1] === '/') || (c === '-' && src[i + 1] === '-')) {
      while (i < n && src[i] !== '\n') i++;
      continue;
    }
    if (c === '/' && src[i + 1] === '*') {
      const end = src.indexOf('*/', i + 2);
      if (end === -1) throw new DaxError('Chú thích /* chưa được đóng bằng */.', i);
      i = end + 2;
      continue;
    }
    const start = i;
    if (c === '"') {
      let s = '';
      i++;
      for (;;) {
        if (i >= n) throw new DaxError('Chuỗi chưa được đóng dấu ngoặc kép.', start);
        if (src[i] === '"') {
          if (src[i + 1] === '"') {
            s += '"';
            i += 2;
            continue;
          }
          i++;
          break;
        }
        s += src[i++];
      }
      push('str', s, start);
      continue;
    }
    if (c === "'") {
      let s = '';
      i++;
      for (;;) {
        if (i >= n) throw new DaxError("Tên bảng trong dấu nháy đơn chưa được đóng.", start);
        if (src[i] === "'") {
          if (src[i + 1] === "'") {
            s += "'";
            i += 2;
            continue;
          }
          i++;
          break;
        }
        s += src[i++];
      }
      push('qtable', s, start);
      continue;
    }
    if (c === '[') {
      let s = '';
      i++;
      for (;;) {
        if (i >= n) throw new DaxError('Thiếu dấu ] để đóng tên cột hoặc measure.', start);
        if (src[i] === ']') {
          if (src[i + 1] === ']') {
            s += ']';
            i += 2;
            continue;
          }
          i++;
          break;
        }
        s += src[i++];
      }
      push('bracket', s, start);
      continue;
    }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) {
      const m = /^(\d*\.?\d+(?:[eE][+-]?\d+)?|\d+\.)/.exec(src.slice(i));
      i += m[0].length;
      push('num', Number(m[0]), start);
      continue;
    }
    if (/[\p{L}_]/u.test(c)) {
      const m = /^[\p{L}_][\p{L}\p{N}_.]*/u.exec(src.slice(i));
      i += m[0].length;
      push('ident', m[0], start);
      continue;
    }
    const two = src.slice(i, i + 2);
    if (['<=', '>=', '<>', '==', '&&', '||'].includes(two)) {
      push('op', two, start);
      i += 2;
      continue;
    }
    if ('=<>+-*/^&(){},'.includes(c)) {
      push('op', c, start);
      i++;
      continue;
    }
    throw new DaxError(`Ký tự không hợp lệ "${c}".`, i);
  }
  out.push({ type: 'eof', value: null, pos: n });
  return out;
}

class Parser {
  constructor(src) {
    this.src = src;
    this.toks = tokenize(src);
    this.p = 0;
  }
  peek(k = 0) {
    return this.toks[this.p + k];
  }
  next() {
    return this.toks[this.p++];
  }
  isOp(v, k = 0) {
    const t = this.peek(k);
    return t.type === 'op' && t.value === v;
  }
  isKw(v, k = 0) {
    const t = this.peek(k);
    return t.type === 'ident' && t.value.toUpperCase() === v;
  }
  expectOp(v) {
    const t = this.next();
    if (t.type !== 'op' || t.value !== v) throw this.err(`Thiếu "${v}"`, t);
    return t;
  }
  err(msg, t = this.peek()) {
    const near = t.type === 'eof' ? 'cuối biểu thức' : `"${this.src.slice(t.pos, t.pos + 18).split('\n')[0]}"`;
    const line = this.src.slice(0, t.pos).split('\n').length;
    return new DaxError(`${msg} (dòng ${line}, gần ${near}).`, t.pos);
  }

  // expr := VAR ... RETURN expr | or
  expr() {
    if (this.isKw('VAR')) {
      const vars = [];
      while (this.isKw('VAR')) {
        this.next();
        const nameTok = this.next();
        if (nameTok.type !== 'ident') throw this.err('Sau VAR cần một tên biến', nameTok);
        this.expectOp('=');
        vars.push({ name: nameTok.value, expr: this.expr() });
      }
      if (!this.isKw('RETURN')) throw this.err('Thiếu RETURN sau các dòng VAR');
      this.next();
      return { t: 'let', vars, body: this.expr() };
    }
    return this.or();
  }
  or() {
    let l = this.and();
    while (this.isOp('||')) {
      this.next();
      l = { t: 'bin', op: '||', l, r: this.and() };
    }
    return l;
  }
  and() {
    let l = this.not();
    while (this.isOp('&&')) {
      this.next();
      l = { t: 'bin', op: '&&', l, r: this.not() };
    }
    return l;
  }
  not() {
    if (this.isKw('NOT') && !this.isOp('(', 1)) {
      this.next();
      return { t: 'un', op: 'NOT', e: this.not() };
    }
    return this.cmp();
  }
  cmp() {
    let l = this.concat();
    for (;;) {
      const t = this.peek();
      if (t.type === 'op' && ['=', '==', '<>', '<', '>', '<=', '>='].includes(t.value)) {
        this.next();
        l = { t: 'bin', op: t.value, l, r: this.concat() };
      } else if (this.isKw('IN')) {
        this.next();
        l = { t: 'in', l, r: this.concat() };
      } else if (this.isKw('NOT') && this.isKw('IN', 1)) {
        this.next();
        this.next();
        l = { t: 'un', op: 'NOT', e: { t: 'in', l, r: this.concat() } };
      } else return l;
    }
  }
  concat() {
    let l = this.add();
    while (this.isOp('&')) {
      this.next();
      l = { t: 'bin', op: '&', l, r: this.add() };
    }
    return l;
  }
  add() {
    let l = this.mul();
    while (this.isOp('+') || this.isOp('-')) {
      const op = this.next().value;
      l = { t: 'bin', op, l, r: this.mul() };
    }
    return l;
  }
  mul() {
    let l = this.unary();
    while (this.isOp('*') || this.isOp('/')) {
      const op = this.next().value;
      l = { t: 'bin', op, l, r: this.unary() };
    }
    return l;
  }
  unary() {
    if (this.isOp('-') || this.isOp('+')) {
      const op = this.next().value;
      const e = this.unary();
      return op === '-' ? { t: 'un', op: '-', e } : e;
    }
    return this.pow();
  }
  pow() {
    let l = this.primary();
    while (this.isOp('^')) {
      this.next();
      l = { t: 'bin', op: '^', l, r: this.unary() };
    }
    return l;
  }
  primary() {
    const t = this.peek();
    if (t.type === 'num') {
      this.next();
      return { t: 'num', v: t.value };
    }
    if (t.type === 'str') {
      this.next();
      return { t: 'str', v: t.value };
    }
    if (t.type === 'bracket') {
      this.next();
      return { t: 'col', table: null, col: t.value };
    }
    if (t.type === 'qtable') {
      this.next();
      if (this.peek().type === 'bracket') return { t: 'col', table: t.value, col: this.next().value };
      return { t: 'name', v: t.value, quoted: true };
    }
    if (t.type === 'op' && t.value === '(') {
      this.next();
      const e = this.expr();
      this.expectOp(')');
      return e;
    }
    if (t.type === 'op' && t.value === '{') return this.ctor();
    if (t.type === 'ident') {
      const up = t.value.toUpperCase();
      if (this.isOp('(', 1)) {
        this.next();
        this.next();
        const args = [];
        if (!this.isOp(')')) {
          for (;;) {
            if (this.isOp(',') || this.isOp(')')) args.push({ t: 'empty' });
            else args.push(this.expr());
            if (this.isOp(',')) {
              this.next();
              continue;
            }
            break;
          }
        }
        this.expectOp(')');
        return { t: 'call', name: up, args, pos: t.pos };
      }
      if (this.peek(1).type === 'bracket') {
        this.next();
        return { t: 'col', table: t.value, col: this.next().value };
      }
      if (KEYWORDS.has(up) && up !== 'TABLE' && up !== 'COLUMN') throw this.err(`Từ khóa ${up} không đứng ở vị trí này`, t);
      this.next();
      return { t: 'name', v: t.value };
    }
    throw this.err('Biểu thức chưa hoàn chỉnh', t);
  }
  ctor() {
    this.expectOp('{');
    const rows = [];
    if (!this.isOp('}')) {
      for (;;) {
        if (this.isOp('(')) {
          // a tuple row: ( a, b, ... ) ; a single parenthesized value is also fine
          this.next();
          const row = [this.expr()];
          while (this.isOp(',')) {
            this.next();
            row.push(this.expr());
          }
          this.expectOp(')');
          rows.push(row);
        } else rows.push([this.expr()]);
        if (this.isOp(',')) {
          this.next();
          continue;
        }
        break;
      }
    }
    this.expectOp('}');
    return { t: 'ctor', rows };
  }
  end() {
    if (this.peek().type !== 'eof') throw this.err('Thừa nội dung phía sau biểu thức');
  }

  // query := [DEFINE (MEASURE T[n] = e | VAR n = e | TABLE n = e | COLUMN T[c] = e)+] (EVALUATE e [ORDER BY e [ASC|DESC], ...])+
  query() {
    const defines = [];
    const evaluates = [];
    if (this.isKw('DEFINE')) {
      this.next();
      for (;;) {
        if (this.isKw('MEASURE')) {
          this.next();
          const c = this.next();
          let table = null;
          let name;
          if ((c.type === 'ident' || c.type === 'qtable') && this.peek().type === 'bracket') {
            table = c.value;
            name = this.next().value;
          } else if (c.type === 'bracket') name = c.value;
          else throw this.err('Sau MEASURE cần tên dạng Bảng[Tên measure]', c);
          this.expectOp('=');
          defines.push({ kind: 'measure', table, name, expr: this.expr() });
        } else if (this.isKw('VAR')) {
          this.next();
          const nameTok = this.next();
          if (nameTok.type !== 'ident') throw this.err('Sau VAR cần một tên biến', nameTok);
          this.expectOp('=');
          defines.push({ kind: 'var', name: nameTok.value, expr: this.expr() });
        } else if (this.isKw('TABLE')) {
          this.next();
          const nameTok = this.next();
          if (nameTok.type !== 'ident' && nameTok.type !== 'qtable') throw this.err('Sau TABLE cần tên bảng', nameTok);
          this.expectOp('=');
          defines.push({ kind: 'var', name: nameTok.value, expr: this.expr() });
        } else if (this.isKw('COLUMN')) {
          this.next();
          const c = this.next();
          if (!((c.type === 'ident' || c.type === 'qtable') && this.peek().type === 'bracket')) throw this.err('Sau COLUMN cần tên dạng Bảng[Cột]', c);
          const name = this.next().value;
          this.expectOp('=');
          defines.push({ kind: 'column', table: c.value, name, expr: this.expr() });
        } else break;
      }
      if (!defines.length) throw this.err('DEFINE cần ít nhất một MEASURE, VAR, TABLE hoặc COLUMN');
    }
    if (!this.isKw('EVALUATE')) throw this.err('Truy vấn DAX phải bắt đầu bằng EVALUATE (hoặc DEFINE ... EVALUATE)');
    while (this.isKw('EVALUATE')) {
      this.next();
      const expr = this.expr();
      const orderBy = [];
      if (this.isKw('ORDER') && this.isKw('BY', 1)) {
        this.next();
        this.next();
        for (;;) {
          const e = this.expr();
          let desc = false;
          if (this.isKw('DESC')) {
            this.next();
            desc = true;
          } else if (this.isKw('ASC')) this.next();
          orderBy.push({ expr: e, desc });
          if (this.isOp(',')) {
            this.next();
            continue;
          }
          break;
        }
      }
      evaluates.push({ expr, orderBy });
    }
    this.end();
    return { defines, evaluates };
  }
}

export function parseExpression(src) {
  const p = new Parser(src);
  if (p.peek().type === 'eof') throw new DaxError('Biểu thức đang trống.', 0);
  const e = p.expr();
  p.end();
  return e;
}

export function parseQuery(src) {
  return new Parser(src).query();
}

// "Name = expression" (Power BI formula bar style) -> { name, table, body }.
// Accepts "Measure name = ...", "[Measure name] = ...", "Table[Column] = ..." or a bare expression.
export function splitFormula(src) {
  const text = src.replace(/^\uFEFF/, '');
  const stripped = text.replace(/^(\s*(\/\/|--)[^\n]*\n)+/, '');
  const qualified = /^\s*(?:'([^'\n]+)'|([\p{L}_][\p{L}\p{N}_ ]*?))\s*\[([^\]\n]+)\]\s*=(?!=)/u.exec(stripped);
  if (qualified) return { table: qualified[1] || qualified[2], name: qualified[3], body: stripped.slice(qualified[0].length) };
  const bracket = /^\s*\[([^\]\n]+)\]\s*=(?!=)/.exec(stripped);
  if (bracket) return { table: null, name: bracket[1], body: stripped.slice(bracket[0].length) };
  // plain names may hold a parenthesised note preceded by a space, e.g. "Chu kỳ (ngày) ="
  const plain = /^\s*([^\s=()[\]"'{}/,-](?:[^=()[\]"'{}\n]| \([^()=[\]"'\n]*\))*?)\s*=(?!=)/.exec(stripped);
  if (plain && !/^(VAR|EVALUATE|DEFINE|RETURN)\b/i.test(plain[1].trim())) return { table: null, name: plain[1].trim(), body: stripped.slice(plain[0].length) };
  return { table: null, name: null, body: text };
}
