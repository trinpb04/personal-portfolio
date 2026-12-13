## Nhìn sang dòng bên cạnh

Nhiều câu hỏi phân tích cần so sánh **một dòng với dòng trước nó**: doanh thu tháng này so với tháng trước, khoảng cách giữa hai lần mua, giá thay đổi bao nhiêu. Trong SQL thuần, việc này cần self join phức tạp. Window function `LAG` và `LEAD` làm nó trong một dòng:

- `LAG(cột, k, mặc_định)`: giá trị của cột ở dòng **trước** k dòng (mặc định k = 1).
- `LEAD(cột, k, mặc_định)`: giá trị ở dòng **sau** k dòng.
- Không có dòng đó (dòng đầu với LAG, dòng cuối với LEAD) thì trả về `mặc_định`, hoặc NULL nếu không ghi.

`ORDER BY` trong `OVER` là bắt buộc: "dòng trước" chỉ có nghĩa khi đã có thứ tự.

## Tăng trưởng so với tháng trước

```sqlrun
-- @sqlite
WITH monthly AS (
  SELECT strftime('%Y-%m', o.order_date) AS month,
         SUM(oi.quantity * oi.unit_price * (1 - oi.discount)) AS revenue
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  WHERE o.status = 'delivered'
  GROUP BY month
)
SELECT month,
       ROUND(revenue) AS revenue,
       ROUND(LAG(revenue) OVER (ORDER BY month)) AS prev_revenue,
       ROUND(100.0 * (revenue - LAG(revenue) OVER (ORDER BY month))
             / LAG(revenue) OVER (ORDER BY month), 1) AS growth_pct
FROM monthly
ORDER BY month;
-- @postgres
WITH monthly AS (
  SELECT to_char(o.order_date, 'YYYY-MM') AS month,
         SUM(oi.quantity * oi.unit_price * (1 - oi.discount)) AS revenue
  FROM orders o
  JOIN order_items oi ON oi.order_id = o.order_id
  WHERE o.status = 'delivered'
  GROUP BY month
)
SELECT month,
       ROUND(revenue) AS revenue,
       ROUND(LAG(revenue) OVER (ORDER BY month)) AS prev_revenue,
       ROUND(100.0 * (revenue - LAG(revenue) OVER (ORDER BY month))
             / LAG(revenue) OVER (ORDER BY month), 1) AS growth_pct
FROM monthly
ORDER BY month;
```

Câu trên dùng `WITH` (CTE) để tính doanh thu tháng trước, rồi mới áp `LAG`. Bài **CTE** sẽ học kỹ; tạm hiểu `WITH monthly AS (...)` là đặt tên cho một subquery để dùng lại.

Tháng 1 có `prev_revenue` và `growth_pct` là NULL vì không có tháng trước. Đó là đúng: tăng trưởng của tháng đầu tiên là không xác định, đừng điền 0.

```warning
`LAG` lấy **dòng** trước, không phải **tháng** trước. Nếu tháng 4 không có đơn nào (không có dòng), tháng 5 sẽ được so với tháng 3. Khi dữ liệu có thể thiếu kỳ, cần sinh đủ các kỳ trước (xem bài **CTE đệ quy**).
```

## LAG trong từng nhóm

Kết hợp `PARTITION BY` để so sánh trong phạm vi từng khách: *số ngày giữa hai đơn liên tiếp của mỗi khách*.

```sqlrun
-- @sqlite
SELECT customer_id,
       order_id,
       order_date,
       LAG(order_date) OVER (PARTITION BY customer_id ORDER BY order_date) AS prev_order,
       ROUND(julianday(order_date)
             - julianday(LAG(order_date) OVER (PARTITION BY customer_id ORDER BY order_date)), 1) AS gap_days
FROM orders
WHERE customer_id = 7 AND status <> 'cancelled'
ORDER BY order_date;
-- @postgres
SELECT customer_id,
       order_id,
       order_date,
       LAG(order_date) OVER (PARTITION BY customer_id ORDER BY order_date) AS prev_order,
       ROUND(EXTRACT(EPOCH FROM order_date
             - LAG(order_date) OVER (PARTITION BY customer_id ORDER BY order_date)) / 86400, 1) AS gap_days
FROM orders
WHERE customer_id = 7 AND status <> 'cancelled'
ORDER BY order_date;
```

