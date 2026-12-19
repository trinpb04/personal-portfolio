## Append: nối dòng

Mỗi tháng phần mềm bán hàng xuất một tệp. **Home > Append Queries** nối dòng của các bảng có cùng cấu trúc, giống `UNION ALL` trong SQL.

- **Append Queries**: thêm bước vào query đang chọn.
- **Append Queries as New**: tạo query mới, hai query gốc giữ nguyên. Thường chọn cách này.

Cột được khớp **theo tên**, không theo vị trí. Cột chỉ có ở một bảng sẽ là null ở các dòng của bảng kia.

```pqrun
// query: Jan
let
    Source = Csv.Document(File.Contents("orders_2025_01.csv"),[Delimiter=",", Columns=9, Encoding=65001, QuoteStyle=QuoteStyle.None]),
    #"Promoted Headers" = Table.PromoteHeaders(Source, [PromoteAllScalars=true])
in
    #"Promoted Headers"
// query: Feb
let
    Source = Csv.Document(File.Contents("orders_2025_02.csv"),[Delimiter=",", Columns=9, Encoding=65001, QuoteStyle=QuoteStyle.None]),
    #"Promoted Headers" = Table.PromoteHeaders(Source, [PromoteAllScalars=true])
in
    #"Promoted Headers"
// query: Orders
let
    Source = Table.Combine({Jan, Feb}),
    #"Counted" = Table.Group(Source, {"Status"}, {{"Lines", each Table.RowCount(_), Int64.Type}})
in
    #"Counted"
```

```tip
Trong Power BI Desktop thật, khi có cả thư mục tệp cùng cấu trúc, dùng **Get data > Folder > Combine**: Power Query tự nối mọi tệp trong thư mục, tháng sau chỉ cần thả tệp mới vào và Refresh. Trình mô phỏng chưa có nguồn Folder nên ta dùng Append.
```

## Merge: ghép cột từ bảng khác

**Home > Merge Queries** giống `JOIN` trong SQL: chọn bảng thứ hai, bấm vào cột khóa ở cả hai bảng (chọn nhiều cột theo cùng thứ tự nếu khóa gồm nhiều cột), chọn kiểu join.

Kết quả là một cột mới chứa **bảng con** các dòng khớp (ô hiện chữ Table). Bấm nút mở rộng ở tiêu đề cột đó (**Expand**) để chọn các cột cần lấy ra.

| Join Kind | Giữ lại | Tương đương SQL |
|---|---|---|
| Left Outer | mọi dòng bảng đầu, kèm dòng khớp | LEFT JOIN |
| Right Outer | mọi dòng bảng hai, kèm dòng khớp | RIGHT JOIN |
| Full Outer | mọi dòng cả hai | FULL JOIN |
| Inner | chỉ dòng khớp | INNER JOIN |
| Left Anti | dòng bảng đầu **không** khớp | NOT EXISTS |
| Right Anti | dòng bảng hai không khớp | NOT EXISTS phía kia |

```pqrun
// query: Returns
let
    Source = Csv.Document(File.Contents("returns.csv"),[Delimiter=",", Columns=3, Encoding=65001, QuoteStyle=QuoteStyle.None]),
    #"Promoted Headers" = Table.PromoteHeaders(Source, [PromoteAllScalars=true]),
    #"Changed Type" = Table.TransformColumnTypes(#"Promoted Headers",{{"OrderID", Int64.Type}, {"ReturnDate", type date}})
in
    #"Changed Type"
// query: Orders
let
    Source = Csv.Document(File.Contents("orders_2025_02.csv"),[Delimiter=",", Columns=9, Encoding=65001, QuoteStyle=QuoteStyle.None]),
    #"Promoted Headers" = Table.PromoteHeaders(Source, [PromoteAllScalars=true]),
    #"Changed Type" = Table.TransformColumnTypes(#"Promoted Headers",{{"OrderID", Int64.Type}}),
    #"Merged Queries" = Table.NestedJoin(#"Changed Type", {"OrderID"}, Returns, {"OrderID"}, "Returns", JoinKind.Inner),
    #"Expanded Returns" = Table.ExpandTableColumn(#"Merged Queries", "Returns", {"ReturnDate", "Reason"}, {"ReturnDate", "Reason"})
in
    #"Expanded Returns"
```

## Kiểm tra số dòng khớp

Hộp thoại Merge hiện dòng **"The selection matches X of Y rows from the first table"**. Đây là cách kiểm tra nhanh nhất:

- Khớp ít hơn mong đợi: khóa chưa sạch (hoa thường, khoảng trắng, kiểu số với kiểu chữ).
- Sau Expand số dòng **tăng lên**: bảng thứ hai có khóa trùng, mỗi dòng bảng đầu khớp nhiều dòng.

```mistake
title: Ghép theo khóa chưa làm sạch
Merge so khớp chính xác từng ký tự, phân biệt hoa thường và khoảng trắng. "Hà Nội " (có dấu cách cuối) không khớp "Hà Nội". Cột số kiểu Whole Number cũng không khớp cột cùng số nhưng kiểu Text. Làm sạch và đặt cùng kiểu cho cả hai cột khóa trước khi Merge.
```

## Merge hay quan hệ trong mô hình?

Muốn hiện tên sản phẩm cạnh doanh thu, bạn có hai cách: Merge cột ProductName vào bảng đơn hàng, hoặc để Products là bảng riêng và nối bằng **quan hệ** trong Model view. Với Power BI, cách thứ hai thường tốt hơn: bảng fact gọn, thuộc tính sản phẩm nằm một chỗ, dùng chung cho mọi bảng fact. Merge hợp khi cần **lọc** (Left Anti, Inner) hoặc gộp thông tin vào một dimension (ví dụ thêm Region vào Customers).

```quiz
{"q": "Muốn tìm các đơn tháng 2 không bị trả hàng, dùng kiểu join nào giữa Orders (bảng đầu) và Returns?", "options": ["Inner", "Left Outer", "Left Anti", "Full Outer"], "answer": 2, "explain": "Left Anti giữ các dòng của bảng đầu không có dòng khớp ở bảng thứ hai."}
```

```quiz
{"q": "Merge Customers với Regions theo City chỉ khớp 60 trên 140 dòng. Nguyên nhân khả dĩ nhất?", "options": ["Regions thiếu dòng", "City trong Customers viết không thống nhất (hoa thường, khoảng trắng)", "Merge chỉ khớp tối đa 60 dòng", "Phải dùng Inner"], "answer": 1, "explain": "Khóa chưa chuẩn hóa là lý do phổ biến nhất. Trim, Capitalize Each Word và Replace Values trước rồi Merge lại."}
```

Tham khảo: [Append queries](https://learn.microsoft.com/en-us/power-query/append-queries), [Merge queries overview](https://learn.microsoft.com/en-us/power-query/merge-queries-overview), [Left anti join](https://learn.microsoft.com/en-us/power-query/merge-queries-left-anti).
