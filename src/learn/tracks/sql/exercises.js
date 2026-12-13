// SQL practice exercises (original content).
// Each exercise: slug, title, level, skills, tables, ordered (row order is graded),
// prompt (markdown), hints, solution (string for both dialects, or { sqlite, postgres }), explain (markdown).
// Verify after editing: node src/learn/tracks/sql/tools/verify-exercises.mjs

import more from './exercises-more.js';

const LINE = 'oi.quantity * oi.unit_price * (1 - oi.discount)';

export const LEVELS = [
  { id: 'easy', label: 'Dễ' },
  { id: 'medium', label: 'Trung bình' },
  { id: 'hard', label: 'Khó' },
  { id: 'nightmare', label: 'Ác mộng' },
];

const exercises = [
  // ---------------------------------------------------------------- EASY
  {
    slug: 'customer-list',
    title: 'Danh sách khách hàng',
    level: 'easy',
    skills: ['select', 'order by'],
    tables: ['customers'],
    ordered: true,
    prompt: `Đội chăm sóc khách hàng cần danh sách liên hệ để gọi điện.

Trả về \`customer_id\`, \`full_name\`, \`city\` của **mọi** khách hàng, sắp xếp theo \`customer_id\` tăng dần.`,
    hints: ['Chỉ chọn đúng 3 cột được yêu cầu, theo đúng thứ tự.', 'ORDER BY customer_id'],
    solution: `SELECT customer_id, full_name, city
FROM customers
ORDER BY customer_id;`,
    explain: 'Liệt kê cột cụ thể thay vì `SELECT *` giúp kết quả ổn định khi bảng thêm cột, và rõ ràng hơn cho người đọc.',
  },
  {
    slug: 'hanoi-customers',
    title: 'Khách hàng ở Hà Nội',
    level: 'easy',
    skills: ['where', 'order by'],
    tables: ['customers'],
    ordered: true,
    prompt: `Trả về \`customer_id\`, \`full_name\`, \`signup_date\` của khách có \`city\` là \`'Hà Nội'\`.

Sắp xếp theo \`signup_date\` tăng dần, cùng ngày thì theo \`customer_id\`.`,
    hints: ["So sánh chuỗi phải đúng chính tả và dấu: city = 'Hà Nội'.", 'ORDER BY có thể nhận nhiều cột, cột sau dùng để phân xử khi cột trước bằng nhau.'],
    solution: `SELECT customer_id, full_name, signup_date
FROM customers
WHERE city = 'Hà Nội'
ORDER BY signup_date, customer_id;`,
    explain: 'Khi sắp xếp theo một cột có thể trùng giá trị (ngày), luôn thêm cột phân xử như khóa chính để thứ tự xác định, không phụ thuộc vào cách database đọc dữ liệu.',
  },
  {
    slug: 'mid-range-products',
    title: 'Sản phẩm tầm giá 200 đến 500 nghìn',
    level: 'easy',
    skills: ['where', 'between'],
    tables: ['products'],
    ordered: true,
    prompt: `Tìm sản phẩm **đang bán** (\`is_active = 1\`) có giá từ 200.000 đến 500.000 (tính cả hai đầu).

Trả về \`product_id\`, \`product_name\`, \`price\`, sắp xếp theo \`price\` giảm dần, cùng giá thì theo \`product_id\` tăng dần.`,
    hints: ['BETWEEN a AND b bao gồm cả a và b.', 'Kết hợp hai điều kiện bằng AND.'],
    solution: `SELECT product_id, product_name, price
FROM products
WHERE is_active = 1
  AND price BETWEEN 200000 AND 500000
ORDER BY price DESC, product_id;`,
    explain: '`BETWEEN` là cách viết gọn của `price >= 200000 AND price <= 500000`. Cẩn thận khi dùng `BETWEEN` với thời gian: `BETWEEN \'2025-03-01\' AND \'2025-03-31\'` sẽ bỏ sót các đơn trong ngày 31 sau 00:00.',
  },
  {
    slug: 'missing-email',
    title: 'Khách chưa có email',
    level: 'easy',
    skills: ['where', 'null'],
    tables: ['customers'],
    ordered: true,
    prompt: `Trả về \`customer_id\`, \`full_name\` của khách **không có email**, sắp xếp theo \`customer_id\`.`,
    hints: ['`email = NULL` không bao giờ đúng.', 'Dùng IS NULL.'],
    solution: `SELECT customer_id, full_name
FROM customers
WHERE email IS NULL
ORDER BY customer_id;`,
    explain: 'NULL nghĩa là "không biết". So sánh bất kỳ giá trị nào với NULL bằng `=` cho kết quả NULL (không phải TRUE), nên dòng đó bị loại. Luôn dùng `IS NULL` / `IS NOT NULL`.',
  },
  {
    slug: 'top-5-expensive',
    title: '5 sản phẩm đắt nhất',
    level: 'easy',
    skills: ['order by', 'limit'],
    tables: ['products'],
    ordered: true,
    prompt: `Trả về \`product_name\`, \`price\` của 5 sản phẩm có giá cao nhất (tính cả sản phẩm ngừng bán).

Sắp xếp theo \`price\` giảm dần, cùng giá thì theo \`product_id\` tăng dần.`,
    hints: ['ORDER BY ... DESC rồi LIMIT 5.'],
    solution: `SELECT product_name, price
FROM products
ORDER BY price DESC, product_id
LIMIT 5;`,
    explain: '`LIMIT` chạy sau `ORDER BY`. Không có `ORDER BY` thì "5 dòng đầu" là 5 dòng bất kỳ.',
  },
  {
    slug: 'distinct-cities',
    title: 'Các thành phố có khách',
    level: 'easy',
    skills: ['distinct', 'null'],
    tables: ['customers'],
    ordered: false,
    prompt: `Trả về danh sách **không trùng lặp** các thành phố có khách hàng, bỏ qua giá trị NULL. Một cột: \`city\`.

Thứ tự dòng không quan trọng.`,
    hints: ['SELECT DISTINCT city', 'Thêm điều kiện loại NULL.'],
    solution: `SELECT DISTINCT city
FROM customers
WHERE city IS NOT NULL;`,
    explain: '`DISTINCT` coi các NULL là bằng nhau và vẫn giữ lại một dòng NULL, nên phải lọc riêng nếu không muốn nó.',
  },
  {
    slug: 'count-cancelled',
    title: 'Đếm đơn bị hủy',
    level: 'easy',
    skills: ['count', 'where'],
    tables: ['orders'],
    ordered: false,
    prompt: `Có bao nhiêu đơn hàng có \`status = 'cancelled'\`? Trả về một dòng, một cột \`cancelled_orders\`.`,
    hints: ['COUNT(*) đếm số dòng sau khi WHERE lọc.'],
    solution: `SELECT COUNT(*) AS cancelled_orders
FROM orders
WHERE status = 'cancelled';`,
    explain: '`COUNT(*)` đếm dòng; `COUNT(cột)` chỉ đếm dòng mà cột đó khác NULL.',
  },
  {
    slug: 'shirts',
    title: 'Sản phẩm bắt đầu bằng "Áo"',
    level: 'easy',
    skills: ['like'],
    tables: ['products'],
    ordered: true,
    prompt: `Trả về \`product_id\`, \`product_name\` của các sản phẩm có tên **bắt đầu bằng** \`Áo\` (viết hoa chữ Á), sắp xếp theo \`product_id\`.`,
    hints: ["LIKE 'Áo%': dấu % khớp với chuỗi bất kỳ."],
    solution: `SELECT product_id, product_name
FROM products
WHERE product_name LIKE 'Áo%'
ORDER BY product_id;`,
    explain: '`%` khớp 0 hoặc nhiều ký tự, `_` khớp đúng 1 ký tự. PostgreSQL phân biệt hoa thường với `LIKE` (dùng `ILIKE` nếu muốn không phân biệt); SQLite chỉ không phân biệt hoa thường với chữ không dấu.',
  },
  {
    slug: 'march-problem-orders',
    title: 'Đơn có vấn đề trong tháng 3',
    level: 'easy',
    skills: ['where', 'in', 'date'],
    tables: ['orders'],
    ordered: true,
    prompt: `Lấy các đơn **đặt trong tháng 3/2025** có trạng thái \`'cancelled'\` hoặc \`'returned'\`.

Trả về \`order_id\`, \`order_date\`, \`status\`, sắp xếp theo \`order_date\`.`,
    hints: ["Lọc khoảng thời gian bằng order_date >= '2025-03-01' AND order_date < '2025-04-01'.", "status IN ('cancelled', 'returned')"],
    solution: `SELECT order_id, order_date, status
FROM orders
WHERE order_date >= '2025-03-01'
  AND order_date < '2025-04-01'
  AND status IN ('cancelled', 'returned')
ORDER BY order_date;`,
    explain: 'Lọc thời gian bằng khoảng nửa mở `[đầu, cuối)` là cách an toàn nhất: không bỏ sót giờ cuối ngày, không phụ thuộc tháng có 30 hay 31 ngày, và database vẫn dùng được index trên cột thời gian.',
  },
  {
    slug: 'price-with-vat',
    title: 'Giá sau VAT',
    level: 'easy',
    skills: ['expression', 'alias', 'round'],
    tables: ['products'],
    ordered: true,
    prompt: `Tính giá đã gồm VAT 10% cho mọi sản phẩm.

Trả về \`product_name\`, \`price\`, \`price_with_vat\` (làm tròn tới đơn vị đồng), sắp xếp theo \`product_id\`.`,
    hints: ['price * 1.1', 'ROUND(x) hoặc ROUND(x, 0)'],
    solution: `SELECT product_name,
       price,
       ROUND(price * 1.1) AS price_with_vat
FROM products
ORDER BY product_id;`,
    explain: 'Nhân với `1.1` (số thập phân) thay vì `11 / 10`: chia hai số nguyên trong SQL là chia nguyên, `11 / 10 = 1`.',
  },
  {
    slug: 'unknown-city',
    title: 'Điền "Chưa rõ" cho thành phố trống',
    level: 'easy',
    skills: ['coalesce', 'null'],
    tables: ['customers'],
    ordered: true,
    prompt: `Trả về \`customer_id\`, \`full_name\`, \`city\` của mọi khách, nhưng nếu \`city\` là NULL thì hiện \`'Chưa rõ'\`. Sắp xếp theo \`customer_id\`.`,
    hints: ['COALESCE(a, b) trả về giá trị đầu tiên khác NULL.'],
    solution: `SELECT customer_id,
       full_name,
       COALESCE(city, 'Chưa rõ') AS city
FROM customers
ORDER BY customer_id;`,
    explain: '`COALESCE` nhận nhiều tham số và trả về giá trị đầu tiên khác NULL, rất hay dùng để điền giá trị mặc định trước khi báo cáo.',
  },
  {
    slug: 'price-tier',
    title: 'Phân nhóm giá sản phẩm',
    level: 'easy',
    skills: ['case when'],
    tables: ['products'],
    ordered: true,
    prompt: `Gắn nhãn \`tier\` cho từng sản phẩm:

- giá dưới 200.000: \`'Bình dân'\`
- từ 200.000 đến 600.000: \`'Tầm trung'\`
- trên 600.000: \`'Cao cấp'\`

Trả về \`product_name\`, \`price\`, \`tier\`, sắp xếp theo \`price\` tăng dần rồi \`product_id\`.`,
    hints: ['CASE WHEN ... THEN ... WHEN ... THEN ... ELSE ... END', 'CASE dừng ở nhánh đúng đầu tiên, nên thứ tự điều kiện quan trọng.'],
    solution: `SELECT product_name,
       price,
       CASE
         WHEN price < 200000 THEN 'Bình dân'
         WHEN price <= 600000 THEN 'Tầm trung'
         ELSE 'Cao cấp'
       END AS tier
FROM products
ORDER BY price, product_id;`,
    explain: 'Vì CASE dừng ở nhánh đúng đầu tiên, nhánh thứ hai chỉ cần `price <= 600000`, không phải viết lại `price >= 200000`.',
  },

  // ---------------------------------------------------------------- MEDIUM
  {
    slug: 'orders-by-status',
    title: 'Số đơn theo trạng thái',
    level: 'medium',
    skills: ['group by', 'count'],
    tables: ['orders'],
    ordered: true,
    prompt: `Đếm số đơn của từng \`status\`. Trả về \`status\`, \`order_count\`, sắp xếp theo \`order_count\` giảm dần, rồi \`status\`.`,
    hints: ['GROUP BY status'],
    solution: `SELECT status, COUNT(*) AS order_count
FROM orders
GROUP BY status
ORDER BY order_count DESC, status;`,
    explain: 'Mọi cột trong SELECT không nằm trong hàm tổng hợp phải có mặt trong GROUP BY.',
  },
  {
    slug: 'monthly-revenue',
    title: 'Doanh thu theo tháng',
    level: 'medium',
    skills: ['join', 'group by', 'date'],
    tables: ['orders', 'order_items'],
    ordered: true,
    prompt: `Tính doanh thu hàng hóa (không tính phí ship) của các đơn \`'delivered'\` theo tháng đặt hàng.

Thành tiền một dòng = \`quantity * unit_price * (1 - discount)\`.

Trả về \`month\` dạng \`'YYYY-MM'\` và \`revenue\` (làm tròn tới đồng), sắp xếp theo \`month\`.`,
    hints: ["SQLite: strftime('%Y-%m', order_date). PostgreSQL: to_char(order_date, 'YYYY-MM').", 'JOIN orders với order_items qua order_id, lọc status trước khi cộng.'],
    solution: {
      sqlite: `SELECT strftime('%Y-%m', o.order_date) AS month,
       ROUND(SUM(${LINE})) AS revenue
FROM orders o
JOIN order_items oi ON oi.order_id = o.order_id
WHERE o.status = 'delivered'
GROUP BY month
ORDER BY month;`,
      postgres: `SELECT to_char(o.order_date, 'YYYY-MM') AS month,
       ROUND(SUM(${LINE})) AS revenue
FROM orders o
JOIN order_items oi ON oi.order_id = o.order_id
WHERE o.status = 'delivered'
GROUP BY month
ORDER BY month;`,
    },
    explain: 'Hàm định dạng ngày khác nhau giữa các hệ: SQLite có `strftime`, PostgreSQL có `to_char` và `date_trunc(\'month\', ...)`. Snowflake dùng `TO_CHAR` hoặc `DATE_TRUNC` giống PostgreSQL.',
  },
  {
    slug: 'frequent-customers',
    title: 'Khách mua nhiều',
    level: 'medium',
    skills: ['join', 'group by', 'having'],
    tables: ['customers', 'orders'],
    ordered: true,
    prompt: `Tìm khách có **từ 12 đơn trở lên** (không tính đơn \`'cancelled'\`).

Trả về \`customer_id\`, \`full_name\`, \`order_count\`, sắp xếp theo \`order_count\` giảm dần rồi \`customer_id\`.`,
    hints: ['WHERE lọc dòng trước khi gom nhóm; HAVING lọc nhóm sau khi gom.', 'HAVING COUNT(*) >= 12'],
    solution: `SELECT c.customer_id, c.full_name, COUNT(*) AS order_count
FROM customers c
JOIN orders o ON o.customer_id = c.customer_id
WHERE o.status <> 'cancelled'
GROUP BY c.customer_id, c.full_name
HAVING COUNT(*) >= 12
ORDER BY order_count DESC, c.customer_id;`,
    explain: 'Thứ tự xử lý logic: FROM/JOIN → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT. Vì vậy điều kiện trên từng dòng đặt ở WHERE, điều kiện trên kết quả tổng hợp đặt ở HAVING.',
  },
  {
    slug: 'january-orders',
    title: 'Đơn tháng 1 kèm tên khách',
    level: 'medium',
    skills: ['join', 'date'],
    tables: ['orders', 'customers'],
    ordered: true,
    prompt: `Trả về \`order_id\`, \`order_date\`, \`full_name\` của các đơn đặt trong tháng 1/2025, sắp xếp theo \`order_date\`.`,
    hints: ['JOIN customers ON customers.customer_id = orders.customer_id'],
    solution: `SELECT o.order_id, o.order_date, c.full_name
FROM orders o
JOIN customers c ON c.customer_id = o.customer_id
WHERE o.order_date >= '2025-01-01'
  AND o.order_date < '2025-02-01'
ORDER BY o.order_date;`,
    explain: 'Đặt bí danh ngắn cho bảng (`o`, `c`) và luôn ghi rõ cột thuộc bảng nào khi JOIN để tránh lỗi "ambiguous column".',
  },
  {
    slug: 'never-sold',
    title: 'Sản phẩm chưa bán được',
    level: 'medium',
    skills: ['left join', 'anti join'],
    tables: ['products', 'order_items'],
    ordered: true,
    prompt: `Tìm sản phẩm **chưa từng xuất hiện** trong bất kỳ đơn nào. Trả về \`product_id\`, \`product_name\`, sắp xếp theo \`product_id\`.`,
    hints: ['Cách 1: LEFT JOIN rồi lọc dòng bên phải là NULL.', 'Cách 2: WHERE NOT EXISTS (SELECT 1 FROM order_items ...).'],
    solution: `SELECT p.product_id, p.product_name
FROM products p
WHERE NOT EXISTS (
  SELECT 1 FROM order_items oi WHERE oi.product_id = p.product_id
)
ORDER BY p.product_id;`,
    explain: 'Đây là mẫu "anti join". Tránh `NOT IN (SELECT ...)` khi cột con có thể NULL: chỉ một NULL trong danh sách là `NOT IN` trả về rỗng.',
  },
  {
    slug: 'category-revenue',
    title: 'Doanh thu theo danh mục',
    level: 'medium',
    skills: ['join', 'group by'],
    tables: ['order_items', 'orders', 'products', 'categories'],
    ordered: true,
    prompt: `Tính doanh thu hàng hóa của đơn \`'delivered'\` theo danh mục sản phẩm (danh mục trực tiếp của sản phẩm).

Trả về \`category_name\`, \`revenue\` (làm tròn tới đồng), sắp xếp theo \`revenue\` giảm dần.`,
    hints: ['Cần nối 4 bảng: order_items → orders (lọc status), order_items → products → categories.'],
    solution: `SELECT cat.category_name,
       ROUND(SUM(${LINE})) AS revenue
FROM order_items oi
JOIN orders o ON o.order_id = oi.order_id
JOIN products p ON p.product_id = oi.product_id
JOIN categories cat ON cat.category_id = p.category_id
WHERE o.status = 'delivered'
GROUP BY cat.category_name
ORDER BY revenue DESC;`,
    explain: 'Khi nối nhiều bảng, hãy nghĩ về **độ hạt** (grain) của kết quả trung gian: ở đây mỗi dòng là một dòng sản phẩm trong đơn, nên cộng thành tiền từng dòng là đúng.',
  },
  {
    slug: 'aov-by-channel',
    title: 'Giá trị đơn trung bình theo kênh',
    level: 'medium',
    skills: ['subquery', 'group by', 'avg'],
    tables: ['orders', 'order_items'],
    ordered: true,
    prompt: `Với các đơn \`'delivered'\`, tính **giá trị đơn trung bình** (AOV) theo \`channel\`. Giá trị đơn = tổng thành tiền các dòng + \`shipping_fee\`.

Trả về \`channel\`, \`orders\` (số đơn), \`avg_order_value\` (làm tròn tới đồng), sắp xếp theo \`avg_order_value\` giảm dần.`,
    hints: ['Bước 1: tính giá trị từng đơn (GROUP BY order_id).', 'Bước 2: lấy trung bình theo kênh từ kết quả bước 1.', 'Không được AVG trực tiếp trên order_items: đó là trung bình mỗi dòng, không phải mỗi đơn.'],
    solution: `WITH order_value AS (
  SELECT o.order_id,
         o.channel,
         SUM(${LINE}) + o.shipping_fee AS value
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  WHERE o.status = 'delivered'
  GROUP BY o.order_id, o.channel, o.shipping_fee
)
SELECT channel,
       COUNT(*) AS orders,
       ROUND(AVG(value)) AS avg_order_value
FROM order_value
GROUP BY channel
ORDER BY avg_order_value DESC;`,
    explain: 'Lỗi kinh điển: cộng `shipping_fee` sau khi JOIN với order_items sẽ cộng phí ship nhiều lần (mỗi dòng sản phẩm một lần). Gom về đúng độ hạt "một dòng mỗi đơn" trước rồi mới tổng hợp tiếp.',
  },
  {
    slug: 'customers-without-orders',
    title: 'Khách chưa từng đặt hàng',
    level: 'medium',
    skills: ['left join', 'anti join'],
    tables: ['customers', 'orders'],
    ordered: true,
    prompt: `Trả về \`customer_id\`, \`full_name\`, \`signup_date\` của khách **chưa có đơn nào**, sắp xếp theo \`customer_id\`.`,
    hints: ['LEFT JOIN orders rồi WHERE o.order_id IS NULL.'],
    solution: `SELECT c.customer_id, c.full_name, c.signup_date
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id
WHERE o.order_id IS NULL
ORDER BY c.customer_id;`,
    explain: 'Với LEFT JOIN, điều kiện lọc bảng bên phải phải đặt cẩn thận: `WHERE o.status = ...` sẽ biến LEFT JOIN thành INNER JOIN. Ở đây ta cố ý lọc `IS NULL` để giữ khách không khớp.',
  },
  {
    slug: 'employee-manager',
    title: 'Nhân viên và quản lý',
    level: 'medium',
    skills: ['self join', 'left join'],
    tables: ['employees'],
    ordered: true,
    prompt: `Trả về \`full_name\`, \`title\`, \`manager_name\` (tên quản lý trực tiếp) của mọi nhân viên. Giám đốc không có quản lý thì \`manager_name\` là NULL.

Sắp xếp theo \`employee_id\`.`,
    hints: ['JOIN bảng employees với chính nó, đặt hai bí danh khác nhau.', 'Dùng LEFT JOIN để không mất giám đốc.'],
    solution: `SELECT e.full_name,
       e.title,
       m.full_name AS manager_name
FROM employees e
LEFT JOIN employees m ON m.employee_id = e.manager_id
ORDER BY e.employee_id;`,
    explain: 'Self join là JOIN một bảng với chính nó. Dùng INNER JOIN ở đây sẽ làm mất dòng giám đốc vì `manager_id` là NULL.',
  },
  {
    slug: 'referrers',
    title: 'Ai giới thiệu nhiều khách nhất',
    level: 'medium',
    skills: ['self join', 'group by'],
    tables: ['customers'],
    ordered: true,
    prompt: `Cột \`referred_by\` cho biết ai đã giới thiệu khách. Với mỗi người **đã giới thiệu ít nhất một khách**, trả về \`referrer_id\`, \`referrer_name\`, \`referred_count\`.

Sắp xếp theo \`referred_count\` giảm dần rồi \`referrer_id\`.`,
    hints: ['JOIN customers (người được giới thiệu) với customers (người giới thiệu) qua referred_by.'],
    solution: `SELECT r.customer_id AS referrer_id,
       r.full_name AS referrer_name,
       COUNT(*) AS referred_count
FROM customers c
JOIN customers r ON r.customer_id = c.referred_by
GROUP BY r.customer_id, r.full_name
ORDER BY referred_count DESC, referrer_id;`,
    explain: 'Hướng của JOIN quyết định ý nghĩa: mỗi dòng `c` là một khách được giới thiệu, nối sang `r` là người giới thiệu, rồi đếm theo `r`.',
  },
  {
    slug: 'payment-method-share',
    title: 'Tỉ trọng phương thức thanh toán',
    level: 'medium',
    skills: ['group by', 'subquery', 'percent'],
    tables: ['payments'],
    ordered: true,
    prompt: `Tính số lần thanh toán và tỉ trọng (%) của từng \`method\` trên tổng số lần thanh toán.

Trả về \`method\`, \`payments\`, \`pct\` (làm tròn 1 chữ số thập phân), sắp xếp theo \`payments\` giảm dần rồi \`method\`.`,
    hints: ['Tổng số dòng có thể lấy bằng subquery (SELECT COUNT(*) FROM payments).', 'Nhân 100.0 trước khi chia để tránh chia nguyên.'],
    solution: `SELECT method,
       COUNT(*) AS payments,
       ROUND(100.0 * COUNT(*) / (SELECT COUNT(*) FROM payments), 1) AS pct
FROM payments
GROUP BY method
ORDER BY payments DESC, method;`,
    explain: '`COUNT(*) / tổng` là phép chia hai số nguyên, kết quả bị cắt về 0. Nhân `100.0` trước để chuyển sang số thập phân.',
  },
  {
    slug: 'first-order',
    title: 'Đơn đầu tiên của mỗi khách',
    level: 'medium',
    skills: ['group by', 'min'],
    tables: ['orders'],
    ordered: true,
    prompt: `Với mỗi khách đã từng đặt hàng, trả về \`customer_id\`, \`first_order_date\` (thời điểm đặt đơn sớm nhất), \`order_count\` (tổng số đơn, tính cả đơn hủy).

Sắp xếp theo \`first_order_date\`.`,
    hints: ['MIN(order_date) và COUNT(*) trong cùng một GROUP BY.'],
    solution: `SELECT customer_id,
       MIN(order_date) AS first_order_date,
       COUNT(*) AS order_count
FROM orders
GROUP BY customer_id
ORDER BY first_order_date;`,
    explain: 'Một truy vấn GROUP BY có thể tính nhiều chỉ số cùng lúc, không cần JOIN nhiều subquery.',
  },
  {
    slug: 'orders-by-weekday',
    title: 'Ngày nào trong tuần bán chạy',
    level: 'medium',
    skills: ['date', 'group by'],
    tables: ['orders'],
    ordered: true,
    prompt: `Đếm số đơn (không tính \`'cancelled'\`) theo thứ trong tuần. \`weekday\` là số nguyên: 0 = Chủ nhật, 1 = Thứ hai, ..., 6 = Thứ bảy.

Trả về \`weekday\`, \`orders\`, sắp xếp theo \`weekday\`.`,
    hints: ["SQLite: CAST(strftime('%w', order_date) AS INTEGER).", 'PostgreSQL: EXTRACT(DOW FROM order_date)::int.'],
    solution: {
      sqlite: `SELECT CAST(strftime('%w', order_date) AS INTEGER) AS weekday,
       COUNT(*) AS orders
FROM orders
WHERE status <> 'cancelled'
GROUP BY weekday
ORDER BY weekday;`,
      postgres: `SELECT EXTRACT(DOW FROM order_date)::int AS weekday,
       COUNT(*) AS orders
FROM orders
WHERE status <> 'cancelled'
GROUP BY weekday
ORDER BY weekday;`,
    },
    explain: 'Quy ước đánh số thứ khác nhau giữa các hệ: `DOW` của PostgreSQL và `%w` của SQLite đều lấy 0 là Chủ nhật, còn `ISODOW` của PostgreSQL lấy 1 là Thứ hai và 7 là Chủ nhật.',
  },
  {
    slug: 'delivered-unpaid',
    title: 'Đơn đã giao nhưng chưa ghi nhận thanh toán',
    level: 'medium',
    skills: ['anti join', 'data quality'],
    tables: ['orders', 'payments'],
    ordered: true,
    prompt: `Kế toán cần danh sách đơn \`'delivered'\` mà **không có dòng thanh toán nào** trong \`payments\`.

Trả về \`order_id\`, \`customer_id\`, \`order_date\`, sắp xếp theo \`order_id\`.`,
    hints: ['NOT EXISTS với payments theo order_id.'],
    solution: `SELECT o.order_id, o.customer_id, o.order_date
FROM orders o
WHERE o.status = 'delivered'
  AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.order_id = o.order_id)
ORDER BY o.order_id;`,
    explain: 'Kiểm tra đối soát kiểu này là một quality check rất thực tế: tìm bản ghi ở bảng A không có bản ghi tương ứng ở bảng B.',
  },
  {
    slug: 'monthly-active-buyers',
    title: 'Số khách mua mỗi tháng',
    level: 'medium',
    skills: ['count distinct', 'date', 'group by'],
    tables: ['orders'],
    ordered: true,
    prompt: `Với mỗi tháng, đếm số **khách khác nhau** có ít nhất một đơn không bị hủy.

Trả về \`month\` (\`'YYYY-MM'\`), \`buyers\`, sắp xếp theo \`month\`.`,
    hints: ['COUNT(DISTINCT customer_id)'],
    solution: {
      sqlite: `SELECT strftime('%Y-%m', order_date) AS month,
       COUNT(DISTINCT customer_id) AS buyers
FROM orders
WHERE status <> 'cancelled'
GROUP BY month
ORDER BY month;`,
      postgres: `SELECT to_char(order_date, 'YYYY-MM') AS month,
       COUNT(DISTINCT customer_id) AS buyers
FROM orders
WHERE status <> 'cancelled'
GROUP BY month
ORDER BY month;`,
    },
    explain: 'Lưu ý: không thể cộng `buyers` của 12 tháng để ra số khách cả năm, vì một khách mua nhiều tháng sẽ bị đếm nhiều lần. Số đếm khác nhau (distinct) không cộng dồn được.',
  },

  // ---------------------------------------------------------------- HARD
  {
    slug: 'above-category-average',
    title: 'Sản phẩm đắt hơn trung bình danh mục',
    level: 'hard',
    skills: ['subquery', 'window function'],
    tables: ['products'],
    ordered: true,
    prompt: `Tìm sản phẩm có \`price\` **cao hơn giá trung bình của các sản phẩm cùng danh mục** (tính mọi sản phẩm, kể cả ngừng bán).

Trả về \`product_id\`, \`product_name\`, \`price\`, \`category_avg\` (làm tròn tới đồng), sắp xếp theo \`product_id\`.`,
    hints: ['Cách 1: subquery tương quan tính AVG(price) cho cùng category_id.', 'Cách 2: AVG(price) OVER (PARTITION BY category_id) trong một CTE rồi lọc bên ngoài.'],
    solution: `WITH p AS (
  SELECT product_id, product_name, price,
         AVG(price) OVER (PARTITION BY category_id) AS category_avg
  FROM products
)
SELECT product_id, product_name, price, ROUND(category_avg) AS category_avg
FROM p
WHERE price > category_avg
ORDER BY product_id;`,
    explain: 'Window function không được dùng trực tiếp trong WHERE (WHERE chạy trước khi window được tính), nên phải tính trong CTE/subquery rồi lọc ở tầng ngoài.',
  },
  {
    slug: 'top-3-per-category',
    title: 'Top 3 sản phẩm mỗi danh mục',
    level: 'hard',
    skills: ['window function', 'row_number', 'cte'],
    tables: ['order_items', 'orders', 'products', 'categories'],
    ordered: true,
    prompt: `Với mỗi danh mục, lấy **3 sản phẩm có doanh thu hàng hóa cao nhất** (đơn \`'delivered'\`). Nếu bằng doanh thu thì ưu tiên \`product_id\` nhỏ hơn. Danh mục có ít hơn 3 sản phẩm bán được thì lấy hết.

Trả về \`category_name\`, \`product_name\`, \`revenue\` (làm tròn tới đồng), \`rnk\` (1, 2, 3), sắp xếp theo \`category_name\` rồi \`rnk\`.`,
    hints: ['Tính doanh thu mỗi sản phẩm trước.', 'ROW_NUMBER() OVER (PARTITION BY category_id ORDER BY revenue DESC, product_id)', 'Lọc rnk <= 3 ở tầng ngoài.'],
    solution: `WITH product_revenue AS (
  SELECT p.product_id, p.product_name, p.category_id,
         SUM(${LINE}) AS revenue
  FROM order_items oi
  JOIN orders o ON o.order_id = oi.order_id
  JOIN products p ON p.product_id = oi.product_id
  WHERE o.status = 'delivered'
  GROUP BY p.product_id, p.product_name, p.category_id
),
ranked AS (
  SELECT pr.*,
         ROW_NUMBER() OVER (PARTITION BY category_id ORDER BY revenue DESC, product_id) AS rnk
  FROM product_revenue pr
)
SELECT c.category_name, r.product_name, ROUND(r.revenue) AS revenue, r.rnk
FROM ranked r
JOIN categories c ON c.category_id = r.category_id
WHERE r.rnk <= 3
ORDER BY c.category_name, r.rnk;`,
    explain: '"Top N mỗi nhóm" là một trong những mẫu hay gặp nhất khi phỏng vấn. `ROW_NUMBER` cho đúng N dòng; `RANK`/`DENSE_RANK` có thể trả nhiều hơn N khi bằng nhau.',
  },
  {
    slug: 'cumulative-revenue',
    title: 'Doanh thu lũy kế theo tháng',
    level: 'hard',
    skills: ['window function', 'running total'],
    tables: ['orders', 'order_items'],
    ordered: true,
    prompt: `Tính doanh thu hàng hóa của đơn \`'delivered'\` theo tháng và **doanh thu lũy kế** từ đầu năm.

Trả về \`month\` (\`'YYYY-MM'\`), \`revenue\`, \`cumulative_revenue\` (cả hai làm tròn tới đồng), sắp xếp theo \`month\`.`,
    hints: ['Tính doanh thu tháng trong CTE.', 'SUM(revenue) OVER (ORDER BY month)'],
    solution: {
      sqlite: `WITH monthly AS (
  SELECT strftime('%Y-%m', o.order_date) AS month,
         SUM(${LINE}) AS revenue
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  WHERE o.status = 'delivered'
  GROUP BY month
)
SELECT month,
       ROUND(revenue) AS revenue,
       ROUND(SUM(revenue) OVER (ORDER BY month)) AS cumulative_revenue
FROM monthly
ORDER BY month;`,
      postgres: `WITH monthly AS (
  SELECT to_char(o.order_date, 'YYYY-MM') AS month,
         SUM(${LINE}) AS revenue
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  WHERE o.status = 'delivered'
  GROUP BY month
)
SELECT month,
       ROUND(revenue) AS revenue,
       ROUND(SUM(revenue) OVER (ORDER BY month)) AS cumulative_revenue
FROM monthly
ORDER BY month;`,
    },
    explain: '`SUM(...) OVER (ORDER BY ...)` mặc định cộng từ dòng đầu tới dòng hiện tại (và các dòng bằng giá trị sắp xếp với nó). Làm tròn ở bước cuối để không cộng dồn sai số làm tròn.',
  },
  {
    slug: 'month-over-month',
    title: 'Tăng trưởng so với tháng trước',
    level: 'hard',
    skills: ['window function', 'lag'],
    tables: ['orders', 'order_items'],
    ordered: true,
    prompt: `Từ doanh thu hàng hóa theo tháng của đơn \`'delivered'\`, tính tăng trưởng so với tháng trước.

Trả về \`month\`, \`revenue\`, \`prev_revenue\`, \`growth_pct\`:

- \`revenue\`, \`prev_revenue\` làm tròn tới đồng; tháng đầu tiên \`prev_revenue\` là NULL.
- \`growth_pct\` = (revenue - prev_revenue) / prev_revenue * 100, làm tròn 1 chữ số; tháng đầu là NULL.

Sắp xếp theo \`month\`.`,
    hints: ['LAG(revenue) OVER (ORDER BY month)', 'Tính trên giá trị chưa làm tròn, làm tròn ở SELECT cuối.'],
    solution: {
      sqlite: `WITH monthly AS (
  SELECT strftime('%Y-%m', o.order_date) AS month,
         SUM(${LINE}) AS revenue
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  WHERE o.status = 'delivered'
  GROUP BY month
),
with_prev AS (
  SELECT month, revenue, LAG(revenue) OVER (ORDER BY month) AS prev_revenue
  FROM monthly
)
SELECT month,
       ROUND(revenue) AS revenue,
       ROUND(prev_revenue) AS prev_revenue,
       ROUND((revenue - prev_revenue) * 100.0 / prev_revenue, 1) AS growth_pct
FROM with_prev
ORDER BY month;`,
      postgres: `WITH monthly AS (
  SELECT to_char(o.order_date, 'YYYY-MM') AS month,
         SUM(${LINE}) AS revenue
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  WHERE o.status = 'delivered'
  GROUP BY month
),
with_prev AS (
  SELECT month, revenue, LAG(revenue) OVER (ORDER BY month) AS prev_revenue
  FROM monthly
)
SELECT month,
       ROUND(revenue) AS revenue,
       ROUND(prev_revenue) AS prev_revenue,
       ROUND((revenue - prev_revenue) * 100.0 / prev_revenue, 1) AS growth_pct
FROM with_prev
ORDER BY month;`,
    },
    explain: '`LAG` lấy giá trị của dòng trước theo thứ tự trong `OVER`. Phép tính với NULL cho ra NULL, nên tháng đầu tự nhiên có `growth_pct` là NULL mà không cần CASE.',
  },
  {
    slug: 'top-spenders',
    title: 'Xếp hạng khách chi tiêu nhiều nhất',
    level: 'hard',
    skills: ['window function', 'dense_rank'],
    tables: ['customers', 'orders', 'order_items'],
    ordered: true,
    prompt: `Tính tổng chi tiêu hàng hóa của mỗi khách trên các đơn \`'delivered'\` (không tính ship), xếp hạng bằng \`DENSE_RANK\` theo chi tiêu giảm dần, và lấy những khách có hạng **từ 1 đến 10**.

Trả về \`customer_id\`, \`full_name\`, \`total_spent\` (làm tròn tới đồng), \`spend_rank\`, sắp xếp theo \`spend_rank\` rồi \`customer_id\`.`,
    hints: ['Tính tổng theo khách trong CTE, xếp hạng trong CTE thứ hai, lọc ở ngoài.'],
    solution: `WITH spend AS (
  SELECT o.customer_id, SUM(${LINE}) AS total_spent
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  WHERE o.status = 'delivered'
  GROUP BY o.customer_id
),
ranked AS (
  SELECT customer_id, total_spent,
         DENSE_RANK() OVER (ORDER BY total_spent DESC) AS spend_rank
  FROM spend
)
SELECT r.customer_id, c.full_name, ROUND(r.total_spent) AS total_spent, r.spend_rank
FROM ranked r
JOIN customers c ON c.customer_id = r.customer_id
WHERE r.spend_rank <= 10
ORDER BY r.spend_rank, r.customer_id;`,
    explain: 'Ba hàm xếp hạng: `ROW_NUMBER` luôn 1, 2, 3...; `RANK` cho đồng hạng rồi nhảy số (1, 1, 3); `DENSE_RANK` cho đồng hạng không nhảy số (1, 1, 2).',
  },
  {
    slug: 'repeat-purchase-rate',
    title: 'Tỉ lệ khách mua lại',
    level: 'hard',
    skills: ['cte', 'case when', 'percent'],
    tables: ['orders'],
    ordered: false,
    prompt: `Trong các khách có ít nhất một đơn \`'delivered'\`, bao nhiêu % có **từ 2 đơn delivered trở lên**?

Trả về một dòng: \`buyers\`, \`repeat_buyers\`, \`repeat_rate_pct\` (làm tròn 1 chữ số).`,
    hints: ['CTE: đếm số đơn delivered của từng khách.', 'SUM(CASE WHEN n >= 2 THEN 1 ELSE 0 END) đếm có điều kiện.'],
    solution: `WITH per_customer AS (
  SELECT customer_id, COUNT(*) AS n
  FROM orders
  WHERE status = 'delivered'
  GROUP BY customer_id
)
SELECT COUNT(*) AS buyers,
       SUM(CASE WHEN n >= 2 THEN 1 ELSE 0 END) AS repeat_buyers,
       ROUND(100.0 * SUM(CASE WHEN n >= 2 THEN 1 ELSE 0 END) / COUNT(*), 1) AS repeat_rate_pct
FROM per_customer;`,
    explain: 'Mẫu `SUM(CASE WHEN điều_kiện THEN 1 ELSE 0 END)` đếm có điều kiện, chạy trên mọi hệ. PostgreSQL và SQLite còn hỗ trợ `COUNT(*) FILTER (WHERE ...)` gọn hơn.',
  },
  {
    slug: 'days-between-orders',
    title: 'Khoảng cách trung bình giữa hai lần mua',
    level: 'hard',
    skills: ['window function', 'lag', 'date'],
    tables: ['orders'],
    ordered: true,
    prompt: `Với khách có **từ 8 đơn không hủy trở lên**, tính số ngày trung bình giữa hai đơn liên tiếp (theo \`order_date\`, tính cả phần lẻ của ngày).

Trả về \`customer_id\`, \`orders\`, \`avg_gap_days\` (làm tròn 1 chữ số), sắp xếp theo \`avg_gap_days\` tăng dần rồi \`customer_id\`.`,
    hints: ['LAG(order_date) OVER (PARTITION BY customer_id ORDER BY order_date)', "SQLite: julianday(a) - julianday(b). PostgreSQL: EXTRACT(EPOCH FROM a - b) / 86400.", 'AVG bỏ qua NULL của đơn đầu tiên.'],
    solution: {
      sqlite: `WITH gaps AS (
  SELECT customer_id,
         julianday(order_date)
           - julianday(LAG(order_date) OVER (PARTITION BY customer_id ORDER BY order_date)) AS gap
  FROM orders
  WHERE status <> 'cancelled'
)
SELECT customer_id,
       COUNT(*) AS orders,
       ROUND(AVG(gap), 1) AS avg_gap_days
FROM gaps
GROUP BY customer_id
HAVING COUNT(*) >= 8
ORDER BY avg_gap_days, customer_id;`,
      postgres: `WITH gaps AS (
  SELECT customer_id,
         EXTRACT(EPOCH FROM order_date
           - LAG(order_date) OVER (PARTITION BY customer_id ORDER BY order_date)) / 86400 AS gap
  FROM orders
  WHERE status <> 'cancelled'
)
SELECT customer_id,
       COUNT(*) AS orders,
       ROUND(AVG(gap), 1) AS avg_gap_days
FROM gaps
GROUP BY customer_id
HAVING COUNT(*) >= 8
ORDER BY avg_gap_days, customer_id;`,
    },
    explain: 'Trừ hai thời điểm ra kiểu khác nhau tùy hệ: SQLite không có kiểu ngày nên dùng `julianday` (số ngày dạng thực), PostgreSQL trừ hai `TIMESTAMP` ra `INTERVAL` rồi đổi sang giây bằng `EXTRACT(EPOCH ...)`.',
  },
  {
    slug: 'payment-reconciliation',
    title: 'Đối soát thanh toán',
    level: 'hard',
    skills: ['cte', 'left join', 'data quality'],
    tables: ['orders', 'order_items', 'payments'],
    ordered: true,
    prompt: `Với các đơn \`'delivered'\`, \`'shipped'\` hoặc \`'returned'\`, so sánh **giá trị đơn** (tổng thành tiền + \`shipping_fee\`, làm tròn tới đồng) với **tổng đã thanh toán** (tổng \`amount\` trong \`payments\`, không có thì là 0).

Trả về các đơn bị **lệch**: \`order_id\`, \`order_value\`, \`paid\`, \`difference\` (= order_value - paid), sắp xếp theo \`order_id\`.`,
    hints: ['Tính giá trị đơn và tổng thanh toán trong hai CTE riêng, rồi LEFT JOIN.', 'Đừng JOIN order_items và payments cùng lúc: một đơn 3 dòng hàng và 2 lần thanh toán sẽ thành 6 dòng.'],
    solution: `WITH order_value AS (
  SELECT o.order_id,
         ROUND(SUM(${LINE}) + o.shipping_fee) AS order_value
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  WHERE o.status IN ('delivered', 'shipped', 'returned')
  GROUP BY o.order_id, o.shipping_fee
),
paid AS (
  SELECT order_id, SUM(amount) AS paid
  FROM payments
  GROUP BY order_id
)
SELECT v.order_id,
       v.order_value,
       COALESCE(p.paid, 0) AS paid,
       v.order_value - COALESCE(p.paid, 0) AS difference
FROM order_value v
LEFT JOIN paid p ON p.order_id = v.order_id
WHERE v.order_value <> COALESCE(p.paid, 0)
ORDER BY v.order_id;`,
    explain: 'Đây là lỗi "fan-out": JOIN hai bảng con một-nhiều cùng lúc nhân số dòng lên. Luôn gom mỗi bảng con về độ hạt của bảng cha trước khi nối lại.',
  },
  {
    slug: 'latest-order',
    title: 'Đơn gần nhất của mỗi khách',
    level: 'hard',
    skills: ['window function', 'row_number'],
    tables: ['orders'],
    ordered: true,
    prompt: `Với mỗi khách đã từng đặt hàng, lấy **đơn gần nhất** (bất kể trạng thái). Trả về \`customer_id\`, \`order_id\`, \`order_date\`, \`status\`, sắp xếp theo \`customer_id\`.`,
    hints: ['ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date DESC)', 'Giữ dòng có số thứ tự 1.'],
    solution: `WITH ranked AS (
  SELECT customer_id, order_id, order_date, status,
         ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date DESC, order_id DESC) AS rn
  FROM orders
)
SELECT customer_id, order_id, order_date, status
FROM ranked
WHERE rn = 1
ORDER BY customer_id;`,
    explain: 'Mẫu "bản ghi mới nhất mỗi nhóm" dùng mãi trong thực tế (trạng thái mới nhất của đơn, địa chỉ mới nhất của khách...). Snowflake có `QUALIFY rn = 1` để khỏi cần CTE.',
  },
  {
    slug: 'channel-by-quarter',
    title: 'Bảng pivot: kênh bán theo quý',
    level: 'hard',
    skills: ['pivot', 'case when', 'date'],
    tables: ['orders'],
    ordered: true,
    prompt: `Đếm số đơn không bị hủy theo quý (1 đến 4) và kênh, trình bày dạng bảng ngang.

Trả về \`quarter\`, \`web\`, \`app\`, \`store\` (số đơn của từng kênh), sắp xếp theo \`quarter\`.`,
    hints: ["Quý từ tháng: SQLite (CAST(strftime('%m', order_date) AS INTEGER) + 2) / 3; PostgreSQL EXTRACT(QUARTER FROM order_date)::int.", "SUM(CASE WHEN channel = 'web' THEN 1 ELSE 0 END) AS web"],
    solution: {
      sqlite: `SELECT (CAST(strftime('%m', order_date) AS INTEGER) + 2) / 3 AS quarter,
       SUM(CASE WHEN channel = 'web' THEN 1 ELSE 0 END) AS web,
       SUM(CASE WHEN channel = 'app' THEN 1 ELSE 0 END) AS app,
       SUM(CASE WHEN channel = 'store' THEN 1 ELSE 0 END) AS store
FROM orders
WHERE status <> 'cancelled'
GROUP BY quarter
ORDER BY quarter;`,
      postgres: `SELECT EXTRACT(QUARTER FROM order_date)::int AS quarter,
       SUM(CASE WHEN channel = 'web' THEN 1 ELSE 0 END) AS web,
       SUM(CASE WHEN channel = 'app' THEN 1 ELSE 0 END) AS app,
       SUM(CASE WHEN channel = 'store' THEN 1 ELSE 0 END) AS store
FROM orders
WHERE status <> 'cancelled'
GROUP BY quarter
ORDER BY quarter;`,
    },
    explain: 'Pivot bằng tổng hợp có điều kiện chạy trên mọi hệ. Một số hệ (Snowflake, SQL Server) có cú pháp `PIVOT` riêng, nhưng mẫu CASE này dễ đọc và dễ chuyển đổi hơn.',
  },
  {
    slug: 'org-chart-levels',
    title: 'Cấp bậc trong sơ đồ tổ chức',
    level: 'hard',
    skills: ['recursive cte'],
    tables: ['employees'],
    ordered: true,
    prompt: `Giám đốc ở cấp 1, người báo cáo trực tiếp cho giám đốc ở cấp 2, và cứ thế.

Trả về \`employee_id\`, \`full_name\`, \`level\`, sắp xếp theo \`level\` rồi \`employee_id\`.`,
    hints: ['WITH RECURSIVE: phần neo chọn người có manager_id IS NULL, level = 1.', 'Phần đệ quy JOIN employees với kết quả trước qua manager_id, level + 1.'],
    solution: `WITH RECURSIVE tree AS (
  SELECT employee_id, full_name, 1 AS level
  FROM employees
  WHERE manager_id IS NULL
  UNION ALL
  SELECT e.employee_id, e.full_name, t.level + 1
  FROM employees e
  JOIN tree t ON e.manager_id = t.employee_id
)
SELECT employee_id, full_name, level
FROM tree
ORDER BY level, employee_id;`,
    explain: 'CTE đệ quy gồm phần neo (chạy một lần) và phần đệ quy (chạy lặp lại trên các dòng vừa sinh ra) cho tới khi không còn dòng mới.',
  },
  {
    slug: 'category-path',
    title: 'Đường dẫn danh mục',
    level: 'hard',
    skills: ['recursive cte', 'string'],
    tables: ['categories'],
    ordered: true,
    prompt: `Tạo đường dẫn đầy đủ cho mọi danh mục, nối tên từ gốc xuống bằng \`' > '\`, ví dụ \`'Thời trang > Thời trang nam'\`. Danh mục gốc thì đường dẫn là tên của chính nó.

Trả về \`category_id\`, \`path\`, sắp xếp theo \`category_id\`.`,
    hints: ['Neo: danh mục có parent_id IS NULL, path = category_name.', "Đệ quy: path cha || ' > ' || tên con."],
    solution: `WITH RECURSIVE tree AS (
  SELECT category_id, category_name AS path
  FROM categories
  WHERE parent_id IS NULL
  UNION ALL
  SELECT c.category_id, t.path || ' > ' || c.category_name
  FROM categories c
  JOIN tree t ON c.parent_id = t.category_id
)
SELECT category_id, path
FROM tree
ORDER BY category_id;`,
    explain: 'Ở PostgreSQL, cột chuỗi trong CTE đệ quy phải cùng kiểu ở phần neo và phần đệ quy. Ở đây cả hai đều là TEXT nên chạy được; nếu cột gốc là VARCHAR(n), cần `CAST(... AS TEXT)` ở phần neo.',
  },
  {
    slug: 'share-in-category',
    title: 'Tỉ trọng doanh thu trong danh mục',
    level: 'hard',
    skills: ['window function', 'partition by', 'percent'],
    tables: ['order_items', 'orders', 'products', 'categories'],
    ordered: true,
    prompt: `Với mỗi sản phẩm có doanh thu (đơn \`'delivered'\`), tính tỉ trọng doanh thu của nó trong danh mục trực tiếp.

Trả về \`category_name\`, \`product_name\`, \`revenue\` (làm tròn tới đồng), \`share_pct\` (làm tròn 1 chữ số), sắp xếp theo \`category_id\`, rồi \`revenue\` giảm dần, rồi \`product_id\`.`,
    hints: ['SUM(revenue) OVER (PARTITION BY category_id) cho tổng của danh mục trên từng dòng.'],
    solution: `WITH product_revenue AS (
  SELECT p.product_id, p.product_name, p.category_id,
         SUM(${LINE}) AS revenue
  FROM order_items oi
  JOIN orders o ON o.order_id = oi.order_id
  JOIN products p ON p.product_id = oi.product_id
  WHERE o.status = 'delivered'
  GROUP BY p.product_id, p.product_name, p.category_id
)
SELECT c.category_name,
       pr.product_name,
       ROUND(pr.revenue) AS revenue,
       ROUND(100.0 * pr.revenue / SUM(pr.revenue) OVER (PARTITION BY pr.category_id), 1) AS share_pct
FROM product_revenue pr
JOIN categories c ON c.category_id = pr.category_id
ORDER BY pr.category_id, pr.revenue DESC, pr.product_id;`,
    explain: 'Window function với `PARTITION BY` giữ nguyên từng dòng nhưng cho phép nhìn tổng của cả nhóm, thứ mà GROUP BY không làm được nếu không JOIN lại.',
  },

  // ---------------------------------------------------------------- NIGHTMARE
  {
    slug: 'cohort-retention',
    title: 'Giữ chân khách theo cohort tháng',
    level: 'nightmare',
    skills: ['cohort', 'cte', 'date', 'count distinct'],
    tables: ['orders'],
    ordered: true,
    prompt: `Chỉ xét đơn không bị hủy. **Cohort** của khách là tháng của đơn đầu tiên.

Với mỗi cohort, trả về:

- \`cohort_month\` (\`'YYYY-MM'\`)
- \`cohort_size\`: số khách trong cohort
- \`m1\`, \`m2\`, \`m3\`: số khách trong cohort có đơn ở **1, 2, 3 tháng sau** tháng cohort (tháng lịch, ví dụ cohort 2025-01 thì m1 là 2025-02)

Sắp xếp theo \`cohort_month\`.`,
    hints: ['Đổi tháng thành một số nguyên liên tục: năm * 12 + tháng. Khoảng cách tháng = hiệu hai số đó.', 'CTE 1: tháng của mọi đơn theo khách. CTE 2: tháng cohort của khách. JOIN lại rồi đếm DISTINCT có điều kiện.', 'COUNT(DISTINCT CASE WHEN diff = 1 THEN customer_id END)'],
    solution: {
      sqlite: `WITH activity AS (
  SELECT DISTINCT customer_id,
         CAST(strftime('%Y', order_date) AS INTEGER) * 12 + CAST(strftime('%m', order_date) AS INTEGER) AS month_idx,
         strftime('%Y-%m', order_date) AS month
  FROM orders
  WHERE status <> 'cancelled'
),
cohort AS (
  SELECT customer_id, MIN(month_idx) AS cohort_idx, MIN(month) AS cohort_month
  FROM activity
  GROUP BY customer_id
)
SELECT c.cohort_month,
       COUNT(DISTINCT c.customer_id) AS cohort_size,
       COUNT(DISTINCT CASE WHEN a.month_idx - c.cohort_idx = 1 THEN a.customer_id END) AS m1,
       COUNT(DISTINCT CASE WHEN a.month_idx - c.cohort_idx = 2 THEN a.customer_id END) AS m2,
       COUNT(DISTINCT CASE WHEN a.month_idx - c.cohort_idx = 3 THEN a.customer_id END) AS m3
FROM cohort c
JOIN activity a ON a.customer_id = c.customer_id
GROUP BY c.cohort_month
ORDER BY c.cohort_month;`,
      postgres: `WITH activity AS (
  SELECT DISTINCT customer_id,
         (EXTRACT(YEAR FROM order_date) * 12 + EXTRACT(MONTH FROM order_date))::int AS month_idx,
         to_char(order_date, 'YYYY-MM') AS month
  FROM orders
  WHERE status <> 'cancelled'
),
cohort AS (
  SELECT customer_id, MIN(month_idx) AS cohort_idx, MIN(month) AS cohort_month
  FROM activity
  GROUP BY customer_id
)
SELECT c.cohort_month,
       COUNT(DISTINCT c.customer_id) AS cohort_size,
       COUNT(DISTINCT CASE WHEN a.month_idx - c.cohort_idx = 1 THEN a.customer_id END) AS m1,
       COUNT(DISTINCT CASE WHEN a.month_idx - c.cohort_idx = 2 THEN a.customer_id END) AS m2,
       COUNT(DISTINCT CASE WHEN a.month_idx - c.cohort_idx = 3 THEN a.customer_id END) AS m3
FROM cohort c
JOIN activity a ON a.customer_id = c.customer_id
GROUP BY c.cohort_month
ORDER BY c.cohort_month;`,
    },
    explain: 'Đổi (năm, tháng) thành một chỉ số liên tục là mẹo chung cho mọi bài "cách nhau N tháng" và tránh lỗi qua năm (tháng 12 → tháng 1). `COUNT(DISTINCT CASE ... END)` bỏ qua NULL nên chỉ đếm khách thỏa điều kiện.',
  },
  {
    slug: 'longest-order-streak',
    title: 'Chuỗi ngày bán hàng liên tiếp dài nhất',
    level: 'nightmare',
    skills: ['gaps and islands', 'window function', 'date'],
    tables: ['orders'],
    ordered: false,
    prompt: `Một ngày được tính là "có bán" nếu có ít nhất một đơn không bị hủy. Tìm **chuỗi ngày có bán liên tiếp dài nhất** trong năm. Nếu có nhiều chuỗi dài bằng nhau, lấy chuỗi bắt đầu sớm nhất.

Trả về một dòng: \`streak_start\`, \`streak_end\` (dạng \`'YYYY-MM-DD'\`), \`days\`.`,
    hints: ['Lấy danh sách ngày có bán (DISTINCT ngày).', 'Mẹo gaps & islands: ngày - ROW_NUMBER() (tính bằng ngày) bằng nhau với mọi ngày trong cùng một chuỗi liên tiếp.', "SQLite: date(d, '-' || rn || ' days'). PostgreSQL: d - rn::int (d kiểu DATE)."],
    solution: {
      sqlite: `WITH days AS (
  SELECT DISTINCT date(order_date) AS d
  FROM orders
  WHERE status <> 'cancelled'
),
grouped AS (
  SELECT d, date(d, '-' || ROW_NUMBER() OVER (ORDER BY d) || ' days') AS grp
  FROM days
),
streaks AS (
  SELECT MIN(d) AS streak_start, MAX(d) AS streak_end, COUNT(*) AS days
  FROM grouped
  GROUP BY grp
)
SELECT streak_start, streak_end, days
FROM streaks
ORDER BY days DESC, streak_start
LIMIT 1;`,
      postgres: `WITH days AS (
  SELECT DISTINCT order_date::date AS d
  FROM orders
  WHERE status <> 'cancelled'
),
grouped AS (
  SELECT d, d - (ROW_NUMBER() OVER (ORDER BY d))::int AS grp
  FROM days
),
streaks AS (
  SELECT MIN(d) AS streak_start, MAX(d) AS streak_end, COUNT(*) AS days
  FROM grouped
  GROUP BY grp
)
SELECT streak_start, streak_end, days
FROM streaks
ORDER BY days DESC, streak_start
LIMIT 1;`,
    },
    explain: 'Trong một chuỗi ngày liên tiếp, ngày tăng 1 và số thứ tự cũng tăng 1, nên hiệu của chúng không đổi; khi có ngày nghỉ, hiệu nhảy sang giá trị mới. Mẫu "gaps and islands" này giải được rất nhiều bài: chuỗi đăng nhập liên tiếp, khoảng thời gian máy chạy liên tục...',
  },
  {
    slug: 'sessionize-events',
    title: 'Chia phiên truy cập',
    level: 'nightmare',
    skills: ['sessionization', 'window function', 'lag', 'running total'],
    tables: ['web_events'],
    ordered: true,
    prompt: `Một **phiên** (session) của khách kết thúc khi khách không có sự kiện nào trong **hơn 30 phút**. Sự kiện cách sự kiện trước đó hơn 30 phút (hoặc là sự kiện đầu tiên của khách) mở phiên mới.

Với mỗi khách trong \`web_events\`, trả về \`customer_id\`, \`events\` (số sự kiện), \`sessions\` (số phiên), sắp xếp theo \`customer_id\`.`,
    hints: ['LAG(event_time) theo từng khách.', 'Gắn cờ is_new = 1 khi chưa có sự kiện trước hoặc cách hơn 30 phút.', 'Số phiên = tổng các cờ is_new.'],
    solution: {
      sqlite: `WITH flagged AS (
  SELECT customer_id,
         CASE
           WHEN LAG(event_time) OVER w IS NULL THEN 1
           WHEN (julianday(event_time) - julianday(LAG(event_time) OVER w)) * 1440 > 30 THEN 1
           ELSE 0
         END AS is_new
  FROM web_events
  WINDOW w AS (PARTITION BY customer_id ORDER BY event_time, event_id)
)
SELECT customer_id,
       COUNT(*) AS events,
       SUM(is_new) AS sessions
FROM flagged
GROUP BY customer_id
ORDER BY customer_id;`,
      postgres: `WITH flagged AS (
  SELECT customer_id,
         CASE
           WHEN LAG(event_time) OVER w IS NULL THEN 1
           WHEN event_time - LAG(event_time) OVER w > INTERVAL '30 minutes' THEN 1
           ELSE 0
         END AS is_new
  FROM web_events
  WINDOW w AS (PARTITION BY customer_id ORDER BY event_time, event_id)
)
SELECT customer_id,
       COUNT(*) AS events,
       SUM(is_new) AS sessions
FROM flagged
GROUP BY customer_id
ORDER BY customer_id;`,
    },
    explain: 'Sessionization: cờ "bắt đầu phiên mới" rồi cộng dồn (`SUM(is_new) OVER (...)`) sẽ ra mã phiên cho từng sự kiện; ở đây chỉ cần đếm nên tổng các cờ là đủ. Mệnh đề `WINDOW w AS (...)` giúp không lặp lại định nghĩa cửa sổ.',
  },
  {
    slug: 'session-funnel',
    title: 'Phễu chuyển đổi theo phiên',
    level: 'nightmare',
    skills: ['sessionization', 'funnel', 'window function', 'percent'],
    tables: ['web_events'],
    ordered: false,
    prompt: `Dùng quy tắc chia phiên của bài trước (nghỉ hơn 30 phút là phiên mới). Một phiên **có giỏ hàng** nếu có ít nhất một sự kiện \`'cart'\`, **có checkout** nếu có ít nhất một sự kiện \`'checkout'\`.

Trả về một dòng: \`sessions\`, \`cart_sessions\`, \`checkout_sessions\`, \`cart_rate_pct\` (= cart_sessions / sessions * 100), \`checkout_rate_pct\` (= checkout_sessions / cart_sessions * 100), hai tỉ lệ làm tròn 1 chữ số.`,
    hints: ['Gắn cờ is_new như bài trước, rồi cộng dồn SUM(is_new) OVER (PARTITION BY customer_id ORDER BY ...) để có số thứ tự phiên.', 'Gom theo (customer_id, session_no): MAX(CASE WHEN event_type = ... THEN 1 ELSE 0 END).', 'Cuối cùng đếm trên bảng phiên.'],
    solution: {
      sqlite: `WITH flagged AS (
  SELECT customer_id, event_id, event_time, event_type,
         CASE
           WHEN LAG(event_time) OVER w IS NULL THEN 1
           WHEN (julianday(event_time) - julianday(LAG(event_time) OVER w)) * 1440 > 30 THEN 1
           ELSE 0
         END AS is_new
  FROM web_events
  WINDOW w AS (PARTITION BY customer_id ORDER BY event_time, event_id)
),
numbered AS (
  SELECT customer_id, event_type,
         SUM(is_new) OVER (PARTITION BY customer_id ORDER BY event_time, event_id) AS session_no
  FROM flagged
),
sessions AS (
  SELECT customer_id, session_no,
         MAX(CASE WHEN event_type = 'cart' THEN 1 ELSE 0 END) AS has_cart,
         MAX(CASE WHEN event_type = 'checkout' THEN 1 ELSE 0 END) AS has_checkout
  FROM numbered
  GROUP BY customer_id, session_no
)
SELECT COUNT(*) AS sessions,
       SUM(has_cart) AS cart_sessions,
       SUM(has_checkout) AS checkout_sessions,
       ROUND(100.0 * SUM(has_cart) / COUNT(*), 1) AS cart_rate_pct,
       ROUND(100.0 * SUM(has_checkout) / SUM(has_cart), 1) AS checkout_rate_pct
FROM sessions;`,
      postgres: `WITH flagged AS (
  SELECT customer_id, event_id, event_time, event_type,
         CASE
           WHEN LAG(event_time) OVER w IS NULL THEN 1
           WHEN event_time - LAG(event_time) OVER w > INTERVAL '30 minutes' THEN 1
           ELSE 0
         END AS is_new
  FROM web_events
  WINDOW w AS (PARTITION BY customer_id ORDER BY event_time, event_id)
),
numbered AS (
  SELECT customer_id, event_type,
         SUM(is_new) OVER (PARTITION BY customer_id ORDER BY event_time, event_id) AS session_no
  FROM flagged
),
sessions AS (
  SELECT customer_id, session_no,
         MAX(CASE WHEN event_type = 'cart' THEN 1 ELSE 0 END) AS has_cart,
         MAX(CASE WHEN event_type = 'checkout' THEN 1 ELSE 0 END) AS has_checkout
  FROM numbered
  GROUP BY customer_id, session_no
)
SELECT COUNT(*) AS sessions,
       SUM(has_cart) AS cart_sessions,
       SUM(has_checkout) AS checkout_sessions,
       ROUND(100.0 * SUM(has_cart) / COUNT(*), 1) AS cart_rate_pct,
       ROUND(100.0 * SUM(has_checkout) / SUM(has_cart), 1) AS checkout_rate_pct
FROM sessions;`,
    },
    explain: 'Ba tầng: gắn cờ → đánh số phiên bằng tổng lũy kế → gom về độ hạt phiên. Tách thành nhiều CTE có tên rõ ràng giúp kiểm tra từng tầng bằng cách `SELECT * FROM tên_cte LIMIT 20`.',
  },
  {
    slug: 'median-order-value',
    title: 'Trung vị giá trị đơn theo kênh',
    level: 'nightmare',
    skills: ['median', 'window function'],
    tables: ['orders', 'order_items'],
    ordered: true,
    prompt: `Với đơn \`'delivered'\`, tính **trung vị** giá trị đơn (tổng thành tiền + \`shipping_fee\`) theo \`channel\`. Số đơn chẵn thì trung vị là trung bình hai giá trị ở giữa.

Không dùng hàm có sẵn như \`PERCENTILE_CONT\` (SQLite không có): hãy tự tính bằng window function.

Trả về \`channel\`, \`median_order_value\` (làm tròn tới đồng), sắp xếp theo \`channel\`.`,
    hints: ['Đánh số ROW_NUMBER() theo giá trị trong từng kênh và đếm COUNT(*) OVER (PARTITION BY channel).', 'Giữ các dòng có rn nằm trong khoảng [(n+1)/2, (n+2)/2] (chia nguyên) rồi lấy AVG.'],
    solution: `WITH order_value AS (
  SELECT o.order_id, o.channel,
         SUM(${LINE}) + o.shipping_fee AS value
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  WHERE o.status = 'delivered'
  GROUP BY o.order_id, o.channel, o.shipping_fee
),
ranked AS (
  SELECT channel, value,
         ROW_NUMBER() OVER (PARTITION BY channel ORDER BY value, order_id) AS rn,
         COUNT(*) OVER (PARTITION BY channel) AS n
  FROM order_value
)
SELECT channel, ROUND(AVG(value)) AS median_order_value
FROM ranked
WHERE rn BETWEEN (n + 1) / 2 AND (n + 2) / 2
GROUP BY channel
ORDER BY channel;`,
    explain: 'Với n lẻ, `(n+1)/2` và `(n+2)/2` (chia nguyên) cùng chỉ vào dòng giữa; với n chẵn chúng chỉ vào hai dòng giữa. Trên PostgreSQL thực tế bạn sẽ dùng `PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY value)`; Snowflake có `MEDIAN()`.',
  },
  {
    slug: 'top-customer-each-month',
    title: 'Khách chi nhiều nhất mỗi tháng (kể cả đồng hạng)',
    level: 'nightmare',
    skills: ['window function', 'rank', 'date'],
    tables: ['orders', 'order_items', 'customers'],
    ordered: true,
    prompt: `Với mỗi tháng, tìm khách có tổng chi tiêu hàng hóa cao nhất trên các đơn \`'delivered'\` của tháng đó. Nếu nhiều khách bằng nhau thì **lấy tất cả**.

Trả về \`month\` (\`'YYYY-MM'\`), \`customer_id\`, \`full_name\`, \`spent\` (làm tròn tới đồng), sắp xếp theo \`month\` rồi \`customer_id\`.`,
    hints: ['Tổng chi theo (tháng, khách) trong CTE.', 'RANK() OVER (PARTITION BY month ORDER BY spent DESC), giữ rank = 1.'],
    solution: {
      sqlite: `WITH monthly AS (
  SELECT strftime('%Y-%m', o.order_date) AS month,
         o.customer_id,
         SUM(${LINE}) AS spent
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  WHERE o.status = 'delivered'
  GROUP BY month, o.customer_id
),
ranked AS (
  SELECT m.*, RANK() OVER (PARTITION BY month ORDER BY spent DESC) AS rnk
  FROM monthly m
)
SELECT r.month, r.customer_id, c.full_name, ROUND(r.spent) AS spent
FROM ranked r
JOIN customers c ON c.customer_id = r.customer_id
WHERE r.rnk = 1
ORDER BY r.month, r.customer_id;`,
      postgres: `WITH monthly AS (
  SELECT to_char(o.order_date, 'YYYY-MM') AS month,
         o.customer_id,
         SUM(${LINE}) AS spent
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  WHERE o.status = 'delivered'
  GROUP BY month, o.customer_id
),
ranked AS (
  SELECT m.*, RANK() OVER (PARTITION BY month ORDER BY spent DESC) AS rnk
  FROM monthly m
)
SELECT r.month, r.customer_id, c.full_name, ROUND(r.spent) AS spent
FROM ranked r
JOIN customers c ON c.customer_id = r.customer_id
WHERE r.rnk = 1
ORDER BY r.month, r.customer_id;`,
    },
    explain: 'Khác với bài "Top 3 mỗi danh mục", đề yêu cầu giữ đồng hạng nên phải dùng `RANK` (hoặc `DENSE_RANK`), không dùng `ROW_NUMBER`.',
  },
  {
    slug: 'rolling-7-day-revenue',
    title: 'Doanh thu 7 ngày trượt (có ngày không bán)',
    level: 'nightmare',
    skills: ['recursive cte', 'calendar', 'window function', 'rolling'],
    tables: ['orders', 'order_items'],
    ordered: true,
    prompt: `Tính doanh thu hàng hóa theo ngày của các đơn \`'delivered'\` cho **mọi ngày trong tháng 12/2025**, kể cả ngày không có đơn (doanh thu 0), và doanh thu **7 ngày trượt** (ngày hiện tại và 6 ngày trước đó, tính cả các ngày cuối tháng 11).

Trả về \`day\` (\`'YYYY-MM-DD'\`), \`revenue\`, \`rolling_7d\` (cả hai làm tròn tới đồng), sắp xếp theo \`day\`.`,
    hints: ['Tạo bảng lịch từ 2025-11-25 tới 2025-12-31 bằng CTE đệ quy.', 'LEFT JOIN doanh thu ngày vào bảng lịch, COALESCE thành 0.', 'SUM(...) OVER (ORDER BY day ROWS BETWEEN 6 PRECEDING AND CURRENT ROW), rồi mới lọc tháng 12.'],
    solution: {
      sqlite: `WITH RECURSIVE calendar(day) AS (
  SELECT '2025-11-25'
  UNION ALL
  SELECT date(day, '+1 day') FROM calendar WHERE day < '2025-12-31'
),
daily AS (
  SELECT date(o.order_date) AS day, SUM(${LINE}) AS revenue
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  WHERE o.status = 'delivered'
  GROUP BY date(o.order_date)
),
filled AS (
  SELECT c.day, COALESCE(d.revenue, 0) AS revenue
  FROM calendar c
  LEFT JOIN daily d ON d.day = c.day
),
rolling AS (
  SELECT day, revenue,
         SUM(revenue) OVER (ORDER BY day ROWS BETWEEN 6 PRECEDING AND CURRENT ROW) AS rolling_7d
  FROM filled
)
SELECT day, ROUND(revenue) AS revenue, ROUND(rolling_7d) AS rolling_7d
FROM rolling
WHERE day >= '2025-12-01'
ORDER BY day;`,
      postgres: `WITH RECURSIVE calendar(day) AS (
  SELECT DATE '2025-11-25'
  UNION ALL
  SELECT day + 1 FROM calendar WHERE day < DATE '2025-12-31'
),
daily AS (
  SELECT o.order_date::date AS day, SUM(${LINE}) AS revenue
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  WHERE o.status = 'delivered'
  GROUP BY o.order_date::date
),
filled AS (
  SELECT c.day, COALESCE(d.revenue, 0) AS revenue
  FROM calendar c
  LEFT JOIN daily d ON d.day = c.day
),
rolling AS (
  SELECT day, revenue,
         SUM(revenue) OVER (ORDER BY day ROWS BETWEEN 6 PRECEDING AND CURRENT ROW) AS rolling_7d
  FROM filled
)
SELECT day, ROUND(revenue) AS revenue, ROUND(rolling_7d) AS rolling_7d
FROM rolling
WHERE day >= DATE '2025-12-01'
ORDER BY day;`,
    },
    explain: 'Hai cái bẫy: (1) `ROWS BETWEEN 6 PRECEDING` đếm **dòng**, không phải ngày, nên phải lấp đủ ngày trống trước; (2) phải lọc tháng 12 **sau** khi tính cửa sổ, nếu không 6 ngày đầu tháng mất phần doanh thu cuối tháng 11. Trên PostgreSQL, `generate_series` tạo lịch gọn hơn CTE đệ quy.',
  },
  {
    slug: 'pareto-products',
    title: 'Nguyên tắc 80/20 cho sản phẩm',
    level: 'nightmare',
    skills: ['window function', 'running total', 'percent'],
    tables: ['order_items', 'orders', 'products'],
    ordered: true,
    prompt: `Xếp sản phẩm theo doanh thu hàng hóa (đơn \`'delivered'\`) giảm dần (bằng nhau thì \`product_id\` nhỏ trước) và tính tỉ trọng lũy kế. Lấy **các sản phẩm từ đầu danh sách cho tới sản phẩm đầu tiên làm tỉ trọng lũy kế đạt hoặc vượt 80%** (tính cả sản phẩm đó).

Trả về \`product_name\`, \`revenue\` (làm tròn tới đồng), \`cum_share_pct\` (làm tròn 1 chữ số), theo đúng thứ tự xếp hạng.`,
    hints: ['Tỉ trọng lũy kế = SUM(revenue) OVER (ORDER BY revenue DESC, product_id) / tổng.', 'Sản phẩm được giữ nếu tỉ trọng lũy kế **trước nó** (lũy kế trừ chính nó) còn dưới 80%.'],
    solution: `WITH product_revenue AS (
  SELECT p.product_id, p.product_name, SUM(${LINE}) AS revenue
  FROM order_items oi
  JOIN orders o ON o.order_id = oi.order_id
  JOIN products p ON p.product_id = oi.product_id
  WHERE o.status = 'delivered'
  GROUP BY p.product_id, p.product_name
),
cumulative AS (
  SELECT product_id, product_name, revenue,
         SUM(revenue) OVER (ORDER BY revenue DESC, product_id) AS running,
         SUM(revenue) OVER () AS total
  FROM product_revenue
)
SELECT product_name,
       ROUND(revenue) AS revenue,
       ROUND(100.0 * running / total, 1) AS cum_share_pct
FROM cumulative
WHERE running - revenue < 0.8 * total
ORDER BY revenue DESC, product_id;`,
    explain: 'Điều kiện `running - revenue < 0.8 * total` nghĩa là "trước khi tính sản phẩm này, chưa đạt 80%", nên giữ được đúng sản phẩm vượt ngưỡng. `SUM(...) OVER ()` không có ORDER BY cho tổng của toàn bộ bảng trên mọi dòng.',
  },
  {
    slug: 'frequently-bought-together',
    title: 'Cặp sản phẩm hay được mua cùng nhau',
    level: 'nightmare',
    skills: ['self join', 'group by', 'market basket'],
    tables: ['order_items', 'orders', 'products'],
    ordered: true,
    prompt: `Tìm 5 **cặp sản phẩm** xuất hiện cùng nhau trong nhiều đơn không bị hủy nhất. Mỗi cặp chỉ tính một lần (sản phẩm A có \`product_id\` nhỏ hơn B).

Trả về \`product_a\`, \`product_b\` (tên sản phẩm), \`orders_together\`, sắp xếp theo \`orders_together\` giảm dần, rồi \`product_id\` của A, rồi của B. Lấy 5 dòng đầu.`,
    hints: ['Self join order_items với chính nó trên cùng order_id và a.product_id < b.product_id.', 'Điều kiện < (không phải <>) để mỗi cặp chỉ xuất hiện một lần.'],
    solution: `SELECT pa.product_name AS product_a,
       pb.product_name AS product_b,
       COUNT(*) AS orders_together
FROM order_items a
JOIN order_items b ON b.order_id = a.order_id AND a.product_id < b.product_id
JOIN orders o ON o.order_id = a.order_id
JOIN products pa ON pa.product_id = a.product_id
JOIN products pb ON pb.product_id = b.product_id
WHERE o.status <> 'cancelled'
GROUP BY a.product_id, b.product_id, pa.product_name, pb.product_name
ORDER BY orders_together DESC, a.product_id, b.product_id
LIMIT 5;`,
    explain: 'Đây là nền tảng của phân tích giỏ hàng (market basket). Dùng `<` thay vì `<>` để không đếm cặp (A, B) và (B, A) hai lần, và không ghép sản phẩm với chính nó.',
  },
];

// Merge both batches, grouped by level (stable sort keeps authoring order inside a level).
const ORDER = { easy: 0, medium: 1, hard: 2, nightmare: 3 };
const all = [...exercises, ...more].sort((a, b) => ORDER[a.level] - ORDER[b.level]);

export default all;

export function solutionFor(exercise, dialect) {
  return typeof exercise.solution === 'string' ? exercise.solution : exercise.solution[dialect];
}
