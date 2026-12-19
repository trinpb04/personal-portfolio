// What each button of the editor writes: an operation takes the current step (its M name and its
// table), the selected columns and the dialog values, and returns new steps [{ base, expr }].
// Step names follow the English Power Query UI ("Removed Columns", "Changed Type"...).
import { mName, mString, mField, mLiteral, mList, mTextList, TYPE_M, MTable } from './values.js';
import { detectTableTypes } from './convert.js';

const typeList = (pairs) => mList(pairs.map(([n, t]) => `{${mString(n)}, ${TYPE_M[t] || 'type any'}}`));

// Changed Type step written after Promote Headers / Split, like Power Query's type detection.
function autoTypes(prevName, table, names) {
  const pairs = detectTableTypes(table, names).filter(([, t]) => t !== 'table');
  if (!pairs.length) return [];
  return [{ base: 'Changed Type', expr: `Table.TransformColumnTypes(${prevName},${typeList(pairs)})` }];
}

const cols = (names) => mTextList(names);

// value typed in a dialog -> M literal matching the column type
export function literalFor(text, type) {
  const s = String(text ?? '');
  if (s.trim().toLowerCase() === 'null') return 'null';
  if (['number', 'int64', 'currency', 'percentage'].includes(type)) {
    const n = Number(s.trim().replace(/,/g, ''));
    if (s.trim() !== '' && !Number.isNaN(n)) return String(n);
  }
  if (type === 'date') {
    const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s.trim());
    if (m) return `#date(${+m[1]}, ${+m[2]}, ${+m[3]})`;
  }
  if (type === 'logical' && /^(true|false)$/i.test(s.trim())) return s.trim().toLowerCase();
  if (type === 'any-guess' && /^-?\d+(\.\d+)?$/.test(s.trim())) return s.trim();
  return mString(s);
}

const CONDITIONS = {
  equals: (c, v) => `${c} = ${v}`,
  notEquals: (c, v) => `${c} <> ${v}`,
  greater: (c, v) => `${c} > ${v}`,
  greaterOrEqual: (c, v) => `${c} >= ${v}`,
  less: (c, v) => `${c} < ${v}`,
  lessOrEqual: (c, v) => `${c} <= ${v}`,
  beginsWith: (c, v) => `Text.StartsWith(${c}, ${v})`,
  notBeginsWith: (c, v) => `not Text.StartsWith(${c}, ${v})`,
  endsWith: (c, v) => `Text.EndsWith(${c}, ${v})`,
  notEndsWith: (c, v) => `not Text.EndsWith(${c}, ${v})`,
  contains: (c, v) => `Text.Contains(${c}, ${v})`,
  notContains: (c, v) => `not Text.Contains(${c}, ${v})`,
};

export const CONDITION_LABELS = {
  equals: 'equals',
  notEquals: 'does not equal',
  greater: 'is greater than',
  greaterOrEqual: 'is greater than or equal to',
  less: 'is less than',
  lessOrEqual: 'is less than or equal to',
  beginsWith: 'begins with',
  notBeginsWith: 'does not begin with',
  endsWith: 'ends with',
  notEndsWith: 'does not end with',
  contains: 'contains',
  notContains: 'does not contain',
};

export const TEXT_CONDITIONS = ['equals', 'notEquals', 'beginsWith', 'notBeginsWith', 'endsWith', 'notEndsWith', 'contains', 'notContains'];
export const NUMBER_CONDITIONS = ['equals', 'notEquals', 'greater', 'greaterOrEqual', 'less', 'lessOrEqual'];

export function conditionExpr(op, field, valueLiteral) {
  return CONDITIONS[op](field, valueLiteral);
}

// ---- text / number / date transforms shared by Transform (in place) and Add Column (new column)

export const TEXT_TRANSFORMS = {
  lower: { label: 'lowercase', step: 'Lowercased Text', fn: 'Text.Lower', newName: 'Lowercased Text', type: 'text' },
  upper: { label: 'UPPERCASE', step: 'Uppercased Text', fn: 'Text.Upper', newName: 'Uppercased Text', type: 'text' },
  proper: { label: 'Capitalize Each Word', step: 'Capitalized Each Word', fn: 'Text.Proper', newName: 'Capitalized Each Word', type: 'text' },
  trim: { label: 'Trim', step: 'Trimmed Text', fn: 'Text.Trim', newName: 'Trimmed Text', type: 'text' },
  clean: { label: 'Clean', step: 'Cleaned Text', fn: 'Text.Clean', newName: 'Cleaned Text', type: 'text' },
  length: { label: 'Length', step: 'Calculated Text Length', fn: 'Text.Length', newName: 'Length', type: 'int64', inserted: 'Inserted Text Length' },
};

