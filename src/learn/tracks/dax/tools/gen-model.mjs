// Generates the star-schema model for the DAX track (deterministic, seeded).
// Run:  node src/learn/tracks/dax/tools/gen-model.mjs
// Writes ../model.json: tables (Sales, Product, Customer, Date, Stock, Target), relationships, base measures.

import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'model.json');

let seed = 20261218;
function rand() {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const randInt = (a, b) => a + Math.floor(rand() * (b - a + 1));
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
function weighted(pairs) {
  const total = pairs.reduce((s, [, w]) => s + w, 0);
  let r = rand() * total;
  for (const [v, w] of pairs) if ((r -= w) < 0) return v;
  return pairs[pairs.length - 1][0];
}
function poisson(lambda) {
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= rand();
  } while (p > L);
  return k - 1;
}

const pad = (n) => String(n).padStart(2, '0');
const DAY = 86400000;
const day = (s) => new Date(`${s}T00:00:00Z`);
const fmt = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const addDays = (d, n) => new Date(d.getTime() + n * DAY);
const START = day('2024-01-01');
const END = day('2025-12-31');

// ---------------- Product ----------------
const SUB = {
  'Thời trang nam': 'Thời trang', 'Thời trang nữ': 'Thời trang', 'Giày dép': 'Thời trang',
  'Điện thoại & phụ kiện': 'Điện tử', 'Âm thanh': 'Điện tử',
  'Nhà bếp': 'Nhà cửa', 'Trang trí': 'Nhà cửa',
};
const P = [
  ['Áo thun cotton basic', 'Thời trang nam', 149000, 87000, 1, '2023-03-10', 2.2],
  ['Áo sơ mi oxford', 'Thời trang nam', 329000, 220000, 1, '2023-08-07', 1.3],
  ['Quần jean slim', 'Thời trang nam', 459000, 262000, 1, '2025-01-04', 1.6],
  ['Áo khoác gió', 'Thời trang nam', 529000, 334000, 0, '2023-09-06', 0.9],
  ['Váy liền thân hoa nhí', 'Thời trang nữ', 399000, 258000, 1, '2025-04-04', 1.4],
  ['Áo len cổ lọ', 'Thời trang nữ', 359000, 226000, 1, '2023-12-04', 1.0],
  ['Chân váy xếp ly', 'Thời trang nữ', 289000, 150000, 1, '2024-02-16', 1.2],
  ['Áo thun nữ croptop', 'Thời trang nữ', 169000, 89000, 1, '2023-08-11', 1.9],
  ['Giày sneaker trắng', 'Giày dép', 690000, 426000, 1, '2025-05-04', 1.5],
  ['Dép quai ngang', 'Giày dép', 129000, 90000, 1, '2023-09-09', 1.7],
  ['Giày tây da bò', 'Giày dép', 1250000, 726000, 1, '2024-07-30', 0.6],
  ['Ốp lưng silicon', 'Điện thoại & phụ kiện', 89000, 49000, 1, '2023-04-12', 2.4],
  ['Cáp sạc USB-C 1m', 'Điện thoại & phụ kiện', 99000, 66000, 1, '2023-08-22', 2.6],
  ['Sạc nhanh 33W', 'Điện thoại & phụ kiện', 349000, 224000, 1, '2024-10-05', 1.4],
  ['Pin dự phòng 10000mAh', 'Điện thoại & phụ kiện', 459000, 283000, 1, '2023-10-21', 1.2],
  ['Giá đỡ điện thoại', 'Điện thoại & phụ kiện', 119000, 78000, 1, '2024-01-27', 1.3],
  ['Tai nghe bluetooth', 'Âm thanh', 890000, 516000, 1, '2025-04-25', 1.3],
  ['Loa bluetooth mini', 'Âm thanh', 650000, 358000, 1, '2025-03-16', 0.9],
  ['Tai nghe chụp tai', 'Âm thanh', 1590000, 860000, 1, '2023-10-08', 0.5],
  ['Micro thu âm USB', 'Âm thanh', 1190000, 701000, 0, '2024-03-26', 0.4],
  ['Nồi chiên không dầu 5L', 'Nhà bếp', 1690000, 879000, 1, '2025-06-14', 0.8],
  ['Bộ dao inox 5 món', 'Nhà bếp', 459000, 264000, 1, '2024-10-16', 0.7],
  ['Chảo chống dính 26cm', 'Nhà bếp', 329000, 165000, 1, '2025-01-28', 1.1],
  ['Máy xay sinh tố', 'Nhà bếp', 790000, 524000, 1, '2024-08-06', 0.7],
  ['Bình giữ nhiệt 500ml', 'Nhà bếp', 249000, 140000, 1, '2023-12-28', 1.5],
  ['Đèn ngủ gỗ', 'Trang trí', 279000, 150000, 1, '2023-12-26', 1.0],
  ['Khung ảnh để bàn', 'Trang trí', 99000, 61000, 1, '2023-11-29', 1.2],
  ['Thảm trải sàn', 'Trang trí', 590000, 363000, 1, '2024-01-08', 0.6],
  ['Cây giả để bàn', 'Trang trí', 159000, 105000, 1, '2023-10-12', 0.9],
  ['Nến thơm', 'Trang trí', 129000, 69000, 1, '2023-07-11', 1.6],
  ['Đồng hồ treo tường', 'Trang trí', 349000, 223000, 0, '2024-08-15', 0.5],
  ['Kệ gỗ treo tường', 'Trang trí', 419000, 285000, 1, '2023-06-07', 0.6],
];
const products = P.map(([name, sub, price, cost, active, launch, pop], i) => ({
  key: i + 1, name, sub, cat: SUB[sub], price, cost, active: !!active, launch, pop,
  stopAfter: active ? null : '2025-06-30',
}));

