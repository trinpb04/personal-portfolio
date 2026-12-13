## Những câu hỏi mà mọi công ty đều hỏi

Bài này gom các mẫu phân tích hay gặp nhất trong thương mại điện tử và sản phẩm số. Mỗi mẫu là một khung SQL bạn có thể điều chỉnh cho dữ liệu khác. Các bài luyện cấp Ác mộng đều xây trên những khung này.

## 1. Cohort retention: khách có quay lại không

**Cohort** là nhóm khách bắt đầu cùng một thời điểm (thường là tháng mua đầu tiên). **Retention** là tỷ lệ khách của cohort còn mua ở các tháng sau. Câu hỏi nó trả lời: *khách mới có thành khách quen không, và cohort gần đây tốt hơn hay tệ hơn cohort cũ?*

Khung ba bước:

1. Tháng đầu tiên của mỗi khách (cohort).
2. Mọi cặp (khách, tháng có mua), tính khoảng cách tháng so với cohort.
3. Đếm khách theo (cohort, khoảng cách), chia cho cỡ cohort.

```sqlrun
-- @sqlite
WITH activity AS (
  SELECT DISTINCT customer_id, strftime('%Y-%m', order_date) AS month
  FROM orders
  WHERE status <> 'cancelled'
),
cohorts AS (
  SELECT customer_id, MIN(month) AS cohort
  FROM activity
  GROUP BY customer_id
),
aged AS (
  SELECT c.cohort,
         (CAST(substr(a.month, 1, 4) AS INTEGER) - CAST(substr(c.cohort, 1, 4) AS INTEGER)) * 12
           + CAST(substr(a.month, 6, 2) AS INTEGER) - CAST(substr(c.cohort, 6, 2) AS INTEGER) AS month_offset,
         a.customer_id
  FROM activity a
  JOIN cohorts c ON c.customer_id = a.customer_id
)
SELECT cohort,
       COUNT(DISTINCT CASE WHEN month_offset = 0 THEN customer_id END) AS size,
       ROUND(100.0 * COUNT(DISTINCT CASE WHEN month_offset = 1 THEN customer_id END)
             / COUNT(DISTINCT CASE WHEN month_offset = 0 THEN customer_id END), 1) AS m1_pct,
       ROUND(100.0 * COUNT(DISTINCT CASE WHEN month_offset = 2 THEN customer_id END)
             / COUNT(DISTINCT CASE WHEN month_offset = 0 THEN customer_id END), 1) AS m2_pct,
       ROUND(100.0 * COUNT(DISTINCT CASE WHEN month_offset = 3 THEN customer_id END)
             / COUNT(DISTINCT CASE WHEN month_offset = 0 THEN customer_id END), 1) AS m3_pct
FROM aged
GROUP BY cohort
ORDER BY cohort;
-- @postgres
WITH activity AS (
  SELECT DISTINCT customer_id, date_trunc('month', order_date)::date AS month
  FROM orders
  WHERE status <> 'cancelled'
),
cohorts AS (
  SELECT customer_id, MIN(month) AS cohort
  FROM activity
  GROUP BY customer_id
),
aged AS (
  SELECT c.cohort,
         (EXTRACT(YEAR FROM a.month) - EXTRACT(YEAR FROM c.cohort)) * 12
           + EXTRACT(MONTH FROM a.month) - EXTRACT(MONTH FROM c.cohort) AS month_offset,
         a.customer_id
  FROM activity a
  JOIN cohorts c ON c.customer_id = a.customer_id
)
SELECT to_char(cohort, 'YYYY-MM') AS cohort,
       COUNT(DISTINCT CASE WHEN month_offset = 0 THEN customer_id END) AS size,
       ROUND(100.0 * COUNT(DISTINCT CASE WHEN month_offset = 1 THEN customer_id END)
             / COUNT(DISTINCT CASE WHEN month_offset = 0 THEN customer_id END), 1) AS m1_pct,
       ROUND(100.0 * COUNT(DISTINCT CASE WHEN month_offset = 2 THEN customer_id END)
             / COUNT(DISTINCT CASE WHEN month_offset = 0 THEN customer_id END), 1) AS m2_pct,
       ROUND(100.0 * COUNT(DISTINCT CASE WHEN month_offset = 3 THEN customer_id END)
             / COUNT(DISTINCT CASE WHEN month_offset = 0 THEN customer_id END), 1) AS m3_pct
FROM aged
GROUP BY cohort
ORDER BY cohort;
```

