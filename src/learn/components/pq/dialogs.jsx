import { useMemo, useState } from 'react';
import { Plus, Trash2, CheckCircle2, AlertTriangle } from 'lucide-react';
import { Dialog, Field } from './Menu';
import { MiniTable } from './DataGrid';
import SqlEditor from '../sql/SqlEditor';
import { MTable, TYPE_LABEL, displayValue, typeOfValue, mName, mString } from '../../lib/pq/values';
import { parse } from '../../lib/pq/parser';
import { parseQuery } from '../../lib/pq/query';
import { CONDITION_LABELS, TEXT_CONDITIONS, NUMBER_CONDITIONS } from '../../lib/pq/ops';
import { CULTURE_OPTIONS } from '../../lib/pq/convert';

const TYPE_CHOICES = ['number', 'currency', 'int64', 'percentage', 'date', 'text', 'logical'];
const conditionsFor = (type) => (['number', 'int64', 'currency', 'percentage', 'date'].includes(type) ? NUMBER_CONDITIONS : TEXT_CONDITIONS);

function Select({ value, onChange, children, ...rest }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className="pq-input" {...rest}>
      {children}
    </select>
  );
}

function Input({ value, onChange, ...rest }) {
  return <input value={value} onChange={(e) => onChange(e.target.value)} className="pq-input" {...rest} />;
}

// ---------------- rows

export function RowsDialog({ kind, onApply, onClose }) {
  const [n, setN] = useState('1');
  const meta = {
    keepTopRows: ['Keep Top Rows', 'Giữ lại N dòng đầu tiên.'],
    removeTopRows: ['Remove Top Rows', 'Bỏ N dòng đầu tiên, ví dụ dòng tiêu đề của báo cáo.'],
    removeBottomRows: ['Remove Bottom Rows', 'Bỏ N dòng cuối cùng, ví dụ dòng tổng cộng.'],
  }[kind];
  const ok = /^\d+$/.test(n.trim());
  return (
    <Dialog title={meta[0]} subtitle={meta[1]} onClose={onClose} okDisabled={!ok} onOk={() => onApply(kind, { n: Number(n) })}>
      <Field label="Number of rows">
        <Input value={n} onChange={setN} inputMode="numeric" autoFocus />
      </Field>
    </Dialog>
  );
}

export function ChooseColumnsDialog({ table, onApply, onClose }) {
  const [keep, setKeep] = useState(() => new Set(table.names));
  const [q, setQ] = useState('');
  const toggle = (n) => {
    const s = new Set(keep);
    if (s.has(n)) s.delete(n);
    else s.add(n);
    setKeep(s);
  };
  const all = keep.size === table.names.length;
  return (
    <Dialog
      title="Choose Columns"
      subtitle="Tick các cột muốn giữ. Các cột còn lại bị bỏ (Removed Other Columns)."
      onClose={onClose}
      okDisabled={keep.size === 0}
      onOk={() => onApply('chooseColumns', { columns: table.names.filter((n) => keep.has(n)) })}
    >
      <Input value={q} onChange={setQ} placeholder="Tìm cột" />
      <label className="pq-check font-semibold">
        <input type="checkbox" checked={all} onChange={() => setKeep(all ? new Set() : new Set(table.names))} /> (Select All Columns)
      </label>
      <div className="max-h-72 overflow-y-auto space-y-0.5">
        {table.columns
          .filter((c) => c.name.toLowerCase().includes(q.toLowerCase()))
          .map((c) => (
            <label key={c.name} className="pq-check">
              <input type="checkbox" checked={keep.has(c.name)} onChange={() => toggle(c.name)} /> {c.name}
              <span className="ml-auto text-xs text-text-secondary">{TYPE_LABEL[c.type] || c.type}</span>
            </label>
          ))}
      </div>
    </Dialog>
  );
}

// ---------------- values

