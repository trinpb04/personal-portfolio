// Builds the raw "messy" source files of the Power BI track from the DAX model (same shop,
// same products and customers), so Power Query exercises clean data that later feeds the model.
// Run: node src/learn/tracks/powerbi/tools/gen-files.mjs   -> ../files.json
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const DIR = join(dirname(fileURLToPath(import.meta.url)), '..');
const model = JSON.parse(readFileSync(join(DIR, '..', 'dax', 'model.json'), 'utf8'));
const table = (n) => model.tables.find((t) => t.name === n);

let seed = 20261219;
function rand() {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = (a) => a[Math.floor(rand() * a.length)];

const vnDate = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
const vnNumber = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const csvCell = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
const csv = (header, rows) => [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\n') + '\n';

const sales = table('Sales').rows; // SalesKey, OrderID, OrderDate, ShipDate, CustomerKey, ProductKey, Channel, Status, Quantity, UnitPrice, Discount, SalesAmount, TotalCost
const products = table('Product').rows; // key, name, sub, cat, price, cost, active, launch
const customers = table('Customer').rows; // key, name, city, region, segment, signup

const files = {};

// ---------------- orders: one CSV per month, Vietnamese formats (dd/mm/yyyy, 1.250.000, 5%)
const ORDER_HEADER = ['OrderID', 'OrderDate', 'CustomerID', 'ProductID', 'Channel', 'Quantity', 'UnitPrice', 'Discount', 'Status'];
const orderRow = (s) => [s[1], vnDate(s[2]), s[4], s[5], s[6], s[8], vnNumber(s[9]), `${Math.round(s[10] * 100)}%`, s[7]];

const jan = sales.filter((s) => s[2].startsWith('2025-01'));
const feb = sales.filter((s) => s[2].startsWith('2025-02'));

const janRows = jan.map(orderRow);
// messiness: trailing spaces on some channels, two exact duplicate lines, one blank line, one bad quantity
janRows[3][4] = `${janRows[3][4]} `;
janRows[11][4] = ` ${janRows[11][4]}`;
janRows[19][4] = `${janRows[19][4]}  `;
janRows[27][5] = `${janRows[27][5]} cái`;
const janOut = [...janRows];
janOut.splice(8, 0, [...janRows[7]]);
janOut.splice(30, 0, [...janRows[28]]);
const janText = csv(ORDER_HEADER, janOut).split('\n');
janText.splice(20, 0, ',,,,,,,,');
files['orders_2025_01.csv'] = {
  kind: 'csv',
  text: janText.join('\n'),
  description: 'Đơn hàng tháng 1/2025 xuất từ hệ thống bán hàng. Ngày kiểu Việt Nam (dd/mm/yyyy), tiền có dấu chấm ngăn cách nghìn, giảm giá dạng 5%. Có dòng trùng, dòng trống và vài ô bẩn.',
};
files['orders_2025_02.csv'] = {
  kind: 'csv',
  text: csv(ORDER_HEADER, feb.map(orderRow)),
  description: 'Đơn hàng tháng 2/2025, cùng cấu trúc với tháng 1 nhưng sạch hơn.',
};

// ---------------- returns
const REASONS = ['Sai kích cỡ', 'Lỗi sản phẩm', 'Không đúng mô tả', 'Đổi ý'];
const returnedOrders = [...new Set([...jan, ...feb].filter((s) => s[7] === 'Trả hàng').map((s) => s[1]))];
const shipOf = new Map([...jan, ...feb].map((s) => [s[1], s[3]]));
const addDays = (iso, n) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
files['returns.csv'] = {
  kind: 'csv',
  text: csv(['OrderID', 'ReturnDate', 'Reason'], returnedOrders.map((o) => [o, addDays(shipOf.get(o), 2 + Math.floor(rand() * 6)), pick(REASONS)])),
  description: 'Các đơn bị trả hàng trong tháng 1 và 2/2025 (mỗi đơn một dòng).',
};

// ---------------- customers: messy names, cities and phone numbers with a leading zero
const cityVariants = {
  'TP.HCM': ['TP.HCM', 'tp.hcm', 'Tp.HCM ', ' TP.HCM'],
  'Hà Nội': ['Hà Nội', 'hà nội', 'Hà Nội ', 'HÀ NỘI'],
  'Đà Nẵng': ['Đà Nẵng', ' đà nẵng'],
  'Hải Phòng': ['Hải Phòng', 'hải phòng '],
  'Cần Thơ': ['Cần Thơ', 'CẦN THƠ'],
  Huế: ['Huế', ' huế'],
  'Nha Trang': ['Nha Trang', 'nha trang'],
};
const nameVariant = (n) => {
  const r = rand();
  if (r < 0.15) return n.toLowerCase();
  if (r < 0.25) return n.toUpperCase();
  if (r < 0.35) return `  ${n}`;
  if (r < 0.42) return `${n} `;
  return n;
};
files['customers.csv'] = {
  kind: 'csv',
  text: csv(
    ['CustomerID', 'FullName', 'City', 'Phone', 'Segment', 'SignupDate'],
    customers.map((c) => [c[0], nameVariant(c[1]), rand() < 0.45 ? pick(cityVariants[c[2]]) : c[2], `09${String(10000000 + Math.floor(rand() * 89999999))}`, c[4], c[5]]),
  ),
  description: 'Danh sách khách hàng (140 người). Tên và thành phố được nhập tay nên lẫn chữ hoa thường, thừa khoảng trắng. Số điện thoại bắt đầu bằng số 0.',
};

files['regions.csv'] = {
  kind: 'csv',
  text: csv(['City', 'Region'], [['TP.HCM', 'Miền Nam'], ['Cần Thơ', 'Miền Nam'], ['Hà Nội', 'Miền Bắc'], ['Hải Phòng', 'Miền Bắc'], ['Đà Nẵng', 'Miền Trung'], ['Huế', 'Miền Trung'], ['Nha Trang', 'Miền Trung']]),
  description: 'Bảng tra cứu thành phố thuộc miền nào.',
};

// ---------------- products.xlsx
files['products.xlsx'] = {
  kind: 'xlsx',
  description: 'Danh mục sản phẩm trong Excel, sheet Products. Ngành hàng và nhóm hàng bị gộp chung một cột "Category - Subcategory".',
  sheets: [
    {
      name: 'Products',
      rows: [
        ['ProductID', 'ProductName', 'Category - Subcategory', 'ListPrice', 'UnitCost', 'Active', 'LaunchDate'],
        ...products.map((p) => [p[0], p[1], `${p[3]} - ${p[2]}`, p[4], p[5], p[6] ? 'Có' : 'Không', `@d:${p[7]}`]),
      ],
    },
    { name: 'Ghi chú', rows: [['Danh mục cập nhật ngày 31/12/2025'], ['Giá tính bằng VND']] },
  ],
};

// ---------------- targets_2025.xlsx (wide: one column per month)
const targets = table('Target').rows.filter((r) => r[0].startsWith('2025'));
const cats = ['Thời trang', 'Điện tử', 'Nhà cửa'];
const months = Array.from({ length: 12 }, (_, i) => `2025-${String(i + 1).padStart(2, '0')}`);
files['targets_2025.xlsx'] = {
  kind: 'xlsx',
  description: 'Chỉ tiêu doanh thu 2025 do phòng kinh doanh lập: mỗi ngành hàng một dòng, mỗi tháng một cột.',
  sheets: [
    {
      name: 'Targets',
      rows: [['Category', ...months], ...cats.map((c) => [c, ...months.map((m) => targets.find((t) => t[0] === `${m}-01` && t[1] === c)[2])])],
    },
  ],
};

// ---------------- store_report.xlsx (report layout: title rows, merged region cells, subtotals)
const REGIONS = [
  ['Miền Bắc', ['Hà Nội', 'Hải Phòng']],
  ['Miền Trung', ['Đà Nẵng', 'Huế', 'Nha Trang']],
  ['Miền Nam', ['TP.HCM', 'Cần Thơ']],
];
const custCity = new Map(customers.map((c) => [c[0], c[2]]));
const y2025 = sales.filter((s) => s[2].startsWith('2025'));
const byCity = (city) => {
  const lines = y2025.filter((s) => custCity.get(s[4]) === city);
  return [lines.reduce((a, s) => a + s[11], 0), new Set(lines.map((s) => s[1])).size];
};
const report = [['BÁO CÁO DOANH THU THEO CỬA HÀNG NĂM 2025', null, null, null], [null, null, null, null], ['Miền', 'Cửa hàng', 'Doanh thu', 'Số đơn']];
let grand = [0, 0];
for (const [region, cities] of REGIONS) {
  let sub = [0, 0];
  cities.forEach((city, i) => {
    const [rev, n] = byCity(city);
    report.push([i === 0 ? region : null, city, rev, n]);
    sub = [sub[0] + rev, sub[1] + n];
  });
  report.push([`Tổng ${region}`, null, sub[0], sub[1]]);
  grand = [grand[0] + sub[0], grand[1] + sub[1]];
}
report.push(['TỔNG CỘNG', null, grand[0], grand[1]]);
files['store_report.xlsx'] = {
  kind: 'xlsx',
  description: 'Báo cáo doanh thu năm 2025 theo cửa hàng, định dạng để in: có dòng tiêu đề, ô Miền chỉ ghi ở dòng đầu mỗi nhóm, có dòng tổng phụ.',
  sheets: [{ name: 'Báo cáo', rows: report }],
};

writeFileSync(join(DIR, 'files.json'), JSON.stringify(files, null, 1) + '\n');
console.log(Object.entries(files).map(([k, f]) => `${k}: ${f.kind === 'csv' ? f.text.split('\n').length - 1 + ' lines' : f.sheets.map((s) => `${s.name} ${s.rows.length} rows`).join(', ')}`).join('\n'));
console.log('returned orders', returnedOrders.length, 'jan lines', jan.length, 'feb lines', feb.length);
