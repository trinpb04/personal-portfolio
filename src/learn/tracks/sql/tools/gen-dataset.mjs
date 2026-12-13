// Generates the practice dataset for the SQL track (deterministic, seeded).
// Run:  node src/learn/tracks/sql/tools/gen-dataset.mjs
// Writes: ../dataset.sql (schema + data, SQLite) and ../schema.json (table docs for the UI).

import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..');

// ---------- seeded random ----------
let seed = 20260712;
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
  for (const [v, w] of pairs) {
    if ((r -= w) < 0) return v;
  }
  return pairs[pairs.length - 1][0];
}

// ---------- date helpers (all local "naive" times, stored as TEXT) ----------
const pad = (n) => String(n).padStart(2, '0');
const fmtDate = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const fmtDateTime = (d) => `${fmtDate(d)} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
const day = (s) => new Date(`${s}T00:00:00Z`);
const addMinutes = (d, m) => new Date(d.getTime() + m * 60000);
const addDays = (d, n) => new Date(d.getTime() + n * 86400000);
function randomDate(from, to) {
  const a = day(from).getTime();
  const b = day(to).getTime();
  return new Date(a + Math.floor(rand() * ((b - a) / 86400000 + 1)) * 86400000);
}

// ---------- reference data ----------
const FAMILY = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Phan', 'Vũ', 'Võ', 'Đặng', 'Bùi', 'Đỗ', 'Hồ', 'Ngô', 'Dương', 'Lý'];
const MIDDLE = ['Văn', 'Thị', 'Minh', 'Ngọc', 'Thanh', 'Gia', 'Hoàng', 'Quốc', 'Thu', 'Đức', 'Khánh', 'Bảo'];
const GIVEN = ['An', 'Bình', 'Châu', 'Dũng', 'Giang', 'Hà', 'Hải', 'Hạnh', 'Hiếu', 'Hoa', 'Hùng', 'Huy', 'Khoa', 'Lan', 'Linh', 'Long', 'Mai', 'Nam', 'Ngân', 'Nhi', 'Phát', 'Phúc', 'Quân', 'Quỳnh', 'Sơn', 'Tâm', 'Thảo', 'Trang', 'Trí', 'Tú', 'Uyên', 'Vy', 'Yến'];
const CITIES = [['Hà Nội', 30], ['TP.HCM', 34], ['Đà Nẵng', 10], ['Hải Phòng', 6], ['Cần Thơ', 6], ['Huế', 4], ['Nha Trang', 4], [null, 6]];

function slugName(name) {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .split(' ');
}

// ---------- tables ----------
const categories = [
  [1, 'Thời trang', null],
  [2, 'Điện tử', null],
  [3, 'Nhà cửa', null],
  [4, 'Thời trang nam', 1],
  [5, 'Thời trang nữ', 1],
  [6, 'Điện thoại & phụ kiện', 2],
  [7, 'Âm thanh', 2],
  [8, 'Nhà bếp', 3],
  [9, 'Trang trí', 3],
  [10, 'Giày dép', 1],
];

// [name, category_id, price]
const PRODUCT_DEFS = [
  ['Áo thun cotton basic', 4, 149000],
  ['Áo sơ mi oxford', 4, 329000],
  ['Quần jean slim', 4, 459000],
  ['Áo khoác gió', 4, 529000],
  ['Váy liền thân hoa nhí', 5, 399000],
  ['Áo len cổ lọ', 5, 359000],
  ['Chân váy xếp ly', 5, 289000],
  ['Áo thun nữ croptop', 5, 169000],
  ['Giày sneaker trắng', 10, 690000],
  ['Dép quai ngang', 10, 129000],
  ['Giày tây da bò', 10, 1250000],
  ['Ốp lưng silicon', 6, 89000],
  ['Cáp sạc USB-C 1m', 6, 99000],
  ['Sạc nhanh 33W', 6, 349000],
  ['Pin dự phòng 10000mAh', 6, 459000],
  ['Giá đỡ điện thoại', 6, 119000],
  ['Tai nghe bluetooth', 7, 890000],
  ['Loa bluetooth mini', 7, 650000],
  ['Tai nghe chụp tai', 7, 1590000],
  ['Micro thu âm USB', 7, 1190000],
  ['Nồi chiên không dầu 5L', 8, 1690000],
  ['Bộ dao inox 5 món', 8, 459000],
  ['Chảo chống dính 26cm', 8, 329000],
  ['Máy xay sinh tố', 8, 790000],
  ['Bình giữ nhiệt 500ml', 8, 249000],
  ['Đèn ngủ gỗ', 9, 279000],
  ['Khung ảnh để bàn', 9, 99000],
  ['Thảm trải sàn', 9, 590000],
  ['Cây giả để bàn', 9, 159000],
  ['Nến thơm', 9, 129000],
  ['Đồng hồ treo tường', 9, 349000],
  ['Kệ gỗ treo tường', 9, 419000],
];

const products = PRODUCT_DEFS.map(([name, cat, price], i) => {
  const id = i + 1;
  const cost = Math.round((price * (0.5 + rand() * 0.2)) / 1000) * 1000;
  const stock = rand() < 0.12 ? 0 : randInt(3, 180);
  const isActive = id === 4 || id === 20 || id === 31 ? 0 : 1;
  const launched = fmtDate(randomDate('2023-03-01', '2025-06-30'));
  return { id, name, cat, price, cost, stock, isActive, launched };
});
// A few products that are never sold (useful for anti-joins).
const NEVER_SOLD = new Set([20, 27, 31]);

const employees = [
  [1, 'Trần Quốc Bảo', 'Giám đốc', null, '2021-02-01'],
  [2, 'Lê Thu Hà', 'Trưởng phòng bán hàng', 1, '2021-06-15'],
  [3, 'Phạm Đức Long', 'Trưởng phòng vận hành', 1, '2021-09-01'],
  [4, 'Nguyễn Minh Khoa', 'Trưởng cửa hàng', 2, '2022-03-10'],
  [5, 'Võ Ngọc Lan', 'Nhân viên bán hàng', 4, '2022-08-01'],
  [6, 'Đỗ Thanh Tú', 'Nhân viên bán hàng', 4, '2023-01-09'],
  [7, 'Bùi Gia Huy', 'Nhân viên bán hàng', 4, '2024-04-22'],
  [8, 'Hồ Khánh Linh', 'Điều phối kho', 3, '2022-11-14'],
  [9, 'Ngô Bảo Trang', 'Nhân viên kho', 8, '2023-07-03'],
  [10, 'Dương Hoàng Nam', 'Nhân viên kho', 8, '2025-02-17'],
];
const SALES_STAFF = [4, 5, 6, 7];

// Customers
const customers = [];
const usedEmails = new Set();
for (let id = 1; id <= 64; id++) {
  const name = `${pick(FAMILY)} ${pick(MIDDLE)} ${pick(GIVEN)}`;
  const parts = slugName(name);
  let email = `${parts[parts.length - 1]}.${parts[0]}${id}@mail.vn`;
  if (rand() < 0.1) email = null;
  if (email) usedEmails.add(email);
  const city = weighted(CITIES);
  // Last 6 customers sign up late in the year (likely no orders).
  const signup = id > 58 ? fmtDate(randomDate('2025-12-10', '2025-12-28')) : fmtDate(randomDate('2024-06-01', '2025-09-30'));
  const segment = rand() < 0.16 ? 'vip' : 'regular';
  const referredBy = id > 5 && rand() < 0.22 ? randInt(1, id - 1) : null;
  customers.push({ id, name, email, city, signup, segment, referredBy });
}

// Orders
const orders = [];
const items = [];
const payments = [];
const sellable = products.filter((p) => !NEVER_SOLD.has(p.id));
// Heavier buyers: weights per customer.
const buyerWeights = customers.map((c) => [c, c.id > 58 ? 0 : c.segment === 'vip' ? 5 : rand() < 0.3 ? 0.4 : 1.6]);

let orderId = 1000;
let paymentId = 1;
const YEAR_START = '2025-01-01';
const YEAR_END = '2025-12-31';
const TARGET_ORDERS = 430;

while (orders.length < TARGET_ORDERS) {
  const c = weighted(buyerWeights);
  let d = randomDate(YEAR_START, YEAR_END);
  if (fmtDate(d) < c.signup) continue;
  // Seasonality: more orders in Nov/Dec and around 3/3, 8/3.
  const m = d.getUTCMonth() + 1;
  if ((m === 2 || m === 7) && rand() < 0.4) continue;
  d = addMinutes(d, randInt(7 * 60, 23 * 60 + 30));
  d = new Date(d.getTime() + randInt(0, 59) * 1000);
  orderId += 1;
  const dateStr = fmtDate(d);
  const channel = weighted([['web', 45], ['app', 40], ['store', 15]]);
  let status = weighted([['delivered', 74], ['cancelled', 10], ['returned', 7], ['shipped', 6], ['pending', 3]]);
  if (dateStr < '2025-12-10' && (status === 'shipped' || status === 'pending')) status = 'delivered';
  if (dateStr >= '2025-12-24' && status === 'delivered' && rand() < 0.6) status = 'shipped';
  const shipping = channel === 'store' ? 0 : weighted([[0, 3], [15000, 5], [30000, 2]]);
  const employee = channel === 'store' ? pick(SALES_STAFF) : null;
  orders.push({ id: orderId, customer: c.id, at: fmtDateTime(d), status, channel, shipping, employee });

  const n = weighted([[1, 45], [2, 32], [3, 15], [4, 8]]);
  const chosen = new Set();
  let total = 0;
  while (chosen.size < n) chosen.add(pick(sellable).id);
  for (const pid of chosen) {
    const p = products[pid - 1];
    const qty = weighted([[1, 70], [2, 22], [3, 8]]);
    const discount = weighted([[0, 70], [0.05, 12], [0.1, 12], [0.2, 6]]);
    items.push({ order: orderId, product: pid, qty, price: p.price, discount });
    total += Math.round(qty * p.price * (1 - discount));
  }
  total += shipping;

  if (status === 'delivered' || status === 'shipped' || status === 'returned') {
    const method = channel === 'store' ? weighted([['cash', 5], ['card', 4], ['ewallet', 3]]) : weighted([['cod', 40], ['card', 25], ['ewallet', 25], ['bank', 10]]);
    const paidAt = (k) => fmtDateTime(addMinutes(d, method === 'cod' ? randInt(1, 4) * 1440 + randInt(0, 600) : randInt(1, 30) + k * 1440));
    const r = rand();
    if (r < 0.05 && method === 'cod') {
      // delivered but cash never recorded (data gap)
    } else if (r < 0.1) {
      const first = Math.round(total * 0.5 / 1000) * 1000;
      payments.push({ id: paymentId++, order: orderId, at: paidAt(0), method, amount: first });
      payments.push({ id: paymentId++, order: orderId, at: paidAt(1), method, amount: total - first });
    } else if (r < 0.14) {
      payments.push({ id: paymentId++, order: orderId, at: paidAt(0), method, amount: total - randInt(1, 5) * 10000 });
    } else {
      payments.push({ id: paymentId++, order: orderId, at: paidAt(0), method, amount: total });
    }
  }
}
orders.sort((a, b) => (a.at < b.at ? -1 : 1));

// Web events (Nov-Dec 2025) for sessionization / funnel exercises.
const events = [];
let eventId = 1;
const eventCustomers = customers.filter((c) => c.id <= 58 && rand() < 0.65);
for (const c of eventCustomers) {
  const sessions = randInt(1, 6);
  let t = addMinutes(randomDate('2025-11-01', '2025-12-20'), randInt(8 * 60, 21 * 60));
  for (let s = 0; s < sessions; s++) {
    const views = randInt(1, 7);
    const product = pick(sellable).id;
    for (let v = 0; v < views; v++) {
      events.push({ id: eventId++, customer: c.id, at: fmtDateTime(t), type: 'view', product: v === views - 1 ? product : pick(sellable).id });
      t = addMinutes(t, randInt(1, 9));
    }
    if (rand() < 0.45) {
      events.push({ id: eventId++, customer: c.id, at: fmtDateTime(t), type: 'cart', product });
      t = addMinutes(t, randInt(1, 12));
      if (rand() < 0.55) {
        events.push({ id: eventId++, customer: c.id, at: fmtDateTime(t), type: 'checkout', product });
        t = addMinutes(t, randInt(1, 5));
      }
    }
    // Gap to next session: 40 minutes to several days.
    t = addMinutes(t, rand() < 0.3 ? randInt(35, 120) : randInt(6 * 60, 6 * 24 * 60));
  }
}
events.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : a.customer - b.customer));
events.forEach((e, i) => (e.id = i + 1));

// ---------- SQL output ----------
const q = (v) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
function inserts(table, cols, rows) {
  const out = [];
  for (let i = 0; i < rows.length; i += 200) {
    const chunk = rows.slice(i, i + 200).map((r) => `(${r.map(q).join(', ')})`);
    out.push(`INSERT INTO ${table} (${cols.join(', ')}) VALUES\n${chunk.join(',\n')};`);
  }
  return out.join('\n');
}

// Column types per dialect. SQLite stores dates as TEXT; PostgreSQL uses real DATE/TIMESTAMP/NUMERIC.
const T = {
  sqlite: { date: 'TEXT', ts: 'TEXT', ratio: 'REAL', name: 'SQLite' },
  postgres: { date: 'DATE', ts: 'TIMESTAMP', ratio: 'NUMERIC(4,2)', name: 'PostgreSQL' },
};

function ddl(dialect) {
  const t = T[dialect];
  return `-- Practice dataset for the SQL track (${t.name}). Generated by tools/gen-dataset.mjs; do not edit by hand.
