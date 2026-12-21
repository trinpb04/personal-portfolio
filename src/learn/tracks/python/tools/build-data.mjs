// Writes the data files of the Python track into public/py-data/ from the DAX model and the
// raw files of the Power BI track. Run: node src/learn/tracks/python/tools/build-data.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../../..');
const out = path.join(root, 'public/py-data');
const model = JSON.parse(fs.readFileSync(path.join(root, 'src/learn/tracks/dax/model.json'), 'utf8'));
const raw = JSON.parse(fs.readFileSync(path.join(root, 'src/learn/tracks/powerbi/files.json'), 'utf8'));

const cell = (v) => {
  if (v === null || v === undefined) return '';
  if (v === true) return 'True';
  if (v === false) return 'False';
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

function write(name, text) {
  const file = path.join(out, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text.endsWith('\n') ? text : text + '\n');
  console.log('wrote', name, text.length, 'bytes');
}

function table(name, file) {
  const t = model.tables.find((x) => x.name === name);
  const lines = [t.columns.map((c) => c.name).join(','), ...t.rows.map((r) => r.map(cell).join(','))];
  write(file, lines.join('\n'));
}

table('Sales', 'sales.csv');
table('Product', 'products.csv');
table('Customer', 'customers.csv');
table('Target', 'targets.csv');
for (const f of ['orders_2025_01.csv', 'orders_2025_02.csv', 'customers.csv', 'returns.csv', 'regions.csv']) {
  write(`raw/${f}`, raw[f].text.replace(/\r\n?/g, '\n'));
}

// ---------------------------------------------------------------- raw/feedback.csv (Python only)
// Customer feedback after delivery, made dirty on purpose for the cleaning lessons: empty ratings,
// comments and answers, rows exported twice, the same order rated twice (keep the latest), and
// ratings that drop with slow deliveries (used again in the statistics part).
function rng(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
{
  const rand = rng(20250301);
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const S = model.tables.find((x) => x.name === 'Sales');
  const col = Object.fromEntries(S.columns.map((c, i) => [c.name, i]));
  const seen = new Set();
  const orders = [];
  for (const r of S.rows) {
    const id = r[col.OrderID];
    if (seen.has(id) || r[col.Status] !== 'Hoàn tất' || !String(r[col.OrderDate]).startsWith('2025')) continue;
    seen.add(id);
    orders.push(r);
  }
  const good = ['Giao hàng nhanh', 'Đóng gói cẩn thận', 'Sản phẩm đẹp, đúng mô tả', 'sẽ mua lại', 'Rất hài lòng!', 'Chất lượng tốt so với giá', 'shop tư vấn nhiệt tình'];
  const bad = ['Giao chậm', 'giao hàng chậm quá', 'Hàng bị trầy nhẹ', 'Đóng gói sơ sài', 'Màu không giống hình', 'GIAO CHẬM, gọi mãi không được'];
  const pad = (n) => String(n).padStart(2, '0');
  const rows = [];
  let fid = 0;
  for (const r of orders) {
    if (rand() > 0.45) continue;
    const ship = new Date(r[col.ShipDate]);
    const days = Math.round((ship - new Date(r[col.OrderDate])) / 86400000);
    const at = new Date(ship.getTime() + (1 + Math.floor(rand() * 4)) * 86400000);
    const stamp = `${at.getUTCFullYear()}-${pad(at.getUTCMonth() + 1)}-${pad(at.getUTCDate())} ${pad(8 + Math.floor(rand() * 14))}:${pad(Math.floor(rand() * 60))}`;
    let rating = Math.round(5.4 - days * 0.6 + (rand() - 0.5) * 2.6);
    rating = Math.max(1, Math.min(5, rating));
    const comment = rand() < 0.45 ? (rating >= 4 ? pick(good) : rating <= 2 ? pick(bad) : pick([...good, ...bad])) : '';
    const rec = rand() < 0.15 ? '' : rating >= 4 ? 'Có' : rating <= 2 ? 'Không' : pick(['Có', 'Không']);
    rows.push({
      FeedbackID: ++fid,
      OrderID: r[col.OrderID],
      CustomerID: r[col.CustomerKey],
      SubmittedAt: stamp,
      Channel: r[col.Channel],
      Rating: rand() < 0.1 ? '' : rating,
      DeliveryDays: rand() < 0.08 ? '' : days,
      Recommend: rec,
      Comment: comment,
    });
  }
  // the same order rated a second time, a few days later, with a new FeedbackID
  for (const i of [5, 17, 33, 48, 61]) {
    const o = rows[i];
    const later = o.SubmittedAt.replace(/^(\d{4}-\d{2}-)(\d{2})/, (m, a, d) => `${a}${pad(Math.min(28, Number(d) + 2))}`);
    rows.push({ ...o, FeedbackID: ++fid, SubmittedAt: later, Rating: o.Rating === '' ? 4 : Math.min(5, Number(o.Rating) + 1), Comment: 'Cập nhật: shop đã hỗ trợ đổi hàng' });
  }
  rows.sort((a, b) => a.SubmittedAt.localeCompare(b.SubmittedAt));
  // rows exported twice by the survey tool (identical, FeedbackID included)
  for (const i of [9, 40, 77, 90]) rows.splice(i + 1, 0, { ...rows[i] });
  const head = Object.keys(rows[0]);
  write('raw/feedback.csv', [head.join(','), ...rows.map((r) => head.map((h) => cell(r[h])).join(','))].join('\n'));
}

// ---------------------------------------------------------------- ab_test.csv (Python only)
// A checkout page experiment for the hypothesis testing lesson: each visitor sees version A (old)
// or B (new). B lifts conversion (mostly on mobile); revenue per buyer is the same in both groups.
{
  const rand = rng(20251103);
  const normal = () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());
  const pad = (n) => String(n).padStart(2, '0');
  const rows = [];
  for (let i = 1; i <= 6000; i++) {
    const group = rand() < 0.5 ? 'A' : 'B';
    const device = rand() < 0.62 ? 'Mobile' : 'Desktop';
    const day = 3 + Math.floor(rand() * 28);
    const base = device === 'Mobile' ? 0.085 : 0.125;
    const lift = group === 'B' ? (device === 'Mobile' ? 0.03 : 0.008) : 0;
    const converted = rand() < base + lift ? 1 : 0;
    const revenue = converted ? Math.round(Math.exp(13.25 + 0.55 * normal()) / 1000) * 1000 : 0;
    rows.push([i, group, device, `2025-11-${pad(day)}`, converted, revenue]);
  }
  write('ab_test.csv', ['UserID,Group,Device,VisitDate,Converted,Revenue', ...rows.map((r) => r.join(','))].join('\n'));
}
