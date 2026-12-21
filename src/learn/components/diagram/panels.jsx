import { useState } from 'react';
import { Eye, EyeOff, Lock, Unlock, Plus, Trash2, ArrowUp, ArrowDown, ArrowLeftRight, MoveRight, Check } from 'lucide-react';
import { NodeShape } from './Canvas';
import { KINDS, KIND_GROUPS, COLORS, colorOf } from '../../lib/diagram/model';

// Side panels of the diagram editor: shape palette, properties of the selection, layers.

function Preview({ kind }) {
  const k = KINDS[kind];
  const w = k.shape === 'group' ? 160 : k.w;
  const h = k.shape === 'group' ? 100 : k.shape === 'entity' ? 90 : k.h;
  const n = { id: 'p', kind, x: 0, y: 0, w, h, label: kind === 'entity' ? 'Bảng' : '', layer: 'l1' };
  return (
    <svg viewBox={`-3 -3 ${w + 6} ${h + 6}`} width={38} height={26} aria-hidden="true" className="shrink-0">
      <NodeShape n={n} />
    </svg>
  );
}

export function Palette({ onAdd }) {
  return (
    <div className="dg-palette" aria-label="Hình khối">
      {KIND_GROUPS.map((g) => (
        <div key={g.id} className="dg-palette-group">
          <p className="dg-panel-title">{g.label}</p>
          <div className="dg-palette-items">
            {Object.entries(KINDS)
              .filter(([, k]) => k.group === g.id)
              .map(([id, k]) => (
                <button
                  key={id}
                  type="button"
                  className="dg-palette-item"
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('application/x-dg-kind', id);
                    e.dataTransfer.effectAllowed = 'copy';
                  }}
                  onClick={() => onAdd(id)}
                  title={`${k.label}: bấm để thêm vào giữa khung nhìn, hoặc kéo thả vào bảng vẽ`}
                >
                  <Preview kind={id} />
                  <span>{k.label}</span>
                </button>
              ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="dg-field-label">{label}</span>
      {children}
    </label>
  );
}

function Seg({ value, options, onChange, label }) {
  return (
    <div className="dg-seg" role="radiogroup" aria-label={label}>
      {options.map(([v, text]) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} className={value === v ? 'is-on' : ''} onClick={() => onChange(v)}>
          {text}
        </button>
      ))}
    </div>
  );
}

function NodeProps({ n, doc, act }) {
  const [target, setTarget] = useState('');
  const others = doc.nodes.filter((x) => x.id !== n.id);
  const shortName = (x) => x.label.split('\n')[0] || KINDS[x.kind].label;
  return (
    <div className="space-y-3">
      <Field label={n.kind === 'entity' ? 'Tên bảng (dòng đầu) và các cột, mỗi cột một dòng' : 'Nhãn'}>
        <textarea
          className="learn-input dg-input"
          rows={n.kind === 'entity' ? 5 : 2}
          value={n.label}
          onFocus={act.snapshot}
          onChange={(e) => act.updateNode(n.id, { label: e.target.value }, false)}
          onBlur={() => act.fitNode(n.id)}
        />
      </Field>
      {n.kind === 'entity' && <p className="text-xs text-text-secondary">Thêm PK hoặc FK sau tên cột để đánh dấu khóa, ví dụ "CustomerKey PK".</p>}
      <Field label="Loại hình">
        <select className="learn-input dg-input" value={n.kind} onChange={(e) => act.changeKind(n.id, e.target.value)}>
          {KIND_GROUPS.map((g) => (
            <optgroup key={g.id} label={g.label}>
              {Object.entries(KINDS)
                .filter(([, k]) => k.group === g.id)
                .map(([id, k]) => (
                  <option key={id} value={id}>{k.label}</option>
                ))}
            </optgroup>
          ))}
        </select>
      </Field>
      <div>
        <span className="dg-field-label">Màu</span>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" className={`dg-swatch ${!n.color ? 'is-on' : ''}`} onClick={() => act.updateNode(n.id, { color: undefined })} title="Màu mặc định của loại hình" aria-label="Màu mặc định">
            <span style={{ background: colorOf({ kind: n.kind }).fill, borderColor: colorOf({ kind: n.kind }).stroke }}>A</span>
          </button>
          {Object.entries(COLORS).map(([id, c]) => (
            <button key={id} type="button" className={`dg-swatch ${n.color === id ? 'is-on' : ''}`} onClick={() => act.updateNode(n.id, { color: id })} title={c.label} aria-label={`Màu ${c.label}`}>
              <span style={{ background: c.fill, borderColor: c.stroke }} />
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Rộng">
          <input type="number" className="learn-input dg-input" value={n.w} min={20} step={10} onChange={(e) => act.updateNode(n.id, { w: Math.max(20, Number(e.target.value) || 20) })} />
        </Field>
        <Field label="Cao">
          <input type="number" className="learn-input dg-input" value={n.h} min={20} step={10} onChange={(e) => act.updateNode(n.id, { h: Math.max(20, Number(e.target.value) || 20) })} />
        </Field>
      </div>
      <Field label="Lớp">
        <select className="learn-input dg-input" value={n.layer} onChange={(e) => act.moveToLayer(e.target.value)}>
          {doc.layers.map((l) => (
            <option key={l.id} value={l.id}>{l.name}</option>
          ))}
        </select>
      </Field>
      {others.length > 0 && (
        <div>
          <span className="dg-field-label">Nối mũi tên tới</span>
          <div className="flex gap-1.5">
            <select className="learn-input dg-input flex-1 min-w-0" value={target} onChange={(e) => setTarget(e.target.value)} aria-label="Khối đích">
              <option value="">Chọn khối...</option>
              {others.map((x) => (
                <option key={x.id} value={x.id}>{shortName(x)}</option>
              ))}
            </select>
            <button
              type="button"
              className="dg-btn"
              disabled={!target}
              onClick={() => {
                act.connect(n.id, target);
                setTarget('');
              }}
              title="Thêm mũi tên"
              aria-label="Thêm mũi tên"
            >
              <MoveRight size={15} />
            </button>
          </div>
          <p className="text-xs text-text-secondary mt-1">Hoặc kéo từ chấm tròn ở cạnh khối sang khối khác.</p>
        </div>
      )}
    </div>
  );
}

function EdgeProps({ e, doc, act }) {
  const name = (id) => doc.nodes.find((n) => n.id === id)?.label.split('\n')[0] || id;
  const er = !!(e.fromCard || e.toCard);
  return (
    <div className="space-y-3">
      <p className="text-sm text-text-primary">
        <b>{name(e.from)}</b> → <b>{name(e.to)}</b>
      </p>
      <Field label="Nhãn mũi tên">
        <input className="learn-input dg-input" value={e.label} onFocus={act.snapshot} onChange={(ev) => act.updateEdge(e.id, { label: ev.target.value }, false)} placeholder="ví dụ: hằng ngày, Có, ghi" />
      </Field>
      <div>
        <span className="dg-field-label">Nét</span>
        <Seg label="Nét" value={e.dashed ? 'dash' : 'solid'} options={[['solid', 'Liền'], ['dash', 'Đứt']]} onChange={(v) => act.updateEdge(e.id, { dashed: v === 'dash' || undefined })} />
      </div>
      <div>
        <span className="dg-field-label">Đường đi</span>
        <Seg label="Đường đi" value={e.route} options={[['straight', 'Thẳng'], ['elbow', 'Gấp khúc']]} onChange={(v) => act.updateEdge(e.id, { route: v })} />
      </div>
      <div>
        <span className="dg-field-label">Kiểu</span>
        <Seg label="Kiểu mũi tên" value={er ? 'er' : 'arrow'} options={[['arrow', 'Mũi tên'], ['er', 'Quan hệ ERD']]} onChange={(v) => act.updateEdge(e.id, v === 'er' ? { fromCard: 'one', toCard: 'many', arrow: 'none' } : { fromCard: undefined, toCard: undefined, arrow: 'end' })} />
      </div>
      {er ? (
        <div className="grid grid-cols-2 gap-2">
          <div>
            <span className="dg-field-label">Phía {name(e.from)}</span>
            <Seg label="Phía nguồn" value={e.fromCard || 'one'} options={[['one', '1'], ['many', 'Nhiều']]} onChange={(v) => act.updateEdge(e.id, { fromCard: v })} />
          </div>
          <div>
            <span className="dg-field-label">Phía {name(e.to)}</span>
            <Seg label="Phía đích" value={e.toCard || 'many'} options={[['one', '1'], ['many', 'Nhiều']]} onChange={(v) => act.updateEdge(e.id, { toCard: v })} />
          </div>
        </div>
      ) : (
        <div>
          <span className="dg-field-label">Đầu mũi tên</span>
          <Seg label="Đầu mũi tên" value={e.arrow} options={[['end', 'Một chiều'], ['both', 'Hai chiều'], ['none', 'Không']]} onChange={(v) => act.updateEdge(e.id, { arrow: v })} />
        </div>
      )}
      <button type="button" className="dg-btn w-full justify-center" onClick={() => act.reverseEdge(e.id)}>
        <ArrowLeftRight size={15} /> Đảo chiều
      </button>
      <Field label="Lớp">
        <select className="learn-input dg-input" value={e.layer} onChange={(ev) => act.updateEdge(e.id, { layer: ev.target.value })}>
          {doc.layers.map((l) => (
            <option key={l.id} value={l.id}>{l.name}</option>
          ))}
        </select>
      </Field>
    </div>
  );
}

export function Inspector({ doc, sel, act }) {
  const ids = [...sel];
  const nodes = doc.nodes.filter((n) => sel.has(n.id));
  const edges = doc.edges.filter((e) => sel.has(e.id));
  if (ids.length === 1 && nodes.length === 1) return <NodeProps key={nodes[0].id} n={nodes[0]} doc={doc} act={act} />;
  if (ids.length === 1 && edges.length === 1) return <EdgeProps key={edges[0].id} e={edges[0]} doc={doc} act={act} />;
  if (ids.length > 1) {
    return (
      <div className="space-y-2 text-sm text-text-secondary">
        <p className="text-text-primary">Đang chọn {nodes.length} khối{edges.length ? `, ${edges.length} mũi tên` : ''}.</p>
        <p>Dùng các nút căn hàng trên thanh công cụ, kéo để di chuyển cùng lúc, Delete để xóa.</p>
        {nodes.length > 0 && (
          <Field label="Chuyển vào lớp">
            <select className="learn-input dg-input" value="" onChange={(e) => e.target.value && act.moveToLayer(e.target.value)}>
              <option value="">Chọn lớp...</option>
              {doc.layers.map((l) => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
            </select>
          </Field>
        )}
      </div>
    );
  }
  return (
    <div className="text-sm text-text-secondary space-y-2">
      <p className="text-text-primary font-semibold">Cách dùng</p>
      <ul className="dg-tips">
        <li>Bấm hoặc kéo hình ở cột trái vào bảng vẽ.</li>
        <li>Nhấp đúp vào khối hay mũi tên để sửa chữ.</li>
        <li>Kéo từ chấm tròn ở cạnh khối sang khối khác để nối mũi tên.</li>
        <li>Kéo ở chỗ trống để chọn nhiều khối; giữ Shift để chọn thêm.</li>
        <li>Giữ phím cách (Space) rồi kéo, hoặc bật nút bàn tay, để di chuyển khung nhìn; Ctrl + lăn chuột để phóng to.</li>
        <li>Ctrl+Z hoàn tác, Ctrl+D nhân bản, phím mũi tên để nhích, Delete để xóa.</li>
        <li>Khung nhóm kéo theo mọi khối nằm trong nó.</li>
      </ul>
    </div>
  );
}

export function LayersPanel({ doc, active, setActive, act }) {
  const [renaming, setRenaming] = useState(null);
  const list = [...doc.layers].reverse(); // front first
  return (
    <div className="space-y-2">
      <p className="text-xs text-text-secondary">Lớp trên cùng nằm trước. Khối mới vào lớp đang chọn (dấu tích). Lớp ẩn không được xuất ra ảnh; lớp khóa không chọn được.</p>
      <ul className="space-y-1">
        {list.map((l) => {
          const count = doc.nodes.filter((n) => n.layer === l.id).length;
          const i = doc.layers.indexOf(l);
          return (
            <li key={l.id} className={`dg-layer ${active === l.id ? 'is-active' : ''}`}>
              <button type="button" className="dg-icon-btn" onClick={() => setActive(l.id)} aria-label={`Vẽ vào lớp ${l.name}`} title="Vẽ vào lớp này">
                {active === l.id ? <Check size={14} /> : <span className="w-3.5" />}
              </button>
              {renaming === l.id ? (
                <input
                  className="learn-input dg-input flex-1 min-w-0 py-0.5"
                  defaultValue={l.name}
                  autoFocus
                  onBlur={(e) => {
                    act.renameLayer(l.id, e.target.value.trim() || l.name);
                    setRenaming(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.currentTarget.blur();
                    if (e.key === 'Escape') setRenaming(null);
                  }}
                  aria-label="Tên lớp"
                />
              ) : (
                <button type="button" className="flex-1 min-w-0 text-left truncate text-sm text-text-primary" onDoubleClick={() => setRenaming(l.id)} onClick={() => setActive(l.id)} title="Nhấp đúp để đổi tên">
                  {l.name} <span className="text-text-secondary text-xs">({count})</span>
                </button>
              )}
              <button type="button" className="dg-icon-btn" onClick={() => act.toggleLayer(l.id, 'visible')} aria-label={l.visible ? 'Ẩn lớp' : 'Hiện lớp'} title={l.visible ? 'Ẩn lớp' : 'Hiện lớp'}>
                {l.visible ? <Eye size={14} /> : <EyeOff size={14} />}
              </button>
              <button type="button" className="dg-icon-btn" onClick={() => act.toggleLayer(l.id, 'locked')} aria-label={l.locked ? 'Mở khóa lớp' : 'Khóa lớp'} title={l.locked ? 'Mở khóa lớp' : 'Khóa lớp'}>
                {l.locked ? <Lock size={14} /> : <Unlock size={14} />}
              </button>
              <button type="button" className="dg-icon-btn" disabled={i === doc.layers.length - 1} onClick={() => act.moveLayer(l.id, 1)} aria-label="Đưa lớp lên trước" title="Đưa lên trước">
                <ArrowUp size={14} />
              </button>
              <button type="button" className="dg-icon-btn" disabled={i === 0} onClick={() => act.moveLayer(l.id, -1)} aria-label="Đưa lớp ra sau" title="Đưa ra sau">
                <ArrowDown size={14} />
              </button>
              <button type="button" className="dg-icon-btn" disabled={doc.layers.length === 1} onClick={() => act.deleteLayer(l.id)} aria-label="Xóa lớp" title="Xóa lớp (khối chuyển sang lớp bên dưới)">
                <Trash2 size={14} />
              </button>
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="dg-btn" onClick={act.addLayer}>
          <Plus size={14} /> Thêm lớp
        </button>
        <button type="button" className="dg-btn" onClick={() => act.moveToLayer(active)} title="Chuyển khối và mũi tên đang chọn vào lớp có dấu tích">
          Chuyển chọn vào lớp này
        </button>
      </div>
    </div>
  );
}