CREATE TABLE categories (
  category_id   INTEGER PRIMARY KEY,
  category_name TEXT NOT NULL,
  parent_id     INTEGER REFERENCES categories(category_id)
);
CREATE TABLE products (
  product_id    INTEGER PRIMARY KEY,
  product_name  TEXT NOT NULL,
  category_id   INTEGER NOT NULL REFERENCES categories(category_id),
  price         INTEGER NOT NULL,
  cost          INTEGER NOT NULL,
  stock         INTEGER NOT NULL,
  is_active     INTEGER NOT NULL,
  launched_date ${t.date} NOT NULL
);
CREATE TABLE customers (
  customer_id INTEGER PRIMARY KEY,
  full_name   TEXT NOT NULL,
  email       TEXT,
  city        TEXT,
  signup_date ${t.date} NOT NULL,
  segment     TEXT NOT NULL,
  referred_by INTEGER REFERENCES customers(customer_id)
);
CREATE TABLE employees (
  employee_id INTEGER PRIMARY KEY,
  full_name   TEXT NOT NULL,
  title       TEXT NOT NULL,
  manager_id  INTEGER REFERENCES employees(employee_id),
  hire_date   ${t.date} NOT NULL
);
CREATE TABLE orders (
  order_id     INTEGER PRIMARY KEY,
  customer_id  INTEGER NOT NULL REFERENCES customers(customer_id),
  order_date   ${t.ts} NOT NULL,
  status       TEXT NOT NULL,
  channel      TEXT NOT NULL,
  shipping_fee INTEGER NOT NULL,
  employee_id  INTEGER REFERENCES employees(employee_id)
);
CREATE TABLE order_items (
  order_id   INTEGER NOT NULL REFERENCES orders(order_id),
  product_id INTEGER NOT NULL REFERENCES products(product_id),
  quantity   INTEGER NOT NULL,
  unit_price INTEGER NOT NULL,
  discount   ${t.ratio} NOT NULL,
  PRIMARY KEY (order_id, product_id)
);
CREATE TABLE payments (
  payment_id INTEGER PRIMARY KEY,
  order_id   INTEGER NOT NULL REFERENCES orders(order_id),
  paid_at    ${t.ts} NOT NULL,
  method     TEXT NOT NULL,
  amount     INTEGER NOT NULL
);
CREATE TABLE web_events (
  event_id    INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers(customer_id),
  event_time  ${t.ts} NOT NULL,
  event_type  TEXT NOT NULL,
  product_id  INTEGER REFERENCES products(product_id)
);`;
}

const data = [
  inserts('categories', ['category_id', 'category_name', 'parent_id'], categories),
  inserts('products', ['product_id', 'product_name', 'category_id', 'price', 'cost', 'stock', 'is_active', 'launched_date'], products.map((p) => [p.id, p.name, p.cat, p.price, p.cost, p.stock, p.isActive, p.launched])),
  inserts('customers', ['customer_id', 'full_name', 'email', 'city', 'signup_date', 'segment', 'referred_by'], customers.map((c) => [c.id, c.name, c.email, c.city, c.signup, c.segment, c.referredBy])),
  inserts('employees', ['employee_id', 'full_name', 'title', 'manager_id', 'hire_date'], employees),
  inserts('orders', ['order_id', 'customer_id', 'order_date', 'status', 'channel', 'shipping_fee', 'employee_id'], orders.map((o) => [o.id, o.customer, o.at, o.status, o.channel, o.shipping, o.employee])),
  inserts('order_items', ['order_id', 'product_id', 'quantity', 'unit_price', 'discount'], items.map((i) => [i.order, i.product, i.qty, i.price, i.discount])),
  inserts('payments', ['payment_id', 'order_id', 'paid_at', 'method', 'amount'], payments.map((p) => [p.id, p.order, p.at, p.method, p.amount])),
  inserts('web_events', ['event_id', 'customer_id', 'event_time', 'event_type', 'product_id'], events.map((e) => [e.id, e.customer, e.at, e.type, e.product])),
].join('\n\n');

for (const dialect of ['sqlite', 'postgres']) {
  writeFileSync(join(OUT_DIR, `dataset.${dialect}.sql`), `${ddl(dialect)}\n\n${data}\n`);
}

// ---------- table docs for the UI ----------
const schema = [
  {
    table: 'customers',
    description: 'Khách hàng đã đăng ký tài khoản.',
    columns: {
      customer_id: 'Mã khách hàng (khóa chính)',
      full_name: 'Họ tên',
      email: 'Email, có thể NULL',
      city: 'Thành phố, có thể NULL',
      signup_date: "Ngày đăng ký, dạng 'YYYY-MM-DD'",
      segment: "Nhóm khách: 'regular' hoặc 'vip'",
      referred_by: 'customer_id của người giới thiệu, NULL nếu tự đăng ký',
    },
  },
  {
    table: 'orders',
    description: 'Đơn hàng năm 2025. Giá trị đơn = tổng dòng trong order_items + shipping_fee.',
    columns: {
      order_id: 'Mã đơn (khóa chính)',
      customer_id: 'Khách đặt đơn → customers',
      order_date: "Thời điểm đặt, dạng 'YYYY-MM-DD HH:MM:SS'",
      status: "'pending', 'shipped', 'delivered', 'cancelled', 'returned'",
      channel: "Kênh bán: 'web', 'app', 'store'",
      shipping_fee: 'Phí giao hàng (VND)',
      employee_id: 'Nhân viên bán tại cửa hàng → employees; NULL với đơn online',
    },
  },
  {
    table: 'order_items',
    description: 'Từng dòng sản phẩm trong đơn. Thành tiền một dòng = quantity * unit_price * (1 - discount).',
    columns: {
      order_id: 'Mã đơn → orders',
      product_id: 'Mã sản phẩm → products',
      quantity: 'Số lượng',
      unit_price: 'Đơn giá lúc bán (VND)',
      discount: 'Tỉ lệ giảm giá: 0, 0.05, 0.1 hoặc 0.2',
    },
  },
  {
    table: 'products',
    description: 'Danh mục sản phẩm.',
    columns: {
      product_id: 'Mã sản phẩm (khóa chính)',
      product_name: 'Tên sản phẩm',
      category_id: 'Danh mục → categories',
      price: 'Giá bán niêm yết (VND)',
      cost: 'Giá vốn (VND)',
      stock: 'Tồn kho hiện tại',
      is_active: '1 = đang bán, 0 = ngừng bán',
      launched_date: "Ngày ra mắt, dạng 'YYYY-MM-DD'",
    },
  },
  {
    table: 'categories',
    description: 'Danh mục dạng cây: danh mục con trỏ tới danh mục cha qua parent_id.',
    columns: {
      category_id: 'Mã danh mục (khóa chính)',
      category_name: 'Tên danh mục',
      parent_id: 'Danh mục cha → categories, NULL nếu là gốc',
    },
  },
  {
    table: 'payments',
    description: 'Các lần thanh toán. Một đơn có thể có 0, 1 hoặc nhiều lần thanh toán.',
    columns: {
      payment_id: 'Mã thanh toán (khóa chính)',
      order_id: 'Mã đơn → orders',
      paid_at: "Thời điểm thanh toán, dạng 'YYYY-MM-DD HH:MM:SS'",
      method: "'cod', 'card', 'ewallet', 'bank', 'cash'",
      amount: 'Số tiền (VND)',
    },
  },
  {
    table: 'employees',
    description: 'Nhân viên; manager_id trỏ tới quản lý trực tiếp.',
    columns: {
      employee_id: 'Mã nhân viên (khóa chính)',
      full_name: 'Họ tên',
      title: 'Chức danh',
      manager_id: 'Quản lý trực tiếp → employees, NULL với giám đốc',
      hire_date: "Ngày vào làm, dạng 'YYYY-MM-DD'",
    },
  },
  {
    table: 'web_events',
    description: 'Hành vi trên website/app tháng 11 và 12/2025.',
    columns: {
      event_id: 'Mã sự kiện (khóa chính)',
      customer_id: 'Khách → customers',
      event_time: "Thời điểm, dạng 'YYYY-MM-DD HH:MM:SS'",
      event_type: "'view', 'cart' hoặc 'checkout'",
      product_id: 'Sản phẩm liên quan → products',
    },
  },
];
// Attach column types per dialect (parsed from the DDL) and row counts.
function columnTypes(dialect) {
  const out = {};
  for (const m of ddl(dialect).matchAll(/CREATE TABLE (\w+) \(([\s\S]*?)\n\);/g)) {
    out[m[1]] = {};
    for (const line of m[2].split('\n')) {
      const c = line.trim().match(/^(\w+)\s+([A-Z]+(?:\(\d+,\d+\))?)/);
      if (c && c[1] !== 'PRIMARY') out[m[1]][c[1]] = c[2];
    }
  }
  return out;
}
const typesSqlite = columnTypes('sqlite');
const typesPg = columnTypes('postgres');
const rowCounts = { customers: customers.length, orders: orders.length, order_items: items.length, products: products.length, categories: categories.length, payments: payments.length, employees: employees.length, web_events: events.length };
for (const t of schema) {
  t.rows = rowCounts[t.table];
  t.columns = Object.entries(t.columns).map(([name, description]) => ({ name, sqlite: typesSqlite[t.table][name], postgres: typesPg[t.table][name], description }));
}
writeFileSync(join(OUT_DIR, 'schema.json'), JSON.stringify(schema, null, 2) + '\n');

console.log(
  `customers ${customers.length}, products ${products.length}, orders ${orders.length}, items ${items.length}, payments ${payments.length}, events ${events.length}`,
);