Đọc bảng theo hàng: một cohort già đi theo thời gian. Đọc theo cột: các cohort cùng tuổi so với nhau. Cohort cuối năm có ít cột vì chưa đủ thời gian.

```note
Khoảng cách tháng phải tính bằng **năm nhân 12 cộng tháng**, không phải trừ số ngày rồi chia 30: tháng 2 có 28 ngày, tháng 3 có 31 ngày, chia 30 sẽ lệch.
```

## 2. RFM: phân khúc khách theo giá trị

**RFM** chấm điểm mỗi khách theo ba tiêu chí:

- **R**ecency: lần mua gần nhất cách đây bao lâu (càng gần càng tốt).
- **F**requency: mua bao nhiêu lần.
- **M**onetary: chi bao nhiêu tiền.

Mỗi tiêu chí chia thành các bậc bằng `NTILE`, rồi ghép thành phân khúc:

```sqlrun
-- @sqlite
WITH base AS (
  SELECT o.customer_id,
         CAST(julianday('2025-12-31') - julianday(date(MAX(o.order_date))) AS INTEGER) AS recency_days,
         COUNT(DISTINCT o.order_id) AS frequency,
         SUM(oi.quantity * oi.unit_price * (1 - oi.discount)) AS monetary
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  WHERE o.status = 'delivered'
  GROUP BY o.customer_id
)
SELECT customer_id, recency_days, frequency, ROUND(monetary) AS monetary,
       NTILE(3) OVER (ORDER BY recency_days DESC, customer_id) AS r,
       NTILE(3) OVER (ORDER BY frequency, customer_id) AS f,
       NTILE(3) OVER (ORDER BY monetary, customer_id) AS m
FROM base
ORDER BY monetary DESC
LIMIT 10;
-- @postgres
WITH base AS (
  SELECT o.customer_id,
         DATE '2025-12-31' - MAX(o.order_date)::date AS recency_days,
         COUNT(DISTINCT o.order_id) AS frequency,
         SUM(oi.quantity * oi.unit_price * (1 - oi.discount)) AS monetary
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  WHERE o.status = 'delivered'
  GROUP BY o.customer_id
)
SELECT customer_id, recency_days, frequency, ROUND(monetary) AS monetary,
       NTILE(3) OVER (ORDER BY recency_days DESC, customer_id) AS r,
       NTILE(3) OVER (ORDER BY frequency, customer_id) AS f,
       NTILE(3) OVER (ORDER BY monetary, customer_id) AS m
FROM base
ORDER BY monetary DESC
LIMIT 10;
```

`R` sắp theo `recency_days DESC` để khách mua **gần đây nhất** rơi vào bậc cao nhất (3). Sau đó gắn nhãn bằng `CASE`: R = 3 và F = 3 là "khách tốt nhất", R = 1 mà F cao là "sắp mất", v.v.

## 3. Phễu chuyển đổi

**Phễu** (funnel) đo bao nhiêu người đi qua từng bước: xem hàng, thêm giỏ, thanh toán. Cách đơn giản nhất là đếm số khách khác nhau đã làm từng bước:

```sqlrun
SELECT COUNT(DISTINCT CASE WHEN event_type = 'view' THEN customer_id END) AS viewed,
       COUNT(DISTINCT CASE WHEN event_type = 'cart' THEN customer_id END) AS carted,
       COUNT(DISTINCT CASE WHEN event_type = 'checkout' THEN customer_id END) AS checked_out,
       ROUND(100.0 * COUNT(DISTINCT CASE WHEN event_type = 'checkout' THEN customer_id END)
             / COUNT(DISTINCT CASE WHEN event_type = 'view' THEN customer_id END), 1) AS view_to_checkout_pct
FROM web_events;
```

```warning
Phễu "đếm theo khách trên cả kỳ" bỏ qua **thứ tự**: một khách checkout tháng 11 rồi chỉ xem hàng tháng 12 vẫn được tính là đi hết phễu. Phễu chặt chẽ hơn tính theo **phiên** (bài Gaps and islands) và yêu cầu bước sau xảy ra sau bước trước.
```

## 4. Trung vị và phân vị

Trung bình giá trị đơn bị kéo lệch bởi vài đơn rất lớn. **Trung vị** (median) và các **phân vị** (P90: 90% đơn nhỏ hơn mức này) mô tả phân phối tốt hơn. PostgreSQL có hàm sẵn:

```sqlrun
-- @sqlite
WITH vals AS (
  SELECT o.order_id, SUM(oi.quantity * oi.unit_price * (1 - oi.discount)) AS value
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  WHERE o.status = 'delivered'
  GROUP BY o.order_id
),
ranked AS (
  SELECT value,
         ROW_NUMBER() OVER (ORDER BY value, order_id) AS rn,
         COUNT(*) OVER () AS n
  FROM vals
)
SELECT ROUND(AVG(value)) AS mean_value,
       ROUND(AVG(CASE WHEN rn IN ((n + 1) / 2, (n + 2) / 2) THEN value END)) AS median_value
FROM ranked;
-- @postgres
WITH vals AS (
  SELECT o.order_id, SUM(oi.quantity * oi.unit_price * (1 - oi.discount)) AS value
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  WHERE o.status = 'delivered'
  GROUP BY o.order_id
)
SELECT ROUND(AVG(value)) AS mean_value,
       ROUND(percentile_cont(0.5) WITHIN GROUP (ORDER BY value)::numeric) AS median_value
FROM vals;
```

Trung vị thấp hơn trung bình khá nhiều: phân phối giá trị đơn lệch phải, đúng như thường thấy ở bán lẻ. Mẹo `rn IN ((n + 1) / 2, (n + 2) / 2)` (chia nguyên) chọn một dòng giữa khi n lẻ và hai dòng giữa khi n chẵn, rồi `AVG` hai dòng đó.

## 5. Top N mỗi nhóm, giỏ hàng, tỷ trọng

Ba mẫu bạn đã gặp ở các bài trước, nhắc lại để đủ bộ:

| Câu hỏi | Khung |
|---|---|
| Sản phẩm bán chạy nhất mỗi tháng | `ROW_NUMBER() OVER (PARTITION BY tháng ORDER BY doanh_thu DESC)` rồi lọc `rn = 1` |
| Cặp sản phẩm hay mua cùng nhau | self join `order_items` trên `order_id` với `a.product_id < b.product_id` |
| Tỷ trọng trong nhóm | `x / SUM(x) OVER (PARTITION BY nhóm)` |

## Từ truy vấn tới insight

Một bảng số chưa phải là phân tích. Sau mỗi truy vấn, viết một câu trả lời được câu hỏi "**vậy thì sao?**": cohort tháng 5 giữ chân tốt hơn hẳn các tháng khác, có chiến dịch gì lúc đó không? 80% doanh thu đến từ 10 sản phẩm, có nên ưu tiên tồn kho cho chúng không? SQL đưa bạn tới con số; giá trị của bạn nằm ở câu chuyện đằng sau nó.

## Kiểm tra nhanh

```quiz
{"q": "Trong bảng cohort retention, một **cột** (ví dụ m2_pct) cho biết điều gì?", "options": ["Doanh thu tháng thứ 2", "Tỷ lệ khách của từng cohort còn mua sau 2 tháng, để so các cohort với nhau", "Số khách mới trong tháng 2", "Tỷ lệ đơn hủy"], "answer": 1, "explain": "Cùng một cột là cùng tuổi cohort; so dọc cột để biết cohort nào giữ chân tốt hơn."}
```

```quiz
{"q": "Vì sao báo cáo giá trị đơn nên kèm trung vị chứ không chỉ trung bình?", "options": ["Vì trung vị luôn lớn hơn", "Vì vài đơn rất lớn kéo trung bình lên, trung vị phản ánh đơn điển hình", "Vì SQL không tính được trung bình chính xác", "Vì trung vị dễ tính hơn"], "answer": 1, "explain": "Phân phối lệch phải làm trung bình cao hơn giá trị điển hình. Trung vị bền vững với ngoại lai."}
```

## Tóm tắt

```key
- Cohort: tháng bắt đầu + khoảng cách tháng + đếm khách khác nhau, chia cho cỡ cohort.
- RFM: ba điểm NTILE cho gần đây, tần suất, giá trị; gắn nhãn bằng CASE.
- Phễu: đếm khách khác nhau ở từng bước; chặt chẽ hơn thì tính theo phiên và thứ tự.
- Trung vị, phân vị: `percentile_cont` (PostgreSQL) hoặc ROW_NUMBER + COUNT ở mọi hệ.
```
