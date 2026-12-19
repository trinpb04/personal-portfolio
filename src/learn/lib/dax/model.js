// Runtime model for the DAX simulator: tables, column references, relationships and measures.
import { DDate, valueKey } from './values.js';
import { DaxError, parseExpression } from './parser.js';

export class Column {
  constructor(table, idx, def) {
    this.table = table;
    this.idx = idx;
    this.name = def.name;
    this.type = def.type || 'text';
    this.sortBy = def.sortBy || null;
    this.description = def.description || '';
    this.hidden = !!def.hidden;
    this.key = `${table.name}[${def.name}]`.toLowerCase();
  }
  get label() {
    return `${this.table.name}[${this.name}]`;
  }
}

export class Table {
  constructor(def) {
    this.name = def.name;
    this.description = def.description || '';
    this.cols = [];
    this.colMap = new Map();
    this.rows = [];
    this.keyCol = null;
    this.indexes = new Map();
    for (const c of def.columns) this.addColumn(c);
    if (def.key) this.keyCol = this.col(def.key);
  }
  addColumn(def) {
    const c = new Column(this, this.cols.length, def);
    this.cols.push(c);
    this.colMap.set(def.name.toLowerCase(), c);
    return c;
  }
  col(name) {
    return this.colMap.get(String(name).toLowerCase()) || null;
  }
  // value key -> row ids, built lazily per column
  index(col) {
    let ix = this.indexes.get(col.idx);
    if (!ix) {
      ix = new Map();
      this.rows.forEach((r, id) => {
        const k = valueKey(r[col.idx]);
        const list = ix.get(k);
        if (list) list.push(id);
        else ix.set(k, [id]);
      });
      this.indexes.set(col.idx, ix);
    }
    return ix;
  }
}

function convert(v, type) {
  if (v === null || v === undefined || v === '') return type === 'text' && v === '' ? '' : null;
  if (type === 'date') return DDate.parse(v);
  if (type === 'bool') return v === true || v === 1 || v === 'true';
  if (type === 'int' || type === 'decimal') return Number(v);
  return String(v);
}

export class Model {
  constructor(json) {
    this.tables = new Map();
    this.tableList = [];
    for (const t of json.tables) {
      const table = new Table(t);
      const types = table.cols.map((c) => c.type);
      table.rows = t.rows.map((r) => r.map((v, i) => convert(v, types[i])));
      this.tables.set(t.name.toLowerCase(), table);
      this.tableList.push(table);
    }
    for (const table of this.tableList) {
      for (const c of table.cols) if (c.sortBy) c.sortBy = table.col(c.sortBy);
    }
    this.rels = (json.relationships || []).map((r, i) => {
      const from = this.colRef(r.from);
      const to = this.colRef(r.to);
      const ix = to.table.index(to);
      const map = new Int32Array(from.table.rows.length);
      from.table.rows.forEach((row, id) => {
        const hit = ix.get(valueKey(row[from.idx]));
        map[id] = hit ? hit[0] : -1;
      });
      return { id: i, from, to, active: r.active !== false, cross: r.crossFilter === 'both' ? 'both' : 'single', map };
    });
    this.measures = new Map();
    this.measureList = [];
    for (const m of json.measures || []) this.addMeasure(m);
    this.dateCol = json.dateTable ? this.colRef(`'${json.dateTable.table}'[${json.dateTable.column}]`) : null;
    this.today = json.today ? DDate.parse(json.today) : DDate.fromYMD(2025, 12, 31);
    // signed-in user for USERPRINCIPALNAME() (row-level security tests)
    this.user = json.user || 'hocvien@vidu.vn';
  }
  addMeasure(m) {
    const entry = { name: m.name, table: m.table, expression: m.expression, description: m.description || '', format: m.format || '', ast: parseExpression(m.expression) };
    this.measures.set(m.name.toLowerCase(), entry);
    this.measureList.push(entry);
  }
  table(name) {
    return this.tables.get(String(name).toLowerCase()) || null;
  }
  // "'Date'[Year]" or "Sales[Amount]"
  colRef(text) {
    const m = /^\s*(?:'([^']+)'|([^[]+?))\s*\[([^\]]+)\]\s*$/.exec(text);
    if (!m) throw new DaxError(`Tham chiếu cột không hợp lệ: ${text}`);
    const t = this.table(m[1] || m[2]);
    const c = t && t.col(m[3]);
    if (!c) throw new DaxError(`Không tìm thấy cột ${text} trong mô hình.`);
    return c;
  }
}