export const DATE_TRANSFORMS = {
  year: { label: 'Year', step: 'Extracted Year', fn: 'Date.Year', newName: 'Year', type: 'int64', inserted: 'Inserted Year' },
  quarter: { label: 'Quarter of Year', step: 'Calculated Quarter', fn: 'Date.QuarterOfYear', newName: 'Quarter', type: 'int64', inserted: 'Inserted Quarter' },
  month: { label: 'Month', step: 'Extracted Month', fn: 'Date.Month', newName: 'Month', type: 'int64', inserted: 'Inserted Month' },
  monthName: { label: 'Name of Month', step: 'Extracted Month Name', fn: 'Date.MonthName', newName: 'Month Name', type: 'text', inserted: 'Inserted Month Name' },
  startOfMonth: { label: 'Start of Month', step: 'Calculated Start of Month', fn: 'Date.StartOfMonth', newName: 'Start of Month', type: 'date', inserted: 'Inserted Start of Month' },
  endOfMonth: { label: 'End of Month', step: 'Calculated End of Month', fn: 'Date.EndOfMonth', newName: 'End of Month', type: 'date', inserted: 'Inserted End of Month' },
  day: { label: 'Day', step: 'Extracted Day', fn: 'Date.Day', newName: 'Day', type: 'int64', inserted: 'Inserted Day' },
  dayName: { label: 'Name of Day', step: 'Extracted Day Name', fn: 'Date.DayOfWeekName', newName: 'Day Name', type: 'text', inserted: 'Inserted Day Name' },
  weekOfYear: { label: 'Week of Year', step: 'Calculated Week of Year', fn: 'Date.WeekOfYear', newName: 'Week of Year', type: 'int64', inserted: 'Inserted Week of Year' },
};

export const ROUND_TRANSFORMS = {
  roundUp: { label: 'Round Up', step: 'Rounded Up', body: (x) => `Number.RoundUp(${x})`, newName: 'Round Up', type: 'int64', inserted: 'Inserted Round Up' },
  roundDown: { label: 'Round Down', step: 'Rounded Down', body: (x) => `Number.RoundDown(${x})`, newName: 'Round Down', type: 'int64', inserted: 'Inserted Round Down' },
};

export const STANDARD_OPS = {
  add: { label: 'Add', step: 'Added to Column', sym: '+', newName: 'Addition', inserted: 'Inserted Addition' },
  multiply: { label: 'Multiply', step: 'Multiplied Column', sym: '*', newName: 'Multiplication', inserted: 'Inserted Multiplication' },
  subtract: { label: 'Subtract', step: 'Subtracted from Column', sym: '-', newName: 'Subtraction', inserted: 'Inserted Subtraction' },
  divide: { label: 'Divide', step: 'Divided Column', sym: '/', newName: 'Division', inserted: 'Inserted Division' },
};

function freeName(table, base) {
  const names = table.names;
  if (!names.includes(base)) return base;
  let i = 1;
  while (names.includes(`${base}.${i}`)) i++;
  return `${base}.${i}`;
}

const transformEach = (prev, names, fnText, type) =>
  `Table.TransformColumns(${prev},${mList(names.map((n) => `{${mString(n)}, ${fnText}, ${TYPE_M[type] || 'type any'}}`))})`;

// ---------------- operations

