## Ngày giờ: nơi các hệ SQL khác nhau nhiều nhất

Lọc, sắp xếp ngày tháng thì mọi hệ giống nhau. Nhưng khi cần **cắt** (lấy tháng, thứ trong tuần) hay **tính** (cộng 7 ngày, trừ hai thời điểm), mỗi hệ một kiểu. Bài này học song song SQLite và PostgreSQL; các ví dụ có hai phiên bản, **đổi hệ ở đầu bài** để xem cả hai.

| Việc cần làm | SQLite | PostgreSQL |
|---|---|---|
| Lấy tháng `'YYYY-MM'` | `strftime('%Y-%m', d)` | `to_char(d, 'YYYY-MM')` |
| Đầu tháng | `date(d, 'start of month')` | `date_trunc('month', d)` |
| Lấy năm (số) | `CAST(strftime('%Y', d) AS INTEGER)` | `EXTRACT(YEAR FROM d)` |
| Thứ trong tuần (0 = Chủ nhật) | `strftime('%w', d)` | `EXTRACT(DOW FROM d)` |
| Bỏ phần giờ | `date(d)` | `d::date` |
| Cộng 7 ngày | `datetime(d, '+7 days')` | `d + INTERVAL '7 days'` |
| Số ngày giữa hai thời điểm | `julianday(b) - julianday(a)` | `EXTRACT(EPOCH FROM b - a) / 86400` |
| Thời điểm hiện tại | `datetime('now')` | `now()` |

## Gom theo tháng

Câu hỏi phân tích phổ biến nhất: số liệu **theo tháng**.

```sqlrun
-- @sqlite
SELECT strftime('%Y-%m', order_date) AS month,
       COUNT(*) AS orders
FROM orders
WHERE status <> 'cancelled'
GROUP BY month
ORDER BY month;
-- @postgres
SELECT to_char(order_date, 'YYYY-MM') AS month,
       COUNT(*) AS orders
FROM orders
WHERE status <> 'cancelled'
GROUP BY month
ORDER BY month;
```

```tip
Định dạng `'YYYY-MM'` có lợi là sắp xếp theo chữ cũng đúng thứ tự thời gian. Tránh `'MM/YYYY'`: khi dữ liệu trải qua nhiều năm, `'02/2026'` sẽ đứng trước `'10/2025'`.
```

Trong PostgreSQL (và BigQuery, Snowflake), `date_trunc('month', d)` trả về **thời điểm đầu tháng**, giữ kiểu ngày giờ nên còn tính toán tiếp được. Đây là cách các kỹ sư dữ liệu thường dùng.

## Thứ trong tuần, giờ trong ngày

```sqlrun
-- @sqlite
SELECT CAST(strftime('%w', order_date) AS INTEGER) AS weekday,
       COUNT(*) AS orders
FROM orders
GROUP BY weekday
ORDER BY weekday;
-- @postgres
SELECT EXTRACT(DOW FROM order_date) AS weekday,
       COUNT(*) AS orders
FROM orders
GROUP BY weekday
ORDER BY weekday;
```

`0` là Chủ nhật, `6` là thứ Bảy ở cả hai hệ. Muốn hiện tên thứ, dùng `CASE` như bài trước.

## Khoảng cách giữa hai thời điểm

Thời gian từ lúc đặt tới lúc thanh toán, tính bằng giờ:

```sqlrun
-- @sqlite
SELECT o.order_id,
       o.order_date,
       p.paid_at,
       ROUND((julianday(p.paid_at) - julianday(o.order_date)) * 24, 1) AS hours_to_pay
FROM orders o
JOIN payments p ON p.order_id = o.order_id
ORDER BY hours_to_pay DESC
LIMIT 5;
-- @postgres
SELECT o.order_id,
       o.order_date,
       p.paid_at,
       ROUND(EXTRACT(EPOCH FROM p.paid_at - o.order_date) / 3600, 1) AS hours_to_pay
FROM orders o
JOIN payments p ON p.order_id = o.order_id
ORDER BY hours_to_pay DESC
LIMIT 5;
```

- SQLite không có kiểu ngày, nên đổi sang **số ngày Julian** (số thực) rồi trừ.
- PostgreSQL trừ hai `TIMESTAMP` ra một `INTERVAL` (ví dụ `2 days 03:15:00`); `EXTRACT(EPOCH FROM ...)` đổi interval sang số giây.
- Hai `DATE` trừ nhau trong PostgreSQL ra thẳng **số nguyên ngày**.

