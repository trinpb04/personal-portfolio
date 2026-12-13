## EXISTS: có hay không

`EXISTS (subquery)` trả về TRUE nếu subquery có **ít nhất một dòng**, FALSE nếu không có dòng nào. Nó không quan tâm subquery trả về cột gì, nên người ta thường viết `SELECT 1`.

```sqlrun
SELECT c.customer_id, c.full_name
FROM customers c
WHERE EXISTS (
  SELECT 1
  FROM orders o
  WHERE o.customer_id = c.customer_id
    AND o.channel = 'store'
)
ORDER BY c.customer_id;
```

Đọc như tiếng Việt: *lấy khách mà tồn tại một đơn của khách đó ở cửa hàng*. Subquery tương quan (tham chiếu `c.customer_id`) được xét cho từng khách.

Ưu điểm so với JOIN:

- Không nhân dòng: khách có 5 đơn ở cửa hàng vẫn chỉ xuất hiện một lần, không cần `DISTINCT`.
- Hệ quản trị có thể dừng ngay khi tìm thấy dòng khớp đầu tiên.

## NOT EXISTS: không có

```sqlrun
SELECT p.product_id, p.product_name
FROM products p
WHERE NOT EXISTS (
  SELECT 1
  FROM order_items oi
  WHERE oi.product_id = p.product_id
)
ORDER BY p.product_id;
```

`NOT EXISTS` là cách thứ ba để viết anti join, bên cạnh `LEFT JOIN ... IS NULL` và `NOT IN`. Trong ba cách, nó là cách **an toàn nhất**. Lý do nằm ở phần tiếp theo.

## Cái bẫy NOT IN và NULL

Giả sử muốn tìm khách **không** được ai giới thiệu cho người khác, tức là khách không xuất hiện trong cột `referred_by`. Cột này có rất nhiều NULL (khách tự đến). Thử với `NOT IN`:

```sqlrun
SELECT COUNT(*) AS not_referrers
FROM customers
WHERE customer_id NOT IN (SELECT referred_by FROM customers);
```

Kết quả là **0**, dù rõ ràng có nhiều khách chưa giới thiệu ai. Vì sao? `x NOT IN (1, 2, NULL)` nghĩa là `x <> 1 AND x <> 2 AND x <> NULL`. Vế cuối luôn là NULL, nên cả biểu thức không bao giờ TRUE. **Chỉ một NULL trong danh sách là `NOT IN` trả về rỗng.**

`NOT EXISTS` không bị ảnh hưởng:

```sqlrun
SELECT COUNT(*) AS not_referrers
FROM customers c
WHERE NOT EXISTS (
  SELECT 1
  FROM customers r
  WHERE r.referred_by = c.customer_id
);
```

```mistake
Không bao giờ dùng `NOT IN (subquery)` khi cột của subquery có thể chứa NULL. Hoặc thêm `WHERE cột IS NOT NULL` vào subquery, hoặc tốt hơn, dùng `NOT EXISTS`.
```

## EXISTS với điều kiện phức tạp

Vì subquery có `WHERE` riêng, `EXISTS` diễn đạt được những điều kiện khó viết bằng JOIN. Ví dụ: khách có **cả** đơn qua app **và** đơn qua web:

```sqlrun
SELECT c.customer_id, c.full_name
FROM customers c
WHERE EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id AND o.channel = 'app')
  AND EXISTS (SELECT 1 FROM orders o WHERE o.customer_id = c.customer_id AND o.channel = 'web')
ORDER BY c.customer_id
LIMIT 10;
```

Hoặc so sánh thời gian giữa hai sự kiện: *đơn được giao mà chưa có thanh toán nào*:

```sqlrun
SELECT o.order_id, o.order_date, o.channel
FROM orders o
WHERE o.status = 'delivered'
  AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.order_id = o.order_id)
ORDER BY o.order_id;
```

## Chọn cách nào

| Muốn | Nên dùng |
|---|---|
| Lấy thêm cột từ bảng kia | `JOIN` |
| Lọc "có ít nhất một" | `EXISTS` hoặc `IN` |
| Lọc "không có" | `NOT EXISTS` (hoặc `LEFT JOIN ... IS NULL`) |
| Danh sách cố định ngắn | `IN ('a', 'b')` |

Về tốc độ, các hệ hiện đại thường biên dịch `EXISTS`, `IN` và JOIN tương đương về cùng một kế hoạch thực thi. Hãy chọn cách diễn đạt rõ ý nhất.

## Kiểm tra nhanh

```quiz
{"q": "`5 NOT IN (1, 2, NULL)` cho ra gì?", "options": ["TRUE", "FALSE", "NULL", "Lỗi"], "answer": 2, "explain": "5 <> 1 là TRUE, 5 <> 2 là TRUE, 5 <> NULL là NULL. TRUE AND TRUE AND NULL = NULL. WHERE coi NULL như không đạt."}
```

```quiz
{"q": "`EXISTS (SELECT NULL FROM orders WHERE customer_id = 5)` cho ra gì nếu khách 5 có 3 đơn?", "options": ["NULL vì subquery trả về NULL", "TRUE", "3", "FALSE"], "answer": 1, "explain": "EXISTS chỉ hỏi subquery có dòng nào không. Nội dung cột (kể cả NULL) không quan trọng."}
```

## Tóm tắt

```key
- `EXISTS` hỏi "có ít nhất một dòng không", không nhân dòng của câu ngoài.
- `NOT EXISTS` là cách viết anti join an toàn nhất.
- `NOT IN` với danh sách chứa NULL luôn trả về rỗng.
- Subquery trong EXISTS có WHERE riêng, diễn đạt được điều kiện phức tạp.
```
