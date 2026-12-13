## Truy vấn bên trong truy vấn

**Subquery** (truy vấn con) là một câu `SELECT` đặt trong ngoặc, nằm bên trong một câu khác. Hệ quản trị tính subquery, rồi dùng kết quả của nó như một giá trị, một danh sách, hay một bảng. Có ba dạng, phân biệt theo **hình dạng kết quả** mà subquery trả về.

## Dạng 1: subquery trả về một giá trị

Một dòng, một cột (scalar subquery). Dùng được ở bất kỳ đâu cần một giá trị. Ví dụ: sản phẩm đắt hơn giá trung bình:

```sqlrun
SELECT product_name, price
FROM products
WHERE price > (SELECT AVG(price) FROM products)
ORDER BY price DESC;
```

Bạn không viết được `WHERE price > AVG(price)` (hàm tổng hợp không dùng trong `WHERE`), nhưng subquery tính trung bình **trước**, rồi đưa con số đó vào phép so sánh.

Subquery một giá trị cũng dùng được trong `SELECT`, ví dụ để tính tỷ trọng:

```sqlrun
SELECT status,
       COUNT(*) AS orders,
       ROUND(100.0 * COUNT(*) / (SELECT COUNT(*) FROM orders), 1) AS pct
FROM orders
GROUP BY status
ORDER BY orders DESC;
```

```warning
Nếu subquery dạng này trả về **nhiều hơn một dòng**, PostgreSQL báo lỗi ("more than one row returned by a subquery"), còn SQLite lặng lẽ lấy dòng đầu. Hãy chắc chắn nó chỉ ra một giá trị, thường là nhờ hàm tổng hợp.
```

## Dạng 2: subquery trả về một danh sách

Một cột, nhiều dòng. Dùng với `IN`:

```sqlrun
SELECT customer_id, full_name, city
FROM customers
WHERE customer_id IN (
  SELECT customer_id
  FROM orders
  WHERE channel = 'store'
)
ORDER BY customer_id;
```

So với JOIN, `IN` có một ưu điểm: mỗi khách chỉ xuất hiện **một lần** dù có bao nhiêu đơn tại cửa hàng. JOIN thì sẽ lặp khách theo số đơn.

`NOT IN` là phủ định, nhưng có một cái bẫy với NULL mà bài **EXISTS** sẽ trình bày.

## Dạng 3: subquery trong FROM (bảng dẫn xuất)

Subquery trả về cả một bảng, đặt trong `FROM` và **bắt buộc có bí danh**. Đây là cách tổng hợp hai tầng, ví dụ "trung bình mỗi khách có bao nhiêu đơn":

```sqlrun
SELECT ROUND(AVG(orders), 2) AS avg_orders_per_customer,
       MAX(orders) AS max_orders
FROM (
  SELECT customer_id, COUNT(*) AS orders
  FROM orders
  WHERE status <> 'cancelled'
  GROUP BY customer_id
) AS per_customer;
```

Bạn không viết được `AVG(COUNT(*))` vì không được lồng hàm tổng hợp. Subquery trong `FROM` tính tầng thứ nhất (đếm theo khách), câu ngoài tính tầng thứ hai (trung bình).

## Tổng hợp trước rồi mới JOIN

Bảng dẫn xuất giải quyết gọn vấn đề nhân dòng ở bài JOIN. Muốn giá trị đơn kèm phí ship, cộng dòng hàng theo đơn **trước**, rồi mới ghép với `orders`:

```sqlrun
SELECT o.order_id,
       o.shipping_fee,
       t.goods_value,
       o.shipping_fee + t.goods_value AS order_total
FROM orders o
JOIN (
  SELECT order_id, SUM(quantity * unit_price * (1 - discount)) AS goods_value
  FROM order_items
  GROUP BY order_id
) t ON t.order_id = o.order_id
ORDER BY o.order_id
LIMIT 5;
```

Bảng `t` có đúng một dòng mỗi đơn, nên JOIN không nhân dòng và `shipping_fee` chỉ được tính một lần.

```key
Khi cần trộn số liệu ở hai hạt khác nhau (đơn và dòng hàng), tổng hợp phía chi tiết về đúng hạt của phía kia **trước khi** JOIN.
```

## Subquery tương quan

Các subquery ở trên chạy **một lần**, độc lập với câu ngoài. **Subquery tương quan** (correlated) thì tham chiếu tới cột của câu ngoài, nên về mặt ý nghĩa nó được tính lại cho từng dòng:

```sqlrun
SELECT p.product_name, p.category_id, p.price
FROM products p
WHERE p.price > (
  SELECT AVG(p2.price)
  FROM products p2
  WHERE p2.category_id = p.category_id
)
ORDER BY p.category_id, p.price DESC;
```

Với mỗi sản phẩm `p`, subquery tính giá trung bình **của danh mục của chính nó**. Kết quả: các sản phẩm đắt hơn trung bình danh mục mình. Ở cấp Nâng cao, bạn sẽ làm việc này gọn hơn bằng window function.

## Kiểm tra nhanh

```quiz
{"q": "Subquery đặt trong FROM cần gì?", "options": ["Phải có ORDER BY", "Phải có bí danh", "Phải trả về một dòng", "Phải có GROUP BY"], "answer": 1, "explain": "Bảng dẫn xuất phải được đặt tên (AS ten) để câu ngoài tham chiếu tới cột của nó. PostgreSQL bắt buộc, chuẩn SQL cũng vậy."}
```

```quiz
{"q": "Vì sao `WHERE price > AVG(price)` không chạy?", "options": ["Vì AVG chỉ dùng được với số nguyên", "Vì WHERE chạy trước khi tổng hợp nên không dùng được hàm tổng hợp", "Vì thiếu GROUP BY price", "Vì phải viết là MEAN"], "answer": 1, "explain": "WHERE lọc từng dòng, lúc đó chưa có tổng hợp nào. Tính AVG trong subquery rồi so sánh."}
```

```quiz
{"q": "Câu nào đúng về subquery tương quan?", "options": ["Nó chỉ chạy một lần", "Nó tham chiếu cột của câu ngoài và được tính lại theo từng dòng", "Nó chỉ dùng được trong FROM", "Nó luôn nhanh hơn JOIN"], "answer": 1, "explain": "Subquery tương quan phụ thuộc vào dòng hiện tại của câu ngoài. Hệ quản trị hiện đại thường tối ưu được, nhưng về ý nghĩa nó chạy theo từng dòng."}
```

## Tóm tắt

```key
- Subquery một giá trị: so sánh với con số tính sẵn, tính tỷ trọng.
- Subquery một cột: dùng với `IN`, không nhân dòng như JOIN.
- Subquery trong `FROM` (có bí danh): tổng hợp hai tầng, tổng hợp trước khi JOIN.
- Subquery tương quan tham chiếu câu ngoài, tính theo từng dòng.
```