// ---------------- Customer ----------------
const FAMILY = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Phan', 'Vũ', 'Võ', 'Đặng', 'Bùi', 'Đỗ', 'Hồ', 'Ngô', 'Dương', 'Lý'];
const MIDDLE = ['Văn', 'Thị', 'Minh', 'Ngọc', 'Thanh', 'Gia', 'Hoàng', 'Quốc', 'Thu', 'Đức', 'Khánh', 'Bảo'];
const GIVEN = ['An', 'Bình', 'Châu', 'Dũng', 'Giang', 'Hà', 'Hải', 'Hạnh', 'Hiếu', 'Hoa', 'Hùng', 'Huy', 'Khoa', 'Lan', 'Linh', 'Long', 'Mai', 'Nam', 'Ngân', 'Nhi', 'Phát', 'Phúc', 'Quân', 'Quỳnh', 'Sơn', 'Tâm', 'Thảo', 'Trang', 'Trí', 'Tú', 'Uyên', 'Vy', 'Yến'];
const CITY = [['TP.HCM', 34], ['Hà Nội', 30], ['Đà Nẵng', 10], ['Hải Phòng', 7], ['Cần Thơ', 7], ['Huế', 6], ['Nha Trang', 6]];
const REGION = { 'Hà Nội': 'Miền Bắc', 'Hải Phòng': 'Miền Bắc', 'Đà Nẵng': 'Miền Trung', 'Huế': 'Miền Trung', 'Nha Trang': 'Miền Trung', 'TP.HCM': 'Miền Nam', 'Cần Thơ': 'Miền Nam' };
const usedNames = new Set();
const customers = [];
for (let i = 1; i <= 140; i++) {
  let name;
  do name = `${pick(FAMILY)} ${pick(MIDDLE)} ${pick(GIVEN)}`;
  while (usedNames.has(name));
  usedNames.add(name);
  const city = weighted(CITY);
  const vip = rand() < 0.1;
  const signup = i <= 55 ? addDays(day('2023-05-01'), randInt(0, 240)) : addDays(day('2024-01-01'), randInt(0, 680));
  const silent = rand() < 0.07;
  const churn = rand() < 0.25 ? addDays(signup, randInt(150, 500)) : null;
  customers.push({
    key: i, name, city, region: REGION[city], segment: vip ? 'VIP' : 'Thường', signup: fmt(signup),
    weight: silent ? 0 : (vip ? 3.5 : 1) * (0.3 + rand() * 1.3), churn,
  });
}

