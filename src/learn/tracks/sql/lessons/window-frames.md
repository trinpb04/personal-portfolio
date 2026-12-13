## Khung cửa sổ là gì

Khi `OVER` có `ORDER BY`, hàm tổng hợp không còn tính trên cả cửa sổ nữa mà trên một **khung** (frame): một dải dòng quanh dòng hiện tại. Khung được khai báo bằng:

```sql
ROWS BETWEEN <điểm đầu> AND <điểm cuối>
```

với các điểm:

| Điểm | Nghĩa |
|---|---|
| `UNBOUNDED PRECEDING` | dòng đầu tiên của cửa sổ |
| `n PRECEDING` | n dòng trước dòng hiện tại |
| `CURRENT ROW` | dòng hiện tại |
| `n FOLLOWING` | n dòng sau |
| `UNBOUNDED FOLLOWING` | dòng cuối cùng của cửa sổ |

Hai khung dùng nhiều nhất là **lũy kế** (từ đầu tới hiện tại) và **trượt** (n dòng gần nhất).

## Tổng lũy kế

Doanh thu cộng dồn từ đầu năm:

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
       ROUND(SUM(revenue) OVER (ORDER BY month ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)) AS ytd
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
       ROUND(SUM(revenue) OVER (ORDER BY month ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)) AS ytd
FROM monthly
ORDER BY month;
```

Thêm `PARTITION BY` là lũy kế được reset theo từng nhóm, ví dụ lũy kế riêng cho từng kênh, hoặc số đơn tích lũy của từng khách.

## Trung bình trượt

Doanh thu tháng dao động nhiều. **Trung bình trượt 3 tháng** làm mượt đường xu hướng:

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
       ROUND(AVG(revenue) OVER (ORDER BY month ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)) AS ma_3m,
       COUNT(*) OVER (ORDER BY month ROWS BETWEEN 2 PRECEDING AND CURRENT ROW) AS months_in_window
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
       ROUND(AVG(revenue) OVER (ORDER BY month ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)) AS ma_3m,
       COUNT(*) OVER (ORDER BY month ROWS BETWEEN 2 PRECEDING AND CURRENT ROW) AS months_in_window
FROM monthly
ORDER BY month;
```

Cột `months_in_window` cho thấy hai tháng đầu chỉ có 1 và 2 tháng trong khung. Nếu báo cáo yêu cầu đủ 3 tháng mới tính, thêm `CASE WHEN months_in_window = 3 THEN ... END`.

## Cái bẫy khung mặc định

Nếu bạn viết `ORDER BY` trong `OVER` mà **không** ghi khung, khung mặc định là:

```sql
RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
```

Nghe giống lũy kế, nhưng `RANGE` khác `ROWS` ở một điểm: các dòng có **cùng giá trị** `ORDER BY` được coi là cùng một vị trí. Với dữ liệu có giá trị trùng, kết quả "lũy kế" sẽ nhảy cóc:

```sqlrun
SELECT product_id, price,
       SUM(price) OVER (ORDER BY price) AS default_frame,
       SUM(price) OVER (ORDER BY price, product_id ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS rows_frame
FROM products
WHERE price BETWEEN 300000 AND 500000
ORDER BY price, product_id;
```

Các sản phẩm cùng giá (329.000, 349.000, 459.000) có cùng giá trị ở cột `default_frame`: cả nhóm đã được cộng một lúc. Cột `rows_frame` thì cộng từng dòng một, nhờ thêm `product_id` để thứ tự trong nhóm hòa luôn xác định.

Cái bẫy thứ hai: `LAST_VALUE` với khung mặc định chỉ nhìn tới **dòng hiện tại**, nên nó trả về... chính dòng hiện tại. Muốn giá trị cuối thật của cả cửa sổ, phải mở khung tới cuối:

