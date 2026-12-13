## GROUP BY: tổng hợp theo từng nhóm

Bài trước gộp cả bảng thành một dòng. Nhưng câu hỏi thật thường là *theo từng*: số đơn **theo từng** trạng thái, doanh thu **theo từng** kênh. `GROUP BY` chia các dòng thành nhóm có cùng giá trị, rồi chạy hàm tổng hợp **riêng cho mỗi nhóm**:

```sqlrun
SELECT status, COUNT(*) AS orders
FROM orders
GROUP BY status
ORDER BY orders DESC;
```

Hình dung hệ quản trị xếp 430 đơn vào 4 cái rổ theo `status`, rồi đếm từng rổ. Kết quả có **một dòng cho mỗi nhóm**.

## Nhóm theo nhiều cột

```sqlrun
SELECT channel, status, COUNT(*) AS orders
FROM orders
GROUP BY channel, status
ORDER BY channel, orders DESC;
```

Mỗi tổ hợp `(channel, status)` khác nhau là một nhóm.

## Quy tắc vàng của GROUP BY

```key
Mỗi cột trong `SELECT` phải **hoặc** nằm trong `GROUP BY`, **hoặc** nằm trong một hàm tổng hợp.
```

Lý do: một nhóm có nhiều dòng. Cột nằm trong `GROUP BY` thì giống nhau trong cả nhóm, nên hiển thị được. Cột khác thì mỗi dòng một giá trị, hệ không biết chọn giá trị nào, trừ khi bạn bảo nó tổng hợp (`SUM`, `MAX`...).

PostgreSQL bắt buộc quy tắc này. SQLite và MySQL (ở một số chế độ) thì không, và sẽ lặng lẽ trả một giá trị ngẫu nhiên trong nhóm: kết quả "chạy được" nhưng vô nghĩa.

## Nhóm theo biểu thức

Bạn có thể nhóm theo biểu thức, ví dụ gom khách không rõ thành phố vào nhãn riêng:

```sqlrun
SELECT COALESCE(city, 'Chưa rõ') AS city_label,
       COUNT(*) AS customers
FROM customers
GROUP BY COALESCE(city, 'Chưa rõ')
ORDER BY customers DESC, city_label;
```

`COALESCE(a, b)` trả về `a` nếu `a` không NULL, ngược lại trả về `b`. NULL trong `GROUP BY` luôn gộp thành một nhóm, `COALESCE` chỉ đặt cho nhóm đó một cái tên dễ đọc.

## HAVING: lọc nhóm sau khi tổng hợp

`WHERE` lọc **dòng** trước khi gom nhóm, nên nó không biết gì về `COUNT(*)` hay `SUM(...)`. Muốn lọc theo kết quả tổng hợp, dùng `HAVING`:

```sqlrun
SELECT customer_id, COUNT(*) AS orders
FROM orders
WHERE status <> 'cancelled'
GROUP BY customer_id
HAVING COUNT(*) >= 12
ORDER BY orders DESC, customer_id;
```

Đọc câu trên theo thứ tự thực thi: bỏ đơn hủy (`WHERE`), gom theo khách (`GROUP BY`), đếm, giữ nhóm có từ 12 đơn (`HAVING`), sắp xếp.

```tip
Điều kiện nào lọc được trên từng dòng thì đặt vào `WHERE`, không đặt vào `HAVING`. Lọc sớm nghĩa là gom ít dòng hơn, nhanh hơn và rõ ý hơn.
```

## Thứ tự thực thi của một câu SELECT

Bạn **viết** theo thứ tự `SELECT, FROM, WHERE, GROUP BY, HAVING, ORDER BY, LIMIT`, nhưng hệ quản trị **thực hiện** theo thứ tự khác:

| Bước | Mệnh đề | Làm gì |
|---|---|---|
| 1 | `FROM` (và `JOIN`) | lấy các bảng nguồn |
| 2 | `WHERE` | lọc từng dòng |
| 3 | `GROUP BY` | gom nhóm |
| 4 | `HAVING` | lọc nhóm |
| 5 | `SELECT` | tính các cột, đặt bí danh |
| 6 | `DISTINCT` | loại trùng |
| 7 | `ORDER BY` | sắp xếp |
| 8 | `LIMIT` / `OFFSET` | cắt kết quả |

Bảng này giải thích hầu hết các lỗi "khó hiểu":

- Không dùng được bí danh của `SELECT` trong `WHERE` vì `WHERE` (bước 2) chạy trước `SELECT` (bước 5).
- Dùng được bí danh trong `ORDER BY` vì `ORDER BY` (bước 7) chạy sau.
- `WHERE COUNT(*) > 5` lỗi vì lúc `WHERE` chạy, chưa có nhóm nào để đếm.

```note
SQLite và một số hệ khác nới lỏng quy tắc, cho phép dùng bí danh trong `GROUP BY` hay `HAVING`. PostgreSQL cho phép bí danh trong `GROUP BY` nhưng không trong `HAVING`. Viết theo chuẩn (lặp lại biểu thức) thì chạy được ở mọi nơi.
```

## Ví dụ tổng hợp

Doanh thu và số đơn theo kênh, chỉ tính đơn đã giao, chỉ giữ kênh có hơn 50 đơn:

```sqlrun
SELECT o.channel,
       COUNT(DISTINCT o.order_id) AS orders,
       ROUND(SUM(oi.quantity * oi.unit_price * (1 - oi.discount))) AS revenue
FROM orders o
JOIN order_items oi ON oi.order_id = o.order_id
WHERE o.status = 'delivered'
GROUP BY o.channel
HAVING COUNT(DISTINCT o.order_id) > 50
ORDER BY revenue DESC;
```

Câu này dùng `JOIN` để lấy dòng hàng của từng đơn; bạn sẽ học kỹ ở cấp Trung cấp. Hãy để ý cấu trúc: lọc, gom, lọc nhóm, sắp xếp.

## Kiểm tra nhanh

```quiz
{"q": "Câu nào lỗi trong PostgreSQL?", "options": ["SELECT status, COUNT(*) FROM orders GROUP BY status", "SELECT status, channel, COUNT(*) FROM orders GROUP BY status", "SELECT status, MAX(order_date) FROM orders GROUP BY status", "SELECT COUNT(*) FROM orders"], "answer": 1, "explain": "channel không nằm trong GROUP BY và không nằm trong hàm tổng hợp."}
```

```quiz
{"q": "Muốn giữ các khách có tổng chi tiêu trên 10 triệu, đặt điều kiện ở đâu?", "options": ["WHERE SUM(amount) > 10000000", "HAVING SUM(amount) > 10000000", "ORDER BY SUM(amount) > 10000000", "GROUP BY SUM(amount) > 10000000"], "answer": 1, "explain": "Điều kiện trên kết quả tổng hợp của nhóm phải đặt ở HAVING."}
```

```quiz
{"q": "Vì sao `SELECT price * 2 AS p2 FROM products WHERE p2 > 100` lỗi trong PostgreSQL?", "options": ["Vì không được nhân trong SELECT", "Vì WHERE chạy trước SELECT nên chưa biết p2", "Vì thiếu GROUP BY", "Vì AS chỉ dùng được với hàm tổng hợp"], "answer": 1, "explain": "Bí danh được tạo ở bước SELECT, sau WHERE. Viết lại thành WHERE price * 2 > 100."}
```

## Tóm tắt

```key
- `GROUP BY` chia dòng thành nhóm; hàm tổng hợp chạy riêng cho từng nhóm.
- Mỗi cột trong `SELECT` phải nằm trong `GROUP BY` hoặc trong hàm tổng hợp.
- `WHERE` lọc dòng trước khi gom, `HAVING` lọc nhóm sau khi gom.
- Thứ tự thực thi: FROM, WHERE, GROUP BY, HAVING, SELECT, DISTINCT, ORDER BY, LIMIT.
```
