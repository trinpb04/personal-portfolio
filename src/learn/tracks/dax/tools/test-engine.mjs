// Checks the DAX simulator against SQLite on the same data, plus a few hand-computed semantics.
// Run: node src/learn/tracks/dax/tools/test-engine.mjs [filter]
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import initSqlJs from 'sql.js';
import { createModel, runQuery, runMeasure, runColumn } from '../../../lib/dax/index.js';
import { grade } from '../../../lib/sql/grade.js';

const DIR = join(dirname(fileURLToPath(import.meta.url)), '..');
const json = JSON.parse(readFileSync(join(DIR, 'model.json'), 'utf8'));
const model = createModel(json);
const only = process.argv[2];

export async function sqlFromModel(modelJson) {
  const SQL = await initSqlJs();
  const db = new SQL.Database();
  for (const t of modelJson.tables) {
    const cols = t.columns.map((c) => `"${c.name}" ${c.type === 'int' || c.type === 'bool' ? 'INTEGER' : c.type === 'decimal' ? 'REAL' : 'TEXT'}`);
    db.run(`CREATE TABLE "${t.name}" (${cols.join(', ')})`);
    const stmt = db.prepare(`INSERT INTO "${t.name}" VALUES (${t.columns.map(() => '?').join(',')})`);
    for (const r of t.rows) stmt.run(r.map((v) => (typeof v === 'boolean' ? (v ? 1 : 0) : v)));
    stmt.free();
  }
  return (q) => {
    const r = db.exec(q)[0];
    return r ? { columns: r.columns, rows: r.values } : { columns: [], rows: [] };
  };
}

const sql = await sqlFromModel(json);

