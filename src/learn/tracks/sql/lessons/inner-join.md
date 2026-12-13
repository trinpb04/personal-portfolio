## Vì sao cần JOIN

Ở cấp Cơ bản, mọi truy vấn chỉ đọc một bảng. Nhưng câu hỏi "khách ở Hà Nội đã đặt bao nhiêu đơn?" cần cả `customers` (biết thành phố) lẫn `orders` (biết đơn). Dữ liệu được chia nhỏ để không lặp lại (chuẩn hóa), nên khi hỏi, ta phải **ghép** chúng lại. Đó là việc của `JOIN`.

## Ba kiểu quan hệ giữa hai bảng

| Quan hệ | Ví dụ trong bộ dữ liệu | Cách lưu |
|---|---|---|
| Một một | (ít gặp) một đơn có một hóa đơn | khóa ngoại duy nhất |
| Một nhiều | một khách có nhiều đơn | `orders.customer_id` trỏ về `customers` |
| Nhiều nhiều | một đơn có nhiều sản phẩm, một sản phẩm nằm trong nhiều đơn | bảng trung gian `order_items` giữ cả `order_id` lẫn `product_id` |

```key
Khóa ngoại luôn nằm ở phía **nhiều**. Quan hệ nhiều nhiều luôn cần một bảng trung gian.
```

## INNER JOIN ghép các cặp dòng khớp điều kiện

```sqlrun
SELECT o.order_id, o.order_date, c.full_name, c.city
FROM orders o
JOIN customers c ON c.customer_id = o.customer_id
ORDER BY o.order_id
LIMIT 8;
```

Cách đọc:

- `FROM orders o`: bảng `orders`, đặt tên tắt (bí danh bảng) là `o`.
- `JOIN customers c ON ...`: với mỗi dòng của `orders`, tìm các dòng của `customers` thỏa điều kiện trong `ON`, rồi ghép thành một dòng rộng hơn.
- `o.order_id`, `c.city`: ghi rõ cột thuộc bảng nào. Bắt buộc khi hai bảng có cột trùng tên (`customer_id` có ở cả hai).

`JOIN` không ghi gì thêm nghĩa là `INNER JOIN`: **chỉ giữ những cặp khớp nhau**. Đơn nào trỏ tới khách không tồn tại, hay khách nào chưa có đơn, đều không xuất hiện.

## JOIN rồi tổng hợp

Ghép xong, bạn dùng mọi thứ đã học: `WHERE`, `GROUP BY`, `HAVING`, `ORDER BY`.

```sqlrun
SELECT c.city,
       COUNT(*) AS orders
FROM orders o
JOIN customers c ON c.customer_id = o.customer_id
WHERE o.status = 'delivered'
GROUP BY c.city
ORDER BY orders DESC;
```

## Hiện tượng nhân dòng (fan-out)

Khi JOIN theo quan hệ một nhiều, mỗi dòng phía "một" bị **lặp lại** theo số dòng phía "nhiều". Một đơn có 3 dòng hàng thì sau khi JOIN với `order_items` sẽ thành 3 dòng:

```sqlrun
SELECT o.order_id, o.shipping_fee, oi.product_id, oi.quantity
FROM orders o
JOIN order_items oi ON oi.order_id = o.order_id
WHERE o.order_id IN (1002, 1003)
ORDER BY o.order_id, oi.product_id;
```

Điều này hoàn toàn đúng, nhưng sẽ làm sai số liệu nếu bạn không để ý. Thử tính tổng phí ship:

```sqlrun
SELECT
  (SELECT SUM(shipping_fee) FROM orders) AS correct_shipping,
  (SELECT SUM(o.shipping_fee)
   FROM orders o
   JOIN order_items oi ON oi.order_id = o.order_id) AS inflated_shipping;
```

Con số thứ hai lớn hơn hẳn, vì phí ship của mỗi đơn bị cộng lặp lại theo số dòng hàng.

```mistake
Sau khi JOIN sang bảng "nhiều", đừng `SUM` hay `COUNT(*)` các cột thuộc bảng "một". Đếm đơn thì dùng `COUNT(DISTINCT o.order_id)`; cộng cột của đơn thì tổng hợp **trước** khi JOIN (bài **Subquery** và **CTE** sẽ chỉ cách).
```

## JOIN qua bảng trung gian

Muốn biết tên sản phẩm trong từng đơn, đi qua `order_items`:

```sqlrun
SELECT o.order_id, p.product_name, oi.quantity, oi.unit_price
FROM orders o
JOIN order_items oi ON oi.order_id = o.order_id
JOIN products p ON p.product_id = oi.product_id
WHERE o.order_id = 1002
ORDER BY p.product_name;
```

Mỗi `JOIN` thêm một bảng vào chuỗi. Bài **JOIN nhiều bảng** sẽ đi xa hơn.

## Viết JOIN cho dễ đọc

- Luôn dùng bí danh bảng ngắn và ghi rõ `bảng.cột`.
- Viết điều kiện nối trong `ON`, điều kiện lọc trong `WHERE`.
- Tránh kiểu cũ `FROM a, b WHERE a.id = b.id`: quên điều kiện là thành **tích Đề các** (mọi dòng ghép với mọi dòng), 430 đơn nhân 64 khách ra 27.520 dòng rác.

## Kiểm tra nhanh

```quiz
{"q": "Quan hệ giữa `orders` và `products` là gì?", "options": ["Một một", "Một nhiều: một đơn có một sản phẩm", "Nhiều nhiều, qua bảng order_items", "Không có quan hệ"], "answer": 2, "explain": "Một đơn có nhiều sản phẩm, một sản phẩm nằm trong nhiều đơn. Bảng order_items nối hai phía."}
```

```quiz
{"q": "JOIN `orders` với `order_items` rồi `COUNT(*)` thì đếm được gì?", "options": ["Số đơn", "Số dòng hàng", "Số sản phẩm khác nhau", "Số khách"], "answer": 1, "explain": "Sau JOIN, mỗi dòng là một dòng hàng. Muốn đếm đơn: COUNT(DISTINCT o.order_id)."}
```

```quiz
{"q": "INNER JOIN `customers` với `orders` sẽ bỏ qua ai?", "options": ["Khách không có email", "Khách chưa từng đặt đơn", "Khách VIP", "Không bỏ ai"], "answer": 1, "explain": "INNER JOIN chỉ giữ cặp khớp nhau. Khách không có đơn nào không có cặp. Muốn giữ họ, dùng LEFT JOIN (bài sau)."}
```

## Tóm tắt

```key
- `JOIN ... ON` ghép các cặp dòng khớp điều kiện; `INNER JOIN` bỏ dòng không có cặp.
- Khóa ngoại nằm ở phía nhiều; quan hệ nhiều nhiều đi qua bảng trung gian.
- JOIN sang phía nhiều làm nhân dòng phía một: cẩn thận với `SUM` và `COUNT(*)`.
- Luôn dùng bí danh bảng và ghi rõ `bảng.cột`.
```
