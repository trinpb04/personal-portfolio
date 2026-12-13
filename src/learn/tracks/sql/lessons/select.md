## Cấu trúc tối thiểu của một truy vấn

Mọi truy vấn đọc dữ liệu đều bắt đầu bằng hai mệnh đề:

```sql
SELECT <những cột muốn lấy>
FROM <bảng>;
```

`SELECT` nói **lấy gì**, `FROM` nói **lấy từ đâu**. Dấu `;` kết thúc câu lệnh. SQL không phân biệt hoa thường với từ khóa, nhưng quy ước phổ biến là viết HOA từ khóa và viết thường tên bảng, tên cột cho dễ đọc.

## Chọn cột cụ thể thay vì dấu sao

`SELECT *` tiện khi khám phá dữ liệu, nhưng trong truy vấn thật bạn nên liệt kê đúng cột cần dùng:

```sqlrun
SELECT product_id, product_name, price
FROM products;
```

Lý do:

- Kết quả chỉ có thứ bạn cần, dễ đọc hơn.
- Khi bảng được thêm cột mới, truy vấn của bạn không đổi kết quả.
- Với bảng lớn trên kho dữ liệu (BigQuery, Snowflake), lấy ít cột hơn nghĩa là đọc ít dữ liệu hơn và **trả ít tiền hơn**.

Thứ tự cột trong kết quả đúng bằng thứ tự bạn viết trong `SELECT`. Các bài luyện chấm theo vị trí cột, nên hãy viết đúng thứ tự đề yêu cầu.

## Bí danh với AS

Bạn có thể đổi tên cột trong kết quả bằng `AS`:

```sqlrun
SELECT product_name AS ten_san_pham,
       price AS gia_ban
FROM products
LIMIT 5;
```

Bí danh (alias) chỉ đổi **tên hiển thị**, không đổi dữ liệu trong bảng. Nó đặc biệt hữu ích khi cột là kết quả của một phép tính, vì nếu không đặt tên, hệ quản trị sẽ tự đặt một cái tên khó đọc.

```tip
Nên đặt bí danh không dấu, không khoảng trắng, kiểu `snake_case`. Tên có khoảng trắng phải bọc trong dấu nháy kép (`AS "giá bán"`), rất dễ quên khi dùng lại.
```

## Tính toán ngay trong SELECT

`SELECT` không chỉ lấy cột có sẵn mà còn tính được biểu thức trên từng dòng: cộng, trừ, nhân, chia, gọi hàm.

```sqlrun
SELECT product_name,
       price,
       cost,
       price - cost AS margin,
       price * 1.1 AS price_with_vat
FROM products
LIMIT 5;
```

Phép tính được thực hiện **độc lập cho từng dòng**: dòng nào có `price` và `cost` của dòng đó.

## Cái bẫy chia số nguyên

Thử tính biên lợi nhuận theo phần trăm theo cách "tự nhiên nhất":

```sqlrun
SELECT product_name,
       price,
       cost,
       (price - cost) / price * 100 AS margin_pct_wrong,
       100.0 * (price - cost) / price AS margin_pct
FROM products
LIMIT 5;
```

Cột `margin_pct_wrong` toàn là 0. Vì `price` và `cost` là **số nguyên**, nên `(price - cost) / price` là phép chia nguyên: 62000 / 149000 ra 0, phần lẻ bị cắt bỏ, rồi 0 nhân 100 vẫn là 0.

Cột thứ hai đúng vì `100.0` là số thực: ngay phép nhân đầu tiên đã biến cả biểu thức thành số thực trước khi chia.

```mistake
Chia hai số nguyên trong SQLite, PostgreSQL và SQL Server cho ra số nguyên. MySQL và BigQuery thì trả số thực. Đừng phụ thuộc vào hệ: khi chia để ra tỷ lệ, luôn đưa một số thực vào trước phép chia (`100.0 * a / b` hoặc `CAST(a AS REAL) / b`).
```

## Làm tròn với ROUND

`ROUND(x, n)` làm tròn tới `n` chữ số thập phân; bỏ `n` thì làm tròn tới số nguyên.

```sqlrun
SELECT product_name,
       ROUND(100.0 * (price - cost) / price, 1) AS margin_pct
FROM products
LIMIT 5;
```

```note
Trong PostgreSQL, `ROUND(x, n)` với hai tham số chỉ nhận kiểu `NUMERIC`. Biểu thức có `100.0` đã là `NUMERIC` nên chạy được. Nếu gặp lỗi "function round(double precision, integer) does not exist", hãy ép kiểu: `ROUND(x::numeric, 1)`.
```

## SELECT không cần FROM

Muốn thử nhanh một phép tính, bạn có thể bỏ `FROM`:

```sqlrun
SELECT 7 / 2 AS integer_division,
       7.0 / 2 AS real_division,
       ROUND(2.567, 2) AS rounded;
```

Đây là cách tốt để kiểm tra một hàm trước khi dùng nó trên cả bảng.

## Kiểm tra nhanh

```quiz
{"q": "`SELECT 9 / 4;` trả về gì trong SQLite và PostgreSQL?", "options": ["2.25", "2", "3", "Lỗi vì thiếu FROM"], "answer": 1, "explain": "Hai số nguyên chia nhau ra số nguyên, phần lẻ bị cắt: 9 / 4 = 2. Muốn 2.25 thì viết 9.0 / 4."}
```

```quiz
{"q": "Câu nào đúng về `AS` trong `SELECT price AS gia_ban FROM products`?", "options": ["Đổi tên cột price trong bảng products thành gia_ban", "Chỉ đổi tên cột trong kết quả trả về", "Tạo một bảng mới tên gia_ban", "Bắt buộc phải có, nếu không sẽ lỗi"], "answer": 1, "explain": "Bí danh chỉ sống trong kết quả của truy vấn đó. Bảng gốc không thay đổi."}
```

```quiz
{"q": "Vì sao nên tránh `SELECT *` trong truy vấn dùng lâu dài?", "options": ["Vì SELECT * chạy sai kết quả", "Vì kết quả thay đổi khi bảng thêm cột, và đọc thừa dữ liệu", "Vì PostgreSQL không hỗ trợ SELECT *", "Vì SELECT * luôn chậm hơn 10 lần"], "answer": 1, "explain": "SELECT * vẫn đúng, nhưng làm truy vấn phụ thuộc vào cấu trúc bảng và đọc cả những cột không cần."}
```

## Tóm tắt

```key
- `SELECT cột, ... FROM bảng` là khung của mọi truy vấn đọc.
- Liệt kê cột cụ thể, đặt bí danh bằng `AS` cho cột tính toán.
- Phép tính trong `SELECT` chạy trên từng dòng.
- Số nguyên chia số nguyên ra số nguyên: dùng `100.0 *` khi tính tỷ lệ, rồi `ROUND`.
```
