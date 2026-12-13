## Lỗi đáng sợ nhất là lỗi không báo lỗi

Truy vấn sai cú pháp thì hệ quản trị báo ngay. Truy vấn **sai logic** thì chạy êm, ra một con số trông hợp lý, và đi thẳng vào báo cáo của sếp. Phần đầu bài này gom các bẫy làm sai số liệu một cách im lặng; phần sau nói về tốc độ.

## Bảy bẫy im lặng

| # | Bẫy | Triệu chứng | Cách tránh |
|---|---|---|---|
| 1 | JOIN nhân dòng | tổng lớn bất thường | tổng hợp về đúng hạt trước khi JOIN |
| 2 | `NOT IN` với NULL | kết quả rỗng | dùng `NOT EXISTS` |
| 3 | Lọc bảng phải trong `WHERE` sau `LEFT JOIN` | mất dòng không khớp | đưa điều kiện vào `ON` |
| 4 | Chia số nguyên | tỷ lệ ra 0 | `100.0 *` hoặc ép kiểu |
| 5 | So sánh với NULL bằng `=` / `<>` | thiếu dòng | `IS NULL`, `COALESCE` |
| 6 | Khoảng thời gian `<= ngày cuối` | thiếu dữ liệu ngày cuối | khoảng nửa mở `< ngày đầu kỳ sau` |
| 7 | Thứ tự không có phân xử | `LIMIT`, `ROW_NUMBER` cho kết quả đổi qua lại | thêm khóa vào `ORDER BY` |

Bẫy số 1 là phổ biến nhất. Xem lại nó một lần nữa với một ví dụ "trông rất hợp lý": doanh thu và tổng tiền đã thanh toán theo kênh.

```sqlrun
SELECT o.channel,
       ROUND(SUM(oi.quantity * oi.unit_price * (1 - oi.discount))) AS goods_revenue,
       SUM(p.amount) AS paid_wrong
FROM orders o
JOIN order_items oi ON oi.order_id = o.order_id
JOIN payments p ON p.order_id = o.order_id
WHERE o.status = 'delivered'
GROUP BY o.channel
ORDER BY o.channel;
```

`paid_wrong` lớn hơn doanh thu hàng hóa nhiều lần. Mỗi khoản thanh toán bị nhân với số dòng hàng của đơn. Sửa bằng cách tổng hợp mỗi phía về hạt đơn hàng trước:

```sqlrun
WITH goods AS (
  SELECT order_id, SUM(quantity * unit_price * (1 - discount)) AS goods
  FROM order_items
  GROUP BY order_id
),
paid AS (
  SELECT order_id, SUM(amount) AS paid
  FROM payments
  GROUP BY order_id
)
SELECT o.channel,
       ROUND(SUM(g.goods)) AS goods_revenue,
       SUM(p.paid) AS paid
FROM orders o
JOIN goods g ON g.order_id = o.order_id
JOIN paid p ON p.order_id = o.order_id
WHERE o.status = 'delivered'
GROUP BY o.channel
ORDER BY o.channel;
```

Giờ hai cột chỉ chênh nhau một chút: phần chênh là phí ship cộng với vài đơn thanh toán lệch tiền (bài **CTE** có truy vấn tìm ra chúng). Đó là những con số có nghĩa.

```key
Mỗi khi JOIN hai bảng "nhiều" (order_items và payments) vào cùng một bảng "một" (orders), kết quả là tích của chúng. Đây gần như luôn là lỗi.
```

## Kiểm tra trước khi tin

Thói quen của người viết SQL cẩn thận:

- **Đếm trước và sau JOIN.** `COUNT(*)` và `COUNT(DISTINCT khóa)` phải khớp với hạt bạn nghĩ.
- **Kiểm tra khóa có thật sự duy nhất.** Bảng "danh mục" mà có hai dòng cùng `category_id` thì mọi JOIN vào nó đều nhân đôi.

```sqlrun
SELECT order_id, COUNT(*) AS payments
FROM payments
GROUP BY order_id
HAVING COUNT(*) > 1
ORDER BY payments DESC, order_id
LIMIT 5;
```

Câu trên có kết quả: một số đơn có **hai** lần thanh toán (khách trả hai lần, hoặc trả thiếu rồi bù). Vậy `payments` không phải một dòng mỗi đơn, và ngay cả JOIN trực tiếp `orders` với `payments` (không qua `order_items`) cũng đã nhân dòng các đơn đó. Đây là lý do ví dụ đúng ở trên tổng hợp `payments` theo đơn trước khi JOIN.

## Index: vì sao truy vấn chạy nhanh hay chậm

Không có gì hỗ trợ, tìm `WHERE customer_id = 7` trong bảng 10 triệu đơn nghĩa là **đọc cả 10 triệu dòng** (full table scan). **Index** giống mục lục cuối sách: một cấu trúc sắp xếp sẵn (thường là B-tree) cho phép nhảy thẳng tới các dòng cần tìm.

Index giúp khi:

- Lọc bằng `=`, `IN`, khoảng (`>`, `<`, `BETWEEN`) trên cột được index.
- JOIN trên cột được index (khóa ngoại nên có index).
- `ORDER BY ... LIMIT` theo cột được index.

