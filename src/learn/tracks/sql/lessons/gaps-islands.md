## Bài toán "chuỗi liên tiếp"

Một nhóm câu hỏi xuất hiện liên tục trong phân tích dữ liệu và phỏng vấn:

- Chuỗi ngày bán hàng liên tiếp dài nhất là bao lâu?
- Khách đăng nhập liên tục bao nhiêu ngày?
- Doanh thu tăng liền mấy tháng?
- Máy chủ bị lỗi từ lúc nào tới lúc nào?

Chúng có chung một dạng: dữ liệu là một dãy có thứ tự, và ta cần tìm các **đảo** (islands: đoạn liên tiếp thỏa điều kiện) ngăn cách bởi các **khoảng trống** (gaps). Kỹ thuật giải gọi là **gaps and islands**.

## Ý tưởng: hiệu của hai cách đánh số

Xét dãy số có khoảng trống: 1, 2, 3, 7, 8, 10. Đánh số thứ tự cho chúng bằng `ROW_NUMBER`, rồi lấy **giá trị trừ số thứ tự**:

| giá trị | số thứ tự | hiệu |
|---|---|---|
| 1 | 1 | 0 |
| 2 | 2 | 0 |
| 3 | 3 | 0 |
| 7 | 4 | 3 |
| 8 | 5 | 3 |
| 10 | 6 | 4 |

Trong một đảo, giá trị và số thứ tự **cùng tăng 1** mỗi bước, nên hiệu không đổi. Gặp khoảng trống, giá trị nhảy nhiều hơn số thứ tự, hiệu đổi sang giá trị mới. **Hiệu chính là mã của đảo**: gom nhóm theo nó là xong.

```sqlrun
WITH data (v) AS (
  SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3
  UNION ALL SELECT 7 UNION ALL SELECT 8 UNION ALL SELECT 10
),
numbered AS (
  SELECT v, v - ROW_NUMBER() OVER (ORDER BY v) AS island
  FROM data
)
SELECT MIN(v) AS island_start, MAX(v) AS island_end, COUNT(*) AS length
FROM numbered
GROUP BY island
ORDER BY island_start;
```

## Áp dụng cho ngày: chuỗi ngày có bán

Với ngày, "giá trị trừ số thứ tự" nghĩa là **lùi ngày đó đi rn ngày**. Các ngày liên tiếp cho ra cùng một ngày gốc.

```sqlrun
-- @sqlite
WITH sale_days AS (
  SELECT DISTINCT date(order_date) AS day
  FROM orders
  WHERE status <> 'cancelled'
),
grouped AS (
  SELECT day,
         date(day, '-' || ROW_NUMBER() OVER (ORDER BY day) || ' days') AS island
  FROM sale_days
)
SELECT MIN(day) AS streak_start, MAX(day) AS streak_end, COUNT(*) AS days
FROM grouped
GROUP BY island
ORDER BY days DESC, streak_start
LIMIT 5;
-- @postgres
WITH sale_days AS (
  SELECT DISTINCT order_date::date AS day
  FROM orders
  WHERE status <> 'cancelled'
),
grouped AS (
  SELECT day,
         day - (ROW_NUMBER() OVER (ORDER BY day))::int AS island
  FROM sale_days
)
SELECT to_char(MIN(day), 'YYYY-MM-DD') AS streak_start,
       to_char(MAX(day), 'YYYY-MM-DD') AS streak_end,
       COUNT(*) AS days
FROM grouped
GROUP BY island
ORDER BY days DESC, streak_start
LIMIT 5;
```

```warning
Bước `DISTINCT` là bắt buộc. Nếu một ngày có ba đơn mà không loại trùng, ngày đó chiếm ba số thứ tự và phá vỡ phép trừ.
```

## Đảo theo điều kiện: chuỗi tháng tăng trưởng

Khi đảo được xác định bởi một **điều kiện** (tháng có tăng trưởng) thay vì sự liên tiếp của giá trị, dùng **hiệu của hai ROW_NUMBER**: một số thứ tự trên mọi dòng, một số thứ tự chỉ trên các dòng thỏa điều kiện.

```sqlrun
-- @sqlite
WITH monthly AS (
  SELECT strftime('%Y-%m', o.order_date) AS month,
         SUM(oi.quantity * oi.unit_price * (1 - oi.discount)) AS revenue
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  WHERE o.status = 'delivered'
  GROUP BY month
),
flagged AS (
  SELECT month,
         ROW_NUMBER() OVER (ORDER BY month) AS rn_all,
         CASE WHEN revenue > LAG(revenue) OVER (ORDER BY month) THEN 1 ELSE 0 END AS grew
  FROM monthly
)
SELECT MIN(month) AS start_month, MAX(month) AS end_month, COUNT(*) AS months
FROM (
  SELECT month, rn_all - ROW_NUMBER() OVER (ORDER BY month) AS island
  FROM flagged
  WHERE grew = 1
) t
GROUP BY island
ORDER BY start_month;
-- @postgres
WITH monthly AS (
  SELECT to_char(o.order_date, 'YYYY-MM') AS month,
         SUM(oi.quantity * oi.unit_price * (1 - oi.discount)) AS revenue
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  WHERE o.status = 'delivered'
  GROUP BY month
),
flagged AS (
  SELECT month,
         ROW_NUMBER() OVER (ORDER BY month) AS rn_all,
         CASE WHEN revenue > LAG(revenue) OVER (ORDER BY month) THEN 1 ELSE 0 END AS grew
  FROM monthly
)
SELECT MIN(month) AS start_month, MAX(month) AS end_month, COUNT(*) AS months
FROM (
  SELECT month, rn_all - ROW_NUMBER() OVER (ORDER BY month) AS island
  FROM flagged
  WHERE grew = 1
) t
GROUP BY island
ORDER BY start_month;
```

