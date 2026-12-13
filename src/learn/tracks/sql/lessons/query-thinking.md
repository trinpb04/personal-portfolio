## Từ câu hỏi kinh doanh tới SQL

Biết từng mệnh đề chưa đủ. Cái khó trong công việc thật là biến một câu hỏi mơ hồ như *"tháng nào khách mua nhiều nhất?"* thành một truy vấn đúng. Bài này đi qua một quy trình bạn có thể áp dụng cho mọi bài toán ở cấp Trung cấp trở lên.

## Bước 1: làm rõ câu hỏi

"Khách mua nhiều nhất" có thể là: nhiều **đơn** nhất? nhiều **khách khác nhau** nhất? **doanh thu** cao nhất? Tính cả đơn hủy không? "Tháng" theo ngày đặt hay ngày thanh toán?

Trước khi viết, hãy chốt bằng một câu cụ thể. Ví dụ: *"Với mỗi tháng năm 2025, có bao nhiêu khách khác nhau đặt ít nhất một đơn không bị hủy, tính theo ngày đặt?"*

```tip
Viết câu hỏi đã chốt thành một dòng comment ngay đầu truy vấn (`-- ...`). Người đọc sau (và chính bạn) sẽ biết con số đó đo cái gì.
```

## Bước 2: xác định hạt của kết quả và bảng nguồn

- **Một dòng kết quả là gì?** Một tháng.
- **Cột nào?** `month`, `active_buyers`.
- **Cần bảng nào?** Chỉ `orders` (có `customer_id`, `order_date`, `status`).

Nếu cần thêm bảng, vẽ đường đi khóa ngoại và tự hỏi mỗi JOIN có nhân dòng không.

## Bước 3: viết từ trong ra ngoài, chạy từng bước

Đừng viết cả câu một lần. Bắt đầu bằng dữ liệu thô, kiểm tra, rồi thêm từng lớp:

```sqlrun
-- Bước 3a: xem dữ liệu thô sau khi lọc
SELECT customer_id, order_date, status
FROM orders
WHERE status <> 'cancelled'
ORDER BY order_date
LIMIT 5;
```

```sqlrun
-- @sqlite
-- Bước 3b: thêm cột tháng, gom nhóm, đếm khách khác nhau
SELECT strftime('%Y-%m', order_date) AS month,
       COUNT(DISTINCT customer_id) AS active_buyers,
       COUNT(*) AS orders
FROM orders
WHERE status <> 'cancelled'
GROUP BY month
ORDER BY month;
-- @postgres
-- Bước 3b: thêm cột tháng, gom nhóm, đếm khách khác nhau
SELECT to_char(order_date, 'YYYY-MM') AS month,
       COUNT(DISTINCT customer_id) AS active_buyers,
       COUNT(*) AS orders
FROM orders
WHERE status <> 'cancelled'
GROUP BY month
ORDER BY month;
```

Giữ cột `orders` tạm thời để so sánh: số đơn luôn phải lớn hơn hoặc bằng số khách. Nếu không, có gì đó sai.

## Bước 4: tự kiểm tra kết quả

Một truy vấn chạy không lỗi **chưa chắc** đúng. Vài phép thử nhanh:

1. **Tổng khớp tổng.** Cộng một cột theo nhóm có bằng con số tính trên cả bảng không?
2. **Số dòng hợp lý.** 12 tháng thì có 12 dòng. Nhiều hơn là JOIN nhân dòng, ít hơn là WHERE lọc quá tay.
3. **Thử một trường hợp bằng tay.** Chọn một khách, đếm tay đơn của họ, so với kết quả.
4. **Tìm NULL.** Có nhóm nào tên NULL không? Có cột nào NULL bất ngờ?

