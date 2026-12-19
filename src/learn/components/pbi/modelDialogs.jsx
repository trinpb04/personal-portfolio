import { useMemo, useState } from 'react';
import { Plus, Trash2, CheckCircle2, AlertTriangle } from 'lucide-react';
import { Dialog, Field } from '../pq/Menu';
import SqlEditor from '../sql/SqlEditor';
import { analyzeRel, findAmbiguity, parseRef, refOf, testFilter, typeName, DEFAULT_USER } from '../../lib/pbi/model';

// Dialogs of the Model view: New/Edit relationship and Manage roles.

function ColumnPicker({ base, value, onChange, label, exclude }) {
  const r = parseRef(value) || { table: '', column: '' };
  const T = base.tables.find((t) => t.name === r.table);
  return (
    <div className="grid grid-cols-2 gap-2">
      <Field label={`${label}: bảng`}>
        <select
          className="pq-input"
          value={T ? T.name : ''}
          onChange={(e) => {
            const t = base.tables.find((x) => x.name === e.target.value);
            onChange(t ? refOf(t.name, (t.key && t.columns.find((c) => c.name === t.key)?.name) || t.columns[0].name) : '');
          }}
        >
          <option value="">(chọn bảng)</option>
          {base.tables.filter((t) => t.name !== exclude).map((t) => <option key={t.name} value={t.name}>{t.name}</option>)}
        </select>
      </Field>
      <Field label="Cột">
        <select className="pq-input" value={T ? r.column : ''} disabled={!T} onChange={(e) => onChange(refOf(T.name, e.target.value))}>
          {T?.columns.map((c) => <option key={c.name} value={c.name}>{c.name} ({typeName(c.type)})</option>)}
        </select>
      </Field>
    </div>
  );
}

