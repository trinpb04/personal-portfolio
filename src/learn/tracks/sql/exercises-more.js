// Second batch of SQL practice exercises (original content). Same shape as exercises.js;
// exercises.js merges both lists and keeps them grouped by level.

const LINE = 'oi.quantity * oi.unit_price * (1 - oi.discount)';

const more = [
  // ---------------------------------------------------------------- EASY
  {
    slug: 'vip-customers',
    title: 'Danh sách khách VIP',
    level: 'easy',
    skills: ['where'],
    tables: ['customers'],
    ordered: true,
    prompt: `Bộ phận marketing muốn gửi quà Tết cho khách VIP.

Trả về \`customer_id\`, \`full_name\`, \`city\` của khách có \`segment\` là \`'vip'\`, sắp xếp theo \`customer_id\`.`,
    hints: ["Giá trị trong cột segment viết thường: 'vip'.", "WHERE segment = 'vip'"],
    solution: `SELECT customer_id, full_name, city
FROM customers
WHERE segment = 'vip'
ORDER BY customer_id;`,
    explain: 'So sánh chuỗi trong SQL thường phân biệt hoa thường (PostgreSQL luôn phân biệt, SQLite phân biệt với `=`). Nếu dữ liệu không đồng nhất, dùng `LOWER(segment) = \'vip\'`.',
  },
  {
    slug: 'out-of-stock',
    title: 'Sản phẩm hết hàng',
    level: 'easy',
    skills: ['where'],
    tables: ['products'],
    ordered: true,
    prompt: `Kho cần biết sản phẩm nào đã hết hàng (\`stock = 0\`) để nhập thêm, kể cả sản phẩm đã ngừng bán.

Trả về \`product_id\`, \`product_name\`, \`is_active\`, sắp xếp theo \`product_id\`.`,
    hints: ['Chỉ một điều kiện trên cột stock.'],
    solution: `SELECT product_id, product_name, is_active
FROM products
WHERE stock = 0
ORDER BY product_id;`,
    explain: 'Trả kèm `is_active` giúp người đọc phân biệt ngay sản phẩm cần nhập lại (đang bán) với sản phẩm đã ngừng kinh doanh.',
  },
  {
    slug: 'nguyen-customers',
    title: 'Khách họ Nguyễn',
    level: 'easy',
    skills: ['like'],
    tables: ['customers'],
    ordered: true,
    prompt: `Trả về \`customer_id\`, \`full_name\` của khách có **họ** là Nguyễn (tên bắt đầu bằng \`'Nguyễn '\`), sắp xếp theo \`customer_id\`.`,
    hints: ['LIKE với ký tự đại diện % ở cuối.', "Thêm dấu cách sau 'Nguyễn' để không bắt nhầm tên kiểu 'Nguyễnn'."],
    solution: `SELECT customer_id, full_name
FROM customers
WHERE full_name LIKE 'Nguyễn %'
ORDER BY customer_id;`,
    explain: '`%` khớp với chuỗi bất kỳ (kể cả rỗng), `_` khớp đúng một ký tự. Mẫu bắt đầu bằng hằng chuỗi như `\'Nguyễn %\'` còn có thể dùng được index, còn mẫu bắt đầu bằng `%` thì không.',
  },
  {
    slug: 'price-stats',
    title: 'Thống kê giá sản phẩm đang bán',
    level: 'easy',
    skills: ['count', 'min', 'max', 'avg'],
    tables: ['products'],
    ordered: false,
    prompt: `Với các sản phẩm đang bán (\`is_active = 1\`), trả về **một dòng** gồm:

- \`products\`: số sản phẩm
- \`min_price\`, \`max_price\`: giá thấp nhất, cao nhất
- \`avg_price\`: giá trung bình, làm tròn tới đồng`,
    hints: ['Không cần GROUP BY khi chỉ muốn một dòng tổng hợp cho cả bảng.', 'ROUND(AVG(price))'],
    solution: `SELECT COUNT(*) AS products,
       MIN(price) AS min_price,
       MAX(price) AS max_price,
       ROUND(AVG(price)) AS avg_price
FROM products
WHERE is_active = 1;`,
    explain: 'Hàm tổng hợp không có `GROUP BY` gộp toàn bộ các dòng sau `WHERE` thành một dòng duy nhất.',
  },
  {
    slug: 'products-page-2',
    title: 'Trang 2 của danh sách sản phẩm',
    level: 'easy',
    skills: ['order by', 'limit', 'offset'],
    tables: ['products'],
    ordered: true,
    prompt: `Trang web hiển thị sản phẩm theo giá giảm dần (cùng giá thì theo \`product_id\`), mỗi trang 5 sản phẩm.

Trả về \`product_id\`, \`product_name\`, \`price\` của **trang thứ 2** (sản phẩm thứ 6 tới 10), tính trên mọi sản phẩm.`,
    hints: ['LIMIT 5 OFFSET 5 bỏ qua 5 dòng đầu rồi lấy 5 dòng tiếp theo.', 'OFFSET chỉ có nghĩa khi thứ tự đã được ORDER BY cố định.'],
    solution: `SELECT product_id, product_name, price
FROM products
ORDER BY price DESC, product_id
LIMIT 5 OFFSET 5;`,
    explain: 'Trang thứ `n` (đếm từ 1) với cỡ trang `k` là `LIMIT k OFFSET (n - 1) * k`. Không có cột phân xử trong `ORDER BY`, hai sản phẩm cùng giá có thể nhảy qua lại giữa các trang.',
  },
  {
    slug: 'margin-percent',
    title: 'Biên lợi nhuận cao nhất',
    level: 'easy',
    skills: ['expression', 'round', 'integer division'],
    tables: ['products'],
    ordered: true,
    prompt: `Biên lợi nhuận của một sản phẩm là \`(price - cost) / price\`.

Trả về \`product_name\`, \`price\`, \`cost\`, \`margin\` (= \`price - cost\`) và \`margin_pct\` (phần trăm, làm tròn 1 chữ số thập phân) của **5 sản phẩm** có \`margin_pct\` cao nhất. Cùng \`margin_pct\` thì theo \`product_id\`.`,
    hints: ['price và cost đều là số nguyên: 30000 / 149000 ra 0 nếu chia nguyên.', 'Nhân với 100.0 trước khi chia để phép chia ra số thực.'],
    solution: `SELECT product_name, price, cost,
       price - cost AS margin,
       ROUND(100.0 * (price - cost) / price, 1) AS margin_pct
FROM products
ORDER BY margin_pct DESC, product_id
LIMIT 5;`,
    explain: 'Đây là bẫy kinh điển: chia hai số nguyên trong SQLite và PostgreSQL cho kết quả nguyên (phần lẻ bị cắt). Đưa một số thực vào phép tính (`100.0 * ...`) hoặc ép kiểu (`CAST(x AS REAL)` / `x::numeric`) trước khi chia.',
  },
  {
    slug: 'recent-hires',
    title: 'Nhân viên mới từ năm 2024',
    level: 'easy',
    skills: ['where', 'date'],
    tables: ['employees'],
    ordered: true,
    prompt: `Trả về \`full_name\`, \`title\`, \`hire_date\` của nhân viên vào làm **từ ngày 01/01/2024 trở đi**, sắp xếp theo \`hire_date\`.`,
    hints: ["Ngày dạng 'YYYY-MM-DD' so sánh được trực tiếp: hire_date >= '2024-01-01'."],
    solution: `SELECT full_name, title, hire_date
FROM employees
WHERE hire_date >= '2024-01-01'
ORDER BY hire_date;`,
    explain: 'Định dạng ISO `YYYY-MM-DD` có thứ tự chữ trùng với thứ tự thời gian, nên so sánh được cả khi cột lưu dạng chữ (SQLite) lẫn kiểu `DATE` (PostgreSQL tự đổi hằng chuỗi sang ngày).',
  },
  {
    slug: 'other-cities',
    title: 'Khách ngoài Hà Nội và TP.HCM',
    level: 'easy',
    skills: ['not in', 'null'],
    tables: ['customers'],
    ordered: true,
    prompt: `Trả về \`customer_id\`, \`full_name\`, \`city\` của khách **có ghi thành phố** và thành phố đó **không phải** Hà Nội hay TP.HCM.

Sắp xếp theo \`customer_id\`.`,
    hints: ["NOT IN ('Hà Nội', 'TP.HCM')", 'Thử bỏ điều kiện city IS NOT NULL xem kết quả có đổi không, rồi đọc giải thích.'],
    solution: `SELECT customer_id, full_name, city
FROM customers
WHERE city NOT IN ('Hà Nội', 'TP.HCM')
ORDER BY customer_id;`,
    explain: 'Với `city` là NULL, phép `NULL NOT IN (...)` cho ra NULL (không phải TRUE) nên dòng đó tự bị loại. Kết quả đúng như đề, nhưng là "tình cờ": viết thêm `AND city IS NOT NULL` giúp người đọc thấy rõ ý định.',
  },
  {
    slug: 'inventory-value',
    title: 'Giá trị hàng tồn kho',
    level: 'easy',
    skills: ['sum', 'expression'],
    tables: ['products'],
    ordered: false,
    prompt: `Giá trị tồn kho của một sản phẩm = \`stock * cost\`.

Trả về một dòng duy nhất \`inventory_value\`: tổng giá trị tồn kho của các sản phẩm **đang bán**.`,
    hints: ['SUM nhận cả biểu thức: SUM(stock * cost).'],
    solution: `SELECT SUM(stock * cost) AS inventory_value
FROM products
WHERE is_active = 1;`,
    explain: 'Hàm tổng hợp tính trên biểu thức của từng dòng trước rồi mới cộng lại. Dùng giá vốn (`cost`) thay vì giá bán là cách kế toán định giá tồn kho.',
  },
  {
    slug: 'short-names',
    title: 'Tên sản phẩm ngắn',
    level: 'easy',
    skills: ['string', 'length'],
    tables: ['products'],
    ordered: true,
    prompt: `Giao diện app chỉ hiển thị đủ tên sản phẩm dài tối đa 10 ký tự.

Trả về \`product_name\` và \`name_length\` (số ký tự của tên) cho các sản phẩm có tên **không quá 10 ký tự**, sắp xếp theo \`name_length\` rồi \`product_id\`.`,
    hints: ['LENGTH(product_name) đếm số ký tự trong cả SQLite và PostgreSQL.'],
    solution: `SELECT product_name, LENGTH(product_name) AS name_length
FROM products
WHERE LENGTH(product_name) <= 10
ORDER BY name_length, product_id;`,
    explain: '`LENGTH` đếm ký tự, không phải byte. Chữ có dấu tiếng Việt chiếm 2 tới 3 byte trong UTF-8; nếu cần số byte, PostgreSQL có `OCTET_LENGTH`.',
  },

  // ---------------------------------------------------------------- MEDIUM
  {
    slug: 'customers-by-city',
    title: 'Số khách theo thành phố',
    level: 'medium',
    skills: ['group by', 'coalesce', 'count'],
    tables: ['customers'],
    ordered: false,
    prompt: `Đếm số khách theo thành phố. Khách chưa có thành phố gom vào nhóm \`'Chưa rõ'\`.

Trả về \`city\`, \`customers\`.`,
    hints: ["COALESCE(city, 'Chưa rõ')", 'GROUP BY đúng biểu thức đã COALESCE, không phải cột city gốc (kết quả vẫn giống, nhưng nên nhất quán).'],
    solution: `SELECT COALESCE(city, 'Chưa rõ') AS city,
       COUNT(*) AS customers
FROM customers
GROUP BY COALESCE(city, 'Chưa rõ');`,
    explain: '`GROUP BY` coi mọi NULL là cùng một nhóm. `COALESCE` chỉ đổi nhãn để báo cáo dễ đọc hơn.',
  },
  {
    slug: 'employee-store-sales',
    title: 'Doanh số theo nhân viên cửa hàng',
    level: 'medium',
    skills: ['join', 'group by'],
    tables: ['orders', 'order_items', 'employees'],
    ordered: true,
    prompt: `Đơn bán tại cửa hàng có ghi \`employee_id\` của người bán.

Với các đơn \`'delivered'\` có nhân viên, trả về \`full_name\` của nhân viên, \`orders\` (số đơn) và \`revenue\` (doanh thu hàng hóa, làm tròn tới đồng; thành tiền một dòng = \`quantity * unit_price * (1 - discount)\`).

Sắp xếp theo \`revenue\` giảm dần.`,
    hints: ['JOIN orders với employees và order_items.', 'Đếm đơn bằng COUNT(DISTINCT o.order_id): một đơn có nhiều dòng hàng.'],
    solution: `SELECT e.full_name,
       COUNT(DISTINCT o.order_id) AS orders,
       ROUND(SUM(${LINE})) AS revenue
FROM orders o
JOIN employees e ON e.employee_id = o.employee_id
JOIN order_items oi ON oi.order_id = o.order_id
WHERE o.status = 'delivered'
GROUP BY e.employee_id, e.full_name
ORDER BY revenue DESC;`,
    explain: 'Sau khi JOIN với `order_items`, mỗi đơn lặp lại theo số dòng hàng. `COUNT(*)` khi đó đếm dòng hàng chứ không phải đơn, nên phải dùng `COUNT(DISTINCT o.order_id)`.',
  },
  {
    slug: 'category-active-products',
    title: 'Số sản phẩm đang bán theo danh mục',
    level: 'medium',
    skills: ['left join', 'count', 'join condition'],
    tables: ['categories', 'products'],
    ordered: true,
    prompt: `Trả về \`category_id\`, \`category_name\`, \`active_products\` (số sản phẩm đang bán, \`is_active = 1\`) cho **mọi** danh mục, kể cả danh mục không có sản phẩm nào (hiển thị 0).

Sắp xếp theo \`category_id\`.`,
    hints: ['LEFT JOIN từ categories sang products.', 'Đặt điều kiện is_active = 1 trong ON, không phải WHERE.', 'COUNT(p.product_id) chứ không phải COUNT(*).'],
    solution: `SELECT c.category_id, c.category_name,
       COUNT(p.product_id) AS active_products
FROM categories c
LEFT JOIN products p
  ON p.category_id = c.category_id
 AND p.is_active = 1
GROUP BY c.category_id, c.category_name
ORDER BY c.category_id;`,
    explain: 'Nếu viết `WHERE p.is_active = 1`, các danh mục không có sản phẩm (p là NULL) bị loại và LEFT JOIN trở thành INNER JOIN. Điều kiện lọc bảng bên phải phải nằm trong `ON`. `COUNT(*)` sẽ đếm 1 cho dòng NULL, còn `COUNT(p.product_id)` ra 0.',
  },
  {
    slug: 'store-buyers',
    title: 'Khách từng mua tại cửa hàng',
    level: 'medium',
    skills: ['exists', 'subquery'],
    tables: ['customers', 'orders'],
    ordered: true,
    prompt: `Trả về \`customer_id\`, \`full_name\` của khách có **ít nhất một** đơn với \`channel = 'store'\`. Mỗi khách xuất hiện một lần, sắp xếp theo \`customer_id\`.`,
    hints: ['WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id AND ...)', 'JOIN thẳng sẽ lặp khách nhiều lần nếu họ có nhiều đơn.'],
    solution: `SELECT c.customer_id, c.full_name
FROM customers c
WHERE EXISTS (
  SELECT 1
  FROM orders o
  WHERE o.customer_id = c.customer_id
    AND o.channel = 'store'
)
ORDER BY c.customer_id;`,
    explain: '`EXISTS` dừng ngay khi tìm thấy dòng đầu tiên khớp và không nhân bản dòng của bảng ngoài. Đây là cách tự nhiên nhất để hỏi "có hay không".',
  },
  {
    slug: 'december-active',
    title: 'Khách hoạt động trong tháng 12',
    level: 'medium',
    skills: ['union', 'date'],
    tables: ['orders', 'web_events'],
    ordered: true,
    prompt: `Một khách được xem là **hoạt động** trong tháng 12/2025 nếu có đơn không bị hủy **hoặc** có sự kiện web trong tháng đó.

Trả về danh sách \`customer_id\` (không trùng), sắp xếp tăng dần.`,
    hints: ["Lọc tháng bằng khoảng nửa mở: >= '2025-12-01' AND < '2026-01-01'.", 'UNION (không có ALL) tự loại trùng.'],
    solution: `SELECT customer_id
FROM orders
WHERE status <> 'cancelled'
  AND order_date >= '2025-12-01' AND order_date < '2026-01-01'
UNION
SELECT customer_id
FROM web_events
WHERE event_time >= '2025-12-01' AND event_time < '2026-01-01'
ORDER BY customer_id;`,
    explain: '`UNION` ghép kết quả theo chiều dọc và loại dòng trùng; `UNION ALL` giữ nguyên mọi dòng và nhanh hơn. `ORDER BY` đặt ở cuối áp dụng cho toàn bộ kết quả đã ghép.',
  },
  {
    slug: 'browsed-never-bought',
    title: 'Xem hàng nhưng chưa từng mua',
    level: 'medium',
    skills: ['except', 'anti join'],
    tables: ['web_events', 'orders'],
    ordered: true,
    prompt: `Trả về \`customer_id\` của khách **có sự kiện web** nhưng **không có đơn nào không bị hủy**. Sắp xếp tăng dần.`,
    hints: ['Tập khách có web_events, trừ đi tập khách có đơn hợp lệ.', 'EXCEPT tự loại trùng.'],
    solution: `SELECT customer_id
FROM web_events
EXCEPT
SELECT customer_id
FROM orders
WHERE status <> 'cancelled'
ORDER BY customer_id;`,
    explain: '`EXCEPT` là phép trừ tập hợp, gọn hơn `LEFT JOIN ... IS NULL` khi chỉ cần so sánh một cột. Các hệ khác: Oracle gọi là `MINUS`, MySQL hỗ trợ `EXCEPT` từ bản 8.0.31.',
  },
  {
    slug: 'return-rate-by-channel',
    title: 'Tỷ lệ hoàn hàng theo kênh',
    level: 'medium',
    skills: ['case when', 'group by', 'percent'],
    tables: ['orders'],
    ordered: true,
    prompt: `Với mỗi \`channel\`, trả về:

- \`orders\`: tổng số đơn
- \`returned\`: số đơn có \`status = 'returned'\`
- \`return_rate\`: \`returned / orders\` tính theo phần trăm, làm tròn 1 chữ số

Sắp xếp theo \`return_rate\` giảm dần.`,
    hints: ["SUM(CASE WHEN status = 'returned' THEN 1 ELSE 0 END)", 'Nhân 100.0 trước khi chia để tránh chia nguyên.'],
    solution: `SELECT channel,
       COUNT(*) AS orders,
       SUM(CASE WHEN status = 'returned' THEN 1 ELSE 0 END) AS returned,
       ROUND(100.0 * SUM(CASE WHEN status = 'returned' THEN 1 ELSE 0 END) / COUNT(*), 1) AS return_rate
FROM orders
GROUP BY channel
ORDER BY return_rate DESC;`,
    explain: 'Mẫu `SUM(CASE WHEN điều_kiện THEN 1 ELSE 0 END)` là "đếm có điều kiện", dùng được ở mọi hệ SQL. PostgreSQL còn có cú pháp gọn `COUNT(*) FILTER (WHERE status = \'returned\')`.',
  },
  {
    slug: 'best-sellers-units',
    title: 'Top 5 sản phẩm bán nhiều nhất',
    level: 'medium',
    skills: ['join', 'group by', 'limit'],
    tables: ['order_items', 'orders', 'products'],
    ordered: true,
    prompt: `Tính tổng số lượng bán (\`SUM(quantity)\`) của từng sản phẩm trong các đơn **không bị hủy**.

Trả về \`product_name\`, \`units\` của 5 sản phẩm bán nhiều nhất, cùng số lượng thì theo \`product_id\`.`,
    hints: ['JOIN order_items → orders (để lọc status) → products (để lấy tên).', 'GROUP BY p.product_id, p.product_name'],
    solution: `SELECT p.product_name,
       SUM(oi.quantity) AS units
FROM order_items oi
JOIN orders o ON o.order_id = oi.order_id
JOIN products p ON p.product_id = oi.product_id
WHERE o.status <> 'cancelled'
GROUP BY p.product_id, p.product_name
ORDER BY units DESC, p.product_id
LIMIT 5;`,
    explain: 'Group theo khóa (`product_id`) chứ không chỉ theo tên: hai sản phẩm có thể trùng tên, và PostgreSQL yêu cầu mọi cột không tổng hợp trong `SELECT` phải nằm trong `GROUP BY`.',
  },
  {
    slug: 'lines-per-order',
    title: 'Số dòng hàng trung bình mỗi đơn',
    level: 'medium',
    skills: ['subquery', 'avg', 'group by'],
    tables: ['order_items'],
    ordered: false,
    prompt: `Mỗi đơn có một hoặc nhiều dòng hàng trong \`order_items\`.

Trả về một dòng gồm \`avg_lines\` (số dòng hàng trung bình mỗi đơn, làm tròn 2 chữ số) và \`max_lines\` (số dòng hàng lớn nhất của một đơn).`,
    hints: ['Bước 1: đếm số dòng mỗi đơn (GROUP BY order_id).', 'Bước 2: tính AVG và MAX trên kết quả bước 1, đặt bước 1 trong FROM (subquery).'],
    solution: `SELECT ROUND(AVG(lines), 2) AS avg_lines,
       MAX(lines) AS max_lines
FROM (
  SELECT order_id, COUNT(*) AS lines
  FROM order_items
  GROUP BY order_id
) per_order;`,
    explain: 'Không thể lồng hàm tổng hợp như `AVG(COUNT(*))`. Muốn tổng hợp hai tầng, tính tầng đầu trong subquery (hoặc CTE) rồi tổng hợp tiếp ở ngoài.',
  },
  {
    slug: 'payment-delay',
    title: 'Thời gian chờ thanh toán theo phương thức',
    level: 'medium',
    skills: ['join', 'date', 'avg'],
    tables: ['payments', 'orders'],
    ordered: true,
    prompt: `Với mỗi phương thức thanh toán (\`method\`), tính số **giờ** trung bình từ lúc đặt đơn (\`order_date\`) tới lúc thanh toán (\`paid_at\`).

Trả về \`method\`, \`payments\` (số lần thanh toán), \`avg_hours\` (làm tròn 1 chữ số), sắp xếp theo \`avg_hours\` giảm dần.`,
    hints: ['SQLite: (julianday(paid_at) - julianday(order_date)) * 24.', 'PostgreSQL: EXTRACT(EPOCH FROM paid_at - order_date) / 3600.'],
    solution: {
      sqlite: `SELECT p.method,
       COUNT(*) AS payments,
       ROUND(AVG((julianday(p.paid_at) - julianday(o.order_date)) * 24), 1) AS avg_hours
FROM payments p
JOIN orders o ON o.order_id = p.order_id
GROUP BY p.method
ORDER BY avg_hours DESC;`,
      postgres: `SELECT p.method,
       COUNT(*) AS payments,
       ROUND(AVG(EXTRACT(EPOCH FROM p.paid_at - o.order_date) / 3600), 1) AS avg_hours
FROM payments p
JOIN orders o ON o.order_id = p.order_id
GROUP BY p.method
ORDER BY avg_hours DESC;`,
    },
    explain: 'COD (trả tiền khi nhận hàng) chờ lâu nhất vì tiền chỉ về khi giao xong. Phép trừ thời gian là chỗ các hệ SQL khác nhau nhiều nhất; khi chuyển hệ, đây là chỗ đầu tiên cần kiểm tra.',
  },

  // ---------------------------------------------------------------- HARD
  {
    slug: 'spend-quartiles',
    title: 'Chia khách thành 4 nhóm chi tiêu',
    level: 'hard',
    skills: ['window function', 'ntile', 'cte'],
    tables: ['orders', 'order_items'],
    ordered: true,
    prompt: `Tính tổng chi tiêu (doanh thu hàng hóa của các đơn \`'delivered'\`) của mỗi khách, rồi chia khách thành 4 nhóm bằng nhau bằng \`NTILE(4)\`, sắp theo chi tiêu **giảm dần** (cùng chi tiêu thì theo \`customer_id\`). Nhóm 1 là nhóm chi nhiều nhất.

Trả về \`quartile\`, \`customers\`, \`min_spend\`, \`max_spend\`, \`revenue\` (ba cột tiền làm tròn tới đồng), sắp xếp theo \`quartile\`.`,
    hints: ['CTE 1: tổng chi tiêu mỗi khách.', 'CTE 2: NTILE(4) OVER (ORDER BY total DESC, customer_id).', 'Cuối cùng GROUP BY quartile.'],
    solution: `WITH spend AS (
  SELECT o.customer_id, SUM(${LINE}) AS total
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  WHERE o.status = 'delivered'
  GROUP BY o.customer_id
), ranked AS (
  SELECT customer_id, total,
         NTILE(4) OVER (ORDER BY total DESC, customer_id) AS quartile
  FROM spend
)
SELECT quartile,
       COUNT(*) AS customers,
       ROUND(MIN(total)) AS min_spend,
       ROUND(MAX(total)) AS max_spend,
       ROUND(SUM(total)) AS revenue
FROM ranked
GROUP BY quartile
ORDER BY quartile;`,
    explain: '`NTILE(n)` chia các dòng đã sắp xếp thành n nhóm có kích thước chênh nhau tối đa 1. Đây là cách nhanh để phân hạng khách (dùng nhiều trong RFM). Thường nhóm chi nhiều nhất chiếm phần lớn doanh thu.',
  },
  {
    slug: 'moving-average-3m',
    title: 'Doanh thu trung bình trượt 3 tháng',
    level: 'hard',
    skills: ['window function', 'frame', 'rolling', 'date'],
    tables: ['orders', 'order_items'],
    ordered: true,
    prompt: `Tính doanh thu hàng hóa theo tháng của các đơn \`'delivered'\`, kèm **trung bình trượt 3 tháng** (tháng hiện tại và 2 tháng trước; hai tháng đầu năm trung bình trên số tháng hiện có).

Trả về \`month\` (\`'YYYY-MM'\`), \`revenue\`, \`ma_3m\` (cả hai làm tròn tới đồng), sắp xếp theo \`month\`.`,
    hints: ['Tính doanh thu tháng trong CTE trước.', 'AVG(revenue) OVER (ORDER BY month ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)', 'Làm tròn ở bước cuối, không làm tròn trong CTE.'],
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
       ROUND(AVG(revenue) OVER (ORDER BY month ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)) AS ma_3m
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
       ROUND(AVG(revenue) OVER (ORDER BY month ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)) AS ma_3m
FROM monthly
ORDER BY month;`,
    },
    explain: 'Khung `ROWS BETWEEN 2 PRECEDING AND CURRENT ROW` đếm theo **dòng**. Nếu thiếu tháng nào đó (không có đơn), khung sẽ lấy nhầm tháng xa hơn; khi đó cần sinh bảng lịch đủ tháng trước (xem bài trung bình trượt 7 ngày).',
  },
  {
    slug: 'second-order',
    title: 'Ngày mua lần thứ hai',
    level: 'hard',
    skills: ['window function', 'row_number', 'conditional aggregation'],
    tables: ['orders'],
    ordered: true,
    prompt: `Với mỗi khách có **ít nhất 2 đơn không bị hủy**, trả về \`customer_id\`, \`first_order\` và \`second_order\` (\`order_date\` của đơn thứ nhất và thứ hai, theo thời gian).

Sắp xếp theo \`customer_id\`.`,
    hints: ['ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date) AS rn', 'MAX(CASE WHEN rn = 1 THEN order_date END) để "xoay" dòng thành cột.', 'Lọc khách có đơn thứ 2 bằng HAVING.'],
    solution: `WITH ranked AS (
  SELECT customer_id, order_date,
         ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date) AS rn
  FROM orders
  WHERE status <> 'cancelled'
)
SELECT customer_id,
       MAX(CASE WHEN rn = 1 THEN order_date END) AS first_order,
       MAX(CASE WHEN rn = 2 THEN order_date END) AS second_order
FROM ranked
WHERE rn <= 2
GROUP BY customer_id
HAVING COUNT(*) = 2
ORDER BY customer_id;`,
    explain: 'Thời gian từ lần mua đầu tới lần thứ hai là chỉ số quan trọng trong thương mại điện tử: khách đã mua lần hai thì khả năng thành khách quen cao hơn nhiều. `MAX(CASE ...)` là cách xoay dòng thành cột chạy được ở mọi hệ.',
  },
  {
    slug: 'price-rank-in-category',
    title: 'Xếp hạng giá trong danh mục',
    level: 'hard',
    skills: ['window function', 'rank', 'partition by'],
    tables: ['products', 'categories'],
    ordered: true,
    prompt: `Với các sản phẩm đang bán, trả về:

- \`category_name\`, \`product_name\`, \`price\`
- \`price_rank\`: hạng giá trong danh mục (đắt nhất là 1, cùng giá cùng hạng, dùng \`RANK\`)
- \`gap_to_top\`: còn rẻ hơn sản phẩm đắt nhất cùng danh mục bao nhiêu

Sắp xếp theo \`category_id\`, \`price_rank\`, \`product_id\`.`,
    hints: ['RANK() OVER (PARTITION BY p.category_id ORDER BY p.price DESC)', 'MAX(p.price) OVER (PARTITION BY p.category_id) - p.price'],
    solution: `SELECT c.category_name, p.product_name, p.price,
       RANK() OVER (PARTITION BY p.category_id ORDER BY p.price DESC) AS price_rank,
       MAX(p.price) OVER (PARTITION BY p.category_id) - p.price AS gap_to_top
FROM products p
JOIN categories c ON c.category_id = p.category_id
WHERE p.is_active = 1
ORDER BY p.category_id, price_rank, p.product_id;`,
    explain: 'Window function giữ nguyên từng dòng nhưng vẫn "nhìn" được cả nhóm. Cùng một `PARTITION BY` có thể dùng cho nhiều hàm khác nhau trong một câu `SELECT`.',
  },
  {
    slug: 'team-size',
    title: 'Quy mô đội của mỗi quản lý',
    level: 'hard',
    skills: ['recursive cte', 'hierarchy'],
    tables: ['employees'],
    ordered: true,
    prompt: `Một quản lý chịu trách nhiệm cho cả cấp dưới trực tiếp lẫn gián tiếp (cấp dưới của cấp dưới...).

Trả về \`employee_id\`, \`full_name\` của những người có cấp dưới, cùng \`team_size\` là **tổng số** cấp dưới trực tiếp và gián tiếp. Sắp xếp theo \`team_size\` giảm dần rồi \`employee_id\`.`,
    hints: ['Sinh mọi cặp (quản_lý, nhân_viên) bằng CTE đệ quy: bắt đầu từ cặp trực tiếp, mỗi bước đi xuống một cấp.', 'Cuối cùng GROUP BY quản lý và đếm.'],
    solution: `WITH RECURSIVE chain (manager_id, employee_id) AS (
  SELECT manager_id, employee_id
  FROM employees
  WHERE manager_id IS NOT NULL
  UNION ALL
  SELECT c.manager_id, e.employee_id
  FROM chain c
  JOIN employees e ON e.manager_id = c.employee_id
)
SELECT m.employee_id, m.full_name, COUNT(*) AS team_size
FROM chain c
JOIN employees m ON m.employee_id = c.manager_id
GROUP BY m.employee_id, m.full_name
ORDER BY team_size DESC, m.employee_id;`,
    explain: 'Bảng `chain` là "bao đóng bắc cầu" của quan hệ quản lý: mỗi cặp (A, B) nghĩa là A đứng trên B ở bất kỳ cấp nào. Từ bảng này trả lời được nhiều câu hỏi cây: quy mô đội, ai thuộc nhánh nào, độ sâu tổ chức.',
  },
  {
    slug: 'new-vs-returning',
    title: 'Khách mới và khách quay lại theo tháng',
    level: 'hard',
    skills: ['cte', 'date', 'case when', 'count distinct'],
    tables: ['orders'],
    ordered: true,
    prompt: `Chỉ xét đơn không bị hủy. Trong mỗi tháng, một khách có mua hàng là:

- **khách mới** nếu đơn đầu tiên trong đời của họ rơi vào tháng đó
- **khách quay lại** nếu họ đã mua từ tháng trước đó

Trả về \`month\` (\`'YYYY-MM'\`), \`new_buyers\`, \`returning_buyers\`, sắp xếp theo \`month\`.`,
    hints: ['CTE 1: tháng mua đầu tiên của mỗi khách (MIN).', 'CTE 2: các cặp (khách, tháng có mua) không trùng.', 'JOIN hai CTE rồi đếm có điều kiện.'],
    solution: {
      sqlite: `WITH firsts AS (
  SELECT customer_id, strftime('%Y-%m', MIN(order_date)) AS first_month
  FROM orders
  WHERE status <> 'cancelled'
  GROUP BY customer_id
), active AS (
  SELECT DISTINCT customer_id, strftime('%Y-%m', order_date) AS month
  FROM orders
  WHERE status <> 'cancelled'
)
SELECT a.month,
       SUM(CASE WHEN a.month = f.first_month THEN 1 ELSE 0 END) AS new_buyers,
       SUM(CASE WHEN a.month > f.first_month THEN 1 ELSE 0 END) AS returning_buyers
FROM active a
JOIN firsts f ON f.customer_id = a.customer_id
GROUP BY a.month
ORDER BY a.month;`,
      postgres: `WITH firsts AS (
  SELECT customer_id, to_char(MIN(order_date), 'YYYY-MM') AS first_month
  FROM orders
  WHERE status <> 'cancelled'
  GROUP BY customer_id
), active AS (
  SELECT DISTINCT customer_id, to_char(order_date, 'YYYY-MM') AS month
  FROM orders
  WHERE status <> 'cancelled'
)
SELECT a.month,
       SUM(CASE WHEN a.month = f.first_month THEN 1 ELSE 0 END) AS new_buyers,
       SUM(CASE WHEN a.month > f.first_month THEN 1 ELSE 0 END) AS returning_buyers
FROM active a
JOIN firsts f ON f.customer_id = a.customer_id
GROUP BY a.month
ORDER BY a.month;`,
    },
    explain: 'Tách "khách mới / quay lại" là bước đầu của phân tích cohort. Lưu ý dữ liệu chỉ có năm 2025: một khách "mới" trong tháng 1 có thể đã mua từ năm trước, gọi là hiệu ứng cắt trái (left censoring).',
  },

  // ---------------------------------------------------------------- NIGHTMARE
  {
    slug: 'rfm-segments',
    title: 'Phân khúc khách hàng RFM',
    level: 'nightmare',
    skills: ['rfm', 'window function', 'ntile', 'cte', 'date'],
    tables: ['orders', 'order_items'],
    ordered: true,
    prompt: `Chỉ xét đơn \`'delivered'\`. Với mỗi khách tính:

- **R** \`recency_days\`: số ngày nguyên từ ngày (bỏ giờ) của đơn gần nhất tới \`2025-12-31\`
- **F** \`frequency\`: số đơn
- **M** \`monetary\`: tổng doanh thu hàng hóa

Chấm điểm mỗi tiêu chí từ 1 tới 3 bằng \`NTILE(3)\` sao cho **3 là tốt nhất** (gần đây nhất, mua nhiều nhất, chi nhiều nhất). Khi bằng nhau, phân xử theo \`customer_id\` tăng dần trong thứ tự sắp xếp.

Phân khúc:
- \`'champions'\`: R = 3 và F = 3
- \`'loyal'\`: F = 3 (còn lại)
- \`'at risk'\`: R = 1 và F >= 2
- \`'others'\`: còn lại

Trả về \`segment\`, \`customers\`, \`avg_monetary\` (làm tròn tới đồng), sắp xếp theo \`customers\` giảm dần rồi \`segment\`.`,
    hints: [
      "SQLite: CAST(julianday('2025-12-31') - julianday(date(MAX(order_date))) AS INTEGER). PostgreSQL: DATE '2025-12-31' - MAX(order_date)::date.",
      'Điểm R: NTILE(3) OVER (ORDER BY recency_days DESC, customer_id) cho nhóm gần đây nhất điểm 3.',
      'Điểm F và M: NTILE(3) OVER (ORDER BY frequency, customer_id).',
      'CASE xét theo đúng thứ tự ưu tiên của đề: champions trước, rồi loyal, rồi at risk.',
    ],
    solution: {
      sqlite: `WITH base AS (
  SELECT o.customer_id,
         CAST(julianday('2025-12-31') - julianday(date(MAX(o.order_date))) AS INTEGER) AS recency_days,
         COUNT(DISTINCT o.order_id) AS frequency,
         SUM(${LINE}) AS monetary
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  WHERE o.status = 'delivered'
  GROUP BY o.customer_id
), scored AS (
  SELECT customer_id, monetary,
         NTILE(3) OVER (ORDER BY recency_days DESC, customer_id) AS r,
         NTILE(3) OVER (ORDER BY frequency, customer_id) AS f,
         NTILE(3) OVER (ORDER BY monetary, customer_id) AS m
  FROM base
), labeled AS (
  SELECT monetary,
         CASE
           WHEN r = 3 AND f = 3 THEN 'champions'
           WHEN f = 3 THEN 'loyal'
           WHEN r = 1 AND f >= 2 THEN 'at risk'
           ELSE 'others'
         END AS segment
  FROM scored
)
SELECT segment, COUNT(*) AS customers, ROUND(AVG(monetary)) AS avg_monetary
FROM labeled
GROUP BY segment
ORDER BY customers DESC, segment;`,
      postgres: `WITH base AS (
  SELECT o.customer_id,
         DATE '2025-12-31' - MAX(o.order_date)::date AS recency_days,
         COUNT(DISTINCT o.order_id) AS frequency,
         SUM(${LINE}) AS monetary
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  WHERE o.status = 'delivered'
  GROUP BY o.customer_id
), scored AS (
  SELECT customer_id, monetary,
         NTILE(3) OVER (ORDER BY recency_days DESC, customer_id) AS r,
         NTILE(3) OVER (ORDER BY frequency, customer_id) AS f,
         NTILE(3) OVER (ORDER BY monetary, customer_id) AS m
  FROM base
), labeled AS (
  SELECT monetary,
         CASE
           WHEN r = 3 AND f = 3 THEN 'champions'
           WHEN f = 3 THEN 'loyal'
           WHEN r = 1 AND f >= 2 THEN 'at risk'
           ELSE 'others'
         END AS segment
  FROM scored
)
SELECT segment, COUNT(*) AS customers, ROUND(AVG(monetary)) AS avg_monetary
FROM labeled
GROUP BY segment
ORDER BY customers DESC, segment;`,
    },
    explain: 'RFM là cách phân khúc khách cổ điển trong bán lẻ. Điểm M được tính nhưng chưa dùng trong luật phân khúc ở đây; thực tế thường ghép cả ba điểm (ví dụ "333") rồi gom thành nhóm. Ngưỡng NTILE phụ thuộc phân phối dữ liệu, nên phân khúc cần được xem lại định kỳ.',
  },
  {
    slug: 'growth-streaks',
    title: 'Chuỗi tháng tăng trưởng liên tiếp',
    level: 'nightmare',
    skills: ['gaps and islands', 'window function', 'lag', 'date'],
    tables: ['orders', 'order_items'],
    ordered: true,
    prompt: `Tính doanh thu hàng hóa theo tháng của các đơn \`'delivered'\`. Một tháng là **tăng trưởng** nếu doanh thu cao hơn tháng liền trước (tháng đầu tiên không tính).

Tìm mọi **chuỗi** gồm từ 2 tháng tăng trưởng liên tiếp trở lên. Trả về \`start_month\`, \`end_month\` (\`'YYYY-MM'\`) và \`months\` (độ dài chuỗi), sắp xếp theo \`months\` giảm dần rồi \`start_month\`.`,
    hints: [
      'LAG(revenue) để đánh dấu tháng tăng trưởng (1/0).',
      'Gaps and islands: đánh số mọi tháng và đánh số riêng các tháng tăng trưởng; hiệu hai số thứ tự là hằng số trong một chuỗi.',
      'GROUP BY theo hiệu đó, giữ nhóm có COUNT(*) >= 2.',
    ],
    solution: {
      sqlite: `WITH monthly AS (
  SELECT strftime('%Y-%m', o.order_date) AS month, SUM(${LINE}) AS revenue
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  WHERE o.status = 'delivered'
  GROUP BY month
), flagged AS (
  SELECT month,
         ROW_NUMBER() OVER (ORDER BY month) AS rn,
         CASE WHEN revenue > LAG(revenue) OVER (ORDER BY month) THEN 1 ELSE 0 END AS grew
  FROM monthly
), growth AS (
  SELECT month, rn - ROW_NUMBER() OVER (ORDER BY month) AS grp
  FROM flagged
  WHERE grew = 1
)
SELECT MIN(month) AS start_month, MAX(month) AS end_month, COUNT(*) AS months
FROM growth
GROUP BY grp
HAVING COUNT(*) >= 2
ORDER BY months DESC, start_month;`,
      postgres: `WITH monthly AS (
  SELECT to_char(o.order_date, 'YYYY-MM') AS month, SUM(${LINE}) AS revenue
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  WHERE o.status = 'delivered'
  GROUP BY month
), flagged AS (
  SELECT month,
         ROW_NUMBER() OVER (ORDER BY month) AS rn,
         CASE WHEN revenue > LAG(revenue) OVER (ORDER BY month) THEN 1 ELSE 0 END AS grew
  FROM monthly
), growth AS (
  SELECT month, rn - ROW_NUMBER() OVER (ORDER BY month) AS grp
  FROM flagged
  WHERE grew = 1
)
SELECT MIN(month) AS start_month, MAX(month) AS end_month, COUNT(*) AS months
FROM growth
GROUP BY grp
HAVING COUNT(*) >= 2
ORDER BY months DESC, start_month;`,
    },
    explain: 'Kỹ thuật "hiệu hai ROW_NUMBER": trong một chuỗi liên tiếp, số thứ tự tổng và số thứ tự riêng của các tháng tăng trưởng cùng tăng 1 mỗi bước, nên hiệu không đổi. Khi chuỗi bị ngắt, hiệu nhảy sang giá trị mới. Mẫu này giải được mọi bài "chuỗi liên tiếp".',
  },
  {
    slug: 'cart-abandonment',
    title: 'Giỏ hàng bị bỏ quên',
    level: 'nightmare',
    skills: ['not exists', 'date', 'correlated subquery'],
    tables: ['web_events', 'customers'],
    ordered: true,
    prompt: `Một sự kiện \`'cart'\` bị coi là **bỏ quên** nếu cùng khách đó **không có** sự kiện \`'checkout'\` nào trong vòng **60 phút** sau nó (lớn hơn thời điểm cart và không quá 60 phút).

Trả về \`customer_id\`, \`full_name\`, \`abandoned_carts\` (số lần bỏ quên) cho các khách có ít nhất một lần, sắp xếp theo \`abandoned_carts\` giảm dần rồi \`customer_id\`.`,
    hints: [
      'NOT EXISTS với subquery tương quan trên web_events.',
      "SQLite: k.event_time <= datetime(c.event_time, '+60 minutes'). PostgreSQL: k.event_time <= c.event_time + INTERVAL '60 minutes'.",
    ],
    solution: {
      sqlite: `SELECT c.customer_id, cu.full_name, COUNT(*) AS abandoned_carts
FROM web_events c
JOIN customers cu ON cu.customer_id = c.customer_id
WHERE c.event_type = 'cart'
  AND NOT EXISTS (
    SELECT 1
    FROM web_events k
    WHERE k.customer_id = c.customer_id
      AND k.event_type = 'checkout'
      AND k.event_time > c.event_time
      AND k.event_time <= datetime(c.event_time, '+60 minutes')
  )
GROUP BY c.customer_id, cu.full_name
ORDER BY abandoned_carts DESC, c.customer_id;`,
      postgres: `SELECT c.customer_id, cu.full_name, COUNT(*) AS abandoned_carts
FROM web_events c
JOIN customers cu ON cu.customer_id = c.customer_id
WHERE c.event_type = 'cart'
  AND NOT EXISTS (
    SELECT 1
    FROM web_events k
    WHERE k.customer_id = c.customer_id
      AND k.event_type = 'checkout'
      AND k.event_time > c.event_time
      AND k.event_time <= c.event_time + INTERVAL '60 minutes'
  )
GROUP BY c.customer_id, cu.full_name
ORDER BY abandoned_carts DESC, c.customer_id;`,
    },
    explain: 'Subquery tương quan chạy lại cho từng dòng bên ngoài với giá trị của dòng đó. `NOT EXISTS` an toàn với NULL hơn `NOT IN`. Trong SQLite, so sánh chuỗi thời gian chỉ đúng khi cả hai cùng định dạng `YYYY-MM-DD HH:MM:SS`, đúng như `datetime()` trả về.',
  },
  {
    slug: 'order-value-percentiles',
    title: 'Phân vị giá trị đơn hàng',
    level: 'nightmare',
    skills: ['percentile', 'window function', 'integer division'],
    tables: ['orders', 'order_items'],
    ordered: false,
    prompt: `Giá trị một đơn = tổng thành tiền các dòng hàng (\`quantity * unit_price * (1 - discount)\`). Chỉ xét đơn \`'delivered'\`.

Dùng phương pháp **nearest rank**: phân vị p là giá trị của đơn đứng ở vị trí \`ceil(p * n)\` khi sắp xếp tăng dần (n là số đơn).

Trả về một dòng: \`orders\` (n), \`p50\`, \`p90\`, \`max_value\` (các giá trị làm tròn tới đồng).`,
    hints: [
      'ROW_NUMBER() OVER (ORDER BY value) và COUNT(*) OVER () cho vị trí và n.',
      'Không dùng CEIL để chạy được trên mọi bản SQLite: với số nguyên dương, ceil(9n/10) = (9n + 9) / 10 chia nguyên.',
      'MAX(CASE WHEN rn = ... THEN value END)',
    ],
    solution: `WITH vals AS (
  SELECT o.order_id, SUM(${LINE}) AS value
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  WHERE o.status = 'delivered'
  GROUP BY o.order_id
), ranked AS (
  SELECT value,
         ROW_NUMBER() OVER (ORDER BY value, order_id) AS rn,
         COUNT(*) OVER () AS n
  FROM vals
)
SELECT MAX(n) AS orders,
       ROUND(MAX(CASE WHEN rn = (n + 1) / 2 THEN value END)) AS p50,
       ROUND(MAX(CASE WHEN rn = (9 * n + 9) / 10 THEN value END)) AS p90,
       ROUND(MAX(value)) AS max_value
FROM ranked;`,
    explain: 'PostgreSQL có sẵn `percentile_disc(0.9) WITHIN GROUP (ORDER BY value)` (nearest rank) và `percentile_cont` (nội suy), còn SQLite thì không. Tự tính bằng ROW_NUMBER giúp hiểu rõ định nghĩa phân vị và chạy được ở mọi nơi. `ceil(n/2)` với n nguyên dương bằng `(n + 1) / 2` chia nguyên.',
  },
];

export default more;