export function ReplaceValuesDialog({ table, selected, onApply, onClose }) {
  const [find, setFind] = useState('');
  const [replace, setReplace] = useState('');
  const [matchEntire, setMatchEntire] = useState(false);
  const type = table.columns[table.col(selected[0])]?.type;
  const textual = type === 'text' || type === 'any';
  return (
    <Dialog
      title="Replace Values"
      subtitle={`Thay một giá trị bằng giá trị khác trong ${selected.length > 1 ? `${selected.length} cột đã chọn` : `cột ${selected[0]}`}.`}
      onClose={onClose}
      onOk={() => onApply('replaceValues', { find, replace, matchEntire })}
    >
      <Field label="Value To Find" hint={textual ? 'Gõ null để tìm ô rỗng (null).' : 'Cột kiểu số hoặc ngày: thay cả giá trị.'}>
        <Input value={find} onChange={setFind} autoFocus />
      </Field>
      <Field label="Replace With">
        <Input value={replace} onChange={setReplace} />
      </Field>
      {textual && (
        <label className="pq-check">
          <input type="checkbox" checked={matchEntire} onChange={(e) => setMatchEntire(e.target.checked)} /> Match entire cell contents
          <span className="text-xs text-text-secondary ml-1">(chỉ thay khi cả ô bằng đúng giá trị tìm)</span>
        </label>
      )}
    </Dialog>
  );
}

// Generic dialog with a few text fields (prefix, value to add, digits, delimiter...)
export function ValueDialog({ title, subtitle, fields, onOk, onClose }) {
  const [vals, setVals] = useState(() => Object.fromEntries(fields.map((f) => [f.key, f.default ?? ''])));
  const ok = fields.every((f) => !f.required || String(vals[f.key]).trim() !== '');
  return (
    <Dialog title={title} subtitle={subtitle} onClose={onClose} okDisabled={!ok} onOk={() => onOk(vals)}>
      {fields.map((f, i) => (
        <Field key={f.key} label={f.label} hint={f.hint}>
          <Input value={vals[f.key]} onChange={(v) => setVals({ ...vals, [f.key]: v })} autoFocus={i === 0} inputMode={f.numeric ? 'decimal' : undefined} />
        </Field>
      ))}
    </Dialog>
  );
}

export function LocaleDialog({ selected, onApply, onClose }) {
  const [type, setType] = useState('date');
  const [culture, setCulture] = useState('vi-VN');
  return (
    <Dialog
      title="Change Type with Locale"
      subtitle="Đổi kiểu dữ liệu theo quy ước của một vùng: ví dụ vi-VN đọc 15/03/2025 là ngày 15 tháng 3, và 1.250.000 là một triệu hai trăm năm mươi nghìn."
      onClose={onClose}
      onOk={() => onApply('changeType', { type, culture })}
    >
      <p className="text-sm text-text-secondary">Cột: <b className="text-text-primary">{selected.join(', ')}</b></p>
      <Field label="Data Type">
        <Select value={type} onChange={setType}>
          {TYPE_CHOICES.map((t) => <option key={t} value={t}>{TYPE_LABEL[t]}</option>)}
        </Select>
      </Field>
      <Field label="Locale">
        <Select value={culture} onChange={setCulture}>
          {CULTURE_OPTIONS.map((c) => <option key={c.id} value={c.id}>{c.label} ({c.id})</option>)}
        </Select>
      </Field>
    </Dialog>
  );
}

// ---------------- split / merge columns

const DELIMS = [
  ['Comma', ','],
  ['Colon', ':'],
  ['Equals Sign', '='],
  ['Semicolon', ';'],
  ['Space', ' '],
  ['Tab', '\t'],
  ['--Custom--', null],
];

export function SplitDialog({ table, selected, onApply, onClose }) {
  const sample = table.rows.map((r) => r[table.col(selected[0])]).find((v) => typeof v === 'string') || '';
  const guess = [' - ', ',', ';', ' ', '-', '/'].find((d) => sample.includes(d)) || ',';
  const preset = DELIMS.find(([, d]) => d === guess);
  const [choice, setChoice] = useState(preset ? preset[0] : '--Custom--');
  const [custom, setCustom] = useState(preset ? '' : guess);
  const [at, setAt] = useState('each');
  const delimiter = choice === '--Custom--' ? custom : DELIMS.find(([n]) => n === choice)[1];
  return (
    <Dialog
      title="Split Column by Delimiter"
      subtitle={`Tách cột ${selected[0]} thành nhiều cột theo một dấu phân cách.`}
      onClose={onClose}
      okDisabled={!delimiter}
      onOk={() => onApply('splitDelimiter', { delimiter, at })}
    >
      <Field label="Select or enter delimiter">
        <Select value={choice} onChange={setChoice}>
          {DELIMS.map(([n]) => <option key={n} value={n}>{n}</option>)}
        </Select>
      </Field>
      {choice === '--Custom--' && (
        <Field label="Custom" hint='Gõ đúng cả khoảng trắng, ví dụ " - " (dấu cách, gạch, dấu cách).'>
          <Input value={custom} onChange={setCustom} autoFocus />
        </Field>
      )}
      <fieldset>
        <legend className="text-sm font-semibold text-text-primary mb-1">Split at</legend>
        {[
          ['left', 'Left-most delimiter'],
          ['right', 'Right-most delimiter'],
          ['each', 'Each occurrence of the delimiter'],
        ].map(([v, l]) => (
          <label key={v} className="pq-check">
            <input type="radio" name="split-at" checked={at === v} onChange={() => setAt(v)} /> {l}
          </label>
        ))}
      </fieldset>
      {sample && <p className="text-xs text-text-secondary">Ví dụ một giá trị: <span className="font-mono text-text-primary">{JSON.stringify(sample)}</span></p>}
    </Dialog>
  );
}

