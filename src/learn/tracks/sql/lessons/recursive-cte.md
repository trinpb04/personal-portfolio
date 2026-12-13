## Khi dữ liệu là một cái cây

Bảng `employees` có cột `manager_id`: mỗi người trỏ tới quản lý của mình. Đó là một **cây**. Self join lấy được quản lý trực tiếp, hai self join lấy được quản lý của quản lý. Nhưng cây sâu bao nhiêu tầng? Không biết trước thì không viết trước được số JOIN.

**CTE đệ quy** giải bài toán này: một CTE tự tham chiếu chính nó, chạy lặp tới khi không sinh thêm dòng mới.

## Cấu trúc

```sql
WITH RECURSIVE ten (cot1, cot2, ...) AS (
  -- phần neo (anchor): các dòng bắt đầu
  SELECT ...
  UNION ALL
  -- phần đệ quy: sinh dòng mới từ dòng của vòng trước
  SELECT ...
  FROM ten
  JOIN ...
)
SELECT * FROM ten;
```

Cách nó chạy:

1. Chạy phần neo, được tập dòng vòng 0.
2. Chạy phần đệ quy với `ten` là **các dòng của vòng trước**, được vòng 1.
3. Lặp lại tới khi một vòng không sinh dòng nào.
4. Kết quả là hợp của mọi vòng.

## Sinh dãy số

Ví dụ đơn giản nhất để thấy cơ chế:

```sqlrun
WITH RECURSIVE numbers (n) AS (
  SELECT 1
  UNION ALL
  SELECT n + 1 FROM numbers WHERE n < 10
)
SELECT n FROM numbers;
```

Điều kiện `WHERE n < 10` là **điểm dừng**. Thiếu nó, CTE chạy vô tận (trang này sẽ dừng truy vấn sau 10 giây).

## Duyệt sơ đồ tổ chức

Neo là giám đốc (không có quản lý), mỗi vòng đi xuống một cấp:

```sqlrun
WITH RECURSIVE org (employee_id, full_name, title, level, path) AS (
  SELECT employee_id, full_name, title, 1, full_name
  FROM employees
  WHERE manager_id IS NULL
  UNION ALL
  SELECT e.employee_id, e.full_name, e.title, org.level + 1, org.path || ' > ' || e.full_name
  FROM employees e
  JOIN org ON e.manager_id = org.employee_id
)
SELECT level, full_name, title, path
FROM org
ORDER BY path;
```

- `level` tăng 1 mỗi vòng: độ sâu trong tổ chức.
- `path` nối tên dọc theo nhánh; sắp theo `path` cho ra đúng thứ tự cây.

```warning
Trong PostgreSQL, kiểu của cột ở phần neo quyết định kiểu cho mọi vòng. `path` ở neo là `full_name` (kiểu `TEXT`) nên nối thêm được. Nếu neo là một hằng như `'x'` và phần đệ quy trả về chuỗi dài hơn với kiểu khác, PostgreSQL có thể báo lỗi kiểu; khi đó ép kiểu ở neo: `CAST('x' AS TEXT)`.
```

## Bao đóng bắc cầu: ai đứng trên ai

Một dạng khác: sinh mọi cặp (cấp trên, cấp dưới) ở mọi khoảng cách. Từ bảng này, đếm quy mô đội của mỗi quản lý rất dễ:

```sqlrun
WITH RECURSIVE chain (manager_id, employee_id, depth) AS (
  SELECT manager_id, employee_id, 1
  FROM employees
  WHERE manager_id IS NOT NULL
  UNION ALL
  SELECT c.manager_id, e.employee_id, c.depth + 1
  FROM chain c
  JOIN employees e ON e.manager_id = c.employee_id
)
SELECT m.full_name AS manager,
       COUNT(*) AS team_size,
       MAX(depth) AS levels_below
FROM chain c
JOIN employees m ON m.employee_id = c.manager_id
GROUP BY m.employee_id, m.full_name
ORDER BY team_size DESC;
```

Cây danh mục (`categories.parent_id`) dùng đúng kỹ thuật này để cộng doanh thu của danh mục con lên danh mục cha.

## Sinh bảng lịch đủ ngày