// Pairs of DAX query and equivalent SQL (rows compared in order).
const CASES = [
  ['sales by year', `EVALUATE SUMMARIZECOLUMNS('Date'[Year], "S", [Total Sales]) ORDER BY 'Date'[Year]`,
    `SELECT CAST(substr(OrderDate,1,4) AS INT), SUM(SalesAmount) FROM Sales GROUP BY 1 ORDER BY 1`],
  ['sales by category (one->many propagation)', `EVALUATE SUMMARIZECOLUMNS(Product[Category], "S", [Total Sales], "Q", [Total Quantity]) ORDER BY Product[Category]`,
    `SELECT p.Category, SUM(s.SalesAmount), SUM(s.Quantity) FROM Sales s JOIN Product p USING(ProductKey) GROUP BY 1 ORDER BY 1`],
  ['calculate boolean filter by year', `EVALUATE SUMMARIZECOLUMNS('Date'[Year], "S", CALCULATE([Total Sales], Product[Category] = "Điện tử", Sales[Channel] = "Web"))`,
    `SELECT CAST(substr(OrderDate,1,4) AS INT), SUM(SalesAmount) FROM Sales s JOIN Product p USING(ProductKey) WHERE p.Category='Điện tử' AND s.Channel='Web' GROUP BY 1 ORDER BY 1`],
  ['% of total ALL', `EVALUATE SUMMARIZECOLUMNS(Product[Category], "P", DIVIDE([Total Sales], CALCULATE([Total Sales], ALL(Product))))`,
    `SELECT p.Category, SUM(s.SalesAmount) * 1.0 / (SELECT SUM(SalesAmount) FROM Sales) FROM Sales s JOIN Product p USING(ProductKey) GROUP BY 1 ORDER BY 1`],
  ['% within category ALLEXCEPT-like', `EVALUATE SUMMARIZECOLUMNS(Product[Category], Product[Subcategory], "P", DIVIDE([Total Sales], CALCULATE([Total Sales], ALL(Product[Subcategory]))))`,
    `WITH x AS (SELECT p.Category c, p.Subcategory sc, SUM(s.SalesAmount) v FROM Sales s JOIN Product p USING(ProductKey) GROUP BY 1,2)
     SELECT c, sc, v * 1.0 / SUM(v) OVER (PARTITION BY c) FROM x ORDER BY 1,2`],
  ['YTD', `EVALUATE SUMMARIZECOLUMNS('Date'[YearMonth], "Y", TOTALYTD([Total Sales], 'Date'[Date])) ORDER BY 'Date'[YearMonth]`,
    `WITH m AS (SELECT substr(OrderDate,1,7) ym, SUM(SalesAmount) v FROM Sales GROUP BY 1)
     SELECT ym, SUM(v) OVER (PARTITION BY substr(ym,1,4) ORDER BY ym) FROM m ORDER BY 1`],
  ['same period last year (2025 months)', `EVALUATE SUMMARIZECOLUMNS('Date'[YearMonth], FILTER(ALL('Date'[Year]), 'Date'[Year] = 2025), "L", CALCULATE([Total Sales], SAMEPERIODLASTYEAR('Date'[Date])))`,
    `SELECT '2025' || substr(OrderDate,5,3), SUM(SalesAmount) FROM Sales WHERE OrderDate LIKE '2024%' GROUP BY 1 ORDER BY 1`],
  ['DATEADD -1 month at month level', `EVALUATE SUMMARIZECOLUMNS('Date'[YearMonth], "P", CALCULATE([Total Sales], DATEADD('Date'[Date], -1, MONTH)))`,
    `WITH m AS (SELECT substr(OrderDate,1,7) ym, SUM(SalesAmount) v FROM Sales GROUP BY 1)
     SELECT ym, prev FROM (SELECT ym, LAG(v) OVER (ORDER BY ym) prev FROM m) WHERE prev IS NOT NULL ORDER BY 1`],
  ['USERELATIONSHIP ship date', `EVALUATE SUMMARIZECOLUMNS('Date'[YearMonth], "S", CALCULATE([Total Sales], USERELATIONSHIP(Sales[ShipDate], 'Date'[Date])))`,
    `SELECT substr(ShipDate,1,7), SUM(SalesAmount) FROM Sales GROUP BY 1 ORDER BY 1`],
  ['CROSSFILTER both: customers per category', `EVALUATE SUMMARIZECOLUMNS(Product[Category], "C", CALCULATE(COUNTROWS(Customer), CROSSFILTER(Sales[CustomerKey], Customer[CustomerKey], BOTH)))`,
    `SELECT p.Category, COUNT(DISTINCT s.CustomerKey) FROM Sales s JOIN Product p USING(ProductKey) GROUP BY 1 ORDER BY 1`],
  ['customers without bidi = all', `EVALUATE SUMMARIZECOLUMNS(Product[Category], "C", COUNTROWS(Customer))`,
    `SELECT Category, (SELECT COUNT(*) FROM Customer) FROM Product GROUP BY 1 ORDER BY 1`],
  ['RANKX all products', `EVALUATE SUMMARIZECOLUMNS(Product[ProductName], "R", RANKX(ALL(Product[ProductName]), [Total Sales])) ORDER BY [R], Product[ProductName]`,
    `WITH x AS (SELECT p.ProductName n, SUM(s.SalesAmount) v FROM Sales s JOIN Product p USING(ProductKey) GROUP BY 1)
     SELECT n, RANK() OVER (ORDER BY v DESC) r FROM x ORDER BY r, n`],
  ['context transition count big customers', `EVALUATE SUMMARIZECOLUMNS('Date'[Year], "N", SUMX(VALUES(Customer[CustomerKey]), IF([Total Sales] > 5000000, 1)))`,
    `WITH x AS (SELECT substr(OrderDate,1,4) y, CustomerKey, SUM(SalesAmount) v FROM Sales GROUP BY 1,2) SELECT CAST(y AS INT), COUNT(*) FROM x WHERE v > 5000000 GROUP BY 1 ORDER BY 1`],
  ['rolling 3 months', `EVALUATE SUMMARIZECOLUMNS('Date'[YearMonth], "R", CALCULATE([Total Sales], DATESINPERIOD('Date'[Date], MAX('Date'[Date]), -3, MONTH)))`,
    `WITH m AS (SELECT substr(OrderDate,1,7) ym, SUM(SalesAmount) v FROM Sales GROUP BY 1)
     SELECT ym, SUM(v) OVER (ORDER BY ym ROWS BETWEEN 2 PRECEDING AND CURRENT ROW) FROM m ORDER BY 1`],
  ['semi-additive stock by year', `EVALUATE SUMMARIZECOLUMNS('Date'[Year], "S", CALCULATE(SUM(Stock[OnHand]), LASTDATE('Date'[Date])))`,
    `SELECT CAST(substr(Date,1,4) AS INT), SUM(OnHand) FROM Stock WHERE substr(Date,6,5) = '12-31' GROUP BY 1 ORDER BY 1`],
  ['TREATAS target by category', `EVALUATE SUMMARIZECOLUMNS(Product[Category], "T", CALCULATE(SUM(Target[TargetAmount]), TREATAS(VALUES(Product[Category]), Target[Category])))`,
    `SELECT Category, SUM(TargetAmount) FROM Target GROUP BY 1 ORDER BY 1`],
  ['FILTER(ALL(Sales)) ignores dimension filters', `EVALUATE SUMMARIZECOLUMNS(Product[Category], "B", CALCULATE([Total Sales], FILTER(ALL(Sales), Sales[Quantity] >= 3)))`,
    `SELECT Category, (SELECT SUM(SalesAmount) FROM Sales WHERE Quantity >= 3) FROM Product GROUP BY 1 ORDER BY 1`],
  ['FILTER(Sales) keeps them', `EVALUATE SUMMARIZECOLUMNS(Product[Category], "B", CALCULATE([Total Sales], FILTER(Sales, Sales[Quantity] >= 3)))`,
    `SELECT p.Category, SUM(SalesAmount) FROM Sales s JOIN Product p USING(ProductKey) WHERE Quantity >= 3 GROUP BY 1 ORDER BY 1`],
  ['average order value', `EVALUATE SUMMARIZECOLUMNS(Sales[Channel], "A", AVERAGEX(VALUES(Sales[OrderID]), [Total Sales]))`,
    `WITH o AS (SELECT Channel, OrderID, SUM(SalesAmount) v FROM Sales GROUP BY 1,2) SELECT Channel, AVG(v) FROM o GROUP BY 1 ORDER BY 1`],
  ['SUMX margin with RELATED', `EVALUATE SUMMARIZECOLUMNS('Date'[Year], "M", SUMX(Sales, Sales[Quantity] * (RELATED(Product[ListPrice]) - RELATED(Product[UnitCost]))))`,
    `SELECT CAST(substr(OrderDate,1,4) AS INT), SUM(Quantity * (ListPrice - UnitCost)) FROM Sales s JOIN Product p USING(ProductKey) GROUP BY 1 ORDER BY 1`],
  ['new customers (first purchase in period)', `DEFINE MEASURE Sales[New] = COUNTROWS(FILTER(VALUES(Sales[CustomerKey]), CALCULATE(MIN(Sales[OrderDate]), ALL('Date')) >= MIN('Date'[Date])))
     EVALUATE SUMMARIZECOLUMNS('Date'[YearMonth], "N", [New])`,
    `WITH f AS (SELECT CustomerKey, MIN(OrderDate) d FROM Sales GROUP BY 1) SELECT substr(d,1,7), COUNT(*) FROM f GROUP BY 1 ORDER BY 1`],
  ['TOPN 3 products + ties semantics', `EVALUATE TOPN(3, ADDCOLUMNS(VALUES(Product[ProductName]), "S", [Total Sales]), [S], DESC) ORDER BY [S] DESC`,
    `SELECT p.ProductName, SUM(SalesAmount) v FROM Sales s JOIN Product p USING(ProductKey) GROUP BY 1 ORDER BY v DESC LIMIT 3`],
  ['DISTINCTCOUNT and ratio', `EVALUATE SUMMARIZECOLUMNS(Customer[Region], "O", DIVIDE([Order Count], DISTINCTCOUNT(Sales[CustomerKey])))`,
    `SELECT c.Region, COUNT(DISTINCT OrderID) * 1.0 / COUNT(DISTINCT s.CustomerKey) FROM Sales s JOIN Customer c USING(CustomerKey) GROUP BY 1 ORDER BY 1`],
  ['target vs actual by month (relationship on MonthStart)', `EVALUATE SUMMARIZECOLUMNS('Date'[YearMonth], FILTER(ALL('Date'[Year]), 'Date'[Year] = 2025), "T", SUM(Target[TargetAmount]))`,
    `SELECT substr(MonthStart,1,7), SUM(TargetAmount) FROM Target WHERE MonthStart LIKE '2025%' GROUP BY 1 ORDER BY 1`],
  ['returned share KEEPFILTERS', `EVALUATE SUMMARIZECOLUMNS(Sales[Status], "S", CALCULATE([Total Sales], KEEPFILTERS(Sales[Status] = "Trả hàng")))`,
    `SELECT Status, SUM(SalesAmount) FROM Sales WHERE Status = 'Trả hàng' GROUP BY 1`],
  ['override without KEEPFILTERS', `EVALUATE SUMMARIZECOLUMNS(Sales[Status], "S", CALCULATE([Total Sales], Sales[Status] = "Trả hàng"))`,
    `SELECT Status, (SELECT SUM(SalesAmount) FROM Sales WHERE Status = 'Trả hàng') FROM Sales GROUP BY 1 ORDER BY 1`],
];

