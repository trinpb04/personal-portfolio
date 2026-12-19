import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Table2, FileSpreadsheet, FileText, Code2, Columns3, Rows3, ArrowDownAZ, ArrowUpAZ, SplitSquareHorizontal, Group, Type,
  ListOrdered, Replace, Merge, CopyPlus, X, AlertTriangle, Settings2, Undo2, Sigma, Calendar, CaseSensitive, Hash, FunctionSquare,
  ArrowDownToLine, Repeat2, ListTree, PanelLeftClose, PanelLeftOpen, Plus, Copy, Pencil, Trash2, Filter, Rotate3d, Combine,
} from 'lucide-react';
import { PopupMenu } from './Menu';
import DataGrid, { ValueView, ErrorBox, MiniTable } from './DataGrid';
import FilterPanel from './FilterPanel';
import {
  RowsDialog, ChooseColumnsDialog, ReplaceValuesDialog, ValueDialog, LocaleDialog, SplitDialog, MergeColumnsDialog, FilterDialog,
  CustomColumnDialog, ConditionalColumnDialog, GroupByDialog, PivotDialog, ExpandDialog, MergeQueriesDialog, AppendDialog, AdvancedEditor,
} from './dialogs';
import { Workspace, errorText, resultStepIndex } from '../../lib/pq/query';
import {
  applyOp, deleteStep, renameStep, setStepExpr, setQueryCode, renameQuery, duplicateQuery, referenceQuery, deleteQuery,
  newSourceQuery, newQueryFromOp, blankQuery, insertSteps,
} from '../../lib/pq/editor';
import { parse } from '../../lib/pq/parser';
import { MTable, MRecord, MErrorValue, TYPE_LABEL, mName } from '../../lib/pq/values';
import { TEXT_TRANSFORMS, DATE_TRANSFORMS, STANDARD_OPS } from '../../lib/pq/ops';

const TYPE_MENU = ['number', 'currency', 'int64', 'percentage', 'date', 'text', 'logical'];

function RibbonButton({ icon: Icon, label, onClick, menu, hint, small }) {
  return (
    <button
      type="button"
      className={`pq-rb ${small ? 'pq-rb-small' : ''}`}
      title={hint || label}
      onClick={(e) => (menu ? menu(e.currentTarget.getBoundingClientRect()) : onClick())}
    >
      <Icon size={small ? 15 : 19} className="text-accent shrink-0" />
      <span>{label}{menu ? ' ▾' : ''}</span>
    </button>
  );
}