export const OPS = {
  promoteHeaders({ prev, table }) {
    const promoted = { base: 'Promoted Headers', expr: `Table.PromoteHeaders(${prev}, [PromoteAllScalars=true])` };
    return { steps: [promoted], thenAutoType: true, table };
  },
  demoteHeaders({ prev }) {
    return { steps: [{ base: 'Demoted Headers', expr: `Table.DemoteHeaders(${prev})` }] };
  },
  changeType({ prev, selected, args }) {
    const pairs = selected.map((n) => [n, args.type]);
    if (args.culture) {
      return { steps: [{ base: 'Changed Type with Locale', expr: `Table.TransformColumnTypes(${prev}, ${typeList(pairs)}, ${mString(args.culture)})` }] };
    }
    return { steps: [{ base: 'Changed Type', expr: `Table.TransformColumnTypes(${prev},${typeList(pairs)})` }] };
  },
  detectType({ prev, table, selected }) {
    const names = selected.length ? selected : table.names;
    return { steps: autoTypes(prev, table, names) };
  },
  chooseColumns({ prev, args }) {
    return { steps: [{ base: 'Removed Other Columns', expr: `Table.SelectColumns(${prev},${cols(args.columns)})` }] };
  },
  removeColumns({ prev, selected }) {
    return { steps: [{ base: 'Removed Columns', expr: `Table.RemoveColumns(${prev},${cols(selected)})` }] };
  },
  removeOtherColumns({ prev, selected }) {
    return { steps: [{ base: 'Removed Other Columns', expr: `Table.SelectColumns(${prev},${cols(selected)})` }] };
  },
  rename({ prev, args }) {
    return { steps: [{ base: 'Renamed Columns', expr: `Table.RenameColumns(${prev},{{${mString(args.from)}, ${mString(args.to)}}})` }] };
  },
  duplicateColumn({ prev, table, selected }) {
    const c = selected[0];
    return { steps: [{ base: 'Duplicated Column', expr: `Table.DuplicateColumn(${prev}, ${mString(c)}, ${mString(freeName(table, `${c} - Copy`))})` }] };
  },
  reorder({ prev, args }) {
    return { steps: [{ base: 'Reordered Columns', expr: `Table.ReorderColumns(${prev},${cols(args.order)})` }] };
  },
  keepTopRows({ prev, args }) {
    return { steps: [{ base: 'Kept First Rows', expr: `Table.FirstN(${prev},${Number(args.n)})` }] };
  },
  removeTopRows({ prev, args }) {
    return { steps: [{ base: 'Removed Top Rows', expr: `Table.Skip(${prev},${Number(args.n)})` }] };
  },
  removeBottomRows({ prev, args }) {
    return { steps: [{ base: 'Removed Bottom Rows', expr: `Table.RemoveLastN(${prev},${Number(args.n)})` }] };
  },
  removeDuplicates({ prev, table, selected }) {
    const names = selected.length ? selected : table.names;
    const all = names.length === table.names.length;
    return { steps: [{ base: 'Removed Duplicates', expr: all ? `Table.Distinct(${prev})` : `Table.Distinct(${prev}, ${cols(names)})` }] };
  },
  removeBlankRows({ prev }) {
    return { steps: [{ base: 'Removed Blank Rows', expr: `Table.SelectRows(${prev}, each not List.IsEmpty(List.RemoveMatchingItems(Record.FieldValues(_), {"", null})))` }] };
  },
  removeErrors({ prev, table, selected }) {
    const names = selected.length ? selected : table.names;
    return { steps: [{ base: 'Removed Errors', expr: `Table.RemoveRowsWithErrors(${prev}, ${cols(names)})` }] };
  },
  keepErrors({ prev, table, selected }) {
    const names = selected.length ? selected : table.names;
    return { steps: [{ base: 'Kept Errors', expr: `Table.SelectRowsWithErrors(${prev}, ${cols(names)})` }] };
  },
  replaceErrors({ prev, selected, args, table }) {
    const t = table.columns[table.col(selected[0])]?.type;
    return { steps: [{ base: 'Replaced Errors', expr: `Table.ReplaceErrorValues(${prev}, ${mList(selected.map((n) => `{${mString(n)}, ${literalFor(args.value, t)}}`))})` }] };
  },
  sort({ prev, selected, args }) {
    return { steps: [{ base: 'Sorted Rows', expr: `Table.Sort(${prev},{{${mString(selected[0])}, Order.${args.desc ? 'Descending' : 'Ascending'}}})` }] };
  },
  filterValues({ prev, selected, args }) {
    // args: { keep: [values], exclude: [values], useExclude }
    const f = mField(selected[0]);
    const list = args.useExclude ? args.exclude : args.keep;
    const op = args.useExclude ? '<>' : '=';
    const join = args.useExclude ? ' and ' : ' or ';
    const parts = list.map((v) => `${f} ${op} ${mLiteral(v)}`);
    const body = parts.length === 1 ? `(${parts[0]})` : `(${parts.join(join)})`;
    return { steps: [{ base: 'Filtered Rows', expr: `Table.SelectRows(${prev}, each ${body})` }] };
  },
  filterCondition({ prev, selected, args, table }) {
    const f = mField(selected[0]);
    const t = table.columns[table.col(selected[0])]?.type;
    const parts = args.rules.filter((r) => r.op).map((r) => conditionExpr(r.op, f, literalFor(r.value, t)));
    const body = parts.length > 1 ? `${parts[0]} ${args.join} ${parts[1]}` : parts[0];
    return { steps: [{ base: 'Filtered Rows', expr: `Table.SelectRows(${prev}, each ${body})` }] };
  },
  removeEmpty({ prev, selected }) {
    const f = mField(selected[0]);
    return { steps: [{ base: 'Filtered Rows', expr: `Table.SelectRows(${prev}, each ${f} <> null and ${f} <> "")` }] };
  },
  replaceValues({ prev, selected, args, table }) {
    const t = table.columns[table.col(selected[0])]?.type;
    const textual = t === 'text' || t === 'any';
    const useText = textual && !args.matchEntire;
    const find = textual ? (args.find.trim().toLowerCase() === 'null' ? 'null' : mString(args.find)) : literalFor(args.find, t);
    const repl = textual ? (args.replace.trim().toLowerCase() === 'null' ? 'null' : mString(args.replace)) : literalFor(args.replace, t);
    return {
      steps: [{ base: 'Replaced Value', expr: `Table.ReplaceValue(${prev},${find},${repl},Replacer.Replace${useText ? 'Text' : 'Value'},${cols(selected)})` }],
    };
  },
  fillDown({ prev, selected }) {
    return { steps: [{ base: 'Filled Down', expr: `Table.FillDown(${prev},${cols(selected)})` }] };
  },
  fillUp({ prev, selected }) {
    return { steps: [{ base: 'Filled Up', expr: `Table.FillUp(${prev},${cols(selected)})` }] };
  },
  splitDelimiter({ prev, table, selected, args }) {
    const c = selected[0];
    const i = table.col(c);
    const d = args.delimiter;
    let splitter;
    let count;
    if (args.at === 'left' || args.at === 'right') {
      splitter = `Splitter.SplitTextByEachDelimiter({${mString(d)}}, QuoteStyle.Csv, ${args.at === 'right'})`;
      count = 2;
    } else {
      splitter = `Splitter.SplitTextByDelimiter(${mString(d)}, QuoteStyle.Csv)`;
      count = Math.max(1, ...table.rows.map((r) => (typeof r[i] === 'string' ? r[i].split(d).length : 1)));
    }
    const names = Array.from({ length: count }, (_, k) => `${c}.${k + 1}`);
    return { steps: [{ base: 'Split Column by Delimiter', expr: `Table.SplitColumn(${prev}, ${mString(c)}, ${splitter}, ${cols(names)})` }], thenAutoType: names };
  },
  mergeColumns({ prev, selected, args }) {
    return {
      steps: [{ base: 'Merged Columns', expr: `Table.CombineColumns(${prev},${cols(selected)},Combiner.CombineTextByDelimiter(${mString(args.separator)}, QuoteStyle.None),${mString(args.name || 'Merged')})` }],
    };
  },
  mergeColumnsNew({ prev, table, selected, args }) {
    const parts = selected.map((n) => (table.columns[table.col(n)].type === 'text' ? mField(n) : `Text.From(${mField(n)})`));
    return {
      steps: [{ base: 'Inserted Merged Column', expr: `Table.AddColumn(${prev}, ${mString(args.name || 'Merged')}, each Text.Combine({${parts.join(', ')}}, ${mString(args.separator)}), type text)` }],
    };
  },
  textTransform({ prev, table, selected, args }) {
    const t = TEXT_TRANSFORMS[args.kind];
    if (args.asNew) {
      return { steps: [{ base: t.inserted || `Inserted ${t.step}`, expr: `Table.AddColumn(${prev}, ${mString(freeName(table, t.newName))}, each ${t.fn}(${mField(selected[0])}), ${TYPE_M[t.type]})` }] };
    }
    return { steps: [{ base: t.step, expr: transformEach(prev, selected, t.fn, t.type) }] };
  },
  prefixSuffix({ prev, selected, args }) {
    const body = args.kind === 'prefix' ? `each ${mString(args.value)} & _` : `each _ & ${mString(args.value)}`;
    return { steps: [{ base: args.kind === 'prefix' ? 'Added Prefix' : 'Added Suffix', expr: transformEach(prev, selected, body, 'text') }] };
  },
  extract({ prev, table, selected, args }) {
    // kind: first, last, range, before, after, between
    const x = args.asNew ? mField(selected[0]) : '_';
    const s = mString;
    const map = {
      first: [`Text.Start(${x}, ${Number(args.count)})`, 'Extracted First Characters', 'First Characters'],
      last: [`Text.End(${x}, ${Number(args.count)})`, 'Extracted Last Characters', 'Last Characters'],
      range: [`Text.Middle(${x}, ${Number(args.start)}, ${Number(args.count)})`, 'Extracted Text Range', 'Text Range'],
      before: [`Text.BeforeDelimiter(${x}, ${s(args.delimiter)})`, 'Extracted Text Before Delimiter', 'Text Before Delimiter'],
      after: [`Text.AfterDelimiter(${x}, ${s(args.delimiter)})`, 'Extracted Text After Delimiter', 'Text After Delimiter'],
      between: [`Text.BetweenDelimiters(${x}, ${s(args.delimiter)}, ${s(args.end)})`, 'Extracted Text Between Delimiters', 'Text Between Delimiters'],
    };
    const [body, step, newName] = map[args.kind];
    if (args.asNew) {
      return { steps: [{ base: `Inserted ${newName}`, expr: `Table.AddColumn(${prev}, ${mString(freeName(table, newName))}, each ${body}, type text)` }] };
    }
    return { steps: [{ base: step, expr: transformEach(prev, selected, `each ${body}`, 'text') }] };
  },
  dateTransform({ prev, table, selected, args }) {
    const t = DATE_TRANSFORMS[args.kind];
    if (args.asNew) {
      return { steps: [{ base: t.inserted, expr: `Table.AddColumn(${prev}, ${mString(freeName(table, t.newName))}, each ${t.fn}(${mField(selected[0])}), ${TYPE_M[t.type]})` }] };
    }
    return { steps: [{ base: t.step, expr: transformEach(prev, selected, t.fn, t.type) }] };
  },
  round({ prev, table, selected, args }) {
    if (args.kind === 'round') {
      const d = Number(args.digits || 0);
      if (args.asNew) {
        return { steps: [{ base: 'Inserted Rounding', expr: `Table.AddColumn(${prev}, ${mString(freeName(table, 'Round'))}, each Number.Round(${mField(selected[0])}, ${d}), type number)` }] };
      }
      return { steps: [{ base: 'Rounded Off', expr: transformEach(prev, selected, `each Number.Round(_, ${d})`, 'number') }] };
    }
    const t = ROUND_TRANSFORMS[args.kind];
    if (args.asNew) {
      return { steps: [{ base: t.inserted, expr: `Table.AddColumn(${prev}, ${mString(freeName(table, t.newName))}, each ${t.body(mField(selected[0]))}, Int64.Type)` }] };
    }
    return { steps: [{ base: t.step, expr: transformEach(prev, selected, `each ${t.body('_')}`, 'int64') }] };
  },
  standard({ prev, table, selected, args }) {
    const t = STANDARD_OPS[args.kind];
    if (selected.length >= 2 && args.asNew) {
      const body = selected.map(mField).join(` ${t.sym} `);
      return { steps: [{ base: t.inserted, expr: `Table.AddColumn(${prev}, ${mString(freeName(table, t.newName))}, each ${body}, type number)` }] };
    }
    const v = literalFor(args.value, 'number');
    if (args.asNew) {
      return { steps: [{ base: t.inserted, expr: `Table.AddColumn(${prev}, ${mString(freeName(table, t.newName))}, each ${mField(selected[0])} ${t.sym} ${v}, type number)` }] };
    }
    return { steps: [{ base: t.step, expr: transformEach(prev, selected, `each _ ${t.sym} ${v}`, 'number') }] };
  },
  customColumn({ prev, args }) {
    const type = args.type && args.type !== 'any' ? `, ${TYPE_M[args.type]}` : '';
    return { steps: [{ base: 'Added Custom', expr: `Table.AddColumn(${prev}, ${mString(args.name)}, each ${args.formula.trim()}${type})` }] };
  },
  conditionalColumn({ prev, table, args }) {
    const out = (o) => (o.column ? mField(o.column) : literalFor(o.value, 'any-guess'));
    let body = '';
    for (const r of args.rules) {
      const t = table.columns[table.col(r.column)]?.type;
      body += `if ${conditionExpr(r.op, mField(r.column), literalFor(r.value, t))} then ${out(r.output)} else `;
    }
    body += out(args.otherwise);
    const type = args.type && args.type !== 'any' ? `, ${TYPE_M[args.type]}` : '';
    return { steps: [{ base: 'Added Conditional Column', expr: `Table.AddColumn(${prev}, ${mString(args.name)}, each ${body}${type})` }] };
  },
  indexColumn({ prev, table, args }) {
    return { steps: [{ base: 'Added Index', expr: `Table.AddIndexColumn(${prev}, ${mString(freeName(table, 'Index'))}, ${args.start ?? 0}, 1, Int64.Type)` }] };
  },
  unpivotOther({ prev, selected }) {
    return { steps: [{ base: 'Unpivoted Other Columns', expr: `Table.UnpivotOtherColumns(${prev}, ${cols(selected)}, "Attribute", "Value")` }] };
  },
  // Unpivot Columns on the selection: Power Query writes UnpivotOtherColumns with the columns it keeps
  unpivot({ prev, table, selected }) {
    const keep = table.names.filter((n) => !selected.includes(n));
    return { steps: [{ base: 'Unpivoted Columns', expr: `Table.UnpivotOtherColumns(${prev}, ${cols(keep)}, "Attribute", "Value")` }] };
  },
  unpivotOnly({ prev, selected }) {
    return { steps: [{ base: 'Unpivoted Only Selected Columns', expr: `Table.Unpivot(${prev}, ${cols(selected)}, "Attribute", "Value")` }] };
  },
  pivot({ prev, selected, args }) {
    const attr = selected[0];
    const agg = args.agg && args.agg !== 'none' ? `, List.${args.agg}` : '';
    return { steps: [{ base: 'Pivoted Column', expr: `Table.Pivot(${prev}, List.Distinct(${prev}${mField(attr)}), ${mString(attr)}, ${mString(args.values)}${agg})` }] };
  },
  groupBy({ prev, table, args }) {
    const aggs = args.aggs.map((a) => {
      const f = a.column ? mField(a.column) : '';
      const ctype = a.column ? table.columns[table.col(a.column)]?.type : null;
      const nullableOf = ctype && ctype !== 'any' ? `type nullable ${ctype === 'int64' || ctype === 'currency' || ctype === 'percentage' ? 'number' : ctype}` : 'type any';
      const body = {
        Sum: [`List.Sum(${f})`, 'type nullable number'],
        Average: [`List.Average(${f})`, 'type nullable number'],
        Median: [`List.Median(${f})`, 'type nullable number'],
        Min: [`List.Min(${f})`, nullableOf],
        Max: [`List.Max(${f})`, nullableOf],
        CountRows: ['Table.RowCount(_)', 'Int64.Type'],
        CountDistinct: ['Table.RowCount(Table.Distinct(_))', 'Int64.Type'],
        AllRows: ['_', 'type table'],
      }[a.op];
      return `{${mString(a.name)}, each ${body[0]}, ${body[1]}}`;
    });
    return { steps: [{ base: 'Grouped Rows', expr: `Table.Group(${prev}, ${cols(args.keys)}, ${mList(aggs)})` }] };
  },
  appendQueries({ prev, args }) {
    return { steps: [{ base: 'Appended Query', expr: `Table.Combine({${[prev, ...args.others.map(mName)].join(', ')}})` }] };
  },
  mergeQueries({ prev, args }) {
    return {
      steps: [{
        base: 'Merged Queries',
        expr: `Table.NestedJoin(${prev}, ${cols(args.leftKeys)}, ${mName(args.right)}, ${cols(args.rightKeys)}, ${mString(args.newColumn)}, JoinKind.${args.kind})`,
      }],
    };
  },
  expand({ prev, selected, args }) {
    const c = selected[0];
    const names = args.columns;
    const out = args.prefix ? names.map((n) => `${c}.${n}`) : names;
    return { steps: [{ base: `Expanded ${c}`, expr: `Table.ExpandTableColumn(${prev}, ${mString(c)}, ${cols(names)}, ${cols(out)})` }] };
  },
  // drill into a Table/Record cell (navigation), e.g. Source{[Item="Products",Kind="Sheet"]}[Data]
  drill({ prev, table, args }) {
    const { row, column } = args;
    const r = table.rows[row];
    const item = table.col('Item');
    const kind = table.col('Kind');
    if (item >= 0 && kind >= 0) {
      const base = `${r[item]}_${r[kind]}`.replace(/[^\p{L}\p{N}_]+/gu, '_');
      return { steps: [{ base, expr: `${prev}{[Item=${mString(r[item])},Kind=${mString(r[kind])}]}[${column}]` }], replaceName: true };
    }
    return { steps: [{ base: column, expr: `${prev}{${row}}[${column}]` }] };
  },
};

export { autoTypes };

// helper for the UI: a table is required for most operations
export const isTableValue = (v) => v instanceof MTable;