export function MergeColumnsDialog({ selected, asNew, onApply, onClose }) {
  const [choice, setChoice] = useState('Space');
  const [custom, setCustom] = useState('');
  const [name, setName] = useState('Merged');
  const SEPS = [['--None--', ''], ['Colon', ':'], ['Comma', ','], ['Equals Sign', '='], ['Semicolon', ';'], ['Space', ' '], ['Tab', '\t'], ['--Custom--', null]];
  const separator = choice === '--Custom--' ? custom : SEPS.find(([n]) => n === choice)[1];
  return (
    <Dialog
      title="Merge Columns"
      subtitle={`Gộp ${selected.join(', ')} theo đúng thứ tự đã chọn.${asNew ? ' Các cột gốc được giữ lại.' : ' Các cột gốc được thay bằng cột mới.'}`}
      onClose={onClose}
      onOk={() => onApply(asNew ? 'mergeColumnsNew' : 'mergeColumns', { separator, name })}
    >
      <Field label="Separator">
        <Select value={choice} onChange={setChoice}>
          {SEPS.map(([n]) => <option key={n} value={n}>{n}</option>)}
        </Select>
      </Field>
      {choice === '--Custom--' && (
        <Field label="Custom">
          <Input value={custom} onChange={setCustom} autoFocus />
        </Field>
      )}
      <Field label="New column name (optional)">
        <Input value={name} onChange={setName} />
      </Field>
    </Dialog>
  );
}

// ---------------- filter

