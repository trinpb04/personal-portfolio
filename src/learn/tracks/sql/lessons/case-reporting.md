## CASE không chỉ để gắn nhãn

Ở cấp Cơ bản, bạn dùng `CASE WHEN` để phân loại từng dòng. Khi đặt `CASE` **bên trong hàm tổng hợp**, nó trở thành công cụ báo cáo mạnh nhất của SQL: đếm có điều kiện, tính tỷ lệ, và xoay dòng thành cột, tất cả trong một lần đọc bảng.

## Đếm có điều kiện

Mẫu: `SUM(CASE WHEN điều_kiện THEN 1 ELSE 0 END)`. Mỗi dòng góp 1 nếu thỏa, 0 nếu không, cộng lại là số dòng thỏa.

```sqlrun
SELECT channel,
       COUNT(*) AS orders,
       SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) AS delivered,
       SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled,
       SUM(CASE WHEN status = 'returned' THEN 1 ELSE 0 END) AS returned
FROM orders
GROUP BY channel
ORDER BY orders DESC;
```

So với cách làm "mỗi trạng thái một truy vấn rồi ghép lại", cách này chỉ đọc bảng một lần và cho kết quả dạng bảng rộng, dễ đưa lên dashboard.

```note
PostgreSQL (và SQLite từ bản 3.30) có cú pháp gọn hơn: `COUNT(*) FILTER (WHERE status = 'delivered')`. Mẫu `SUM(CASE ...)` thì chạy ở mọi hệ, kể cả MySQL và SQL Server.
```

## Tỷ lệ phần trăm

Chia số đếm có điều kiện cho tổng, nhớ `100.0` để tránh chia nguyên:

```sqlrun
SELECT channel,
       COUNT(*) AS orders,
       ROUND(100.0 * SUM(CASE WHEN status = 'returned' THEN 1 ELSE 0 END) / COUNT(*), 1) AS return_rate,
       ROUND(100.0 * SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) / COUNT(*), 1) AS cancel_rate
FROM orders
GROUP BY channel
ORDER BY return_rate DESC;
```

Một mẹo: `AVG(CASE WHEN điều_kiện THEN 1.0 ELSE 0 END)` cho thẳng tỷ lệ (từ 0 tới 1), vì trung bình của các số 0 và 1 chính là tỷ lệ số 1.

```sqlrun
SELECT segment,
       COUNT(*) AS customers,
       ROUND(100 * AVG(CASE WHEN email IS NULL THEN 1.0 ELSE 0 END), 1) AS pct_missing_email
FROM customers
GROUP BY segment;
```

## Cộng có điều kiện

Thay `1` bằng một cột để cộng có điều kiện. Doanh thu hàng hóa chia theo kênh, mỗi kênh một cột:

```sqlrun
SELECT ROUND(SUM(CASE WHEN o.channel = 'web' THEN oi.quantity * oi.unit_price * (1 - oi.discount) ELSE 0 END)) AS web,
       ROUND(SUM(CASE WHEN o.channel = 'app' THEN oi.quantity * oi.unit_price * (1 - oi.discount) ELSE 0 END)) AS app,
       ROUND(SUM(CASE WHEN o.channel = 'store' THEN oi.quantity * oi.unit_price * (1 - oi.discount) ELSE 0 END)) AS store
FROM orders o
JOIN order_items oi ON oi.order_id = o.order_id
WHERE o.status = 'delivered';
```

## Pivot: xoay dòng thành cột

Kết hợp `GROUP BY` theo một chiều và `CASE` theo chiều còn lại là bạn có bảng chéo (pivot). Số đơn theo phương thức thanh toán (dòng) và kênh (cột):

```sqlrun
SELECT p.method,
       SUM(CASE WHEN o.channel = 'web' THEN 1 ELSE 0 END) AS web,
       SUM(CASE WHEN o.channel = 'app' THEN 1 ELSE 0 END) AS app,
       SUM(CASE WHEN o.channel = 'store' THEN 1 ELSE 0 END) AS store,
       COUNT(*) AS total
FROM payments p
JOIN orders o ON o.order_id = p.order_id
GROUP BY p.method
ORDER BY total DESC;
```

```warning
Pivot bằng `CASE` yêu cầu bạn **biết trước** các giá trị sẽ thành cột. Thêm kênh mới thì phải sửa truy vấn. Đó là giới hạn chung của SQL: số cột của kết quả phải cố định khi viết câu lệnh. Pivot động thường làm ở tầng BI (Power BI, Tableau) hoặc pandas.
```

## CASE trong ORDER BY

`CASE` cũng giúp sắp xếp theo một thứ tự nghiệp vụ không phải thứ tự chữ cái:

```sqlrun
SELECT status, COUNT(*) AS orders
FROM orders
GROUP BY status
ORDER BY CASE status
           WHEN 'shipped' THEN 1
           WHEN 'delivered' THEN 2
           WHEN 'returned' THEN 3
           ELSE 4
         END;
```

Dạng `CASE cột WHEN giá_trị THEN ...` (simple CASE) là cách viết gọn khi mọi điều kiện đều là so sánh bằng trên cùng một cột.

## Kiểm tra nhanh

```quiz
{"q": "`SUM(CASE WHEN status = 'returned' THEN 1 END)` (thiếu ELSE) cho kết quả gì với một nhóm không có đơn hoàn trả nào?", "options": ["0", "NULL", "Lỗi", "Số đơn của nhóm"], "answer": 1, "explain": "Thiếu ELSE thì dòng không khớp nhận NULL. SUM toàn NULL ra NULL. Viết ELSE 0 hoặc dùng COUNT(CASE ... THEN 1 END)."}
```

```quiz
{"q": "`AVG(CASE WHEN x > 0 THEN 1.0 ELSE 0 END)` tính gì?", "options": ["Trung bình của x", "Tỷ lệ dòng có x > 0", "Số dòng có x > 0", "Tổng x dương"], "answer": 1, "explain": "Trung bình của một dãy 0 và 1 bằng tỷ lệ số 1."}
```

## Tóm tắt

```key
- `SUM(CASE WHEN ... THEN 1 ELSE 0 END)` đếm có điều kiện, chỉ đọc bảng một lần.
- Tỷ lệ: chia cho `COUNT(*)` với `100.0`, hoặc `AVG(CASE ... 1.0 ELSE 0 END)`.
- `GROUP BY` một chiều + `CASE` chiều kia = bảng pivot; cần biết trước các cột.
- `CASE` trong `ORDER BY` cho thứ tự theo nghiệp vụ.
```
