## Hàm biến đổi từng giá trị

Khác với hàm tổng hợp, **hàm vô hướng** (scalar function) nhận một giá trị và trả một giá trị, chạy trên từng dòng. Vài hàm bạn sẽ dùng hằng ngày:

| Hàm | Ví dụ | Kết quả |
|---|---|---|
| `ROUND(x, n)` | `ROUND(3.14159, 2)` | `3.14` |
| `ABS(x)` | `ABS(-5)` | `5` |
| `LENGTH(s)` | `LENGTH('SQL')` | `3` |
| `UPPER(s)`, `LOWER(s)` | `UPPER('sql')` | `'SQL'` |
| `TRIM(s)` | `TRIM('  a  ')` | `'a'` |
| `SUBSTR(s, start, len)` | `SUBSTR('2025-03-14', 1, 7)` | `'2025-03'` |
| `REPLACE(s, a, b)` | `REPLACE('a-b', '-', '/')` | `'a/b'` |
| `a \|\| b` | `'SQL' \|\| ' cơ bản'` | `'SQL cơ bản'` |

```sqlrun
-- engines-differ (UPPER)
-- @sqlite
SELECT full_name,
       UPPER(full_name) AS upper_name,
       LENGTH(full_name) AS name_length,
       SUBSTR(signup_date, 1, 7) AS signup_month
FROM customers
ORDER BY customer_id
LIMIT 5;
-- @postgres
SELECT full_name,
       UPPER(full_name) AS upper_name,
       LENGTH(full_name) AS name_length,
       SUBSTR(CAST(signup_date AS TEXT), 1, 7) AS signup_month
FROM customers
ORDER BY customer_id
LIMIT 5;
```

```note
Ví dụ này có hai phiên bản, đổi hệ ở đầu bài để xem. SQLite lưu ngày dạng chữ nên `SUBSTR(signup_date, 1, 7)` chạy thẳng. PostgreSQL chặt kiểu hơn: `signup_date` là `DATE`, hàm chuỗi không nhận nó, nên phải ép sang chữ bằng `CAST(signup_date AS TEXT)` (viết tắt `signup_date::text`). Cách chuẩn để lấy tháng trong PostgreSQL là `to_char(signup_date, 'YYYY-MM')`, sẽ học ở bài **Hàm ngày giờ và chuỗi**.
```

```warning
Nhìn kỹ cột `upper_name` khi chạy bằng SQLite: "PHạM THANH NHI". `UPPER` và `LOWER` của SQLite chỉ đổi chữ Latin không dấu, còn chữ có dấu tiếng Việt giữ nguyên. PostgreSQL đổi đúng cả chữ có dấu. Khi chuẩn hóa dữ liệu tiếng Việt trên SQLite, đừng tin hoàn toàn vào `UPPER`/`LOWER`.
```

## Nối chuỗi và NULL

Toán tử `||` nối chuỗi trong SQLite, PostgreSQL, Oracle, Snowflake (MySQL và SQL Server dùng `CONCAT` hoặc `+`). Cẩn thận: nối với NULL cho ra NULL.

```sqlrun
SELECT full_name,
       city,
       full_name || ' - ' || city AS label
FROM customers
WHERE city IS NULL OR customer_id <= 3
ORDER BY customer_id;
```

Khách không có thành phố bị mất luôn cả nhãn. Đó là lúc cần `COALESCE`.

## COALESCE: thay NULL bằng giá trị mặc định

`COALESCE(a, b, c, ...)` trả về giá trị **không NULL đầu tiên** trong danh sách:

```sqlrun
SELECT full_name,
       COALESCE(city, 'Chưa rõ') AS city,
       COALESCE(email, 'không có email') AS email,
       full_name || ' - ' || COALESCE(city, 'Chưa rõ') AS label
FROM customers
WHERE city IS NULL OR email IS NULL
ORDER BY customer_id;
```

`COALESCE` là chuẩn SQL, chạy ở mọi hệ. Bạn sẽ gặp các tên khác làm việc tương tự: `IFNULL` (SQLite, MySQL), `ISNULL` (SQL Server), `NVL` (Oracle, Snowflake).