## Cộng trừ thời gian

Đơn được thanh toán **sau hơn 3 ngày** kể từ lúc đặt:

```sqlrun
-- @sqlite
SELECT COUNT(*) AS slow_payments
FROM orders o
JOIN payments p ON p.order_id = o.order_id
WHERE p.paid_at > datetime(o.order_date, '+3 days');
-- @postgres
SELECT COUNT(*) AS slow_payments
FROM orders o
JOIN payments p ON p.order_id = o.order_id
WHERE p.paid_at > o.order_date + INTERVAL '3 days';
```

```warning
Trong SQLite, so sánh thời gian là so sánh **chuỗi**. Nó chỉ đúng khi hai vế cùng định dạng `YYYY-MM-DD HH:MM:SS`. `datetime()` trả về đúng định dạng đó, nhưng một giá trị kiểu `'2025-3-5'` (thiếu số 0) sẽ cho kết quả sai mà không báo lỗi.
```

## Hàm chuỗi thường dùng

Phần lớn hàm chuỗi giống nhau giữa hai hệ:

| Việc | Cú pháp chung |
|---|---|
| Nối | `a \|\| b` |
| Độ dài | `LENGTH(s)` |
| Cắt | `SUBSTR(s, bắt_đầu, độ_dài)` |
| Thay thế | `REPLACE(s, cũ, mới)` |
| Bỏ khoảng trắng | `TRIM(s)` |
| Vị trí | SQLite `INSTR(s, x)`, PostgreSQL `POSITION(x IN s)` hoặc `STRPOS(s, x)` |

Tách tên miền email (phần sau dấu `@`):

```sqlrun
-- @sqlite
SELECT email,
       SUBSTR(email, INSTR(email, '@') + 1) AS domain,
       SUBSTR(email, 1, INSTR(email, '@') - 1) AS username
FROM customers
WHERE email IS NOT NULL
ORDER BY customer_id
LIMIT 5;
-- @postgres
SELECT email,
       SUBSTR(email, STRPOS(email, '@') + 1) AS domain,
       SUBSTR(email, 1, STRPOS(email, '@') - 1) AS username
FROM customers
WHERE email IS NOT NULL
ORDER BY customer_id
LIMIT 5;
```

PostgreSQL còn có `split_part(email, '@', 2)` gọn hơn nhiều, và bộ hàm biểu thức chính quy (`regexp_replace`, `~`).

## Kiểm tra nhanh

```quiz
{"q": "Trong PostgreSQL, `DATE '2025-03-10' - DATE '2025-03-01'` trả về gì?", "options": ["9", "'9 days' (interval)", "'2025-00-09'", "Lỗi"], "answer": 0, "explain": "Trừ hai DATE ra số nguyên ngày. Trừ hai TIMESTAMP mới ra INTERVAL."}
```

```quiz
{"q": "Vì sao nên gom tháng theo dạng 'YYYY-MM' thay vì 'MM/YYYY'?", "options": ["Vì SQL không hỗ trợ dấu /", "Vì sắp xếp theo chữ khớp với thứ tự thời gian, kể cả qua nhiều năm", "Vì ngắn hơn", "Vì PostgreSQL bắt buộc"], "answer": 1, "explain": "Chuỗi được so từ trái sang phải. Với 'MM/YYYY', '02/2026' nhỏ hơn '10/2025' vì '0' < '1', nên tháng 2/2026 bị xếp trước tháng 10/2025. Đặt năm lên trước thì luôn đúng."}
```

## Tóm tắt

```key
- Cắt tháng: SQLite `strftime('%Y-%m', d)`, PostgreSQL `to_char(d, 'YYYY-MM')` hoặc `date_trunc`.
- Khoảng cách thời gian: SQLite `julianday`, PostgreSQL trừ ra `INTERVAL` rồi `EXTRACT(EPOCH ...)`.
- Cộng thời gian: SQLite `datetime(d, '+3 days')`, PostgreSQL `d + INTERVAL '3 days'`.
- Hàm chuỗi phần lớn giống nhau; khác ở tìm vị trí và các hàm tiện ích riêng.
```