// ---------------- Sales ----------------
const SEASON = [1.25, 0.85, 0.9, 0.95, 1.0, 1.0, 0.9, 1.0, 1.0, 1.05, 1.4, 1.45];
const sales = [];
const orders = [];
let orderSeq = { 2024: 0, 2025: 0 };
for (let d = START; d <= END; d = addDays(d, 1)) {
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth();
  const weekend = d.getUTCDay() === 0 || d.getUTCDay() === 6;
  const lambda = (y === 2024 ? 1.12 : 1.45) * SEASON[m] * (weekend ? 1.25 : 0.92);
  const n = poisson(lambda);
  for (let k = 0; k < n; k++) {
    const pool = customers.filter((c) => c.weight > 0 && day(c.signup) <= d && (!c.churn || c.churn >= d));
    if (!pool.length) continue;
    const cust = weighted(pool.map((c) => [c, c.weight]));
    const channel = weighted([['Web', 45], ['App', 38], ['Cửa hàng', 17]]);
    const ship = channel === 'Cửa hàng' ? d : addDays(d, randInt(1, 4));
    const shipDate = ship > END ? END : ship;
    orderSeq[y] += 1;
    const orderId = (y === 2024 ? 240000 : 250000) + orderSeq[y];
    const status = rand() < 0.06 ? 'Trả hàng' : 'Hoàn tất';
    const nLines = weighted([[1, 60], [2, 28], [3, 12]]);
    const avail = products.filter((p) => day(p.launch) <= d && (!p.stopAfter || day(p.stopAfter) >= d));
    const chosen = new Set();
    for (let l = 0; l < nLines; l++) {
      const p = weighted(avail.filter((x) => !chosen.has(x)).map((x) => [x, x.pop]));
      chosen.add(p);
      const qty = weighted([[1, 70], [2, 22], [3, 8]]);
      const holiday = m >= 10;
      const disc = weighted([[0, holiday ? 55 : 74], [0.05, 12], [0.1, holiday ? 20 : 9], [0.2, holiday ? 13 : 5]]);
      const unitPrice = y === 2024 ? Math.round((p.price * 0.95) / 1000) * 1000 : p.price;
      sales.push({
        orderId, orderDate: fmt(d), shipDate: fmt(shipDate), customer: cust.key, product: p.key, channel, status,
        qty, unitPrice, disc, amount: Math.round(qty * unitPrice * (1 - disc)), cost: qty * p.cost,
      });
    }
    orders.push(orderId);
  }
}
sales.forEach((s, i) => (s.key = i + 1));

// ---------------- Date ----------------
const WEEKDAY = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const dates = [];
for (let d = START; d <= END; d = addDays(d, 1)) {
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth() + 1;
  const dow = d.getUTCDay();
  dates.push([fmt(d), y, `Q${Math.ceil(m / 3)}`, m, `Tháng ${m}`, `${y}-${pad(m)}`, ((dow + 6) % 7) + 1, WEEKDAY[dow], dow === 0 || dow === 6]);
}

// ---------------- Stock (month-end snapshots) ----------------
const monthEnds = [];
for (let y = 2024; y <= 2025; y++) for (let m = 1; m <= 12; m++) monthEnds.push(fmt(new Date(Date.UTC(y, m, 0))));
const soldBy = new Map();
for (const s of sales) {
  if (s.status === 'Trả hàng') continue;
  const k = `${s.product}|${s.orderDate.slice(0, 7)}`;
  soldBy.set(k, (soldBy.get(k) || 0) + s.qty);
}
const stock = [];
for (const p of products) {
  let onHand = randInt(40, 110);
  for (const me of monthEnds) {
    if (me < p.launch.slice(0, 7) + '-01') continue;
    const ym = me.slice(0, 7);
    if (onHand < 25 && !(p.stopAfter && me > p.stopAfter)) onHand += randInt(50, 110);
    onHand = Math.max(0, onHand - (soldBy.get(`${p.key}|${ym}`) || 0));
    stock.push([me, p.key, onHand]);
  }
}

// ---------------- Target (month x Category) ----------------
const actual = new Map();
for (const s of sales) {
  const cat = products[s.product - 1].cat;
  const k = `${s.orderDate.slice(0, 7)}|${cat}`;
  actual.set(k, (actual.get(k) || 0) + s.amount);
}
const target = [];
for (let y = 2024; y <= 2025; y++) {
  for (let m = 1; m <= 12; m++) {
    for (const cat of ['Thời trang', 'Điện tử', 'Nhà cửa']) {
      const a = actual.get(`${y}-${pad(m)}|${cat}`) || 0;
      target.push([`${y}-${pad(m)}-01`, cat, Math.max(1, Math.round((a * (0.88 + rand() * 0.3)) / 1e6)) * 1e6]);
    }
  }
}