// init: { index (-1 = new), a, b, active, cross }
export function RelationshipDialog({ base, rels, init, onClose, onSave }) {
  const [a, setA] = useState(init.a || '');
  const [b, setB] = useState(init.b || '');
  const [active, setActive] = useState(init.active !== false);
  const [cross, setCross] = useState(init.cross || 'single');

  const info = useMemo(() => (a && b ? analyzeRel(base, a, b) : null), [base, a, b]);
  const oneOne = info?.ok && info.cardinality === 'one-one';
  const rel = info?.ok ? { from: info.from, to: info.to, active, cross: oneOne ? 'both' : cross } : null;
  const others = rels.filter((_, i) => i !== init.index);
  const duplicate = rel && others.some((r) => r.from.toLowerCase() === rel.from.toLowerCase() && r.to.toLowerCase() === rel.to.toLowerCase());
  const ambiguity = rel && rel.active ? findAmbiguity([...others, rel]) : null;
  const manyName = info?.ok ? parseRef(info.from).table : '';

  return (
    <Dialog
      title={init.index >= 0 ? 'Sửa quan hệ' : 'Tạo quan hệ'}
      subtitle="Chọn hai cột chứa cùng một khóa ở hai bảng."
      onClose={onClose}
      onOk={() => onSave(rel, init.index)}
      okDisabled={!rel || duplicate || !!ambiguity}
      wide
    >
      <ColumnPicker base={base} value={a} onChange={setA} label="Bảng thứ nhất" exclude={parseRef(b)?.table} />
      <ColumnPicker base={base} value={b} onChange={setB} label="Bảng thứ hai" exclude={parseRef(a)?.table} />
      {info && !info.ok && (
        <p className="pm-msg pm-msg-bad"><AlertTriangle size={15} /> {info.error}</p>
      )}
      {info?.ok && (
        <>
          <div className="pm-msg">
            <CheckCircle2 size={15} className="text-accent" />
            <span>
              Cardinality: <b>{oneOne ? 'Một - một (1:1)' : 'Nhiều - một (*:1)'}</b>, phía nhiều là <b className="font-mono">{info.from}</b>, phía một là <b className="font-mono">{info.to}</b>.
              <br />
              Khớp <b>{info.matched.toLocaleString('vi-VN')}</b> / {info.total.toLocaleString('vi-VN')} dòng của {manyName}
              {info.matched < info.total ? ` (${(info.total - info.matched).toLocaleString('vi-VN')} dòng không tìm thấy khóa, sẽ rơi vào dòng trống).` : '.'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Hướng lọc chéo (cross filter)" hint={oneOne ? 'Quan hệ một - một luôn lọc hai chiều.' : 'Single: lọc từ phía một sang phía nhiều.'}>
              <select className="pq-input" value={oneOne ? 'both' : cross} disabled={oneOne} onChange={(e) => setCross(e.target.value)}>
                <option value="single">Single (một chiều)</option>
                <option value="both">Both (hai chiều)</option>
              </select>
            </Field>
            <div className="pt-6">
              <label className="pq-check">
                <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Kích hoạt quan hệ này (active)
              </label>
            </div>
          </div>
        </>
      )}
      {duplicate && <p className="pm-msg pm-msg-bad"><AlertTriangle size={15} /> Mô hình đã có quan hệ giữa đúng hai cột này.</p>}
      {ambiguity && (
        <p className="pm-msg pm-msg-bad">
          <AlertTriangle size={15} /> {ambiguity.message}
        </p>
      )}
    </Dialog>
  );
}

const ROLE_HINT = 'Biểu thức DAX trả về TRUE/FALSE cho từng dòng của bảng, ví dụ Customer[Region] = "Miền Bắc". Để trống nghĩa là không lọc bảng này.';

export function RolesDialog({ base, state, onClose, onSave }) {
  const [roles, setRoles] = useState(() => (state.roles || []).map((r) => ({ name: r.name, filters: { ...r.filters } })));
  const [sel, setSel] = useState(0);
  const [table, setTable] = useState('Customer');
  const [check, setCheck] = useState(null);
  const role = roles[sel];

  const patch = (fn) => {
    setRoles((rs) => rs.map((r, i) => (i === sel ? fn(r) : r)));
    setCheck(null);
  };
  const addRole = () => {
    let n = roles.length + 1;
    while (roles.some((r) => r.name === `Role ${n}`)) n++;
    setRoles((rs) => [...rs, { name: `Role ${n}`, filters: {} }]);
    setSel(roles.length);
    setCheck(null);
  };
  const removeRole = () => {
    setRoles((rs) => rs.filter((_, i) => i !== sel));
    setSel(0);
    setCheck(null);
  };
  const runCheck = () => {
    const expr = role?.filters[table];
    if (!expr?.trim()) {
      setCheck({ ok: true, text: `Bảng ${table} không bị lọc.` });
      return;
    }
    try {
      const r = testFilter(base, state, table, expr, DEFAULT_USER);
      setCheck({ ok: true, text: `Cú pháp đúng. Với tài khoản ${DEFAULT_USER}, bảng ${table} còn ${r.visible}/${r.total} dòng (chưa tính lọc lan theo quan hệ).` });
    } catch (e) {
      setCheck({ ok: false, text: e.message });
    }
  };
  const names = roles.map((r) => r.name.trim());
  const badName = names.some((n) => !n) ? 'Role cần có tên.' : new Set(names).size !== names.length ? 'Hai role trùng tên.' : null;

  return (
    <Dialog title="Quản lý role (Manage roles)" subtitle="Role giới hạn dòng dữ liệu người xem thấy được (row-level security)." onClose={onClose} onOk={() => onSave(roles.map((r) => ({ ...r, name: r.name.trim() })))} okLabel="Lưu" okDisabled={!!badName} wide>
      <div className="pm-roles">
        <div>
          <p className="text-sm font-semibold text-text-primary mb-1">Role</p>
          <ul className="space-y-1">
            {roles.map((r, i) => (
              <li key={i}>
                <button type="button" onClick={() => { setSel(i); setCheck(null); }} className={`pm-role-btn ${i === sel ? 'pm-role-btn-sel' : ''}`}>
                  {r.name || '(chưa đặt tên)'}
                  <span className="text-[11px] text-text-secondary">{Object.values(r.filters).filter((x) => x?.trim()).length} bộ lọc</span>
                </button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={addRole} className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-accent hover:underline min-h-8">
            <Plus size={14} /> Role mới
          </button>
        </div>
        {role ? (
          <div className="min-w-0 space-y-3">
            <div className="flex items-end gap-2">
              <Field label="Tên role">
                <input className="pq-input" value={role.name} onChange={(e) => patch((r) => ({ ...r, name: e.target.value }))} />
              </Field>
              <button type="button" onClick={removeRole} className="pq-btn inline-flex items-center gap-1 shrink-0" aria-label="Xóa role"><Trash2 size={13} /> Xóa</button>
            </div>
            <Field label="Bảng">
              <select className="pq-input" value={table} onChange={(e) => { setTable(e.target.value); setCheck(null); }}>
                {base.tables.map((t) => <option key={t.name} value={t.name}>{t.name}{role.filters[t.name]?.trim() ? '  (có bộ lọc)' : ''}</option>)}
              </select>
            </Field>
            <div>
              <p className="text-sm font-semibold text-text-primary mb-1">Biểu thức lọc DAX trên bảng {table}</p>
              <SqlEditor
                key={`${sel}-${table}`}
                value={role.filters[table] || ''}
                onChange={(v) => patch((r) => ({ ...r, filters: { ...r.filters, [table]: v } }))}
                onRun={runCheck}
                minLines={4}
                label={`Biểu thức lọc bảng ${table}`}
                lang="dax"
              />
              <p className="text-xs text-text-secondary mt-1">{ROLE_HINT}</p>
            </div>
            <div className="flex items-start gap-2">
              <button type="button" onClick={runCheck} className="pq-btn shrink-0">Kiểm tra</button>
              {check && <p className={`pm-msg flex-1 ${check.ok ? '' : 'pm-msg-bad'}`}>{check.ok ? <CheckCircle2 size={15} className="text-accent" /> : <AlertTriangle size={15} />} {check.text}</p>}
            </div>
          </div>
        ) : (
          <p className="text-sm text-text-secondary self-center">Chưa có role nào. Bấm "Role mới" để bắt đầu.</p>
        )}
      </div>
      {badName && <p className="pm-msg pm-msg-bad"><AlertTriangle size={15} /> {badName}</p>}
    </Dialog>
  );
}
