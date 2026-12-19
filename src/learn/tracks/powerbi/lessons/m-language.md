## Mọi nút bấm đều là code M

Mở **Home > Advanced Editor** để thấy toàn bộ query viết bằng M:

```m
let
    Source = Csv.Document(File.Contents("regions.csv"), [Delimiter=","]),
    #"Promoted Headers" = Table.PromoteHeaders(Source),
    #"Filtered Rows" = Table.SelectRows(#"Promoted Headers", each [Region] = "Miền Nam")
in
    #"Filtered Rows"
```

- `let ... in`: phần `let` khai báo các bước, phần `in` cho biết query trả về bước nào (thường là bước cuối).
- Mỗi bước có dạng `Tên = biểu thức`, cách nhau bằng dấu phẩy. Bước cuối **không** có dấu phẩy.
- Tên có dấu cách hoặc ký tự đặc biệt viết `#"Tên bước"`.
- M **phân biệt chữ hoa chữ thường**: `[region]` khác `[Region]`, `table.selectrows` không tồn tại.

## each và dấu gạch dưới

`each [Region] = "Miền Nam"` là cách viết tắt của một hàm một tham số:

```m
(_) => _[Region] = "Miền Nam"
```

`_` là dòng đang xét (một record), `[Region]` là `_[Region]`. Các hàm như `Table.SelectRows`, `Table.AddColumn` gọi hàm này cho từng dòng. Trong `Table.TransformColumns`, `_` là giá trị ô, nên `each Text.Trim(_)` cắt khoảng trắng của từng ô.

```pqrun
let
    Numbers = {1, 2, 3, 4, 5},
    Squares = List.Transform(Numbers, each _ * _),
    Info = [Count = List.Count(Squares), Total = List.Sum(Squares)]
in
    Info
```

Ví dụ trên dùng ba loại giá trị của M: **list** `{...}`, **record** `[Tên = giá trị]` và hàm. Bảng (table) là loại thứ tư bạn đã gặp ở mọi bài.

## Lỗi bước và lỗi ô

| | Lỗi bước | Lỗi ô |
|---|---|---|
| Ví dụ | gọi cột không tồn tại trong `Table.RemoveColumns`, sai tên bước | đổi "1 cái" sang số, chia chữ cho số |
| Hiện ra | cả bước bị lỗi, query dừng | chữ Error trong ô, các ô khác vẫn chạy |
| Cách xem | bấm bước có dấu cảnh báo | bấm vào ô Error |
| Cách xử lý | sửa code của bước | Replace Errors, Remove Errors, hoặc `try ... otherwise` |

```pqrun
let
    Source = #table({"Raw"}, {{"12"}, {"1 cái"}, {"3"}, {null}}),
    #"Added Custom" = Table.AddColumn(Source, "Qty", each try Number.From([Raw]) otherwise null, type nullable number)
in
    #"Added Custom"
```

`try ... otherwise` bắt lỗi của từng ô và thay bằng giá trị dự phòng. Dùng có chủ đích: lỗi bị nuốt mất cũng là dữ liệu bị mất.

## Query folding

Khi nguồn là database (SQL Server, PostgreSQL...), Power Query cố **dịch các bước thành một câu SQL** gửi cho database, thay vì kéo hết dữ liệu về rồi mới lọc. Đó là **query folding**. Lọc dòng, bỏ cột, Group By, Merge thường fold được; Custom Column dùng hàm M đặc biệt, thêm Index, hay mọi bước sau một bước không fold được thì không.

Kiểm tra trong Desktop: chuột phải một bước, nếu **View Native Query** bấm được thì bước đó đã fold. Nguồn tệp CSV và Excel không bao giờ fold, nên trình mô phỏng không có phần này.

```tip
Với nguồn database, đặt các bước lọc và bỏ cột lên đầu, các bước không fold được xuống cuối. Refresh nhanh hơn rất nhiều và bắt buộc phải fold nếu muốn dùng incremental refresh.
```

## Tổ chức query: Reference, Duplicate, Parameters

Chuột phải một query ở khung Queries:

- **Duplicate**: chép toàn bộ các bước sang query mới. Hai query độc lập từ đây.
- **Reference**: tạo query mới có `Source = TênQueryGốc`. Sửa query gốc thì query con cũng nhận thay đổi.

Mẫu tổ chức hay dùng: một query **staging** lấy và làm sạch chung (tắt Enable load để không nạp vào mô hình), các query khác Reference từ nó. Ví dụ Orders sạch là gốc, Reference ra Returns Analysis, Daily Summary.

**Parameters** (Home > Manage Parameters) là giá trị đặt tên dùng lại được trong nhiều query: đường dẫn thư mục, tên server, ngày bắt đầu. Đổi một chỗ, mọi query theo. Incremental refresh dùng hai parameter đặc biệt `RangeStart` và `RangeEnd`.

```quiz
{"q": "Bước `Table.Sort(#\"Filtered Row\", ...)` báo lỗi trong khi bước trước tên là `#\"Filtered Rows\"`. Đây là loại lỗi gì?", "options": ["Lỗi ô", "Lỗi bước", "Lỗi kiểu dữ liệu", "Không phải lỗi"], "answer": 1, "explain": "Tên bước không tồn tại làm cả bước không chạy được: lỗi bước (Expression.Error)."}
```

```quiz
{"q": "Query Sales sạch được dùng làm gốc cho ba query phân tích. Sau này sửa cách làm sạch, muốn cả ba tự cập nhật. Tạo ba query bằng gì?", "options": ["Duplicate", "Reference", "Append", "Copy và Paste code"], "answer": 1, "explain": "Reference trỏ tới query gốc nên luôn nhận các bước mới nhất của nó."}
```

```quiz
{"q": "Trong `Table.AddColumn(T, \"X\", each [A] * 2)`, `each` nghĩa là gì?", "options": ["Lặp mọi cột", "Một hàm nhận một dòng (_) và trả về [A] * 2 cho dòng đó", "Biến toàn cục", "Từ khóa sắp xếp"], "answer": 1, "explain": "each là cách viết tắt của (_) => ..., và [A] là _[A]."}
```

Tham khảo: [Ngôn ngữ M](https://learn.microsoft.com/en-us/powerquery-m/), [Query folding](https://learn.microsoft.com/en-us/power-query/power-query-folding), [Xử lý lỗi](https://learn.microsoft.com/en-us/power-query/dealing-with-errors), [Parameters](https://learn.microsoft.com/en-us/power-query/power-query-query-parameters).