```sqlrun
SELECT customer_id, order_date,
       LAST_VALUE(order_date) OVER (PARTITION BY customer_id ORDER BY order_date) AS wrong_last,
       LAST_VALUE(order_date) OVER (
         PARTITION BY customer_id ORDER BY order_date
         ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING
       ) AS real_last
FROM orders
WHERE customer_id = 2
ORDER BY order_date;
```

```key
Khi dùng `ORDER BY` trong `OVER` với hàm tổng hợp (`SUM`, `AVG`, `COUNT`) hoặc `LAST_VALUE`, **luôn ghi khung rõ ràng** bằng `ROWS BETWEEN ...`. Đừng dựa vào khung mặc định.
```

## Tỷ lệ lũy kế: phân tích Pareto

Kết hợp lũy kế và tổng toàn bộ là ra tỷ lệ lũy kế, nền tảng của phân tích 80/20: *bao nhiêu sản phẩm tạo ra 80% doanh thu?*

```sqlrun
WITH product_revenue AS (
  SELECT oi.product_id,
         SUM(oi.quantity * oi.unit_price * (1 - oi.discount)) AS revenue
  FROM order_items oi
  JOIN orders o ON o.order_id = oi.order_id
  WHERE o.status = 'delivered'
  GROUP BY oi.product_id
)
SELECT product_id,
       ROUND(revenue) AS revenue,
       ROUND(100.0 * SUM(revenue) OVER (ORDER BY revenue DESC, product_id
                                        ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)
             / SUM(revenue) OVER (), 1) AS cumulative_pct
FROM product_revenue
ORDER BY revenue DESC, product_id;
```

Đọc xuống cột `cumulative_pct` tới khi vượt 80 là biết nhóm sản phẩm chủ lực.

## RANGE với khoảng giá trị

`RANGE` còn có một dạng hữu ích (PostgreSQL 11+, SQLite 3.28+): khung theo **khoảng giá trị** thay vì số dòng, ví dụ `RANGE BETWEEN 100000 PRECEDING AND 100000 FOLLOWING` là mọi sản phẩm có giá chênh không quá 100 nghìn. Với ngày giờ, PostgreSQL cho viết `RANGE BETWEEN INTERVAL '6 days' PRECEDING AND CURRENT ROW` để có cửa sổ 7 ngày đúng theo lịch dù có ngày thiếu dữ liệu.

## Kiểm tra nhanh

```quiz
{"q": "Khung nào cho trung bình trượt 7 dòng gần nhất (tính cả dòng hiện tại)?", "options": ["ROWS BETWEEN 7 PRECEDING AND CURRENT ROW", "ROWS BETWEEN 6 PRECEDING AND CURRENT ROW", "ROWS BETWEEN 3 PRECEDING AND 3 FOLLOWING", "RANGE BETWEEN 7 PRECEDING AND CURRENT ROW"], "answer": 1, "explain": "6 dòng trước cộng dòng hiện tại là 7 dòng. 7 PRECEDING sẽ là 8 dòng."}
```

```quiz
{"q": "Vì sao `LAST_VALUE(x) OVER (ORDER BY t)` thường trả về chính giá trị của dòng hiện tại?", "options": ["Vì LAST_VALUE bị lỗi", "Vì khung mặc định chỉ kéo dài tới dòng hiện tại", "Vì thiếu PARTITION BY", "Vì phải dùng LEAD"], "answer": 1, "explain": "Khung mặc định khi có ORDER BY là từ đầu tới dòng hiện tại. Mở khung tới UNBOUNDED FOLLOWING để có giá trị cuối thật."}
```

## Tóm tắt

```key
- Khung `ROWS BETWEEN ... AND ...` quyết định hàm tổng hợp nhìn những dòng nào.
- Lũy kế: `UNBOUNDED PRECEDING AND CURRENT ROW`; trượt: `n PRECEDING AND CURRENT ROW`.
- Khung mặc định là `RANGE`, gộp các dòng có giá trị trùng: luôn ghi khung rõ ràng.
- `LAST_VALUE` cần khung mở tới `UNBOUNDED FOLLOWING`.
```