## CASE WHEN: if/else trong SQL

`CASE` trả về giá trị theo điều kiện, xét lần lượt từ trên xuống và dừng ở điều kiện **đầu tiên** đúng:

```sql
CASE
  WHEN điều_kiện_1 THEN giá_trị_1
  WHEN điều_kiện_2 THEN giá_trị_2
  ELSE giá_trị_mặc_định
END
```

Phân loại sản phẩm theo tầm giá:

```sqlrun
SELECT product_name,
       price,
       CASE
         WHEN price >= 1000000 THEN 'cao cấp'
         WHEN price >= 300000 THEN 'tầm trung'
         ELSE 'bình dân'
       END AS price_tier
FROM products
ORDER BY price DESC;
```

Vì `CASE` dừng ở điều kiện đúng đầu tiên, sản phẩm 1.250.000 chỉ được gắn nhãn 'cao cấp', không bị xét tiếp `>= 300000`. Thứ tự các `WHEN` vì vậy rất quan trọng.

```mistake
Thiếu `ELSE` thì mọi dòng không khớp điều kiện nào nhận **NULL**. Nếu kết quả có NULL bất ngờ trong một cột `CASE`, hãy kiểm tra `ELSE` trước tiên.
```

## Dùng CASE để gom nhóm

`CASE` kết hợp với `GROUP BY` cho phép tạo nhóm tùy ý:

```sqlrun
SELECT CASE
         WHEN price >= 1000000 THEN 'cao cấp'
         WHEN price >= 300000 THEN 'tầm trung'
         ELSE 'bình dân'
       END AS price_tier,
       COUNT(*) AS products,
       ROUND(AVG(price)) AS avg_price
FROM products
GROUP BY CASE
           WHEN price >= 1000000 THEN 'cao cấp'
           WHEN price >= 300000 THEN 'tầm trung'
           ELSE 'bình dân'
         END
ORDER BY avg_price DESC;
```

Lặp lại cả khối `CASE` trong `GROUP BY` hơi dài, nhưng chạy được ở mọi hệ. Ở cấp Nâng cao, bạn sẽ dùng CTE để chỉ viết một lần.

## Kiểm tra nhanh

```quiz
{"q": "`COALESCE(NULL, NULL, 'x', 'y')` trả về gì?", "options": ["NULL", "'x'", "'y'", "'xy'"], "answer": 1, "explain": "COALESCE trả về giá trị không NULL đầu tiên."}
```

```quiz
{"q": "Sản phẩm giá 1.500.000 nhận nhãn gì với CASE WHEN price >= 300000 THEN 'tầm trung' WHEN price >= 1000000 THEN 'cao cấp' ELSE 'bình dân' END?", "options": ["'cao cấp'", "'tầm trung'", "'bình dân'", "NULL"], "answer": 1, "explain": "CASE dừng ở điều kiện đúng đầu tiên. 1.500.000 >= 300.000 đúng ngay ở WHEN đầu. Đây là lý do phải xếp điều kiện hẹp nhất lên trước."}
```

```quiz
{"q": "`'Hà Nội' || NULL` trả về gì trong PostgreSQL?", "options": ["'Hà Nội'", "'Hà NộiNULL'", "NULL", "Lỗi"], "answer": 2, "explain": "Nối với NULL cho ra NULL. Bọc cột có thể NULL bằng COALESCE trước khi nối."}
```

## Tóm tắt

```key
- Hàm vô hướng chạy trên từng dòng: ROUND, LENGTH, UPPER, SUBSTR, REPLACE, `||`.
- Phép tính hay nối chuỗi với NULL đều ra NULL; dùng `COALESCE` để thay giá trị mặc định.
- `CASE WHEN` xét từ trên xuống, dừng ở điều kiện đúng đầu tiên; luôn có `ELSE`.
- `CASE` trong `GROUP BY` tạo ra cách gom nhóm tùy ý.
```
