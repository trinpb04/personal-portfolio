## Subquery lồng nhau khó đọc

Khi một truy vấn cần nhiều bước, subquery lồng trong subquery nhanh chóng thành một khối khó đọc phải đọc **từ trong ra ngoài**. **CTE** (Common Table Expression) cho phép đặt tên từng bước và viết **từ trên xuống dưới**, như các bước trong một công thức nấu ăn:

```sql
WITH buoc_1 AS (
  SELECT ...
),
buoc_2 AS (
  SELECT ... FROM buoc_1 ...
)
SELECT ...
FROM buoc_2;
```

Mỗi CTE là một bảng tạm có tên, chỉ sống trong câu lệnh đó. CTE sau dùng được CTE trước.

## Một ví dụ nhiều bước

Câu hỏi: *tỷ lệ khách mua lặp lại (có từ 2 đơn đã giao trở lên) theo thành phố*. Ba bước tự nhiên:

1. Đếm đơn đã giao của mỗi khách.
2. Ghép thành phố, đánh dấu khách mua lặp lại.
3. Tổng hợp theo thành phố.

```sqlrun
WITH orders_per_customer AS (
  SELECT customer_id, COUNT(*) AS orders
  FROM orders
  WHERE status = 'delivered'
  GROUP BY customer_id
),
flagged AS (
  SELECT c.customer_id,
         COALESCE(c.city, 'Chưa rõ') AS city,
         CASE WHEN opc.orders >= 2 THEN 1 ELSE 0 END AS is_repeat
  FROM customers c
  JOIN orders_per_customer opc ON opc.customer_id = c.customer_id
)
SELECT city,
       COUNT(*) AS buyers,
       SUM(is_repeat) AS repeat_buyers,
       ROUND(100.0 * SUM(is_repeat) / COUNT(*), 1) AS repeat_rate
FROM flagged
GROUP BY city
ORDER BY buyers DESC, city;
```

Mỗi CTE làm đúng một việc và có tên nói lên việc đó. Người đọc hiểu ý đồ mà không cần giải mã từng lớp ngoặc.

## Kiểm tra từng bước

Lợi ích lớn nhất của CTE khi làm việc thật: **debug được từng bước**. Đổi câu `SELECT` cuối thành `SELECT * FROM <tên CTE>` để xem kết quả trung gian:

```sqlrun
WITH orders_per_customer AS (
  SELECT customer_id, COUNT(*) AS orders
  FROM orders
  WHERE status = 'delivered'
  GROUP BY customer_id
)
SELECT *
FROM orders_per_customer
ORDER BY orders DESC
LIMIT 5;
```

```tip
Viết truy vấn dài theo kiểu "một CTE, chạy thử, thêm CTE tiếp theo". Khi kết quả cuối sai, bạn biết ngay bước nào bắt đầu sai. Đây cũng là phong cách chuẩn trong dbt và các dự án analytics engineering.
```

## Dùng lại một CTE nhiều lần

Một CTE có thể được tham chiếu nhiều lần, điều subquery không làm được (phải chép lại). Ví dụ so doanh thu mỗi khách với trung bình của mọi khách:

```sqlrun
WITH spend AS (
  SELECT o.customer_id,
         SUM(oi.quantity * oi.unit_price * (1 - oi.discount)) AS total
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  WHERE o.status = 'delivered'
  GROUP BY o.customer_id
)
SELECT s.customer_id,
       ROUND(s.total) AS total,
       ROUND(s.total / (SELECT AVG(total) FROM spend), 2) AS times_average
FROM spend s
WHERE s.total > 2 * (SELECT AVG(total) FROM spend)
ORDER BY s.total DESC;
```

## Đối soát dữ liệu bằng CTE

CTE rất hợp với các truy vấn kiểm tra chất lượng dữ liệu: tính hai phía riêng, rồi so sánh. *Đơn nào có số tiền thanh toán lệch với giá trị đơn (hàng + ship)?*

```sqlrun
WITH order_value AS (
  SELECT o.order_id,
         o.shipping_fee + SUM(oi.quantity * oi.unit_price * (1 - oi.discount)) AS expected
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  GROUP BY o.order_id, o.shipping_fee
),
paid AS (
  SELECT order_id, SUM(amount) AS paid
  FROM payments
  GROUP BY order_id
)
SELECT v.order_id,
       ROUND(v.expected) AS expected,
       p.paid,
       ROUND(p.paid - v.expected) AS diff
FROM order_value v
JOIN paid p ON p.order_id = v.order_id
WHERE ABS(p.paid - v.expected) >= 1
ORDER BY ABS(p.paid - v.expected) DESC;
```

Lưu ý cách mỗi phía được **tổng hợp về đúng hạt đơn hàng trước khi JOIN**, nhờ đó không bị nhân dòng.

## CTE và hiệu năng

- PostgreSQL từ bản 12 tự "gộp" CTE vào câu chính khi có thể, nên CTE không chậm hơn subquery. Muốn buộc tính một lần và lưu lại, viết `WITH x AS MATERIALIZED (...)`.
- SQLite cũng tối ưu CTE như subquery.
- Trên kho dữ liệu (BigQuery, Snowflake), CTE được dùng lại nhiều lần **có thể** bị tính lại nhiều lần. Với CTE rất nặng, cân nhắc tạo bảng tạm.

## Kiểm tra nhanh

```quiz
{"q": "Câu nào đúng về CTE?", "options": ["CTE được lưu vĩnh viễn như một bảng", "CTE chỉ tồn tại trong câu lệnh chứa nó", "Mỗi câu lệnh chỉ có một CTE", "CTE sau không dùng được CTE trước"], "answer": 1, "explain": "CTE là bảng tạm có tên, chỉ sống trong câu lệnh. Một câu có thể có nhiều CTE, CTE sau dùng được CTE trước."}
```

```quiz
{"q": "Ưu điểm lớn nhất của CTE so với subquery lồng nhau khi debug?", "options": ["Luôn chạy nhanh hơn", "Có thể SELECT thẳng từ một bước trung gian để kiểm tra", "Không cần JOIN", "Tự động loại trùng"], "answer": 1, "explain": "Đổi câu SELECT cuối thành SELECT * FROM <bước> là xem được kết quả từng bước."}
```

## Tóm tắt

```key
- `WITH tên AS (...)` đặt tên cho từng bước; đọc từ trên xuống thay vì từ trong ra.
- CTE sau dùng được CTE trước; một CTE dùng lại được nhiều lần.
- Debug bằng cách SELECT thẳng từ từng CTE.
- Tổng hợp mỗi phía về đúng hạt trước khi JOIN để tránh nhân dòng.
```
