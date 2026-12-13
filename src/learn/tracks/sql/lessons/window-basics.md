## Vấn đề GROUP BY không giải được

Câu hỏi: *liệt kê mọi sản phẩm kèm giá trung bình của danh mục nó, và chênh lệch so với trung bình đó*. `GROUP BY category_id` cho ra trung bình, nhưng **gộp mất** từng sản phẩm. Ở bài Subquery, bạn đã giải bằng subquery tương quan. **Window function** làm việc này gọn hơn nhiều:

```sqlrun
SELECT product_name,
       category_id,
       price,
       ROUND(AVG(price) OVER (PARTITION BY category_id)) AS category_avg,
       price - ROUND(AVG(price) OVER (PARTITION BY category_id)) AS diff
FROM products
ORDER BY category_id, price DESC;
```

```key
Window function tính trên **một nhóm dòng liên quan** (một "cửa sổ") nhưng **không gộp dòng**. Mỗi dòng đầu vào vẫn là một dòng đầu ra, chỉ có thêm cột mới.
```

## Cú pháp OVER

```sql
hàm(...) OVER (
  PARTITION BY ...   -- chia cửa sổ theo nhóm (tùy chọn)
  ORDER BY ...       -- thứ tự trong cửa sổ (tùy chọn)
  ROWS BETWEEN ...   -- khung cửa sổ (tùy chọn, bài sau)
)
```

- `OVER ()` rỗng: cửa sổ là **toàn bộ** kết quả.
- `PARTITION BY cột`: mỗi giá trị của cột là một cửa sổ riêng, giống nhóm của `GROUP BY` nhưng không gộp.
- Hàm có thể là hàm tổng hợp quen thuộc (`SUM`, `AVG`, `COUNT`, `MIN`, `MAX`) hoặc hàm chỉ dành cho window (`ROW_NUMBER`, `RANK`, `LAG`...).

## OVER () rỗng: so với tổng thể

Tỷ trọng doanh thu của từng kênh trên tổng doanh thu, không cần subquery:

```sqlrun
SELECT o.channel,
       ROUND(SUM(oi.quantity * oi.unit_price * (1 - oi.discount))) AS revenue,
       ROUND(100.0 * SUM(oi.quantity * oi.unit_price * (1 - oi.discount))
             / SUM(SUM(oi.quantity * oi.unit_price * (1 - oi.discount))) OVER (), 1) AS pct
FROM orders o
JOIN order_items oi ON oi.order_id = o.order_id
WHERE o.status = 'delivered'
GROUP BY o.channel
ORDER BY revenue DESC;
```

`SUM(SUM(...)) OVER ()` trông lạ nhưng rất hợp lý: `SUM(...)` bên trong là tổng của từng kênh (từ `GROUP BY`), `SUM(...) OVER ()` bên ngoài cộng các tổng đó lại trên toàn bộ kết quả. Window function chạy **sau** `GROUP BY`, nên nó nhìn thấy các dòng đã gộp.

## Window function chạy ở đâu trong thứ tự thực thi

| Bước | Mệnh đề |
|---|---|
| 1 | FROM, JOIN |
| 2 | WHERE |
| 3 | GROUP BY, HAVING |
| 4 | **Window function** |
| 5 | SELECT (bí danh), DISTINCT |
| 6 | ORDER BY, LIMIT |

Hệ quả quan trọng: **không lọc được bằng window function trong WHERE**, vì lúc WHERE chạy, cột window chưa tồn tại.

```sqlrun
-- expect-error: không dùng window function trong WHERE
SELECT product_name, price
FROM products
WHERE price > AVG(price) OVER (PARTITION BY category_id);
```

Cách làm đúng: tính window ở một lớp bên trong (subquery hoặc CTE), rồi lọc ở lớp ngoài:

```sqlrun
SELECT product_name, category_id, price, category_avg
FROM (
  SELECT product_name, category_id, price,
         ROUND(AVG(price) OVER (PARTITION BY category_id)) AS category_avg
  FROM products
  WHERE is_active = 1
) t
WHERE price > category_avg
ORDER BY category_id, price DESC;
```

## Nhiều window trong một câu

Một câu `SELECT` có thể có nhiều cột window với cửa sổ khác nhau:

```sqlrun
SELECT product_name,
       category_id,
       price,
       COUNT(*) OVER (PARTITION BY category_id) AS products_in_category,
       MAX(price) OVER (PARTITION BY category_id) AS max_in_category,
       MAX(price) OVER () AS max_overall
FROM products
WHERE is_active = 1
ORDER BY category_id, price DESC;
```

```tip
Khi có nhiều cột cùng một cửa sổ, PostgreSQL và SQLite cho đặt tên cửa sổ một lần: `... OVER w ... WINDOW w AS (PARTITION BY category_id)`. Câu lệnh ngắn hơn và tránh gõ sai.
```

## Kiểm tra nhanh

```quiz
{"q": "Bảng có 32 sản phẩm. `SELECT AVG(price) OVER () FROM products` trả về mấy dòng?", "options": ["1", "32", "10 (số danh mục)", "Lỗi vì thiếu GROUP BY"], "answer": 1, "explain": "Window function không gộp dòng: 32 dòng, mỗi dòng mang cùng một giá trị trung bình."}
```

```quiz
{"q": "Vì sao `WHERE ROW_NUMBER() OVER (...) = 1` lỗi?", "options": ["Vì ROW_NUMBER cần tham số", "Vì window function được tính sau WHERE", "Vì phải viết HAVING", "Vì = không dùng được với số"], "answer": 1, "explain": "WHERE chạy trước bước tính window. Tính trong subquery hoặc CTE rồi lọc ở ngoài."}
```

## Tóm tắt

```key
- Window function tính trên một nhóm dòng nhưng giữ nguyên từng dòng.
- `OVER ()` là toàn bộ kết quả; `PARTITION BY` chia thành các cửa sổ riêng.
- Window chạy sau GROUP BY và trước ORDER BY; không dùng trong WHERE.
- Muốn lọc theo cột window: tính ở lớp trong, lọc ở lớp ngoài.
```