let fails = 0;
for (const [name, dax, q] of CASES) {
  if (only && !name.includes(only)) continue;
  let got;
  try {
    got = runQuery(model, dax).results[0];
  } catch (e) {
    console.log(`FAIL ${name}: ${e.message}`);
    fails++;
    continue;
  }
  const want = sql(q);
  const g = grade(got, want, { ordered: false });
  if (!g.ok) {
    fails++;
    console.log(`FAIL ${name}: ${g.detail} got=${JSON.stringify(g.got ?? got.rows.slice(0, 4))} want=${JSON.stringify(g.want ?? want.rows.slice(0, 4))}`);
  } else console.log(`ok   ${name} (${got.rows.length} rows)`);
}

// ---- matrix / scope / ALLSELECTED semantics (hand-checked shapes)
const sem = [];
const m1 = runMeasure(model, 'Pct = DIVIDE([Total Sales], CALCULATE([Total Sales], ALLSELECTED(Product)))', {
  rows: ['Product[Category]'], filters: ['Product[Category] IN { "Điện tử", "Nhà cửa" }'], total: true,
});
const pcts = m1.matrix.rows.map((r) => r.values[0]);
sem.push(['ALLSELECTED sums to 1 within selection', Math.abs(pcts[0] + pcts[1] - 1) < 1e-9 && pcts[2] === 1]);
const m2 = runMeasure(model, 'Lvl = IF(ISINSCOPE(\'Date\'[Month]), "month", IF(ISINSCOPE(\'Date\'[Year]), "year", "total"))', {
  rows: ["'Date'[Year]", "'Date'[Month]"], subtotals: true,
});
const lv = m2.matrix.rows;
sem.push(['ISINSCOPE levels', lv[0].values[0] === 'year' && lv[1].values[0] === 'month' && lv[lv.length - 1].values[0] === 'total' && lv[1].keys[1] === 'Tháng 1' && lv[2].keys[1] === 'Tháng 2']);
let err = '';
try {
  runMeasure(model, 'Bad = Sales[Quantity] * 2', { rows: ["'Date'[Year]"] });
} catch (e) {
  err = e.message;
}
sem.push(['naked column error', /ngữ cảnh dòng/.test(err)]);
const c1 = runColumn(model, 'Sales[Margin] = Sales[SalesAmount] - Sales[TotalCost]', { table: 'Sales', show: ['SalesKey'] });
const tot = c1.values.reduce((a, b) => a + b, 0);
const want = sql('SELECT SUM(SalesAmount - TotalCost) FROM Sales').rows[0][0];
sem.push(['calculated column', tot === want]);
const c2 = runColumn(model, 'Customer[Spend] = CALCULATE(SUM(Sales[SalesAmount]))', { table: 'Customer' });
const spendSql = sql('SELECT c.CustomerKey, SUM(s.SalesAmount) FROM Customer c LEFT JOIN Sales s USING(CustomerKey) GROUP BY 1 ORDER BY 1').rows;
sem.push(['calculated column context transition', spendSql.every(([k, v], i) => c2.values[i] === v && model.table('Customer').rows[i][0] === k)]);
const c3 = runColumn(model, 'Customer[NoCalc] = SUM(Sales[SalesAmount])', { table: 'Customer' });
sem.push(['no transition without CALCULATE', c3.values.every((v) => v === sql('SELECT SUM(SalesAmount) FROM Sales').rows[0][0])]);
const q1 = runQuery(model, 'EVALUATE { BLANK() + 1, 5 * BLANK(), DIVIDE(1, 0), IF(BLANK() = 0, "eq", "ne"), FORMAT(0.1234, "0.0%"), FORMAT(DATE(2025, 3, 9), "mmm yyyy") }').results[0].rows.map((r) => r[0]);
sem.push(['blank arithmetic & format', JSON.stringify(q1) === JSON.stringify([1, null, null, 'eq', '12.3%', 'Mar 2025'])]);
for (const [n, ok] of sem) {
  if (only && !n.includes(only)) continue;
  if (!ok) fails++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${n}`);
}
console.log(fails ? `\n${fails} failure(s)` : '\nall engine checks ok');
process.exit(fails ? 1 : 0);
