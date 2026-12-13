## Từ nhiều dòng thành một con số

Các bài trước trả về từng dòng. Nhưng câu hỏi kinh doanh thường là *bao nhiêu*: bao nhiêu đơn, tổng doanh thu, giá trung bình. **Hàm tổng hợp** (aggregate function) gộp nhiều dòng thành một giá trị:

| Hàm | Trả về |
|---|---|
| `COUNT(*)` | số dòng |
| `COUNT(cột)` | số dòng mà cột **không NULL** |
| `COUNT(DISTINCT cột)` | số giá trị khác nhau (bỏ NULL) |
| `SUM(cột)` | tổng |
| `AVG(cột)` | trung bình |
| `MIN(cột)`, `MAX(cột)` | nhỏ nhất, lớn nhất |

```sqlrun
SELECT COUNT(*) AS orders,
       MIN(order_date) AS first_order,
       MAX(order_date) AS last_order
FROM orders;
```

Không có `GROUP BY`, hàm tổng hợp gộp **toàn bộ** các dòng (sau `WHERE`) thành **đúng một dòng**.

## WHERE chạy trước, rồi mới tổng hợp

```sqlrun
SELECT COUNT(*) AS delivered_orders,
       SUM(shipping_fee) AS shipping_collected
FROM orders
WHERE status = 'delivered';
```

Hệ quản trị lọc dòng bằng `WHERE` trước, rồi mới đếm và cộng trên những dòng còn lại.

## COUNT(*) và COUNT(cột) khác nhau

Đây là chỗ NULL quay lại:

```sqlrun
SELECT COUNT(*) AS customers,
       COUNT(email) AS with_email,
       COUNT(city) AS with_city,
       COUNT(DISTINCT city) AS cities
FROM customers;
```

- `COUNT(*)` đếm mọi dòng.
- `COUNT(email)` bỏ qua dòng có email NULL.
- `COUNT(DISTINCT city)` đếm số thành phố khác nhau, không tính NULL.

```key
Mọi hàm tổng hợp (trừ `COUNT(*)`) đều **bỏ qua NULL**. Đó thường là điều bạn muốn, nhưng hãy biết nó đang xảy ra.
```

## AVG và cái bẫy của NULL

Vì `AVG` bỏ qua NULL, trung bình được tính trên số dòng **có giá trị**, không phải tổng số dòng. Ví dụ với một bảng nhỏ ba dòng tự tạo ngay trong truy vấn:

```sqlrun
SELECT AVG(x) AS avg_ignoring_null,
       SUM(x) * 1.0 / COUNT(*) AS avg_counting_null_as_zero
FROM (
  SELECT 10 AS x
  UNION ALL SELECT 20
  UNION ALL SELECT NULL
) AS t;
```

Kết quả thứ nhất là 15 (chia cho 2), thứ hai là 10 (chia cho 3). Câu nào đúng tùy câu hỏi: nếu NULL nghĩa là "chưa có dữ liệu", 15 hợp lý; nếu NULL nghĩa là "bằng 0", cần `AVG(COALESCE(x, 0))`.

## Tính tổng trên biểu thức

Hàm tổng hợp nhận cả biểu thức. Doanh thu hàng hóa là tổng thành tiền của từng dòng hàng:

```sqlrun
SELECT ROUND(SUM(quantity * unit_price * (1 - discount))) AS gross_revenue,
       SUM(quantity) AS units
FROM order_items;
```

Biểu thức được tính cho **từng dòng** trước, rồi mới cộng lại.

## Không trộn cột thường với hàm tổng hợp

Câu sau vô nghĩa: tổng hợp gộp 32 sản phẩm thành một dòng, vậy `product_name` nên hiển thị tên của sản phẩm nào?

```sqlrun
-- engines-differ: chạy trên PostgreSQL sẽ báo lỗi
SELECT product_name, MAX(price)
FROM products;
```

PostgreSQL báo lỗi "column must appear in the GROUP BY clause or be used in an aggregate function". SQLite thì cho chạy và trả về tên của dòng có giá lớn nhất, một ngoại lệ riêng của SQLite. Đổi hệ ở đầu bài để thấy cả hai. Đừng dựa vào nó: muốn "sản phẩm đắt nhất" thì dùng `ORDER BY price DESC LIMIT 1`, muốn tổng hợp theo từng nhóm thì dùng `GROUP BY` ở bài sau.

## Kiểm tra nhanh

```quiz
{"q": "Bảng có 64 khách, 8 khách không có email. `COUNT(email)` trả về bao nhiêu?", "options": ["64", "56", "8", "NULL"], "answer": 1, "explain": "COUNT(cột) bỏ qua NULL: 64 - 8 = 56."}
```

```quiz
{"q": "Cột x có các giá trị 4, NULL, 8. `AVG(x)` bằng bao nhiêu?", "options": ["4", "6", "NULL", "12"], "answer": 1, "explain": "AVG bỏ qua NULL: (4 + 8) / 2 = 6."}
```

```quiz
{"q": "Thứ tự thực hiện của `SELECT COUNT(*) FROM orders WHERE status = 'delivered'` là?", "options": ["Đếm mọi đơn rồi lọc delivered", "Lọc đơn delivered rồi đếm", "Hai bước chạy song song", "Tùy hệ quản trị"], "answer": 1, "explain": "WHERE luôn lọc dòng trước khi hàm tổng hợp tính."}
```

## Tóm tắt

```key
- Hàm tổng hợp gộp nhiều dòng thành một giá trị; không có GROUP BY thì ra đúng một dòng.
- `WHERE` lọc trước khi tổng hợp.
- `COUNT(*)` đếm dòng, `COUNT(cột)` bỏ NULL, `COUNT(DISTINCT cột)` đếm giá trị khác nhau.
- Hàm tổng hợp bỏ qua NULL, kể cả `AVG`.
```