Index **không** giúp (hệ phải quét toàn bộ) khi:

- Bọc cột trong hàm: `WHERE strftime('%Y', order_date) = '2025'` không dùng được index trên `order_date`. Viết lại thành khoảng: `WHERE order_date >= '2025-01-01' AND order_date < '2026-01-01'`.
- `LIKE '%abc'` (ký tự đại diện ở đầu).
- Điều kiện chọn gần hết bảng: đọc thẳng còn nhanh hơn tra mục lục.

Index có giá: chiếm dung lượng và làm chậm `INSERT`/`UPDATE`. Kho dữ liệu cột (BigQuery, Snowflake) thậm chí không dùng index theo kiểu này mà dựa vào **phân vùng** (partition) và **cụm** (cluster): ở đó, lọc theo cột phân vùng và chỉ chọn cột cần thiết là hai cách tiết kiệm lớn nhất.

## Đọc kế hoạch thực thi với EXPLAIN

`EXPLAIN` cho biết hệ quản trị **định** chạy truy vấn thế nào, không chạy thật. Thử trên PostgreSQL:

```sqlrun
-- engines-differ: mỗi hệ in kế hoạch theo kiểu riêng
EXPLAIN
SELECT c.city, COUNT(*)
FROM orders o
JOIN customers c ON c.customer_id = o.customer_id
WHERE o.status = 'delivered'
GROUP BY c.city;
```

Những từ khóa cần nhận ra trong kế hoạch của PostgreSQL:

| Thấy | Nghĩa |
|---|---|
| `Seq Scan` | quét toàn bảng (với bảng nhỏ như ở đây là bình thường) |
| `Index Scan`, `Index Only Scan` | dùng index |
| `Hash Join`, `Merge Join`, `Nested Loop` | ba cách thực hiện JOIN |
| `rows=` | số dòng hệ **ước lượng** ở bước đó |

SQLite có `EXPLAIN QUERY PLAN` cho bản tóm tắt dễ đọc hơn (`SCAN` là quét toàn bảng, `SEARCH ... USING INDEX` là dùng index). `EXPLAIN ANALYZE` của PostgreSQL chạy thật và in thời gian thực tế từng bước: công cụ chính khi tối ưu truy vấn chậm.

## Viết cho nhanh ngay từ đầu

- Chỉ `SELECT` cột cần dùng, đặc biệt trên kho dữ liệu tính tiền theo dữ liệu đọc.
- Lọc sớm: điều kiện trên từng dòng đặt ở `WHERE`, không đợi tới `HAVING`.
- Tổng hợp trước khi JOIN với bảng lớn.
- Giữ cột trơn trong điều kiện lọc (không bọc hàm) để dùng được index và partition.
- `UNION ALL` thay `UNION` khi không cần loại trùng.
- `EXISTS` thay `COUNT(*) > 0` khi chỉ cần biết có hay không.

## Kiểm tra nhanh

```quiz
{"q": "Điều kiện nào dùng được index trên cột `order_date`?", "options": ["WHERE strftime('%m', order_date) = '03'", "WHERE order_date >= '2025-03-01' AND order_date < '2025-04-01'", "WHERE CAST(order_date AS TEXT) LIKE '%-03-%'", "WHERE date(order_date) = '2025-03-14'"], "answer": 1, "explain": "Chỉ điều kiện khoảng trên cột trơn mới tra được index. Bọc cột trong hàm buộc hệ tính hàm cho mọi dòng."}
```

```quiz
{"q": "JOIN orders với order_items (trung bình 2 dòng mỗi đơn) và payments (1 dòng mỗi đơn) rồi SUM(amount). Kết quả sai thế nào?", "options": ["Đúng, không sai", "Gần gấp đôi tổng thật", "Bằng 0", "Thiếu một nửa"], "answer": 1, "explain": "Mỗi khoản thanh toán bị lặp theo số dòng hàng của đơn, trung bình 2 lần."}
```

```quiz
{"q": "`Seq Scan` trên một bảng 30 dòng trong EXPLAIN có đáng lo không?", "options": ["Có, luôn phải thêm index", "Không, với bảng nhỏ quét toàn bộ là cách nhanh nhất", "Có, nghĩa là truy vấn bị lỗi", "Không, vì Seq Scan nghĩa là đã dùng index"], "answer": 1, "explain": "Hệ quản trị tự chọn quét toàn bảng khi bảng nhỏ hoặc điều kiện chọn gần hết bảng. Chỉ đáng lo khi bảng lớn và điều kiện chọn ít dòng."}
```

## Tóm tắt

```key
- Bảy bẫy im lặng: nhân dòng, NOT IN với NULL, lọc sai chỗ sau LEFT JOIN, chia nguyên, so sánh NULL, biên thời gian, thiếu phân xử.
- Hai bảng "nhiều" JOIN vào cùng một bảng "một" gần như luôn là lỗi: tổng hợp trước.
- Index giúp lọc, JOIN, sắp xếp trên cột trơn; bọc cột trong hàm làm mất index.
- `EXPLAIN` (và `EXPLAIN ANALYZE`) cho biết truy vấn được thực hiện ra sao.
```