export default function PqEditor({ queries, onChange, files, sourceFiles, protectedNames = [], initialQuery, height = 640 }) {
  const [activeRaw, setActive] = useState(initialQuery || queries[0]?.name || null);
  const active = queries.some((q) => q.name === activeRaw) ? activeRaw : queries[0]?.name || null;
  const [stepSel, setStepSel] = useState({}); // query name -> selected step index
  const [selectedRaw, setSelected] = useState([]);
  const [tab, setTab] = useState('home');
  const [dialog, setDialog] = useState(null);
  const [menu, setMenu] = useState(null);
  const [filter, setFilter] = useState(null);
  const [detail, setDetail] = useState(null);
  const [formula, setFormula] = useState(null); // text while editing
  const [toast, setToast] = useState(null);
  const [showQueries, setShowQueries] = useState(true);
  const [renamingQuery, setRenamingQuery] = useState(null);
  const [renamingStep, setRenamingStep] = useState(null);
  const [history, setHistory] = useState([]);

  const ws = useMemo(() => new Workspace(queries, files), [queries, files]);
  const info = useMemo(() => (active && queries.some((q) => q.name === active) ? ws.steps(active) : null), [ws, active, queries]);
  const steps = info?.steps || [];
  const defaultStep = info?.parsed ? Math.max(0, resultStepIndex(info.parsed) >= 0 ? resultStepIndex(info.parsed) : steps.length - 1) : 0;
  const stepIdx = Math.min(stepSel[active] ?? defaultStep, Math.max(0, steps.length - 1));
  const step = steps[stepIdx];
  const table = step?.value instanceof MTable ? step.value : null;

  const selected = table ? selectedRaw.filter((n) => table.names.includes(n)) : selectedRaw;

  const say = useCallback((text, kind = 'info') => {
    setToast({ text, kind, at: Date.now() });
  }, []);
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  const commit = (next, sel) => {
    setHistory((h) => [...h.slice(-49), queries]);
    onChange(next);
    if (sel) setStepSel((s) => ({ ...s, ...sel }));
    setDetail(null);
    setFormula(null);
  };

  const undo = () => {
    const prev = history[history.length - 1];
    if (prev) {
      setHistory((h) => h.slice(0, -1));
      onChange(prev);
      setStepSel({});
      say('Đã hoàn tác thao tác vừa rồi.');
    } else say('Không còn gì để hoàn tác.');
  };

  const apply = (opId, args, selOverride) => {
    setDialog(null);
    try {
      if (!table) throw new Error('Bước đang chọn không phải là một bảng (hoặc đang lỗi), nên chưa áp dụng được thao tác này.');
      const r = applyOp(queries, files, active, stepIdx, opId, selOverride ?? selected, args);
      const later = stepIdx < steps.length - 1;
      commit(r.queries, { [active]: r.selected });
      if (later) say('Đã chèn bước mới ngay sau bước đang chọn. Các bước phía sau vẫn giữ nguyên.');
    } catch (e) {
      say(errorText(e), 'bad');
    }
  };

  const need = (n = 1, what = 'cột') => {
    if (!table) {
      say('Bước đang chọn không phải là một bảng.', 'bad');
      return false;
    }
    if (selected.length < n) {
      say(n === 1 ? `Chọn ít nhất một ${what} trước (bấm vào tiêu đề cột, giữ Ctrl để chọn nhiều).` : `Chọn ít nhất ${n} ${what} (giữ Ctrl để chọn nhiều).`, 'bad');
      return false;
    }
    return true;
  };

  const open = (kind, extra = {}) => setDialog({ kind, ...extra });
  const openMenu = (rect, items) => setMenu({ x: rect.left, y: rect.bottom + 2, items });
  const getTable = (name) => {
    const r = ws.result(name);
    return r.value instanceof MTable ? r.value : null;
  };

  const newQuery = (base, expr) => {
    setDialog(null);
    const r = newQueryFromOp(queries, base, expr);
    commit(r.queries);
    setActive(r.name);
    say(`Đã tạo query mới ${r.name}.`);
  };

  // ---------------- menus shared by ribbon and column header

  const typeItems = (cols) => [
    ...TYPE_MENU.map((t) => ({ label: TYPE_LABEL[t], onClick: () => apply('changeType', { type: t }, cols) })),
    { separator: true },
    { label: 'Using Locale...', onClick: () => open('locale', { cols }) },
  ];
  const textItems = (asNew) => [
    ...['lower', 'upper', 'proper', 'trim', 'clean'].map((k) => ({ label: TEXT_TRANSFORMS[k].label, onClick: () => need() && apply('textTransform', { kind: k, asNew }) })),
    ...(asNew ? [] : [{ separator: true }, { label: 'Add Prefix...', onClick: () => need() && open('prefix') }, { label: 'Add Suffix...', onClick: () => need() && open('suffix') }]),
  ];
  const extractItems = (asNew) => [
    { label: 'Length', onClick: () => need() && apply('textTransform', { kind: 'length', asNew }) },
    { label: 'First Characters...', onClick: () => need() && open('extract', { kindX: 'first', asNew }) },
    { label: 'Last Characters...', onClick: () => need() && open('extract', { kindX: 'last', asNew }) },
    { label: 'Range...', onClick: () => need() && open('extract', { kindX: 'range', asNew }) },
    { separator: true },
    { label: 'Text Before Delimiter...', onClick: () => need() && open('extract', { kindX: 'before', asNew }) },
    { label: 'Text After Delimiter...', onClick: () => need() && open('extract', { kindX: 'after', asNew }) },
    { label: 'Text Between Delimiters...', onClick: () => need() && open('extract', { kindX: 'between', asNew }) },
  ];
  const dateItems = (asNew) =>
    Object.entries(DATE_TRANSFORMS).map(([k, t]) => ({ label: t.label, onClick: () => need() && apply('dateTransform', { kind: k, asNew }) }));
  const standardItems = (asNew) =>
    Object.entries(STANDARD_OPS).map(([k, t]) => ({
      label: `${t.label}${asNew && selected.length >= 2 ? '' : '...'}`,
      onClick: () => {
        if (!need()) return;
        if (asNew && selected.length >= 2) apply('standard', { kind: k, asNew });
        else open('standard', { kindX: k, asNew });
      },
    }));
  const roundItems = (asNew) => [
    { label: 'Round Up', onClick: () => need() && apply('round', { kind: 'roundUp', asNew }) },
    { label: 'Round Down', onClick: () => need() && apply('round', { kind: 'roundDown', asNew }) },
    { label: 'Round...', onClick: () => need() && open('roundDigits', { asNew }) },
  ];
  const removeRowsItems = [
    { label: 'Remove Top Rows...', onClick: () => table && open('rows', { rowsKind: 'removeTopRows' }) },
    { label: 'Remove Bottom Rows...', onClick: () => table && open('rows', { rowsKind: 'removeBottomRows' }) },
    { separator: true },
    { label: 'Remove Duplicates', hint: 'Theo các cột đang chọn (không chọn cột nào thì xét cả dòng)', onClick: () => table && apply('removeDuplicates', {}) },
    { label: 'Remove Blank Rows', onClick: () => table && apply('removeBlankRows', {}) },
    { label: 'Remove Errors', hint: 'Theo các cột đang chọn (không chọn thì xét mọi cột)', onClick: () => table && apply('removeErrors', {}) },
  ];
  const unpivotItems = [
    { label: 'Unpivot Columns', onClick: () => need() && apply('unpivot', {}) },
    { label: 'Unpivot Other Columns', onClick: () => need() && apply('unpivotOther', {}) },
    { label: 'Unpivot Only Selected Columns', onClick: () => need() && apply('unpivotOnly', {}) },
  ];

  const headerMenu = (col, x, y, cols) => {
    const one = cols.length === 1;
    setMenu({
      x,
      y,
      items: [
        { label: one ? 'Remove' : 'Remove Columns', onClick: () => apply('removeColumns', {}, cols) },
        { label: 'Remove Other Columns', onClick: () => apply('removeOtherColumns', {}, cols) },
        ...(one ? [{ label: 'Duplicate Column', onClick: () => apply('duplicateColumn', {}, cols) }] : []),
        { separator: true },
        { label: 'Remove Duplicates', onClick: () => apply('removeDuplicates', {}, cols) },
        { label: 'Remove Errors', onClick: () => apply('removeErrors', {}, cols) },
        { separator: true },
        { label: 'Change Type', items: typeItems(cols) },
        { label: 'Transform', items: textItems(false) },
        { separator: true },
        { label: 'Replace Values...', onClick: () => open('replace') },
        { label: 'Replace Errors...', onClick: () => open('replaceErrors') },
        ...(one ? [{ separator: true }, { label: 'Split Column', items: [{ label: 'By Delimiter...', onClick: () => open('split') }] }] : []),
        { label: 'Group By...', onClick: () => open('group') },
        { label: 'Fill', items: [{ label: 'Down', onClick: () => apply('fillDown', {}, cols) }, { label: 'Up', onClick: () => apply('fillUp', {}, cols) }] },
        { separator: true },
        { label: 'Unpivot Columns', onClick: () => apply('unpivot', {}, cols) },
        { label: 'Unpivot Other Columns', onClick: () => apply('unpivotOther', {}, cols) },
        ...(one ? [{ separator: true }, { label: 'Rename...', onClick: () => open('rename', { col }) }] : []),
      ],
    });
  };

  const newSourceItems = [
    ...sourceFiles.map((f) => {
      const file = files[f];
      if (file.kind === 'xlsx') {
        return {
          label: f,
          icon: <FileSpreadsheet size={14} />,
          items: file.sheets.map((s) => ({ label: s.name, onClick: () => addSource(f, s.name) })),
        };
      }
      return { label: f, icon: <FileText size={14} />, onClick: () => addSource(f) };
    }),
    { separator: true },
    {
      label: 'Blank Query',
      onClick: () => {
        const r = blankQuery(queries);
        commit(r.queries);
        setActive(r.name);
      },
    },
  ];

  function addSource(f, sheet) {
    try {
      const r = newSourceQuery(queries, files, f, sheet);
      commit(r.queries);
      setActive(r.name);
      say(`Đã thêm query ${r.name}. Power Query tự thêm bước Promoted Headers và Changed Type.`);
    } catch (e) {
      say(errorText(e), 'bad');
    }
  }

  const queryNames = queries.map((q) => q.name);

  // ---------------- ribbon

  const TABS = [
    { id: 'home', label: 'Home' },
    { id: 'transform', label: 'Transform' },
    { id: 'add', label: 'Add Column' },
  ];

  const ribbon = {
    home: [
      { title: 'New Query', items: [{ icon: Table2, label: 'New Source', menu: (r) => openMenu(r, newSourceItems), hint: 'Lấy dữ liệu từ một tệp của khóa' }] },
      { title: 'Query', items: [{ icon: Code2, label: 'Advanced Editor', onClick: () => active && open('advanced') }] },
      {
        title: 'Manage Columns',
        items: [
          { icon: Columns3, label: 'Choose Columns', onClick: () => table && open('choose') },
          { icon: X, label: 'Remove Columns', menu: (r) => openMenu(r, [{ label: 'Remove Columns', onClick: () => need() && apply('removeColumns', {}) }, { label: 'Remove Other Columns', onClick: () => need() && apply('removeOtherColumns', {}) }]) },
        ],
      },
      {
        title: 'Reduce Rows',
        items: [
          { icon: Rows3, label: 'Keep Rows', menu: (r) => openMenu(r, [{ label: 'Keep Top Rows...', onClick: () => table && open('rows', { rowsKind: 'keepTopRows' }) }, { label: 'Keep Errors', onClick: () => table && apply('keepErrors', {}) }]) },
          { icon: Trash2, label: 'Remove Rows', menu: (r) => openMenu(r, removeRowsItems) },
        ],
      },
      {
        title: 'Sort',
        items: [
          { icon: ArrowDownAZ, label: 'A→Z', small: true, onClick: () => need() && apply('sort', { desc: false }) },
          { icon: ArrowUpAZ, label: 'Z→A', small: true, onClick: () => need() && apply('sort', { desc: true }) },
        ],
      },
      {
        title: 'Transform',
        items: [
          { icon: SplitSquareHorizontal, label: 'Split Column', menu: (r) => openMenu(r, [{ label: 'By Delimiter...', onClick: () => need() && open('split') }]) },
          { icon: Group, label: 'Group By', onClick: () => table && open('group') },
          { icon: Type, label: 'Data Type', menu: (r) => need() && openMenu(r, typeItems(selected)) },
          { icon: ListOrdered, label: 'Use First Row as Headers', onClick: () => table && apply('promoteHeaders', {}) },
          { icon: Replace, label: 'Replace Values', onClick: () => need() && open('replace') },
        ],
      },
      {
        title: 'Combine',
        items: [
          { icon: Merge, label: 'Merge Queries', menu: (r) => openMenu(r, [{ label: 'Merge Queries', onClick: () => table && open('merge') }, { label: 'Merge Queries as New', onClick: () => table && open('merge', { asNew: true }) }]) },
          { icon: CopyPlus, label: 'Append Queries', menu: (r) => openMenu(r, [{ label: 'Append Queries', onClick: () => table && open('append') }, { label: 'Append Queries as New', onClick: () => table && open('append', { asNew: true }) }]) },
        ],
      },
    ],
    transform: [
      {
        title: 'Table',
        items: [
          { icon: Group, label: 'Group By', onClick: () => table && open('group') },
          { icon: ListOrdered, label: 'Use First Row as Headers', menu: (r) => openMenu(r, [{ label: 'Use First Row as Headers', onClick: () => table && apply('promoteHeaders', {}) }, { label: 'Use Headers as First Row', onClick: () => table && apply('demoteHeaders', {}) }]) },
        ],
      },
      {
        title: 'Any Column',
        items: [
          { icon: Type, label: 'Data Type', menu: (r) => need() && openMenu(r, typeItems(selected)) },
          { icon: Rotate3d, label: 'Detect Data Type', onClick: () => table && apply('detectType', {}) },
          { icon: Pencil, label: 'Rename', onClick: () => need() && open('rename', { col: selected[0] }) },
          { icon: Replace, label: 'Replace Values', menu: (r) => openMenu(r, [{ label: 'Replace Values...', onClick: () => need() && open('replace') }, { label: 'Replace Errors...', onClick: () => need() && open('replaceErrors') }]) },
          { icon: ArrowDownToLine, label: 'Fill', menu: (r) => openMenu(r, [{ label: 'Down', onClick: () => need() && apply('fillDown', {}) }, { label: 'Up', onClick: () => need() && apply('fillUp', {}) }]) },
          { icon: Repeat2, label: 'Pivot Column', onClick: () => need() && open('pivot') },
          { icon: ListTree, label: 'Unpivot Columns', menu: (r) => openMenu(r, unpivotItems) },
        ],
      },
      {
        title: 'Text Column',
        items: [
          { icon: SplitSquareHorizontal, label: 'Split Column', menu: (r) => openMenu(r, [{ label: 'By Delimiter...', onClick: () => need() && open('split') }]) },
          { icon: CaseSensitive, label: 'Format', menu: (r) => openMenu(r, textItems(false)) },
          { icon: Combine, label: 'Merge Columns', onClick: () => need(2) && open('mergeCols') },
          { icon: Filter, label: 'Extract', menu: (r) => openMenu(r, extractItems(false)) },
        ],
      },
      {
        title: 'Number Column',
        items: [
          { icon: Sigma, label: 'Standard', menu: (r) => openMenu(r, standardItems(false)) },
          { icon: Hash, label: 'Rounding', menu: (r) => openMenu(r, roundItems(false)) },
        ],
      },
      { title: 'Date Column', items: [{ icon: Calendar, label: 'Date', menu: (r) => openMenu(r, dateItems(false)) }] },
    ],
    add: [
      {
        title: 'General',
        items: [
          { icon: FunctionSquare, label: 'Custom Column', onClick: () => table && open('custom') },
          { icon: Settings2, label: 'Conditional Column', onClick: () => table && open('conditional') },
          { icon: ListOrdered, label: 'Index Column', menu: (r) => openMenu(r, [{ label: 'From 0', onClick: () => table && apply('indexColumn', { start: 0 }) }, { label: 'From 1', onClick: () => table && apply('indexColumn', { start: 1 }) }]) },
          { icon: Copy, label: 'Duplicate Column', onClick: () => need() && apply('duplicateColumn', {}) },
        ],
      },
      {
        title: 'From Text',
        items: [
          { icon: CaseSensitive, label: 'Format', menu: (r) => openMenu(r, textItems(true)) },
          { icon: Combine, label: 'Merge Columns', onClick: () => need(2) && open('mergeCols', { asNew: true }) },
          { icon: Filter, label: 'Extract', menu: (r) => openMenu(r, extractItems(true)) },
        ],
      },
      {
        title: 'From Number',
        items: [
          { icon: Sigma, label: 'Standard', menu: (r) => openMenu(r, standardItems(true)), hint: 'Chọn hai cột số rồi Multiply để nhân chúng' },
          { icon: Hash, label: 'Rounding', menu: (r) => openMenu(r, roundItems(true)) },
        ],
      },
      { title: 'From Date', items: [{ icon: Calendar, label: 'Date', menu: (r) => openMenu(r, dateItems(true)) }] },
    ],
  };

  // ---------------- steps

  const selectStep = (i) => {
    setStepSel((s) => ({ ...s, [active]: i }));
    setFormula(null);
    setDetail(null);
  };

  const stepMenu = (i, x, y) =>
    setMenu({
      x,
      y,
      items: [
        { label: 'Rename', onClick: () => setRenamingStep(i) },
        { label: 'Delete', disabled: steps.length <= 1, onClick: () => removeStep(i) },
        { label: 'Delete Until End', disabled: i === 0, onClick: () => removeStep(i, true) },
        { label: 'Insert Step After', onClick: () => addCustomStep(i) },
        { separator: true },
        { label: 'View Native Query', disabled: true, hint: 'Chỉ có khi nguồn là database và bước được fold thành câu SQL. Nguồn tệp CSV/Excel không fold.' },
      ],
    });

  const removeStep = (i, untilEnd = false) => {
    const r = deleteStep(queries, active, i, untilEnd);
    commit(r.queries, { [active]: r.selected });
  };

  const addCustomStep = (i = stepIdx) => {
    try {
      const q = queries.find((x) => x.name === active);
      const r = insertSteps(q.code, i, [{ base: 'Custom', expr: mName(steps[i].name) }]);
      commit(setQueryCode(queries, active, r.code), { [active]: r.selected });
    } catch (e) {
      say(errorText(e), 'bad');
    }
  };

  const saveFormula = () => {
    if (formula === null) return;
    const expr = formula.replace(/^\s*=\s*/, '');
    try {
      parse(expr);
    } catch (e) {
      say(`Expression.SyntaxError: ${e.message}`, 'bad');
      return;
    }
    commit(setStepExpr(queries, active, stepIdx, expr));
  };

  // ---------------- dialogs

  const renderDialog = () => {
    if (!dialog) return null;
    const close = () => setDialog(null);
    const common = { table, selected, onApply: apply, onClose: close };
    switch (dialog.kind) {
      case 'rows':
        return <RowsDialog kind={dialog.rowsKind} {...common} />;
      case 'choose':
        return <ChooseColumnsDialog {...common} />;
      case 'replace':
        return <ReplaceValuesDialog {...common} />;
      case 'replaceErrors':
        return <ValueDialog title="Replace Errors" subtitle="Thay mọi ô lỗi trong cột đang chọn bằng một giá trị." fields={[{ key: 'value', label: 'Value', default: 'null', hint: 'Gõ null để thay bằng null.' }]} onOk={(v) => apply('replaceErrors', v)} onClose={close} />;
      case 'locale':
        return <LocaleDialog {...common} selected={dialog.cols || selected} onApply={(op, args) => apply(op, args, dialog.cols || selected)} />;
      case 'split':
        return <SplitDialog {...common} />;
      case 'mergeCols':
        return <MergeColumnsDialog {...common} asNew={dialog.asNew} />;
      case 'filter':
        return <FilterDialog table={table} column={dialog.column} initialOp={dialog.op} onApply={(op, args) => apply(op, args, [dialog.column])} onClose={close} />;
      case 'custom':
        return <CustomColumnDialog {...common} />;
      case 'conditional':
        return <ConditionalColumnDialog {...common} />;
      case 'group':
        return <GroupByDialog {...common} />;
      case 'pivot':
        return <PivotDialog {...common} />;
      case 'expand':
        return <ExpandDialog table={table} column={dialog.column} onApply={apply} onClose={close} />;
      case 'merge':
        return <MergeQueriesDialog table={table} current={active} queryNames={queryNames} getTable={getTable} asNew={dialog.asNew} onApply={apply} onNewQuery={newQuery} onClose={close} />;
      case 'append':
        return <AppendDialog current={active} queryNames={queryNames} asNew={dialog.asNew} onApply={apply} onNewQuery={newQuery} onClose={close} />;
      case 'rename':
        return <ValueDialog title="Rename" subtitle={`Đổi tên cột ${dialog.col}.`} fields={[{ key: 'to', label: 'New name', default: dialog.col, required: true }]} onOk={(v) => apply('rename', { from: dialog.col, to: v.to.trim() })} onClose={close} />;
      case 'prefix':
      case 'suffix':
        return <ValueDialog title={dialog.kind === 'prefix' ? 'Prefix' : 'Suffix'} subtitle={`Thêm chữ vào ${dialog.kind === 'prefix' ? 'đầu' : 'cuối'} mỗi giá trị.`} fields={[{ key: 'value', label: 'Value', required: true }]} onOk={(v) => apply('prefixSuffix', { kind: dialog.kind, value: v.value })} onClose={close} />;
      case 'standard': {
        const t = STANDARD_OPS[dialog.kindX];
        return <ValueDialog title={t.label} subtitle={`${dialog.asNew ? 'Tạo cột mới bằng' : 'Thay giá trị bằng'} ${t.label.toLowerCase()} với một số.`} fields={[{ key: 'value', label: 'Value', required: true, numeric: true }]} onOk={(v) => apply('standard', { kind: dialog.kindX, asNew: dialog.asNew, value: v.value })} onClose={close} />;
      }
      case 'roundDigits':
        return <ValueDialog title="Round" subtitle="Làm tròn tới số chữ số thập phân (kiểu làm tròn ngân hàng: ,5 về số chẵn)." fields={[{ key: 'digits', label: 'Decimal Places', default: '0', numeric: true }]} onOk={(v) => apply('round', { kind: 'round', asNew: dialog.asNew, digits: v.digits })} onClose={close} />;
      case 'extract': {
        const k = dialog.kindX;
        const fields = {
          first: [{ key: 'count', label: 'Count', required: true, numeric: true }],
          last: [{ key: 'count', label: 'Count', required: true, numeric: true }],
          range: [{ key: 'start', label: 'Starting Index', hint: 'Tính từ 0', default: '0', numeric: true }, { key: 'count', label: 'Number of Characters', required: true, numeric: true }],
          before: [{ key: 'delimiter', label: 'Delimiter', required: true }],
          after: [{ key: 'delimiter', label: 'Delimiter', required: true }],
          between: [{ key: 'delimiter', label: 'Start delimiter', required: true }, { key: 'end', label: 'End delimiter', required: true }],
        }[k];
        return <ValueDialog title={{ first: 'Extract First Characters', last: 'Extract Last Characters', range: 'Extract Text Range', before: 'Text Before Delimiter', after: 'Text After Delimiter', between: 'Text Between Delimiters' }[k]} fields={fields} onOk={(v) => apply('extract', { kind: k, asNew: dialog.asNew, ...v })} onClose={close} />;
      }
      case 'advanced': {
        const q = queries.find((x) => x.name === active);
        return (
          <AdvancedEditor
            name={active}
            code={q.code}
            onClose={close}
            onSave={(code) => {
              setDialog(null);
              commit(setQueryCode(queries, active, code), { [active]: undefined });
            }}
          />
        );
      }
      default:
        return null;
    }
  };

  // ---------------- render

  const expr = step?.expr ?? '';
  const stepError = step?.error;
  const nonTable = step && !stepError && !(step.value instanceof MTable);
  const resultIdx = info?.parsed ? resultStepIndex(info.parsed) : -1;

  return (
    <div className="pq-editor" style={{ height }}>
      {/* ribbon */}
      <div className="pq-ribbon">
        <div className="flex items-center gap-1 px-2 border-b border-card-border">
          {TABS.map((t) => (
            <button key={t.id} type="button" onClick={() => setTab(t.id)} className={`pq-tab ${tab === t.id ? 'pq-tab-active' : ''}`} aria-pressed={tab === t.id}>
              {t.label}
            </button>
          ))}
          <button type="button" onClick={undo} className="ml-auto pq-rb pq-rb-small" title="Hoàn tác thao tác vừa rồi (Power Query thật không có nút này, ở đây có cho tiện)">
            <Undo2 size={15} className="text-accent" /> <span>Hoàn tác</span>
          </button>
        </div>
        <div className="pq-ribbon-body">
          {ribbon[tab].map((g) => (
            <div key={g.title} className="pq-group">
              <div className="flex items-stretch gap-0.5">
                {g.items.map((b) => <RibbonButton key={b.label} {...b} />)}
              </div>
              <p className="pq-group-title">{g.title}</p>
            </div>
          ))}
        </div>
      </div>

      <div className={`pq-body ${showQueries ? '' : 'pq-body-noq'}`}>
        {/* queries pane */}
        {showQueries && (
          <aside className="pq-queries" aria-label="Queries">
            <div className="pq-pane-head">
              <span>Queries [{queries.length}]</span>
              <button type="button" onClick={() => setShowQueries(false)} className="text-text-secondary hover:text-accent" aria-label="Thu gọn danh sách query"><PanelLeftClose size={15} /></button>
            </div>
            <ul className="p-1">
              {queries.map((q) => {
                const r = ws.result(q.name);
                const bad = !!r.error;
                return (
                  <li key={q.name}>
                    {renamingQuery === q.name ? (
                      <input
                        autoFocus
                        defaultValue={q.name}
                        className="pq-input text-sm"
                        onBlur={(e) => {
                          setRenamingQuery(null);
                          const v = e.target.value.trim();
                          if (v && v !== q.name) {
                            if (protectedNames.includes(q.name)) return say(`Query ${q.name} là query được chấm điểm, giữ nguyên tên nhé.`, 'bad');
                            commit(renameQuery(queries, q.name, v));
                            if (active === q.name) setActive(v);
                          }
                        }}
                        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setActive(q.name);
                          setSelected([]);
                          setDetail(null);
                          setFormula(null);
                        }}
                        onDoubleClick={() => setRenamingQuery(q.name)}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          setMenu({
                            x: e.clientX,
                            y: e.clientY,
                            items: [
                              { label: 'Rename', onClick: () => setRenamingQuery(q.name) },
                              { label: 'Duplicate', onClick: () => { const r2 = duplicateQuery(queries, q.name); commit(r2.queries); setActive(r2.name); } },
                              { label: 'Reference', onClick: () => { const r2 = referenceQuery(queries, q.name); commit(r2.queries); setActive(r2.name); } },
                              { label: 'Advanced Editor', onClick: () => { setActive(q.name); open('advanced'); } },
                              { separator: true },
                              {
                                label: 'Delete',
                                disabled: protectedNames.includes(q.name),
                                hint: protectedNames.includes(q.name) ? 'Query được chấm điểm, không xóa được' : undefined,
                                onClick: () => commit(deleteQuery(queries, q.name)),
                              },
                            ],
                          });
                        }}
                        className={`pq-query ${active === q.name ? 'pq-query-active' : ''}`}
                        title="Bấm để mở, bấm đúp để đổi tên, chuột phải để xem thêm"
                      >
                        {bad ? <AlertTriangle size={14} className="text-[var(--warn)] shrink-0" /> : <Table2 size={14} className="text-accent shrink-0" />}
                        <span className="truncate">{q.name}</span>
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
            <div className="p-2">
              <button type="button" className="pq-btn w-full inline-flex items-center justify-center gap-1.5 text-xs" onClick={(e) => openMenu(e.currentTarget.getBoundingClientRect(), newSourceItems)}>
                <Plus size={13} /> New Source
              </button>
            </div>
          </aside>
        )}

        {/* main */}
        <section className="pq-main" aria-label="Xem trước dữ liệu">
          <div className="pq-formula">
            {!showQueries && (
              <button type="button" onClick={() => setShowQueries(true)} className="text-text-secondary hover:text-accent px-1" aria-label="Mở danh sách query"><PanelLeftOpen size={16} /></button>
            )}
            <button type="button" onClick={() => step && addCustomStep()} className="pq-fx" title="Thêm bước tùy chỉnh sau bước đang chọn">fx</button>
            <input
              className="pq-formula-input"
              value={formula ?? (step ? `= ${expr}` : '')}
              onChange={(e) => setFormula(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') saveFormula();
                if (e.key === 'Escape') setFormula(null);
              }}
              onBlur={() => formula !== null && formula.replace(/^\s*=\s*/, '') !== expr && saveFormula()}
              spellCheck={false}
              aria-label="Thanh công thức của bước đang chọn"
              disabled={!step || !info?.parsed?.isLet}
            />
          </div>
          <div className="pq-preview">
            {!active && <p className="p-6 text-text-secondary">Chưa có query nào. Bấm New Source để lấy dữ liệu.</p>}
            {info?.error && <div className="p-3"><ErrorBox title="Lỗi cú pháp trong query" text={info.error.message} /><p className="text-sm text-text-secondary mt-2">Mở Advanced Editor để sửa.</p></div>}
            {stepError && (
              <div className="p-3">
                <ErrorBox title={`Bước "${step.name}" bị lỗi`} text={errorText(stepError)} />
              </div>
            )}
            {nonTable && <div className="p-4"><ValueView value={step.value} /></div>}
            {table && (
              <DataGrid
                table={table}
                selected={selected}
                onSelect={setSelected}
                onHeaderMenu={headerMenu}
                onFilterMenu={(col, rect) => setFilter({ column: col, rect })}
                onTypeMenu={(col, rect, cols) => setMenu({ x: rect.left, y: rect.bottom + 2, items: typeItems(cols) })}
                onRename={(from, to) => apply('rename', { from, to })}
                onExpand={(col) => open('expand', { column: col })}
                onCell={(row, col, value) => setDetail({ row, col, value })}
                onDrill={(row, col) => apply('drill', { row, column: col })}
                activeCell={detail}
              />
            )}
          </div>
          {detail && (detail.value instanceof MTable || detail.value instanceof MRecord || detail.value instanceof MErrorValue || Array.isArray(detail.value)) && (
            <div className="pq-detail">
              <div className="flex items-center justify-between mb-1.5">
                <p className="text-xs font-semibold text-text-secondary">Dòng {detail.row + 1}, cột {detail.col}</p>
                <button type="button" onClick={() => setDetail(null)} className="text-text-secondary hover:text-accent" aria-label="Đóng"><X size={14} /></button>
              </div>
              {detail.value instanceof MErrorValue ? <ErrorBox text={detail.value.toString()} /> : detail.value instanceof MTable ? <MiniTable table={detail.value} max={20} /> : <ValueView value={detail.value} max={20} />}
            </div>
          )}
          <div className="pq-status">
            {table ? (
              <span>{table.columns.length} COLUMNS, {table.rows.length} ROWS · Column profiling based on entire data set</span>
            ) : (
              <span>{step ? (stepError ? 'Bước bị lỗi' : 'Kết quả không phải bảng') : ''}</span>
            )}
            {selected.length > 0 && <span className="ml-auto">Đang chọn: {selected.join(', ')}</span>}
          </div>
        </section>

        {/* settings */}
        <aside className="pq-settings" aria-label="Query Settings">
          <div className="pq-pane-head"><span>Query Settings</span></div>
          <div className="px-3 pt-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-text-secondary">Name</p>
            <p className="text-sm font-semibold text-text-primary truncate" title={active || ''}>{active}</p>
            <p className="text-[11px] font-bold uppercase tracking-wider text-text-secondary mt-3 mb-1">Applied Steps</p>
          </div>
          <ol className="px-1.5 pb-2">
            {steps.map((s, i) => (
              <li key={`${s.name}-${i}`}>
                {renamingStep === i ? (
                  <input
                    autoFocus
                    defaultValue={s.name}
                    className="pq-input text-sm"
                    onBlur={(e) => {
                      setRenamingStep(null);
                      const v = e.target.value.trim();
                      if (v && v !== s.name) commit(renameStep(queries, active, i, v));
                    }}
                    onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                  />
                ) : (
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => selectStep(i)}
                    onKeyDown={(e) => e.key === 'Enter' && selectStep(i)}
                    onDoubleClick={() => setRenamingStep(i)}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      stepMenu(i, e.clientX, e.clientY);
                    }}
                    className={`pq-step ${i === stepIdx ? 'pq-step-active' : ''} ${i > stepIdx ? 'opacity-60' : ''}`}
                    title={s.error ? errorText(s.error) : s.expr}
                  >
                    {s.error ? <AlertTriangle size={13} className="text-[var(--warn)] shrink-0" /> : <span className="pq-step-dot" />}
                    <span className="flex-1 truncate">{s.name}</span>
                    {i === resultIdx && steps.length > 1 && i !== steps.length - 1 && <span className="text-[10px] text-text-secondary">kết quả</span>}
                    {steps.length > 1 && (
                      <button
                        type="button"
                        className="pq-step-del"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeStep(i);
                        }}
                        aria-label={`Xóa bước ${s.name}`}
                      >
                        <X size={13} />
                      </button>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ol>
          {steps.length > 0 && <p className="px-3 pb-3 text-[11px] text-text-secondary leading-snug">Bấm một bước để xem dữ liệu tại bước đó. Bấm đúp để đổi tên, chuột phải để xóa hoặc chèn bước.</p>}
          {info?.parsed && !info.parsed.isLet && <p className="px-3 pb-3 text-[11px] text-text-secondary">Query này là một biểu thức đơn, mở Advanced Editor để sửa.</p>}
        </aside>
      </div>

      {menu && <PopupMenu x={menu.x} y={menu.y} items={menu.items} onClose={() => setMenu(null)} />}
      {filter && table && (
        <FilterPanel
          table={table}
          column={filter.column}
          rect={filter.rect}
          onClose={() => setFilter(null)}
          onSort={(desc) => {
            setFilter(null);
            apply('sort', { desc }, [filter.column]);
          }}
          onRemoveEmpty={() => {
            setFilter(null);
            apply('removeEmpty', {}, [filter.column]);
          }}
          onFilterValues={(args) => {
            setFilter(null);
            apply('filterValues', args, [filter.column]);
          }}
          onCondition={(op) => {
            const column = filter.column;
            setFilter(null);
            open('filter', { column, op });
          }}
        />
      )}
      {renderDialog()}
      {toast && (
        <div className={`pq-toast ${toast.kind === 'bad' ? 'pq-toast-bad' : ''}`} role="status">
          <span className="flex-1 whitespace-pre-wrap">{toast.text}</span>
          <button type="button" onClick={() => setToast(null)} aria-label="Đóng thông báo"><X size={14} /></button>
        </div>
      )}
    </div>
  );
}
