## Không có ORDER BY thì không có thứ tự

Một sự thật quan trọng: **bảng trong SQL không có thứ tự**. Nếu bạn không viết `ORDER BY`, hệ quản trị trả dòng theo thứ tự nào tiện cho nó nhất, và thứ tự đó có thể đổi giữa hai lần chạy, giữa hai phiên bản, hay khi dữ liệu thay đổi.

```key
Muốn kết quả theo thứ tự nào, phải viết `ORDER BY`. Không bao giờ dựa vào thứ tự "tình cờ" của dữ liệu.
```

## ORDER BY: tăng dần, giảm dần, nhiều cột

```sqlrun
SELECT product_name, category_id, price
FROM products
ORDER BY price DESC;
```

- `ASC` (mặc định): tăng dần, A tới Z, cũ tới mới.
- `DESC`: giảm dần.

Sắp theo nhiều cột: cột đầu là tiêu chí chính, cột sau chỉ dùng để **phân xử** khi cột trước bằng nhau. Mỗi cột có chiều riêng:

```sqlrun
SELECT product_name, category_id, price
FROM products
ORDER BY category_id ASC, price DESC;
```

Bạn cũng sắp xếp được theo biểu thức hoặc theo bí danh trong `SELECT`, vì `ORDER BY` chạy **sau** `SELECT`:

```sqlrun
SELECT product_name, price - cost AS margin
FROM products
ORDER BY margin DESC;
```

```note
NULL nằm ở đâu khi sắp xếp? SQLite coi NULL nhỏ nhất (đứng đầu khi `ASC`), PostgreSQL coi NULL lớn nhất (đứng cuối khi `ASC`). PostgreSQL cho chỉ định rõ bằng `NULLS FIRST` / `NULLS LAST`.
```

## LIMIT: chỉ lấy N dòng đầu

```sqlrun
SELECT product_name, price
FROM products
ORDER BY price DESC
LIMIT 3;
```

`LIMIT` gần như luôn đi với `ORDER BY`. "3 sản phẩm đắt nhất" chỉ có nghĩa khi đã sắp theo giá.

```warning
**Hòa điểm ở ranh giới.** Nếu sản phẩm thứ 3 và thứ 4 cùng giá, `LIMIT 3` cắt ngẫu nhiên một trong hai. Thêm cột phân xử như `ORDER BY price DESC, product_id` để kết quả luôn ổn định. Các bài luyện ở trang này luôn yêu cầu cột phân xử vì lý do đó.
```

Cú pháp `LIMIT` dùng được ở SQLite, PostgreSQL, MySQL, BigQuery, Snowflake. SQL Server viết `SELECT TOP 3 ...`, còn chuẩn SQL là `FETCH FIRST 3 ROWS ONLY` (PostgreSQL cũng hiểu).

## OFFSET: bỏ qua N dòng, dùng để phân trang

Trang web hiển thị 5 sản phẩm mỗi trang. Trang 2 là sản phẩm thứ 6 tới 10:

```sqlrun
SELECT product_id, product_name, price
FROM products
ORDER BY price DESC, product_id
LIMIT 5 OFFSET 5;
```

Công thức: trang `n` với cỡ trang `k` là `LIMIT k OFFSET (n - 1) * k`.

```tip
Với bảng hàng triệu dòng, `OFFSET 100000` buộc hệ đọc rồi bỏ đi 100 nghìn dòng, rất chậm. Hệ thống lớn dùng phân trang theo khóa: `WHERE product_id > <id cuối của trang trước> ORDER BY product_id LIMIT 5`.
```

## DISTINCT: loại dòng trùng

`DISTINCT` đứng ngay sau `SELECT` và loại bỏ các dòng trùng nhau **trên toàn bộ các cột được chọn**:

```sqlrun
SELECT DISTINCT channel
FROM orders
ORDER BY channel;
```

Với nhiều cột, một dòng chỉ bị loại khi **mọi** cột đều trùng:

```sqlrun
SELECT DISTINCT channel, status
FROM orders
ORDER BY channel, status;
```

NULL được coi là bằng nhau trong `DISTINCT`, nên mọi NULL gộp thành một dòng:

```sqlrun
SELECT DISTINCT city
FROM customers
ORDER BY city;
```

```mistake
Thêm `DISTINCT` để "chữa" kết quả bị lặp dòng thường là che giấu lỗi chứ không sửa lỗi. Nếu kết quả bị nhân dòng sau khi JOIN, hãy tìm hiểu vì sao (bài **INNER JOIN** ở cấp Trung cấp) thay vì dán `DISTINCT` lên.
```

## Kiểm tra nhanh

```quiz
{"q": "Câu `SELECT * FROM orders LIMIT 5;` trả về 5 đơn nào?", "options": ["5 đơn có order_id nhỏ nhất", "5 đơn mới nhất", "5 đơn bất kỳ, không đảm bảo thứ tự", "5 đơn đầu tiên được thêm vào bảng"], "answer": 2, "explain": "Không có ORDER BY thì không có thứ tự đảm bảo. Kết quả có thể trùng với thứ tự thêm vào, nhưng đó là tình cờ."}
```

```quiz
{"q": "Muốn lấy trang 3 (mỗi trang 10 dòng) thì viết gì?", "options": ["LIMIT 10 OFFSET 30", "LIMIT 10 OFFSET 20", "LIMIT 30 OFFSET 10", "LIMIT 3 OFFSET 10"], "answer": 1, "explain": "Bỏ qua 2 trang đầu (20 dòng) rồi lấy 10 dòng: OFFSET (3 - 1) * 10 = 20."}
```

```quiz
{"q": "`SELECT DISTINCT channel, status FROM orders` loại dòng trùng theo tiêu chí nào?", "options": ["Chỉ theo cột channel", "Chỉ theo cột status", "Theo cặp giá trị (channel, status)", "Theo order_id"], "answer": 2, "explain": "DISTINCT áp dụng cho toàn bộ các cột được chọn: hai dòng chỉ bị coi là trùng khi cả channel lẫn status giống nhau."}
```

## Tóm tắt

```key
- Bảng không có thứ tự; muốn thứ tự phải `ORDER BY`, thêm cột phân xử để ổn định.
- `LIMIT k OFFSET m` lấy k dòng sau khi bỏ qua m dòng.
- `DISTINCT` loại trùng trên toàn bộ các cột được chọn, NULL gộp làm một.
```
