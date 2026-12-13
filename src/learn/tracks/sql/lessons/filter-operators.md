## IN: khớp một trong nhiều giá trị

Thay vì viết một chuỗi `OR` dài, dùng `IN` với một danh sách:

```sqlrun
SELECT customer_id, full_name, city
FROM customers
WHERE city IN ('Đà Nẵng', 'Cần Thơ', 'Hải Phòng')
ORDER BY city, customer_id;
```

`city IN ('A', 'B')` tương đương `city = 'A' OR city = 'B'`, nhưng ngắn hơn và không có nguy cơ quên ngoặc khi ghép với `AND`. `NOT IN` là phủ định.

## BETWEEN: trong một khoảng, tính cả hai đầu

```sqlrun
SELECT product_name, price
FROM products
WHERE price BETWEEN 300000 AND 500000
ORDER BY price;
```

`BETWEEN a AND b` nghĩa là `>= a AND <= b`, **bao gồm** cả hai đầu. Nó rất hợp với số, nhưng nên tránh với cột ngày giờ (lý do đã nói ở bài trước: đầu trên bỏ sót phần giờ trong ngày cuối).

## LIKE: khớp theo mẫu chữ

`LIKE` so chuỗi với một mẫu có ký tự đại diện:

- `%` khớp với **chuỗi bất kỳ**, kể cả rỗng.
- `_` khớp với **đúng một** ký tự.

```sqlrun
SELECT product_name
FROM products
WHERE product_name LIKE 'Áo%'
ORDER BY product_name;
```

| Mẫu | Khớp với |
|---|---|
| `'Áo%'` | bắt đầu bằng "Áo" |
| `'%bluetooth%'` | chứa "bluetooth" ở bất kỳ đâu |
| `'%USB-C%'` | chứa "USB-C" |
| `'_ép%'` | một ký tự bất kỳ rồi tới "ép" (Dép quai ngang) |

```warning
SQLite so `LIKE` **không phân biệt hoa thường** với chữ Latin cơ bản, còn PostgreSQL **có phân biệt**. Thử đổi hệ ở đầu bài rồi chạy `WHERE product_name LIKE '%BLUETOOTH%'` để thấy khác biệt. PostgreSQL có `ILIKE` cho so khớp không phân biệt hoa thường.
```

```sqlrun
-- engines-differ: SQLite tìm thấy, PostgreSQL thì không
SELECT product_name
FROM products
WHERE product_name LIKE '%BLUETOOTH%';
```

## NULL: giá trị "không biết"

NULL không phải số 0, không phải chuỗi rỗng. Nó là "không có thông tin". Và mọi phép so sánh với NULL đều cho ra **NULL** (không phải TRUE, không phải FALSE):

```sqlrun
SELECT NULL = NULL AS eq,
       NULL <> 1 AS neq,
       NULL IS NULL AS is_null;
```

Vì `WHERE` chỉ giữ dòng có điều kiện TRUE, viết `WHERE email = NULL` sẽ **không bao giờ** trả về dòng nào. Phải dùng `IS NULL` hoặc `IS NOT NULL`:

```sqlrun
SELECT customer_id, full_name, email
FROM customers
WHERE email IS NULL
ORDER BY customer_id;
```

```mistake
`WHERE email = NULL` không báo lỗi, chỉ lặng lẽ trả về 0 dòng. Đây là một trong những lỗi khó phát hiện nhất với người mới, vì truy vấn "chạy được".
```

## NULL lén loại dòng trong phép phủ định

Đây là chỗ NULL gây bất ngờ nhiều nhất. Câu sau muốn lấy "mọi khách không ở Hà Nội":

```sqlrun
SELECT COUNT(*) AS not_hanoi
FROM customers
WHERE city <> 'Hà Nội';
```

Nhưng khách có `city` NULL **không** nằm trong kết quả, vì `NULL <> 'Hà Nội'` là NULL chứ không phải TRUE. Nếu muốn tính cả họ, phải nói rõ:

```sqlrun
SELECT COUNT(*) AS not_hanoi_or_unknown
FROM customers
WHERE city <> 'Hà Nội' OR city IS NULL;
```

```key
Mỗi khi viết `<>`, `NOT IN` hay `NOT LIKE` trên một cột có thể NULL, tự hỏi: "dòng NULL nên được giữ hay bỏ?" rồi viết điều kiện cho đúng ý đó.
```

## Kiểm tra nhanh

```quiz
{"q": "`SELECT COUNT(*) FROM customers WHERE email = NULL;` trả về gì?", "options": ["Số khách không có email", "Lỗi cú pháp", "0", "Tổng số khách"], "answer": 2, "explain": "So sánh với NULL bằng `=` luôn ra NULL, nên không dòng nào qua được WHERE. Phải viết `email IS NULL`."}
```

```quiz
{"q": "Mẫu LIKE nào tìm được tên sản phẩm chứa chữ \"sạc\" ở bất kỳ vị trí nào?", "options": ["'sạc'", "'sạc%'", "'%sạc%'", "'_sạc_'"], "answer": 2, "explain": "% ở hai đầu cho phép có chuỗi bất kỳ phía trước và phía sau."}
```

```quiz
{"q": "Bảng có 64 khách: 20 ở Hà Nội, 4 không rõ thành phố. `WHERE city <> 'Hà Nội'` trả về bao nhiêu khách?", "options": ["44", "40", "64", "24"], "answer": 1, "explain": "64 - 20 = 44 khách không ở Hà Nội, nhưng 4 khách NULL bị loại vì so sánh với NULL không ra TRUE. Còn 40."}
```

## Tóm tắt

```key
- `IN (...)` thay cho chuỗi `OR`; `BETWEEN` bao gồm hai đầu.
- `LIKE` dùng `%` (chuỗi bất kỳ) và `_` (một ký tự); độ phân biệt hoa thường tùy hệ.
- So sánh với NULL ra NULL: dùng `IS NULL` / `IS NOT NULL`.
- Phép phủ định trên cột có NULL lặng lẽ loại dòng NULL.
```
