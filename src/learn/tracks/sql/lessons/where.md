## WHERE giữ lại những dòng thỏa điều kiện

`SELECT` chọn **cột**, còn `WHERE` chọn **dòng**. Hệ quản trị đi qua từng dòng của bảng, kiểm tra điều kiện, và chỉ giữ dòng nào cho kết quả đúng (TRUE).

```sqlrun
SELECT customer_id, full_name, city
FROM customers
WHERE city = 'Đà Nẵng';
```

Chuỗi ký tự đặt trong **dấu nháy đơn** `'...'`. Dấu nháy kép `"..."` dành cho tên cột hoặc tên bảng, đừng nhầm hai loại.

## Các phép so sánh

| Phép | Ý nghĩa | Ví dụ |
|---|---|---|
| `=` | bằng | `status = 'delivered'` |
| `<>` hoặc `!=` | khác | `status <> 'cancelled'` |
| `>`, `>=` | lớn hơn, lớn hơn hoặc bằng | `price >= 500000` |
| `<`, `<=` | nhỏ hơn, nhỏ hơn hoặc bằng | `stock < 20` |

```sqlrun
SELECT product_name, price, stock
FROM products
WHERE stock < 20
ORDER BY stock;
```

```warning
So sánh chuỗi phân biệt hoa thường và dấu: `'hà nội'`, `'Ha Noi'` và `'Hà Nội'` là ba giá trị khác nhau. Khi dữ liệu nhập tay không đồng nhất, chuẩn hóa trước bằng `LOWER(city) = 'hà nội'`.
```

## Kết hợp điều kiện: AND, OR, NOT

- `A AND B`: cả hai đều đúng.
- `A OR B`: ít nhất một cái đúng.
- `NOT A`: đảo ngược.

```sqlrun
SELECT order_id, channel, status, shipping_fee
FROM orders
WHERE channel = 'app'
  AND status = 'delivered'
  AND shipping_fee = 0
ORDER BY order_id;
```

## Thứ tự ưu tiên: AND chạy trước OR

Đây là nguồn lỗi kinh điển. Giả sử bạn muốn *đơn bị hủy hoặc hoàn trả, nhưng chỉ ở kênh web*. Viết thế này là **sai**:

```sqlrun
SELECT channel, status, COUNT(*) AS orders
FROM orders
WHERE status = 'cancelled' OR status = 'returned' AND channel = 'web'
GROUP BY channel, status
ORDER BY channel, status;
```

Kết quả có cả đơn bị hủy ở kênh `app` và `store`. Vì `AND` được tính trước, câu trên thực chất là `status = 'cancelled' OR (status = 'returned' AND channel = 'web')`. Thêm ngoặc để nói đúng ý:

```sqlrun
SELECT channel, status, COUNT(*) AS orders
FROM orders
WHERE (status = 'cancelled' OR status = 'returned') AND channel = 'web'
GROUP BY channel, status
ORDER BY channel, status;
```

```key
Hễ trộn `AND` với `OR` trong cùng một `WHERE`, luôn đặt ngoặc. Chi phí là hai ký tự, lợi ích là không ai (kể cả bạn của ba tháng sau) phải đoán ý.
```

(Đừng lo về `GROUP BY` và `COUNT` ở trên, chúng chỉ giúp kết quả gọn để so sánh. Bạn sẽ học chúng trong hai bài tới.)

## Lọc theo ngày tháng

Ngày viết theo định dạng ISO `'YYYY-MM-DD'` so sánh được như chữ, vì thứ tự chữ trùng với thứ tự thời gian. Cách lọc một khoảng thời gian an toàn nhất là **khoảng nửa mở**: lớn hơn hoặc bằng ngày đầu, **nhỏ hơn** ngày đầu của kỳ sau.

```sqlrun
SELECT order_id, order_date, status
FROM orders
WHERE order_date >= '2025-03-01'
  AND order_date < '2025-04-01'
ORDER BY order_date
LIMIT 10;
```

```mistake
Viết `order_date <= '2025-03-31'` sẽ **bỏ sót** mọi đơn trong ngày 31/3 sau 0 giờ, vì `'2025-03-31 14:20:00'` lớn hơn `'2025-03-31'`. Khoảng nửa mở `< '2025-04-01'` không bao giờ mắc lỗi này, dù cột là ngày hay ngày giờ.
```

## Lọc theo biểu thức

Vế trái của điều kiện có thể là biểu thức, không nhất thiết là cột trơn:

```sqlrun
SELECT product_name, price, cost
FROM products
WHERE price - cost > 500000
ORDER BY price - cost DESC;
```

```note
Bạn không dùng được bí danh của `SELECT` trong `WHERE` (ví dụ `WHERE margin > 500000` sẽ lỗi trong PostgreSQL), vì `WHERE` được thực hiện **trước** `SELECT`. Bài **GROUP BY và HAVING** sẽ trình bày đầy đủ thứ tự thực thi.
```

## Kiểm tra nhanh

```quiz
{"q": "`WHERE a = 1 OR b = 2 AND c = 3` được hiểu là gì?", "options": ["(a = 1 OR b = 2) AND c = 3", "a = 1 OR (b = 2 AND c = 3)", "Lỗi cú pháp vì thiếu ngoặc", "Tùy hệ quản trị, không xác định"], "answer": 1, "explain": "AND có độ ưu tiên cao hơn OR ở mọi hệ SQL phổ biến, giống phép nhân trước phép cộng."}
```

```quiz
{"q": "Cách nào lấy đúng mọi đơn trong tháng 2/2025 khi `order_date` có cả giờ?", "options": ["order_date BETWEEN '2025-02-01' AND '2025-02-28'", "order_date >= '2025-02-01' AND order_date < '2025-03-01'", "order_date = '2025-02'", "order_date LIKE '2025-02'"], "answer": 1, "explain": "BETWEEN tới '2025-02-28' bỏ sót các đơn trong ngày 28 sau 0 giờ. Khoảng nửa mở bao trọn tháng."}
```

## Tóm tắt

```key
- `WHERE` lọc dòng trước khi chọn cột; chuỗi đặt trong nháy đơn.
- `AND` chạy trước `OR`: trộn hai cái thì luôn đặt ngoặc.
- Lọc thời gian bằng khoảng nửa mở `>= đầu kỳ AND < đầu kỳ sau`.
- Không dùng bí danh của `SELECT` trong `WHERE`.
```