Bỏ điều kiện `customer_id = 7` và bọc trong subquery, bạn tính được khoảng cách trung bình giữa hai lần mua của mọi khách: một chỉ số quan trọng để đặt lịch gửi khuyến mãi.

## LEAD: nhìn về phía trước

`LEAD` trả lời các câu hỏi "chuyện gì xảy ra tiếp theo". Với dữ liệu web, *sau khi xem một sản phẩm, khách làm gì tiếp*:

```sqlrun
SELECT customer_id,
       event_time,
       event_type,
       LEAD(event_type) OVER (PARTITION BY customer_id ORDER BY event_time, event_id) AS next_event
FROM web_events
WHERE customer_id = 22
ORDER BY event_time, event_id
LIMIT 12;
```

Gom nhóm kết quả trên toàn bộ khách là bạn có **ma trận chuyển trạng thái**: sau `view` thường là gì, sau `cart` bao nhiêu phần trăm tới `checkout`.

```sqlrun
SELECT event_type,
       COALESCE(next_event, '(hết)') AS next_event,
       COUNT(*) AS transitions
FROM (
  SELECT event_type,
         LEAD(event_type) OVER (PARTITION BY customer_id ORDER BY event_time, event_id) AS next_event
  FROM web_events
) t
GROUP BY event_type, COALESCE(next_event, '(hết)')
ORDER BY event_type, transitions DESC;
```

## Giá trị đầu và cuối cửa sổ

Cùng họ với LAG/LEAD là `FIRST_VALUE(cột)` và `LAST_VALUE(cột)`: giá trị ở dòng đầu, dòng cuối của cửa sổ. Ví dụ so mỗi đơn với **đơn đầu tiên** của khách:

```sqlrun
SELECT customer_id, order_id, order_date,
       FIRST_VALUE(order_date) OVER (PARTITION BY customer_id ORDER BY order_date) AS first_order_date
FROM orders
WHERE customer_id IN (1, 2)
ORDER BY customer_id, order_date;
```

`LAST_VALUE` có một cái bẫy về khung cửa sổ mặc định, sẽ giải thích ở bài tiếp theo.

## Kiểm tra nhanh

```quiz
{"q": "`LAG(revenue)` ở dòng đầu tiên của cửa sổ trả về gì?", "options": ["0", "revenue của chính dòng đó", "NULL (nếu không ghi giá trị mặc định)", "Lỗi"], "answer": 2, "explain": "Không có dòng trước thì trả về giá trị mặc định, mặc định là NULL. LAG(revenue, 1, 0) sẽ trả 0."}
```

```quiz
{"q": "Doanh thu có dữ liệu tháng 1, 2, 4 (tháng 3 không có đơn). `LAG` của tháng 4 là doanh thu tháng nào?", "options": ["Tháng 3 (bằng 0)", "Tháng 2", "NULL", "Tháng 1"], "answer": 1, "explain": "LAG lấy dòng trước, mà dòng trước tháng 4 là tháng 2. Muốn so đúng tháng liền kề, phải sinh đủ các tháng."}
```

## Tóm tắt

```key
- `LAG` / `LEAD` lấy giá trị ở dòng trước / sau trong cửa sổ đã sắp xếp.
- Dùng cho tăng trưởng kỳ trước, khoảng cách giữa hai sự kiện, "bước tiếp theo".
- `PARTITION BY` để so sánh trong từng nhóm (từng khách, từng sản phẩm).
- LAG theo dòng, không theo lịch: thiếu kỳ thì phải sinh đủ kỳ trước.
```
