## Đi theo chuỗi khóa ngoại

Một câu hỏi như *doanh thu theo danh mục* cần đi qua bốn bảng: `orders` (lọc trạng thái) tới `order_items` (thành tiền) tới `products` (biết danh mục) tới `categories` (tên danh mục). Mỗi `JOIN` là một bước trên chuỗi khóa ngoại:

```sqlrun
SELECT cat.category_name,
       ROUND(SUM(oi.quantity * oi.unit_price * (1 - oi.discount))) AS revenue
FROM orders o
JOIN order_items oi ON oi.order_id = o.order_id
JOIN products p ON p.product_id = oi.product_id
JOIN categories cat ON cat.category_id = p.category_id
WHERE o.status = 'delivered'
GROUP BY cat.category_id, cat.category_name
ORDER BY revenue DESC;
```

```tip
Trước khi viết một truy vấn nhiều bảng, vẽ nhanh đường đi trên giấy: `orders → order_items → products → categories`. Mỗi mũi tên là một `JOIN ... ON` với cặp khóa tương ứng. Trang **Sân chơi** có danh sách đủ các cặp khóa của bộ dữ liệu.
```

## Chọn đúng "hạt" của kết quả

**Hạt** (grain) là câu trả lời cho "một dòng của kết quả là gì?". Sau chuỗi JOIN ở trên, mỗi dòng trước khi gom là **một dòng hàng**. Mọi phép tổng hợp phải phù hợp với hạt đó: cộng thành tiền dòng hàng thì đúng, cộng `shipping_fee` của đơn thì sai (bị nhân lên như bài trước).

Một mẹo kiểm tra: chạy chuỗi JOIN với `COUNT(*)` trước khi tổng hợp và so với số dòng bạn kỳ vọng.

```sqlrun
SELECT COUNT(*) AS joined_rows,
       COUNT(DISTINCT o.order_id) AS orders
FROM orders o
JOIN order_items oi ON oi.order_id = o.order_id
JOIN products p ON p.product_id = oi.product_id;
```

## Trộn INNER và LEFT JOIN

Thứ tự JOIN quan trọng khi trộn hai loại. Ví dụ: liệt kê đơn kèm tên nhân viên bán (chỉ đơn tại cửa hàng mới có nhân viên). Phải dùng `LEFT JOIN` cho `employees`, nếu không các đơn online biến mất:

```sqlrun
SELECT o.order_id, o.channel, e.full_name AS seller
FROM orders o
LEFT JOIN employees e ON e.employee_id = o.employee_id
ORDER BY o.order_id
LIMIT 8;
```

```warning
Một khi đã `LEFT JOIN` sang bảng B, mọi `INNER JOIN` tiếp theo nối từ B (ví dụ `JOIN C ON C.id = B.c_id`) sẽ loại lại những dòng mà B là NULL. Nếu muốn giữ, các bước sau cũng phải là `LEFT JOIN`.
```

## Self join: ghép một bảng với chính nó

Bảng `employees` có cột `manager_id` trỏ về `employee_id` **trong cùng bảng**. Muốn hiện tên quản lý bên cạnh tên nhân viên, ta JOIN bảng với chính nó, dùng hai bí danh khác nhau như thể đó là hai bảng:

```sqlrun
SELECT e.full_name AS employee,
       e.title,
       m.full_name AS manager
FROM employees e
LEFT JOIN employees m ON m.employee_id = e.manager_id
ORDER BY e.employee_id;
```

`e` là "bản sao" đóng vai nhân viên, `m` là "bản sao" đóng vai quản lý. `LEFT JOIN` để giữ cả giám đốc (không có quản lý).

Cùng ý tưởng với `customers.referred_by`: ai giới thiệu ai.

```sqlrun
SELECT ref.full_name AS referrer,
       COUNT(*) AS referred_customers
FROM customers c
JOIN customers ref ON ref.customer_id = c.referred_by
GROUP BY ref.customer_id, ref.full_name
ORDER BY referred_customers DESC, ref.customer_id;
```

## Self join để so sánh các dòng

Self join còn dùng để ghép các dòng có liên quan trong cùng bảng, ví dụ hai sản phẩm cùng nằm trong một đơn:

```sqlrun
SELECT a.order_id, a.product_id AS product_a, b.product_id AS product_b
FROM order_items a
JOIN order_items b
  ON b.order_id = a.order_id
 AND a.product_id < b.product_id
WHERE a.order_id = 1003;
```

Điều kiện `a.product_id < b.product_id` để mỗi cặp chỉ xuất hiện một lần và không ghép sản phẩm với chính nó. Đây là nền móng của phân tích "hay được mua cùng nhau".

## Kiểm tra nhanh

```quiz
{"q": "Trong self join `employees e JOIN employees m ON m.employee_id = e.manager_id`, `m` đại diện cho ai?", "options": ["Nhân viên", "Quản lý của nhân viên e", "Cấp dưới của e", "Một bảng khác tên m"], "answer": 1, "explain": "Điều kiện nói: m là người có employee_id bằng manager_id của e, tức là quản lý của e."}
```

```quiz
{"q": "Vì sao dùng `a.product_id < b.product_id` thay vì `<>` khi tìm cặp sản phẩm?", "options": ["Để chạy nhanh hơn", "Để mỗi cặp chỉ xuất hiện một lần", "Vì <> không dùng được trong ON", "Để loại sản phẩm hết hàng"], "answer": 1, "explain": "Với <>, cặp (A, B) và (B, A) đều xuất hiện. Với <, chỉ còn (A, B) khi A < B."}
```

## Tóm tắt

```key
- Truy vấn nhiều bảng là đi theo chuỗi khóa ngoại, mỗi bước một JOIN.
- Xác định hạt (một dòng là gì) trước khi tổng hợp.
- Sau một LEFT JOIN, các JOIN nối tiếp từ bảng đó thường cũng phải là LEFT JOIN.
- Self join dùng hai bí danh cho cùng một bảng: quan hệ cha con, giới thiệu, ghép cặp.
```
