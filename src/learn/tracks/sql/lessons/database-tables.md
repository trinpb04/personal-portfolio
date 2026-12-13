## Cơ sở dữ liệu là gì

Hãy hình dung một cửa hàng online. Mỗi ngày có khách đăng ký, khách đặt đơn, đơn được thanh toán, hàng được giao. Nếu ghi tất cả vào một file Excel, file đó sẽ phình to rất nhanh, nhiều người cùng sửa sẽ giẫm lên nhau, và chỉ một cú gõ nhầm là số liệu sai mà không ai biết.

**Cơ sở dữ liệu quan hệ** (relational database) giải quyết chuyện đó bằng cách chia dữ liệu thành nhiều **bảng**, mỗi bảng chứa một loại thông tin, và nối các bảng với nhau bằng **khóa**. Phần mềm quản lý các bảng đó gọi là **hệ quản trị cơ sở dữ liệu** (DBMS): PostgreSQL, MySQL, SQLite, SQL Server, Oracle, hay các kho dữ liệu như BigQuery, Snowflake.

**SQL** (Structured Query Language) là ngôn ngữ chung để hỏi các hệ đó. Bạn mô tả *muốn kết quả gì*, hệ quản trị tự quyết định *lấy dữ liệu bằng cách nào*. Đó là lý do SQL ngắn gọn hơn nhiều so với tự viết vòng lặp trong Python.

```note
Mỗi hệ có "phương ngữ" riêng (dialect), nhưng phần lõi giống nhau tới 90%. Trang này cho bạn chạy cùng một câu lệnh trên **SQLite** và **PostgreSQL** để thấy chỗ giống và chỗ khác. Đổi hệ bằng công tắc ở đầu bài.
```

## Bảng, dòng và cột

Một **bảng** giống một sheet có cấu trúc chặt chẽ:

- Mỗi **cột** (column) có tên và **kiểu dữ liệu** cố định: số nguyên, số thực, chữ, ngày tháng.
- Mỗi **dòng** (row) là một bản ghi: một khách hàng, một đơn hàng, một lần thanh toán.
- Mọi dòng trong bảng có cùng tập cột. Ô không có giá trị chứa **NULL**, nghĩa là "không biết" hoặc "không có".

Chạy thử câu lệnh đầu tiên của bạn. Bấm **Chạy**:

```sqlrun
SELECT *
FROM customers
LIMIT 5;
```

Đọc câu lệnh từ trên xuống: *lấy mọi cột (`*`) từ bảng `customers`, chỉ lấy 5 dòng*. (Không có `ORDER BY` thì "5 dòng đầu" là 5 dòng bất kỳ mà hệ đọc được trước; bài **Sắp xếp, giới hạn và loại trùng** sẽ giải thích.) Một vài khách có `email` hoặc `city` hiện chữ NULL: dữ liệu thật luôn có chỗ trống, và bạn sẽ học cách xử lý chúng ở các bài sau.

## Khóa chính và khóa ngoại

Mỗi bảng có một **khóa chính** (primary key): cột mà giá trị không bao giờ trùng, dùng để chỉ đúng một dòng. Trong `customers` đó là `customer_id`, trong `orders` là `order_id`.

Bảng `orders` có cột `customer_id`. Cột này không phải để định danh đơn hàng, mà để **trỏ sang** khách đã đặt đơn đó. Cột trỏ sang khóa chính của bảng khác gọi là **khóa ngoại** (foreign key).

```sqlrun
SELECT order_id, customer_id, order_date, status
FROM orders
ORDER BY order_id
LIMIT 5;
```

Thay vì chép tên, số điện thoại, địa chỉ của khách vào từng đơn, bảng `orders` chỉ giữ một con số `customer_id`. Khách đổi email thì chỉ cần sửa đúng một dòng trong `customers`. Cách tổ chức "mỗi sự thật chỉ ghi ở một nơi" này gọi là **chuẩn hóa** (normalization).

```key
Khóa chính định danh một dòng trong bảng của nó. Khóa ngoại là bản sao của khóa chính bảng khác, dùng để nối hai bảng. Ở cấp Trung cấp, bạn sẽ dùng chúng để JOIN.
```

## Bộ dữ liệu dùng trong khóa học

Mọi ví dụ và bài luyện dùng chung dữ liệu giả lập của một cửa hàng online trong năm 2025:

| Bảng | Một dòng là | Cột đáng chú ý |
|---|---|---|
| `customers` | một khách hàng | `city`, `segment` (regular, vip), `referred_by` (ai giới thiệu) |
| `orders` | một đơn hàng | `customer_id`, `order_date`, `status`, `channel`, `employee_id` |
| `order_items` | một dòng hàng trong đơn | `order_id`, `product_id`, `quantity`, `unit_price`, `discount` |
| `products` | một sản phẩm | `category_id`, `price`, `cost`, `stock`, `is_active` |
| `categories` | một danh mục | `parent_id` (danh mục cha) |
| `payments` | một lần thanh toán | `order_id`, `paid_at`, `method`, `amount` |
| `employees` | một nhân viên | `manager_id` (quản lý trực tiếp) |
| `web_events` | một hành động trên web | `event_time`, `event_type` (view, cart, checkout) |

Xem nhanh số dòng của từng bảng bằng một câu dài hơn một chút. Bạn chưa cần hiểu hết, chỉ cần thấy SQL có thể ghép nhiều kết quả lại với nhau:

```sqlrun
SELECT 'customers' AS table_name, COUNT(*) AS row_count FROM customers
UNION ALL SELECT 'orders', COUNT(*) FROM orders
UNION ALL SELECT 'order_items', COUNT(*) FROM order_items
UNION ALL SELECT 'products', COUNT(*) FROM products
UNION ALL SELECT 'payments', COUNT(*) FROM payments
UNION ALL SELECT 'web_events', COUNT(*) FROM web_events;
```

```tip
Trang **Sân chơi** liệt kê đủ cột, kiểu dữ liệu và mô tả của 8 bảng, kèm nút xem 5 dòng đầu. Mở nó ở một tab riêng khi làm bài để tra cứu.
```

## Kiểu dữ liệu: SQLite và PostgreSQL khác nhau ở đâu

PostgreSQL kiểm tra kiểu rất chặt: `order_date` là `TIMESTAMP`, `signup_date` là `DATE`, `discount` là `NUMERIC(4,2)`. SQLite thì linh hoạt hơn: ngày tháng được lưu dưới dạng chữ `'2025-03-14 09:30:00'`, số thực lưu dạng `REAL`.

Trong phần lớn bài học, sự khác biệt này không ảnh hưởng gì. Nó chỉ lộ ra khi bạn tính toán trên ngày giờ, và bài **Hàm ngày giờ và chuỗi** ở cấp Trung cấp sẽ nói kỹ.

```sqlrun
SELECT customer_id, full_name, signup_date, segment
FROM customers
LIMIT 3;
```

## Kiểm tra nhanh

```quiz
{"q": "Cột `customer_id` trong bảng `orders` đóng vai trò gì?", "options": ["Khóa chính của bảng orders", "Khóa ngoại, trỏ sang khóa chính của bảng customers", "Một cột tính toán tự sinh", "Số thứ tự của đơn trong ngày"], "answer": 1, "explain": "Khóa chính của `orders` là `order_id`. Cột `customer_id` lưu khách đã đặt đơn, trỏ sang `customers.customer_id`."}
```

```quiz
{"q": "Ô chứa NULL trong cột `email` nghĩa là gì?", "options": ["Email là chuỗi rỗng ''", "Email bằng số 0", "Không có hoặc không biết email của khách", "Dữ liệu bị lỗi và cần xóa dòng đó"], "answer": 2, "explain": "NULL là trạng thái \"không có giá trị\", khác với chuỗi rỗng hay số 0. Đây là chuyện bình thường trong dữ liệu thật."}
```

```quiz
{"q": "Vì sao bảng `orders` không chép luôn tên và thành phố của khách vào từng đơn?", "options": ["Vì SQL không cho một bảng có quá 7 cột", "Để mỗi thông tin chỉ ghi ở một nơi, sửa một chỗ là đúng mọi nơi", "Vì tên khách là dữ liệu nhạy cảm", "Để truy vấn luôn chạy nhanh hơn trong mọi trường hợp"], "answer": 1, "explain": "Đó là ý tưởng của chuẩn hóa. Nếu chép tên vào 430 đơn, khách đổi tên thì phải sửa 430 chỗ và rất dễ sót."}
```

## Tóm tắt

```key
- Cơ sở dữ liệu quan hệ chia dữ liệu thành nhiều bảng; mỗi bảng có cột với kiểu cố định và nhiều dòng.
- NULL nghĩa là không có giá trị.
- Khóa chính định danh một dòng; khóa ngoại trỏ sang khóa chính của bảng khác.
- SQL mô tả kết quả bạn muốn; hệ quản trị tự tìm cách lấy dữ liệu.
```