Ứng dụng hay nhất của CTE đệ quy trong phân tích: **sinh đủ các ngày** trong một khoảng, để ngày không có đơn vẫn có một dòng với giá trị 0. Không có bảng lịch, biểu đồ doanh thu theo ngày sẽ "nhảy" qua các ngày trống, và trung bình trượt tính sai.

```sqlrun
-- @sqlite
WITH RECURSIVE calendar (day) AS (
  SELECT date('2025-12-01')
  UNION ALL
  SELECT date(day, '+1 day') FROM calendar WHERE day < '2025-12-14'
),
daily AS (
  SELECT date(order_date) AS day, COUNT(*) AS orders
  FROM orders
  WHERE status <> 'cancelled'
  GROUP BY date(order_date)
)
SELECT c.day, COALESCE(d.orders, 0) AS orders
FROM calendar c
LEFT JOIN daily d ON d.day = c.day
ORDER BY c.day;
-- @postgres
WITH RECURSIVE calendar (day) AS (
  SELECT DATE '2025-12-01'
  UNION ALL
  SELECT (day + 1)::date FROM calendar WHERE day < DATE '2025-12-14'
),
daily AS (
  SELECT order_date::date AS day, COUNT(*) AS orders
  FROM orders
  WHERE status <> 'cancelled'
  GROUP BY order_date::date
)
SELECT to_char(c.day, 'YYYY-MM-DD') AS day, COALESCE(d.orders, 0) AS orders
FROM calendar c
LEFT JOIN daily d ON d.day = c.day
ORDER BY c.day;
```

Mẫu chung: **sinh khung đầy đủ, rồi LEFT JOIN dữ liệu vào**. Các ngày có `orders = 0` chính là những ngày bảng `orders` không có dòng nào.

```note
PostgreSQL có hàm sẵn `generate_series(DATE '2025-12-01', DATE '2025-12-14', INTERVAL '1 day')` làm việc này gọn hơn. BigQuery có `GENERATE_DATE_ARRAY`. CTE đệ quy là cách chạy được ở mọi nơi, kể cả SQLite.
```

## An toàn với vòng lặp

Nếu dữ liệu có chu trình (A quản lý B, B quản lý A), CTE đệ quy chạy mãi. Hai cách phòng:

- Thêm giới hạn độ sâu: `WHERE depth < 20` ở phần đệ quy.
- Dùng `UNION` thay vì `UNION ALL`: dòng trùng bị loại nên vòng lặp tự dừng (chỉ hiệu quả khi dòng lặp lại giống hệt nhau, tức là không có cột `depth` tăng dần).

## Kiểm tra nhanh

```quiz
{"q": "Phần nào của CTE đệ quy quyết định khi nào nó dừng?", "options": ["Phần neo", "Điều kiện trong phần đệ quy khiến một vòng không sinh dòng mới", "Từ khóa RECURSIVE", "ORDER BY ở câu cuối"], "answer": 1, "explain": "CTE dừng khi phần đệ quy không trả về dòng nào. Điều kiện WHERE (n < 10, day < ngày cuối) hoặc hết dữ liệu để JOIN là thứ khiến nó dừng."}
```

```quiz
{"q": "Vì sao cần bảng lịch khi vẽ doanh thu theo ngày?", "options": ["Để chạy nhanh hơn", "Để ngày không có đơn vẫn xuất hiện với giá trị 0", "Vì GROUP BY không nhóm được theo ngày", "Để loại đơn hủy"], "answer": 1, "explain": "GROUP BY chỉ tạo nhóm cho ngày có dữ liệu. Sinh đủ ngày rồi LEFT JOIN để ngày trống có dòng."}
```

## Tóm tắt

```key
- `WITH RECURSIVE`: phần neo + `UNION ALL` + phần đệ quy tham chiếu chính CTE.
- Luôn có điểm dừng; dữ liệu có chu trình thì giới hạn độ sâu.
- Dùng để duyệt cây (tổ chức, danh mục) và sinh chuỗi (số, ngày).
- Sinh khung đầy đủ rồi LEFT JOIN dữ liệu vào để lấp các kỳ trống.
```