## Sessionization: chia sự kiện thành phiên

Một biến thể quan trọng: chia luồng sự kiện web thành các **phiên truy cập**. Quy ước phổ biến: một phiên kết thúc khi khách không làm gì trong hơn 30 phút. Kỹ thuật là **cờ bắt đầu + tổng lũy kế**:

1. Dùng `LAG` để biết khoảng cách tới sự kiện trước của cùng khách.
2. Đặt cờ `is_new = 1` nếu đó là sự kiện đầu tiên hoặc cách sự kiện trước hơn 30 phút.
3. Tổng lũy kế của cờ theo thời gian chính là **số thứ tự phiên**.

```sqlrun
-- @sqlite
WITH gaps AS (
  SELECT customer_id, event_id, event_time, event_type,
         (julianday(event_time)
          - julianday(LAG(event_time) OVER (PARTITION BY customer_id ORDER BY event_time, event_id))) * 1440 AS gap_min
  FROM web_events
  WHERE customer_id = 22
),
flags AS (
  SELECT *, CASE WHEN gap_min IS NULL OR gap_min > 30 THEN 1 ELSE 0 END AS is_new
  FROM gaps
)
SELECT event_time, event_type, ROUND(gap_min) AS gap_min, is_new,
       SUM(is_new) OVER (PARTITION BY customer_id ORDER BY event_time, event_id
                         ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS session_no
FROM flags
ORDER BY event_time, event_id
LIMIT 15;
-- @postgres
WITH gaps AS (
  SELECT customer_id, event_id, event_time, event_type,
         EXTRACT(EPOCH FROM event_time
          - LAG(event_time) OVER (PARTITION BY customer_id ORDER BY event_time, event_id)) / 60 AS gap_min
  FROM web_events
  WHERE customer_id = 22
),
flags AS (
  SELECT *, CASE WHEN gap_min IS NULL OR gap_min > 30 THEN 1 ELSE 0 END AS is_new
  FROM gaps
)
SELECT event_time, event_type, ROUND(gap_min) AS gap_min, is_new,
       SUM(is_new) OVER (PARTITION BY customer_id ORDER BY event_time, event_id
                         ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS session_no
FROM flags
ORDER BY event_time, event_id
LIMIT 15;
```

```key
Mẫu **cờ + tổng lũy kế** giải được mọi bài "chia dãy thành đoạn mỗi khi có sự kiện X": phiên truy cập, ca làm việc, đợt khuyến mãi, chuỗi giao dịch. Cờ đánh dấu chỗ bắt đầu đoạn mới; tổng lũy kế biến cờ thành mã đoạn.
```

Có mã phiên rồi, gom theo `(customer_id, session_no)` là tính được thời lượng phiên, số trang xem mỗi phiên, phiên nào có checkout.

## Kiểm tra nhanh

```quiz
{"q": "Dãy 4, 5, 6, 9, 10. Hiệu `v - ROW_NUMBER()` lần lượt là?", "options": ["3, 3, 3, 5, 5", "4, 5, 6, 9, 10", "0, 0, 0, 2, 2", "3, 3, 3, 4, 4"], "answer": 0, "explain": "4-1, 5-2, 6-3 đều bằng 3; 9-4, 10-5 đều bằng 5. Hai đảo có mã 3 và 5."}
```

```quiz
{"q": "Trong sessionization, vì sao tổng lũy kế của cờ `is_new` cho ra số thứ tự phiên?", "options": ["Vì mỗi phiên có đúng một sự kiện mang cờ 1 ở đầu phiên", "Vì SUM luôn đếm số phiên", "Vì cờ bằng thời lượng phiên", "Vì LAG đã đánh số sẵn"], "answer": 0, "explain": "Tổng lũy kế tăng 1 mỗi khi gặp đầu phiên mới, và giữ nguyên trong suốt phiên."}
```

## Tóm tắt

```key
- Gaps and islands: tìm đoạn liên tiếp trong một dãy có thứ tự.
- Giá trị liên tiếp: `giá_trị - ROW_NUMBER()` là mã đảo (với ngày: lùi rn ngày).
- Đảo theo điều kiện: hiệu của ROW_NUMBER trên mọi dòng và trên dòng thỏa điều kiện.
- Chia đoạn theo sự kiện: cờ bắt đầu đoạn + tổng lũy kế (sessionization).
```
