## LEFT JOIN giữ mọi dòng của bảng bên trái

`INNER JOIN` bỏ những dòng không có cặp. Nhưng nhiều câu hỏi lại xoay quanh chính những dòng đó: khách nào **chưa** mua, sản phẩm nào **chưa** bán được, danh mục nào **trống**. `LEFT JOIN` giữ **mọi** dòng của bảng bên trái; dòng nào không tìm được cặp thì các cột của bảng bên phải là **NULL**.

```sqlrun
SELECT c.customer_id, c.full_name, o.order_id
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id
ORDER BY o.order_id IS NOT NULL, c.customer_id
LIMIT 10;
```

Các dòng đầu có `order_id` NULL: đó là khách chưa từng đặt đơn nào. (`ORDER BY o.order_id IS NOT NULL` đưa họ lên đầu: biểu thức này là 0 cho dòng NULL và 1 cho dòng có đơn.)

"Trái" và "phải" chỉ là vị trí trong câu lệnh: bảng viết trước `LEFT JOIN` là bảng trái. `RIGHT JOIN` làm điều ngược lại, nhưng ít ai dùng vì luôn viết lại được bằng `LEFT JOIN` đổi thứ tự bảng.

## Anti join: tìm thứ còn thiếu

Giữ lại đúng những dòng **không có cặp** bằng cách lọc NULL ở một cột luôn có giá trị của bảng phải (thường là khóa):

```sqlrun
SELECT c.customer_id, c.full_name, c.signup_date
FROM customers c
LEFT JOIN orders o ON o.customer_id = c.customer_id
WHERE o.order_id IS NULL
ORDER BY c.customer_id;
```

Mẫu `LEFT JOIN ... WHERE phải.khóa IS NULL` gọi là **anti join**. Nó trả lời mọi câu hỏi dạng "A nào không có B".

## Cái bẫy lớn nhất: điều kiện đặt sai chỗ

Câu hỏi: *đếm số sản phẩm đang bán của mỗi danh mục, kể cả danh mục không có sản phẩm nào*. Thử đặt điều kiện `is_active` vào `WHERE`:

```sqlrun
SELECT c.category_name, COUNT(p.product_id) AS active_products
FROM categories c
LEFT JOIN products p ON p.category_id = c.category_id
WHERE p.is_active = 1
GROUP BY c.category_id, c.category_name
ORDER BY c.category_id;
```

Chỉ còn 7 danh mục. Ba danh mục cha ("Thời trang", "Điện tử", "Nhà cửa") không có sản phẩm trực tiếp, nên sau `LEFT JOIN` cột `p.is_active` của chúng là NULL, và `WHERE p.is_active = 1` loại luôn. LEFT JOIN đã vô tình biến thành INNER JOIN.

Đặt điều kiện vào `ON`: điều kiện đó chỉ quyết định **dòng nào của bảng phải được ghép**, còn dòng của bảng trái vẫn được giữ:

```sqlrun
SELECT c.category_name, COUNT(p.product_id) AS active_products
FROM categories c
LEFT JOIN products p
  ON p.category_id = c.category_id
 AND p.is_active = 1
GROUP BY c.category_id, c.category_name
ORDER BY c.category_id;
```

```key
Với `LEFT JOIN`: điều kiện lọc **bảng phải** đặt trong `ON`; điều kiện lọc **bảng trái** đặt trong `WHERE`. Đặt điều kiện bảng phải vào `WHERE` (trừ `IS NULL` của anti join) sẽ biến LEFT JOIN thành INNER JOIN.
```

## COUNT(*) hay COUNT(cột) sau LEFT JOIN

Trong ví dụ trên, đổi `COUNT(p.product_id)` thành `COUNT(*)` thì danh mục trống được đếm là **1** chứ không phải 0, vì dòng của nó vẫn tồn tại (chỉ có cột bên phải là NULL). Sau `LEFT JOIN`, luôn đếm một cột của bảng phải.

```sqlrun
SELECT c.category_name,
       COUNT(*) AS count_star,
       COUNT(p.product_id) AS count_column
FROM categories c
LEFT JOIN products p ON p.category_id = c.category_id
GROUP BY c.category_id, c.category_name
ORDER BY c.category_id;
```

## Dùng COALESCE cho tổng bằng 0

`SUM` trên toàn NULL cho ra NULL, không phải 0. Khi báo cáo cần số 0:

```sqlrun
SELECT p.product_name,
       COALESCE(SUM(oi.quantity), 0) AS units_sold
FROM products p
LEFT JOIN order_items oi ON oi.product_id = p.product_id
GROUP BY p.product_id, p.product_name
ORDER BY units_sold, p.product_id
LIMIT 5;
```

## FULL OUTER JOIN

`FULL OUTER JOIN` giữ mọi dòng của **cả hai** bảng, bên nào thiếu cặp thì NULL. Hữu ích khi đối soát hai nguồn dữ liệu (ví dụ đơn hàng và thanh toán). PostgreSQL hỗ trợ từ lâu, SQLite hỗ trợ từ bản 3.39.

## Kiểm tra nhanh

```quiz
{"q": "Muốn tìm sản phẩm chưa từng được bán, mẫu nào đúng?", "options": ["products JOIN order_items ... WHERE oi.product_id IS NULL", "products LEFT JOIN order_items ON ... WHERE oi.product_id IS NULL", "products LEFT JOIN order_items ON ... WHERE oi.product_id IS NOT NULL", "order_items LEFT JOIN products ON ... WHERE p.product_id IS NULL"], "answer": 1, "explain": "Bảng cần giữ (products) ở bên trái, rồi giữ dòng không có cặp bằng IS NULL trên khóa của bảng phải."}
```

```quiz
{"q": "`customers c LEFT JOIN orders o ON ... WHERE o.status = 'delivered'` tương đương với gì?", "options": ["Vẫn giữ mọi khách", "INNER JOIN với điều kiện status", "Chỉ giữ khách chưa có đơn", "Lỗi cú pháp"], "answer": 1, "explain": "Khách không có đơn có o.status NULL và bị WHERE loại. Muốn giữ họ, đưa điều kiện status vào ON."}
```

## Tóm tắt

```key
- `LEFT JOIN` giữ mọi dòng bảng trái; thiếu cặp thì cột bảng phải là NULL.
- Anti join: `LEFT JOIN ... WHERE phải.khóa IS NULL` tìm thứ còn thiếu.
- Điều kiện lọc bảng phải đặt trong `ON`, không đặt trong `WHERE`.
- Sau LEFT JOIN đếm bằng `COUNT(phải.cột)`, và dùng `COALESCE(SUM(...), 0)` khi cần số 0.
```
