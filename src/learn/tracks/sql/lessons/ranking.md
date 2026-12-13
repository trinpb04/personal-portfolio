## Bốn hàm xếp hạng

Các hàm này cần `ORDER BY` trong `OVER` để biết xếp theo tiêu chí nào:

| Hàm | Khi bằng nhau | Ví dụ với điểm 90, 80, 80, 70 |
|---|---|---|
| `ROW_NUMBER()` | vẫn đánh số khác nhau (tùy ý) | 1, 2, 3, 4 |
| `RANK()` | cùng hạng, **bỏ** số kế tiếp | 1, 2, 2, 4 |
| `DENSE_RANK()` | cùng hạng, **không bỏ** số | 1, 2, 2, 3 |
| `NTILE(n)` | chia thành n nhóm đều nhau | với n = 2: 1, 1, 2, 2 |

```sqlrun
SELECT product_name,
       price,
       ROW_NUMBER() OVER (ORDER BY price DESC, product_id) AS row_num,
       RANK() OVER (ORDER BY price DESC) AS rnk,
       DENSE_RANK() OVER (ORDER BY price DESC) AS dense_rnk,
       NTILE(4) OVER (ORDER BY price DESC, product_id) AS quartile
FROM products
ORDER BY price DESC, product_id
LIMIT 14;
```

Tìm những chỗ hai sản phẩm cùng giá trong kết quả (ví dụ 459.000) để thấy ba hàm khác nhau thế nào. `ROW_NUMBER` và `NTILE` có thêm `product_id` để phân xử khi hòa; lý do ở phần sau.

## Top N mỗi nhóm

Đây là bài toán kinh điển nhất của window function: *3 sản phẩm đắt nhất mỗi danh mục*. `LIMIT 3` chỉ cắt trên toàn bảng, còn `ROW_NUMBER` với `PARTITION BY` đánh số lại từ 1 cho **mỗi** danh mục:

```sqlrun
SELECT category_id, product_name, price, rn
FROM (
  SELECT category_id, product_name, price,
         ROW_NUMBER() OVER (PARTITION BY category_id ORDER BY price DESC, product_id) AS rn
  FROM products
  WHERE is_active = 1
) t
WHERE rn <= 3
ORDER BY category_id, rn;
```

Chọn hàm nào tùy cách xử lý hòa:

- `ROW_NUMBER`: đúng 3 dòng mỗi nhóm, hòa thì phân xử bằng cột thêm vào `ORDER BY`.
- `RANK` / `DENSE_RANK`: giữ hết các dòng hòa ở hạng 3, nên có thể nhiều hơn 3 dòng.

```warning
`ROW_NUMBER` không có cột phân xử thì khi hòa, ai được số nhỏ hơn là **ngẫu nhiên** và có thể đổi giữa các lần chạy. Luôn thêm khóa chính vào cuối `ORDER BY` trong `OVER`.
```

## Lấy dòng mới nhất của mỗi nhóm

Cùng kỹ thuật, sắp giảm dần theo thời gian và lấy `rn = 1`: *đơn gần nhất của mỗi khách*.

```sqlrun
SELECT customer_id, order_id, order_date, status
FROM (
  SELECT customer_id, order_id, order_date, status,
         ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date DESC, order_id DESC) AS rn
  FROM orders
) t
WHERE rn = 1
ORDER BY customer_id
LIMIT 10;
```

Đây là mẫu **khử trùng lặp** (deduplication) được dùng hằng ngày trong kỹ thuật dữ liệu: giữ bản ghi mới nhất cho mỗi khóa khi dữ liệu nạp vào bị trùng.

```note
PostgreSQL có cú pháp riêng ngắn gọn cho việc này: `SELECT DISTINCT ON (customer_id) ... ORDER BY customer_id, order_date DESC`. BigQuery và Snowflake có `QUALIFY rn = 1` để lọc window ngay mà không cần subquery. Mẫu `ROW_NUMBER` + subquery thì chạy ở mọi nơi.
```

## Xếp hạng theo giá trị đã tổng hợp

Window chạy sau `GROUP BY`, nên xếp hạng được trên tổng: *hạng chi tiêu của khách*.

```sqlrun
SELECT o.customer_id,
       ROUND(SUM(oi.quantity * oi.unit_price * (1 - oi.discount))) AS spent,
       DENSE_RANK() OVER (ORDER BY SUM(oi.quantity * oi.unit_price * (1 - oi.discount)) DESC) AS spend_rank
FROM orders o
JOIN order_items oi ON oi.order_id = o.order_id
WHERE o.status = 'delivered'
GROUP BY o.customer_id
ORDER BY spend_rank
LIMIT 10;
```

## NTILE: chia nhóm đều

`NTILE(n)` chia các dòng đã sắp xếp thành n nhóm có kích thước chênh nhau tối đa 1. Rất hợp để phân hạng khách theo tứ phân vị, thập phân vị:

```sqlrun
SELECT quartile,
       COUNT(*) AS products,
       MIN(price) AS min_price,
       MAX(price) AS max_price
FROM (
  SELECT price, NTILE(4) OVER (ORDER BY price DESC, product_id) AS quartile
  FROM products
) t
GROUP BY quartile
ORDER BY quartile;
```

## Kiểm tra nhanh

```quiz
{"q": "Điểm 100, 90, 90, 80. `RANK()` theo điểm giảm dần cho sinh viên 80 điểm hạng mấy?", "options": ["3", "4", "2", "5"], "answer": 1, "explain": "Hai người hạng 2, hạng 3 bị bỏ qua, người tiếp theo hạng 4. DENSE_RANK sẽ cho hạng 3."}
```

```quiz
{"q": "Muốn đúng 1 dòng mỗi khách (đơn mới nhất), dùng hàm nào?", "options": ["RANK", "DENSE_RANK", "ROW_NUMBER", "NTILE"], "answer": 2, "explain": "ROW_NUMBER không bao giờ trùng số trong một cửa sổ, nên rn = 1 luôn đúng một dòng. RANK có thể cho hai dòng cùng hạng 1."}
```

## Tóm tắt

```key
- `ROW_NUMBER` đánh số liên tục; `RANK` cho hạng trùng và bỏ số; `DENSE_RANK` không bỏ số.
- Top N mỗi nhóm: `ROW_NUMBER() OVER (PARTITION BY nhóm ORDER BY tiêu_chí)` rồi lọc ở lớp ngoài.
- Lấy dòng mới nhất mỗi khóa: sắp giảm dần theo thời gian, lấy `rn = 1`.
- Luôn thêm cột phân xử để kết quả ổn định; `NTILE(n)` chia nhóm đều.
```