// ---------------- model ----------------
const model = {
  today: '2025-12-31',
  dateTable: { table: 'Date', column: 'Date' },
  tables: [
    {
      name: 'Sales',
      description: 'Bảng fact: mỗi dòng là một dòng hàng của một đơn (2024-2025).',
      key: 'SalesKey',
      columns: [
        { name: 'SalesKey', type: 'int', description: 'Khóa dòng bán hàng (duy nhất).' },
        { name: 'OrderID', type: 'int', description: 'Mã đơn. Một đơn có thể có nhiều dòng.' },
        { name: 'OrderDate', type: 'date', description: 'Ngày đặt. Quan hệ đang bật tới Date[Date].' },
        { name: 'ShipDate', type: 'date', description: 'Ngày giao. Quan hệ tới Date[Date] đang tắt (dùng USERELATIONSHIP).' },
        { name: 'CustomerKey', type: 'int', description: 'Khóa khách hàng, nối tới Customer.' },
        { name: 'ProductKey', type: 'int', description: 'Khóa sản phẩm, nối tới Product.' },
        { name: 'Channel', type: 'text', description: 'Kênh bán: Web, App, Cửa hàng.' },
        { name: 'Status', type: 'text', description: 'Hoàn tất hoặc Trả hàng.' },
        { name: 'Quantity', type: 'int', description: 'Số lượng.' },
        { name: 'UnitPrice', type: 'int', description: 'Đơn giá lúc bán (năm 2024 thấp hơn giá niêm yết 5%).' },
        { name: 'Discount', type: 'decimal', description: 'Tỉ lệ giảm giá: 0; 0,05; 0,1; 0,2.' },
        { name: 'SalesAmount', type: 'int', description: 'Thành tiền = Quantity * UnitPrice * (1 - Discount), làm tròn.' },
        { name: 'TotalCost', type: 'int', description: 'Giá vốn = Quantity * Product[UnitCost].' },
      ],
      rows: sales.map((s) => [s.key, s.orderId, s.orderDate, s.shipDate, s.customer, s.product, s.channel, s.status, s.qty, s.unitPrice, s.disc, s.amount, s.cost]),
    },
    {
      name: 'Product',
      description: 'Bảng dimension sản phẩm (32 sản phẩm, 3 ngành hàng).',
      key: 'ProductKey',
      columns: [
        { name: 'ProductKey', type: 'int', description: 'Khóa sản phẩm.' },
        { name: 'ProductName', type: 'text', description: 'Tên sản phẩm.' },
        { name: 'Subcategory', type: 'text', description: 'Nhóm hàng, ví dụ Âm thanh, Nhà bếp.' },
        { name: 'Category', type: 'text', description: 'Ngành hàng: Thời trang, Điện tử, Nhà cửa.' },
        { name: 'ListPrice', type: 'int', description: 'Giá niêm yết hiện tại (VND).' },
        { name: 'UnitCost', type: 'int', description: 'Giá vốn một sản phẩm (VND).' },
        { name: 'IsActive', type: 'bool', description: 'Còn kinh doanh hay không.' },
        { name: 'LaunchDate', type: 'date', description: 'Ngày mở bán.' },
      ],
      rows: products.map((p) => [p.key, p.name, p.sub, p.cat, p.price, p.cost, p.active, p.launch]),
    },
    {
      name: 'Customer',
      description: 'Bảng dimension khách hàng (140 khách, có khách chưa từng mua).',
      key: 'CustomerKey',
      columns: [
        { name: 'CustomerKey', type: 'int', description: 'Khóa khách hàng.' },
        { name: 'CustomerName', type: 'text', description: 'Họ tên.' },
        { name: 'City', type: 'text', description: 'Thành phố.' },
        { name: 'Region', type: 'text', description: 'Miền Bắc, Miền Trung, Miền Nam.' },
        { name: 'Segment', type: 'text', description: 'Thường hoặc VIP.' },
        { name: 'SignupDate', type: 'date', description: 'Ngày đăng ký tài khoản.' },
      ],
      rows: customers.map((c) => [c.key, c.name, c.city, c.region, c.segment, c.signup]),
    },
    {
      name: 'Date',
      description: 'Bảng lịch (đánh dấu là Date table), mỗi ngày từ 2024-01-01 tới 2025-12-31.',
      key: 'Date',
      columns: [
        { name: 'Date', type: 'date', description: 'Ngày, khóa của bảng.' },
        { name: 'Year', type: 'int', description: 'Năm.' },
        { name: 'Quarter', type: 'text', description: 'Quý: Q1 đến Q4.' },
        { name: 'MonthNumber', type: 'int', description: 'Tháng dạng số 1 đến 12.' },
        { name: 'Month', type: 'text', sortBy: 'MonthNumber', description: 'Tên tháng (Tháng 1...), sắp xếp theo MonthNumber.' },
        { name: 'YearMonth', type: 'text', description: 'Năm-tháng dạng 2025-01.' },
        { name: 'WeekdayNumber', type: 'int', description: '1 = Thứ Hai ... 7 = Chủ Nhật.' },
        { name: 'Weekday', type: 'text', sortBy: 'WeekdayNumber', description: 'Thứ trong tuần.' },
        { name: 'IsWeekend', type: 'bool', description: 'TRUE nếu là Thứ Bảy hoặc Chủ Nhật.' },
      ],
      rows: dates,
    },
    {
      name: 'Stock',
      description: 'Ảnh chụp tồn kho cuối mỗi tháng theo sản phẩm (dữ liệu bán cộng dồn).',
      columns: [
        { name: 'Date', type: 'date', description: 'Ngày cuối tháng của ảnh chụp.' },
        { name: 'ProductKey', type: 'int', description: 'Khóa sản phẩm.' },
        { name: 'OnHand', type: 'int', description: 'Số lượng tồn tại thời điểm chụp.' },
      ],
      rows: stock,
    },
    {
      name: 'Target',
      description: 'Chỉ tiêu doanh thu theo tháng và ngành hàng (độ chi tiết khác Sales).',
      columns: [
        { name: 'MonthStart', type: 'date', description: 'Ngày đầu tháng, nối tới Date[Date].' },
        { name: 'Category', type: 'text', description: 'Ngành hàng. KHÔNG có quan hệ tới Product.' },
        { name: 'TargetAmount', type: 'int', description: 'Chỉ tiêu doanh thu (VND).' },
      ],
      rows: target,
    },
  ],
  relationships: [
    { from: 'Sales[ProductKey]', to: 'Product[ProductKey]' },
    { from: 'Sales[CustomerKey]', to: 'Customer[CustomerKey]' },
    { from: 'Sales[OrderDate]', to: "'Date'[Date]" },
    { from: 'Sales[ShipDate]', to: "'Date'[Date]", active: false },
    { from: 'Stock[ProductKey]', to: 'Product[ProductKey]' },
    { from: 'Stock[Date]', to: "'Date'[Date]" },
    { from: 'Target[MonthStart]', to: "'Date'[Date]" },
  ],
  measures: [
    { table: 'Sales', name: 'Total Sales', expression: 'SUM ( Sales[SalesAmount] )', description: 'Tổng doanh thu.' },
    { table: 'Sales', name: 'Total Cost', expression: 'SUM ( Sales[TotalCost] )', description: 'Tổng giá vốn.' },
    { table: 'Sales', name: 'Total Quantity', expression: 'SUM ( Sales[Quantity] )', description: 'Tổng số lượng bán.' },
    { table: 'Sales', name: 'Order Count', expression: 'DISTINCTCOUNT ( Sales[OrderID] )', description: 'Số đơn hàng.' },
  ],
};

writeFileSync(OUT, JSON.stringify(model));

// Light schema for the UI (no rows): tables, columns, relationships, base measures.
const schema = {
  tables: model.tables.map((t) => ({
    name: t.name,
    description: t.description,
    rows: t.rows.length,
    columns: t.columns.map((c) => ({ name: c.name, type: c.type, description: c.description, ...(c.sortBy ? { sortBy: c.sortBy } : {}) })),
  })),
  relationships: model.relationships,
  measures: model.measures,
};
writeFileSync(join(dirname(OUT), 'schema.json'), JSON.stringify(schema, null, 1) + '\n');
console.log(`sales lines ${sales.length}, orders ${orders.length}, customers ${customers.length}, stock ${stock.length}, target ${target.length}`);
console.log(`never bought: ${customers.filter((c) => !sales.some((s) => s.customer === c.key)).length}`);
const by = (y) => sales.filter((s) => s.orderDate.startsWith(y)).reduce((a, s) => a + s.amount, 0);
console.log(`sales 2024 ${by('2024')} 2025 ${by('2025')}`);