```sqlrun
-- Phép thử 1: tổng số đơn theo tháng phải bằng tổng số đơn không hủy
SELECT (SELECT COUNT(*) FROM orders WHERE status <> 'cancelled') AS total_orders,
       SUM(orders) AS sum_by_month
FROM (
  SELECT SUBSTR(CAST(order_date AS TEXT), 1, 7) AS month, COUNT(*) AS orders
  FROM orders
  WHERE status <> 'cancelled'
  GROUP BY SUBSTR(CAST(order_date AS TEXT), 1, 7)
) t;
```

```note
`SUBSTR(CAST(order_date AS TEXT), 1, 7)` là cách cắt tháng chạy được ở cả hai hệ, vì ngày giờ dạng chữ ở cả hai đều bắt đầu bằng `YYYY-MM`. Hữu ích cho các truy vấn kiểm tra nhanh.
```

## Những câu hỏi tự đặt trước khi nộp kết quả

| Câu hỏi | Lỗi nó bắt được |
|---|---|
| JOIN này có nhân dòng không? | tổng bị cộng lặp |
| Cột này có NULL không? | `NOT IN` rỗng, `COUNT` thiếu, nối chuỗi ra NULL |
| Phép chia có phải chia nguyên không? | tỷ lệ ra 0 |
| Khoảng thời gian có bỏ sót ngày cuối không? | thiếu dữ liệu ở biên |
| Có đơn hủy, đơn test cần loại không? | số liệu phồng |
| Thứ tự có phân xử khi bằng nhau không? | `LIMIT` cắt ngẫu nhiên |

## Đọc lỗi và sửa lỗi

Hầu hết lỗi rơi vào vài nhóm. Thông báo của PostgreSQL thường rõ hơn SQLite, nên khi bí, đổi sang PostgreSQL để đọc lỗi:

| Thông báo (PostgreSQL) | Nghĩa |
|---|---|
| `column "x" does not exist` | sai tên cột, hoặc dùng bí danh SELECT trong WHERE |
| `must appear in the GROUP BY clause` | cột thường trộn với tổng hợp |
| `column reference "x" is ambiguous` | hai bảng cùng có cột x, cần ghi `bảng.x` |
| `operator does not exist: date = integer` | so sánh hai kiểu khác nhau |
| `missing FROM-clause entry for table "t"` | dùng bí danh bảng chưa khai báo |

```sqlrun
-- expect-error: chạy để đọc thông báo lỗi
SELECT customer_id, COUNT(*) AS orders
FROM orders o
JOIN customers c ON c.customer_id = o.customer_id
GROUP BY customer_id;
```

Sửa câu trên bằng cách ghi rõ `o.customer_id` ở cả ba chỗ.

## Kiểm tra nhanh

```quiz
{"q": "Truy vấn doanh thu theo tháng trả về 37 dòng cho dữ liệu một năm. Nghi ngờ đầu tiên là gì?", "options": ["Dữ liệu có 37 tháng", "Gom nhóm theo cột sai (ví dụ theo ngày) hoặc JOIN thêm chiều khác", "Hệ quản trị bị lỗi", "Thiếu ORDER BY"], "answer": 1, "explain": "Một năm có 12 tháng. Số dòng sai là dấu hiệu GROUP BY sai hạt."}
```

```quiz
{"q": "Bước nào nên làm trước khi viết truy vấn nhiều bảng?", "options": ["Viết ngay cả câu rồi sửa dần", "Chốt hạt của kết quả và đường đi JOIN", "Thêm DISTINCT cho chắc", "Chọn SELECT * để không thiếu cột"], "answer": 1, "explain": "Biết một dòng kết quả là gì và JOIN qua đâu giúp tránh nhân dòng và tổng hợp sai."}
```

## Tóm tắt

```key
- Chốt câu hỏi thành một câu cụ thể: đo cái gì, lọc gì, theo hạt nào.
- Viết từ trong ra ngoài, chạy và kiểm tra sau mỗi lớp.
- Tự kiểm tra: tổng khớp tổng, số dòng hợp lý, thử tay một trường hợp, tìm NULL.
- Đọc kỹ thông báo lỗi; PostgreSQL thường nói rõ hơn SQLite.
```