export function FilterDialog({ table, column, initialOp, onApply, onClose }) {
  const type = table.columns[table.col(column)]?.type;
  const ops = conditionsFor(type);
  const [rules, setRules] = useState([{ op: initialOp || ops[0], value: '' }, { op: '', value: '' }]);
  const [join, setJoin] = useState('and');
  const values = useMemo(() => [...new Set(table.rows.map((r) => r[table.col(column)]).filter((v) => v !== null && typeOfValue(v) !== 'Error').map(displayValue))].slice(0, 200), [table, column]);
  const set = (i, k, v) => setRules(rules.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  return (
    <Dialog
      title="Filter Rows"
      subtitle={`Giữ các dòng có cột ${column} thỏa điều kiện.`}
      onClose={onClose}
      okDisabled={!rules[0].op}
      onOk={() => onApply('filterCondition', { rules: rules.filter((r) => r.op), join })}
    >
      <datalist id="pq-filter-values">{values.map((v) => <option key={v} value={v} />)}</datalist>
      {rules.map((r, i) => (
        <div key={i} className="space-y-2">
          {i === 1 && (
            <div className="flex gap-4 text-sm">
              <label className="pq-check"><input type="radio" checked={join === 'and'} onChange={() => setJoin('and')} /> And</label>
              <label className="pq-check"><input type="radio" checked={join === 'or'} onChange={() => setJoin('or')} /> Or</label>
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            <Select value={r.op} onChange={(v) => set(i, 'op', v)} aria-label={`Điều kiện ${i + 1}`}>
              {i === 1 && <option value="">(không dùng)</option>}
              {ops.map((o) => <option key={o} value={o}>{CONDITION_LABELS[o]}</option>)}
            </Select>
            <Input value={r.value} onChange={(v) => set(i, 'value', v)} list="pq-filter-values" placeholder={type === 'date' ? 'yyyy-mm-dd' : 'Giá trị'} aria-label={`Giá trị ${i + 1}`} disabled={!r.op} />
          </div>
        </div>
      ))}
    </Dialog>
  );
}

// ---------------- custom & conditional columns

export function CustomColumnDialog({ table, onApply, onClose }) {
  const [name, setName] = useState('Custom');
  const [formula, setFormula] = useState('');
  const [type, setType] = useState('any');
  let status = null;
  if (formula.trim()) {
    try {
      parse(`each ${formula}`);
      const missing = [...formula.matchAll(/\[([^\]]+)\]/g)].map((m) => m[1].replace(/^#"(.*)"$/, '$1')).filter((n) => !table.names.includes(n));
      status = missing.length ? { ok: false, text: `Không có cột: ${missing.join(', ')}` } : { ok: true, text: 'No syntax errors have been detected.' };
    } catch (e) {
      status = { ok: false, text: e.message };
    }
  }
  const insert = (n) => setFormula((f) => `${f}${f && !f.endsWith(' ') ? ' ' : ''}${/^[\p{L}_][\p{L}\p{N}_ .]*$/u.test(n) ? `[${n}]` : `[#${mString(n)}]`}`);
  return (
    <Dialog
      title="Custom Column"
      subtitle="Công thức M cho mỗi dòng. Gọi cột bằng [Tên cột], ví dụ [Quantity] * [UnitPrice]."
      wide
      onClose={onClose}
      okDisabled={!name.trim() || !formula.trim() || (status && !status.ok)}
      onOk={() => onApply('customColumn', { name: name.trim(), formula, type })}
    >
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_200px]">
        <div className="space-y-3">
          <Field label="New column name">
            <Input value={name} onChange={setName} />
          </Field>
          <Field label="Data type">
            <Select value={type} onChange={setType}>
              <option value="any">Any</option>
              {TYPE_CHOICES.map((t) => <option key={t} value={t}>{TYPE_LABEL[t]}</option>)}
            </Select>
          </Field>
          <Field label="Custom column formula">
            <div className="flex items-start gap-1">
              <span className="font-mono text-text-secondary pt-2.5">=</span>
              <textarea value={formula} onChange={(e) => setFormula(e.target.value)} rows={5} spellCheck={false} className="pq-input font-mono text-sm" autoFocus />
            </div>
          </Field>
          {status && (
            <p className="text-sm flex items-center gap-1.5" style={{ color: status.ok ? 'var(--ok)' : 'var(--bad)' }}>
              {status.ok ? <CheckCircle2 size={15} /> : <AlertTriangle size={15} />} {status.text}
            </p>
          )}
        </div>
        <div>
          <p className="text-sm font-semibold text-text-primary mb-1">Available columns</p>
          <ul className="max-h-64 overflow-y-auto rounded-lg border border-card-border">
            {table.names.map((n) => (
              <li key={n}>
                <button type="button" onClick={() => insert(n)} className="w-full text-left px-2.5 py-1.5 text-sm hover:bg-[var(--surface-low)] truncate">
                  {n}
                </button>
              </li>
            ))}
          </ul>
          <p className="text-xs text-text-secondary mt-1">Bấm để chèn vào công thức.</p>
        </div>
      </div>
    </Dialog>
  );
}

function OutputInput({ value, onChange, columns, label }) {
  return (
    <div className="flex gap-1">
      <Select value={value.column ? 'col' : 'val'} onChange={(m) => onChange(m === 'col' ? { column: columns[0] } : { value: '' })} aria-label={`${label}: giá trị hay cột`}>
        <option value="val">ABC</option>
        <option value="col">Cột</option>
      </Select>
      {value.column ? (
        <Select value={value.column} onChange={(c) => onChange({ column: c })} aria-label={label}>
          {columns.map((c) => <option key={c} value={c}>{c}</option>)}
        </Select>
      ) : (
        <Input value={value.value} onChange={(v) => onChange({ value: v })} placeholder="Giá trị" aria-label={label} />
      )}
    </div>
  );
}

export function ConditionalColumnDialog({ table, onApply, onClose }) {
  const names = table.names;
  const [name, setName] = useState('Custom');
  const [rules, setRules] = useState([{ column: names[0], op: 'equals', value: '', output: { value: '' } }]);
  const [otherwise, setOtherwise] = useState({ value: '' });
  const [type, setType] = useState('any');
  const set = (i, patch) => setRules(rules.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  return (
    <Dialog
      title="Add Conditional Column"
      subtitle="Thêm cột tính theo điều kiện if / else if / else, xét từ trên xuống, gặp điều kiện đúng đầu tiên thì dừng."
      wide
      onClose={onClose}
      okDisabled={!name.trim()}
      onOk={() => onApply('conditionalColumn', { name: name.trim(), rules, otherwise, type })}
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label="New column name"><Input value={name} onChange={setName} /></Field>
        <Field label="Data type">
          <Select value={type} onChange={setType}>
            <option value="any">Any</option>
            {TYPE_CHOICES.map((t) => <option key={t} value={t}>{TYPE_LABEL[t]}</option>)}
          </Select>
        </Field>
      </div>
      <div className="space-y-2">
        {rules.map((r, i) => {
          const ops = conditionsFor(table.columns[table.col(r.column)]?.type);
          return (
            <div key={i} className="rounded-lg border border-card-border p-2.5">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-mono font-bold text-text-secondary">{i === 0 ? 'If' : 'Else If'}</span>
                {rules.length > 1 && (
                  <button type="button" onClick={() => setRules(rules.filter((_, j) => j !== i))} className="text-text-secondary hover:text-[var(--bad)]" aria-label="Xóa điều kiện">
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
              <div className="grid gap-2 md:grid-cols-[1fr_1fr_1fr]">
                <Select value={r.column} onChange={(c) => set(i, { column: c, op: conditionsFor(table.columns[table.col(c)]?.type)[0] })} aria-label="Column Name">
                  {names.map((n) => <option key={n} value={n}>{n}</option>)}
                </Select>
                <Select value={r.op} onChange={(o) => set(i, { op: o })} aria-label="Operator">
                  {ops.map((o) => <option key={o} value={o}>{CONDITION_LABELS[o]}</option>)}
                </Select>
                <Input value={r.value} onChange={(v) => set(i, { value: v })} placeholder="Value" aria-label="Value" />
              </div>
              <div className="mt-2 grid grid-cols-[auto_1fr] items-center gap-2">
                <span className="text-xs font-mono font-bold text-text-secondary">Then</span>
                <OutputInput value={r.output} onChange={(o) => set(i, { output: o })} columns={names} label="Output" />
              </div>
            </div>
          );
        })}
      </div>
      <button type="button" onClick={() => setRules([...rules, { column: names[0], op: 'equals', value: '', output: { value: '' } }])} className="pq-btn inline-flex items-center gap-1.5">
        <Plus size={14} /> Add Clause
      </button>
      <div className="grid grid-cols-[auto_1fr] items-center gap-2">
        <span className="text-xs font-mono font-bold text-text-secondary">Else</span>
        <OutputInput value={otherwise} onChange={setOtherwise} columns={names} label="Else" />
      </div>
      <p className="text-xs text-text-secondary">Để trống ô giá trị đầu ra nghĩa là chuỗi rỗng; gõ null để ra null. Số như 1000 được ghi là số.</p>
    </Dialog>
  );
}

// ---------------- group by

const AGG_OPS = [
  ['Sum', 'Sum'],
  ['Average', 'Average'],
  ['Median', 'Median'],
  ['Min', 'Min'],
  ['Max', 'Max'],
  ['CountRows', 'Count Rows'],
  ['CountDistinct', 'Count Distinct Rows'],
  ['AllRows', 'All Rows'],
];

export function GroupByDialog({ table, selected, onApply, onClose }) {
  const names = table.names;
  const [advanced, setAdvanced] = useState(false);
  const [keys, setKeys] = useState([selected[0] && names.includes(selected[0]) ? selected[0] : names[0]]);
  const numeric = names.find((n) => ['number', 'int64', 'currency'].includes(table.columns[table.col(n)].type)) || names[0];
  const [aggs, setAggs] = useState([{ name: 'Count', op: 'CountRows', column: numeric }]);
  const setAgg = (i, patch) => setAggs(aggs.map((a, j) => (j === i ? { ...a, ...patch } : a)));
  const needsCol = (op) => !['CountRows', 'CountDistinct', 'AllRows'].includes(op);
  return (
    <Dialog
      title="Group By"
      subtitle="Gom các dòng có cùng giá trị ở cột nhóm, rồi tính tổng hợp cho mỗi nhóm."
      wide
      onClose={onClose}
      okDisabled={!keys.length || aggs.some((a) => !a.name.trim())}
      onOk={() => onApply('groupBy', { keys, aggs: aggs.map((a) => ({ ...a, column: needsCol(a.op) ? a.column : null })) })}
    >
      <div className="flex gap-4 text-sm">
        <label className="pq-check"><input type="radio" checked={!advanced} onChange={() => { setAdvanced(false); setKeys(keys.slice(0, 1)); setAggs(aggs.slice(0, 1)); }} /> Basic</label>
        <label className="pq-check"><input type="radio" checked={advanced} onChange={() => setAdvanced(true)} /> Advanced</label>
      </div>
      <div className="space-y-2">
        <p className="text-sm font-semibold text-text-primary">Group by</p>
        {keys.map((k, i) => (
          <div key={i} className="flex gap-2">
            <Select value={k} onChange={(v) => setKeys(keys.map((x, j) => (j === i ? v : x)))} aria-label={`Cột nhóm ${i + 1}`}>
              {names.map((n) => <option key={n} value={n}>{n}</option>)}
            </Select>
            {advanced && keys.length > 1 && (
              <button type="button" onClick={() => setKeys(keys.filter((_, j) => j !== i))} className="text-text-secondary hover:text-[var(--bad)] px-1" aria-label="Bỏ cột nhóm">
                <Trash2 size={14} />
              </button>
            )}
          </div>
        ))}
        {advanced && (
          <button type="button" onClick={() => setKeys([...keys, names.find((n) => !keys.includes(n)) || names[0]])} className="pq-btn inline-flex items-center gap-1.5">
            <Plus size={14} /> Add grouping
          </button>
        )}
      </div>
      <div className="space-y-2">
        <div className="grid grid-cols-3 gap-2 text-sm font-semibold text-text-primary">
          <span>New column name</span>
          <span>Operation</span>
          <span>Column</span>
        </div>
        {aggs.map((a, i) => (
          <div key={i} className="grid grid-cols-3 gap-2 items-center">
            <Input value={a.name} onChange={(v) => setAgg(i, { name: v })} aria-label="New column name" />
            <Select value={a.op} onChange={(v) => setAgg(i, { op: v })} aria-label="Operation">
              {AGG_OPS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </Select>
            <div className="flex gap-1">
              <Select value={a.column} onChange={(v) => setAgg(i, { column: v })} disabled={!needsCol(a.op)} aria-label="Column">
                {names.map((n) => <option key={n} value={n}>{n}</option>)}
              </Select>
              {advanced && aggs.length > 1 && (
                <button type="button" onClick={() => setAggs(aggs.filter((_, j) => j !== i))} className="text-text-secondary hover:text-[var(--bad)] px-1" aria-label="Bỏ phép tổng hợp">
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          </div>
        ))}
        {advanced && (
          <button type="button" onClick={() => setAggs([...aggs, { name: `Count${aggs.length}`, op: 'CountRows', column: numeric }])} className="pq-btn inline-flex items-center gap-1.5">
            <Plus size={14} /> Add aggregation
          </button>
        )}
      </div>
    </Dialog>
  );
}

// ---------------- pivot

export function PivotDialog({ table, selected, onApply, onClose }) {
  const others = table.names.filter((n) => n !== selected[0]);
  const [values, setValues] = useState(others[others.length - 1]);
  const [agg, setAgg] = useState('Sum');
  return (
    <Dialog
      title="Pivot Column"
      subtitle={`Mỗi giá trị khác nhau trong cột ${selected[0]} trở thành một cột mới.`}
      onClose={onClose}
      onOk={() => onApply('pivot', { values, agg })}
    >
      <Field label="Values Column" hint="Cột chứa con số sẽ nằm trong các cột mới.">
        <Select value={values} onChange={setValues}>
          {others.map((n) => <option key={n} value={n}>{n}</option>)}
        </Select>
      </Field>
      <Field label="Aggregate Value Function" hint="Khi một ô gặp nhiều giá trị thì gộp bằng hàm này. Don't Aggregate sẽ báo lỗi nếu có nhiều giá trị.">
        <Select value={agg} onChange={setAgg}>
          {['Sum', 'Count', 'Min', 'Max', 'Average', 'Median'].map((a) => <option key={a} value={a}>{a}</option>)}
          <option value="none">Don't Aggregate</option>
        </Select>
      </Field>
    </Dialog>
  );
}

// ---------------- expand

export function ExpandDialog({ table, column, onApply, onClose }) {
  const col = table.columns[table.col(column)];
  const schema = col.schema || table.rows.map((r) => r[table.col(column)]).find((v) => v instanceof MTable)?.columns || [];
  const names = schema.map((c) => c.name);
  const [keep, setKeep] = useState(() => new Set(names));
  const [prefix, setPrefix] = useState(true);
  const toggle = (n) => {
    const s = new Set(keep);
    if (s.has(n)) s.delete(n);
    else s.add(n);
    setKeep(s);
  };
  return (
    <Dialog
      title={`Expand ${column}`}
      subtitle="Chọn các cột của bảng được ghép để đưa ra ngoài thành cột thường."
      onClose={onClose}
      okDisabled={keep.size === 0}
      onOk={() => onApply('expand', { columns: names.filter((n) => keep.has(n)), prefix }, [column])}
    >
      <label className="pq-check font-semibold">
        <input type="checkbox" checked={keep.size === names.length} onChange={() => setKeep(keep.size === names.length ? new Set() : new Set(names))} /> (Select All Columns)
      </label>
      <div className="max-h-64 overflow-y-auto space-y-0.5">
        {names.map((n) => (
          <label key={n} className="pq-check">
            <input type="checkbox" checked={keep.has(n)} onChange={() => toggle(n)} /> {n}
          </label>
        ))}
      </div>
      <label className="pq-check">
        <input type="checkbox" checked={prefix} onChange={(e) => setPrefix(e.target.checked)} /> Use original column name as prefix
      </label>
    </Dialog>
  );
}

// ---------------- merge & append queries

function keyText(v) {
  return `${typeOfValue(v)}:${displayValue(v)}`;
}

function PickableTable({ table, keys, onToggle }) {
  if (!(table instanceof MTable)) return <p className="text-sm text-text-secondary">Không đọc được bảng này.</p>;
  return (
    <div className="pq-grid-wrap pq-grid-mini max-h-48">
      <table className="pq-grid">
        <thead>
          <tr>
            {table.columns.map((c) => {
              const k = keys.indexOf(c.name);
              return (
                <th key={c.name} className={`pq-th cursor-pointer ${k >= 0 ? 'pq-th-sel' : ''}`} onClick={() => onToggle(c.name)}>
                  <div className="pq-th-inner">
                    <span className="pq-th-name">{c.name}</span>
                    {k >= 0 && keys.length > 1 && <span className="text-[10px] font-mono">{k + 1}</span>}
                  </div>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {table.rows.slice(0, 5).map((r, i) => (
            <tr key={i}>
              {r.map((v, j) => <td key={j} className="pq-td">{displayValue(v)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const JOIN_KINDS = [
  ['LeftOuter', 'Left Outer (all from first, matching from second)'],
  ['RightOuter', 'Right Outer (all from second, matching from first)'],
  ['FullOuter', 'Full Outer (all rows from both)'],
  ['Inner', 'Inner (only matching rows)'],
  ['LeftAnti', 'Left Anti (rows only in first)'],
  ['RightAnti', 'Right Anti (rows only in second)'],
];

export function MergeQueriesDialog({ table, current, queryNames, getTable, asNew, onApply, onNewQuery, onClose }) {
  const others = queryNames.filter((n) => n !== current);
  const [right, setRight] = useState(others[0] || '');
  const [leftKeys, setLeftKeys] = useState([]);
  const [rightKeys, setRightKeys] = useState([]);
  const [kind, setKind] = useState('LeftOuter');
  const rightTable = right ? getTable(right) : null;
  const toggle = (list, set) => (n) => set(list.includes(n) ? list.filter((x) => x !== n) : [...list, n]);
  let match = null;
  if (leftKeys.length && leftKeys.length === rightKeys.length && rightTable instanceof MTable) {
    const ri = rightKeys.map((n) => rightTable.col(n));
    const set = new Set(rightTable.rows.map((r) => ri.map((i) => keyText(r[i])).join('|')));
    const li = leftKeys.map((n) => table.col(n));
    const hit = table.rows.filter((r) => set.has(li.map((i) => keyText(r[i])).join('|'))).length;
    match = { hit, total: table.rows.length };
  }
  const ok = right && leftKeys.length > 0 && leftKeys.length === rightKeys.length;
  const apply = () => {
    const args = { leftKeys, right, rightKeys, newColumn: right, kind };
    if (asNew) {
      onNewQuery('Merge1', `Table.NestedJoin(${mName(current)}, {${leftKeys.map(mString).join(', ')}}, ${mName(right)}, {${rightKeys.map(mString).join(', ')}}, ${mString(right)}, JoinKind.${kind})`);
    } else onApply('mergeQueries', args);
  };
  return (
    <Dialog
      title={asNew ? 'Merge (as New)' : 'Merge'}
      subtitle="Chọn bảng thứ hai và bấm vào tiêu đề cột khóa ở cả hai bảng để ghép (giống JOIN trong SQL). Có thể chọn nhiều cột, theo cùng thứ tự."
      wide
      onClose={onClose}
      okDisabled={!ok}
      onOk={apply}
    >
      <p className="text-sm font-semibold text-text-primary">{current}</p>
      <PickableTable table={table} keys={leftKeys} onToggle={toggle(leftKeys, setLeftKeys)} />
      <Field label="Bảng thứ hai">
        <Select value={right} onChange={(v) => { setRight(v); setRightKeys([]); }}>
          {others.map((n) => <option key={n} value={n}>{n}</option>)}
        </Select>
      </Field>
      {rightTable && <PickableTable table={rightTable} keys={rightKeys} onToggle={toggle(rightKeys, setRightKeys)} />}
      <Field label="Join Kind">
        <Select value={kind} onChange={setKind}>
          {JOIN_KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </Select>
      </Field>
      {match && (
        <p className="text-sm flex items-center gap-1.5" style={{ color: match.hit ? 'var(--ok)' : 'var(--warn)' }}>
          <CheckCircle2 size={15} /> The selection matches {match.hit} of {match.total} rows from the first table.
        </p>
      )}
      {leftKeys.length !== rightKeys.length && <p className="text-sm text-[var(--warn)]">Số cột khóa ở hai bảng phải bằng nhau.</p>}
    </Dialog>
  );
}

export function AppendDialog({ current, queryNames, asNew, onApply, onNewQuery, onClose }) {
  const others = queryNames.filter((n) => n !== current);
  const [mode, setMode] = useState('two');
  const [second, setSecond] = useState(others[0] || '');
  const [many, setMany] = useState([]);
  const list = mode === 'two' ? [second].filter(Boolean) : many;
  const apply = () => {
    if (asNew) onNewQuery('Append1', `Table.Combine({${[current, ...list].map(mName).join(', ')}})`);
    else onApply('appendQueries', { others: list });
  };
  return (
    <Dialog
      title={asNew ? 'Append (as New)' : 'Append'}
      subtitle="Nối dòng của các bảng có cùng cấu trúc (giống UNION ALL). Cột được khớp theo tên; cột chỉ có ở một bảng sẽ là null ở bảng kia."
      onClose={onClose}
      okDisabled={!list.length}
      onOk={apply}
    >
      <div className="flex gap-4 text-sm">
        <label className="pq-check"><input type="radio" checked={mode === 'two'} onChange={() => setMode('two')} /> Two tables</label>
        <label className="pq-check"><input type="radio" checked={mode === 'many'} onChange={() => setMode('many')} /> Three or more tables</label>
      </div>
      <p className="text-sm">Primary table: <b className="text-text-primary">{current}</b></p>
      {mode === 'two' ? (
        <Field label="Table to append">
          <Select value={second} onChange={setSecond}>
            {others.map((n) => <option key={n} value={n}>{n}</option>)}
          </Select>
        </Field>
      ) : (
        <div className="space-y-0.5">
          <p className="text-sm font-semibold text-text-primary">Tables to append</p>
          {others.map((n) => (
            <label key={n} className="pq-check">
              <input type="checkbox" checked={many.includes(n)} onChange={() => setMany(many.includes(n) ? many.filter((x) => x !== n) : [...many, n])} /> {n}
            </label>
          ))}
        </div>
      )}
    </Dialog>
  );
}

// ---------------- advanced editor

export function AdvancedEditor({ name, code, onSave, onClose }) {
  const [text, setText] = useState(code);
  const p = useMemo(() => parseQuery(text), [text]);
  return (
    <Dialog
      title={name}
      subtitle="Advanced Editor: toàn bộ query viết bằng ngôn ngữ M. Mỗi dòng Tên = biểu thức là một bước trong Applied Steps."
      wide
      onClose={onClose}
      okLabel="Done"
      okDisabled={!!p.error}
      onOk={() => onSave(text)}
    >
      <SqlEditor value={text} onChange={setText} onRun={() => !p.error && onSave(text)} onSubmit={() => {}} minLines={14} lang="m" label="Code M của query" />
      <p className="text-sm flex items-center gap-1.5" style={{ color: p.error ? 'var(--bad)' : 'var(--ok)' }}>
        {p.error ? <AlertTriangle size={15} /> : <CheckCircle2 size={15} />}
        {p.error ? p.error.message : 'No syntax errors have been detected.'}
      </p>
    </Dialog>
  );
}

export function NestedPreview({ value }) {
  return <MiniTable table={value} max={30} />;
}
