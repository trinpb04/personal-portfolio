## Ghép kết quả theo chiều dọc

`JOIN` ghép bảng **theo chiều ngang**: thêm cột. Các **phép tập hợp** ghép kết quả của hai truy vấn **theo chiều dọc**: thêm dòng, hoặc so sánh hai tập dòng.

| Phép | Kết quả |
|---|---|
| `UNION` | mọi dòng của cả hai, **loại trùng** |
| `UNION ALL` | mọi dòng của cả hai, giữ nguyên trùng lặp |
| `INTERSECT` | dòng có ở **cả hai** |
| `EXCEPT` | dòng có ở bên trái nhưng **không** có ở bên phải |

## Điều kiện để ghép được

- Hai truy vấn phải có **cùng số cột**.
- Cột ở cùng vị trí phải có **kiểu tương thích** (số với số, chữ với chữ).
- Tên cột của kết quả lấy theo truy vấn **đầu tiên**.

```sqlrun
SELECT full_name, 'khách hàng' AS role FROM customers WHERE city = 'Cần Thơ'
UNION ALL
SELECT full_name, 'nhân viên' FROM employees WHERE title LIKE 'Trưởng%'
ORDER BY role, full_name;
```

`ORDER BY` đặt ở cuối áp dụng cho **toàn bộ** kết quả đã ghép, và chỉ tham chiếu được tên cột của kết quả.

## UNION và UNION ALL

Khách nào **hoạt động** trong tháng 12: có đơn hoặc có sự kiện web?

```sqlrun
SELECT customer_id
FROM orders
WHERE order_date >= '2025-12-01' AND order_date < '2026-01-01'
UNION
SELECT customer_id
FROM web_events
WHERE event_time >= '2025-12-01' AND event_time < '2026-01-01'
ORDER BY customer_id;
```

`UNION` loại trùng nên mỗi khách xuất hiện một lần. `UNION ALL` không loại trùng, **nhanh hơn** (không phải so sánh) và giữ đủ dòng, nên là lựa chọn mặc định khi bạn biết hai tập không trùng hoặc khi muốn đếm tất cả.

```tip
Dùng `UNION ALL` để "chồng" các bảng có cùng cấu trúc, ví dụ dữ liệu từng năm nằm ở các bảng riêng, hoặc để tạo bảng nhỏ ngay trong truy vấn. Chỉ dùng `UNION` khi thật sự cần loại trùng.
```

## INTERSECT: có ở cả hai

Khách vừa mua qua app vừa mua qua web:

```sqlrun
SELECT customer_id FROM orders WHERE channel = 'app'
INTERSECT
SELECT customer_id FROM orders WHERE channel = 'web'
ORDER BY customer_id;
```

## EXCEPT: có ở bên này, không có ở bên kia

Khách có xem hàng trên web nhưng chưa từng có đơn hợp lệ:

```sqlrun
SELECT customer_id FROM web_events
EXCEPT
SELECT customer_id FROM orders WHERE status <> 'cancelled'
ORDER BY customer_id;
```

`EXCEPT` là phép trừ tập hợp, **có thứ tự**: `A EXCEPT B` khác `B EXCEPT A`. Oracle gọi nó là `MINUS`.

```note
Khác với `NOT IN`, các phép tập hợp coi hai NULL là **bằng nhau** khi so sánh dòng. Vì vậy `EXCEPT` không gặp cái bẫy NULL như `NOT IN`.
```

## So sánh hai bảng có giống nhau không

Một mẹo kiểm tra dữ liệu: hai truy vấn được cho là cho cùng kết quả, chạy `EXCEPT` theo cả hai chiều, nếu cả hai ra rỗng thì chúng giống nhau (về tập dòng):

```sqlrun
SELECT 'chỉ ở A' AS side, COUNT(*) AS row_count FROM (
  SELECT order_id FROM orders WHERE status = 'delivered'
  EXCEPT
  SELECT order_id FROM payments
) a
UNION ALL
SELECT 'chỉ ở B', COUNT(*) FROM (
  SELECT order_id FROM payments
  EXCEPT
  SELECT order_id FROM orders WHERE status = 'delivered'
) b;
```

Dòng đầu là số đơn đã giao nhưng chưa có thanh toán; dòng sau là số thanh toán không thuộc đơn đã giao (ví dụ đơn đang giao, đơn trả hàng). Đây chính là ý tưởng **đối soát** dữ liệu.

## Kiểm tra nhanh

```quiz
{"q": "Hai truy vấn lần lượt trả về {1, 2, 2, 3} và {2, 3, 4}. `UNION ALL` cho ra mấy dòng?", "options": ["4", "5", "7", "3"], "answer": 2, "explain": "UNION ALL giữ tất cả: 4 + 3 = 7 dòng."}
```

```quiz
{"q": "Cũng hai tập trên, `A EXCEPT B` cho ra gì?", "options": ["{1}", "{1, 2}", "{4}", "{1, 4}"], "answer": 0, "explain": "Bỏ khỏi A mọi giá trị có trong B (2 và 3), còn lại 1. EXCEPT cũng loại trùng."}
```

```quiz
{"q": "Điều kiện nào là bắt buộc để UNION hai truy vấn?", "options": ["Cùng tên cột", "Cùng số cột và kiểu tương thích theo vị trí", "Cùng bảng nguồn", "Cùng số dòng"], "answer": 1, "explain": "Ghép theo vị trí cột. Tên cột lấy theo truy vấn đầu tiên."}
```

## Tóm tắt

```key
- Phép tập hợp ghép kết quả theo chiều dọc; cần cùng số cột, kiểu tương thích.
- `UNION` loại trùng, `UNION ALL` giữ nguyên và nhanh hơn.
- `INTERSECT` lấy phần chung, `EXCEPT` lấy phần riêng của bên trái.
- `ORDER BY` ở cuối áp dụng cho toàn bộ kết quả ghép.
```
