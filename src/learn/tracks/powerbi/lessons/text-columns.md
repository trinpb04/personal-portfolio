## Chữ gõ tay luôn lộn xộn

Cột City của tệp khách hàng có đủ kiểu: `hà nội`, `HÀ NỘI`, `Hà Nội ` (dấu cách cuối), `tp.hcm`, `Tp.HCM `. Với con người đó là một thành phố, với Power BI đó là năm giá trị khác nhau: biểu đồ sẽ có năm cột, và ghép với bảng miền sẽ trượt.

Các thao tác ở **Transform > Format** (hoặc chuột phải tiêu đề > Transform):

| Nút | Làm gì | M |
|---|---|---|
| lowercase / UPPERCASE | đổi hoa thường | `Text.Lower` / `Text.Upper` |
| Capitalize Each Word | viết hoa chữ đầu mỗi từ | `Text.Proper` |
| Trim | bỏ khoảng trắng ở đầu và cuối | `Text.Trim` |
| Clean | bỏ ký tự điều khiển không in được | `Text.Clean` |

```pqrun
let
    Source = Csv.Document(File.Contents("customers.csv"),[Delimiter=",", Columns=6, Encoding=65001, QuoteStyle=QuoteStyle.None]),
    #"Promoted Headers" = Table.PromoteHeaders(Source, [PromoteAllScalars=true]),
    #"Trimmed Text" = Table.TransformColumns(#"Promoted Headers",{{"City", Text.Trim, type text}}),
    #"Capitalized Each Word" = Table.TransformColumns(#"Trimmed Text",{{"City", Text.Proper, type text}}),
    #"Grouped Rows" = Table.Group(#"Capitalized Each Word", {"City"}, {{"Customers", each Table.RowCount(_), Int64.Type}})
in
    #"Grouped Rows"
```

Bước cuối đếm số khách mỗi thành phố để kiểm tra. Chạy rồi bấm qua từng bước: sau Trim còn bao nhiêu giá trị khác nhau, sau Capitalize còn bao nhiêu? `Tp.Hcm` vẫn cần một bước thay thế.

## Replace Values

**Transform > Replace Values**: tìm một giá trị và thay bằng giá trị khác trong các cột đang chọn.

- Với cột chữ, mặc định thay **chuỗi con**: thay `a` bằng `b` sẽ đổi mọi chữ a trong ô. Tick **Match entire cell contents** để chỉ thay khi cả ô bằng đúng giá trị tìm.
- Với cột số hoặc ngày, luôn thay cả giá trị.
- Gõ `null` để tìm hoặc thay ô rỗng.

```warning
Thay chuỗi con dễ gây hậu quả ngoài ý muốn: thay "Hà" bằng "Hà Nội" sẽ biến "Hà Nội" thành "Hà Nội Nội". Khi muốn chuẩn hóa cả ô, hãy bật Match entire cell contents.
```

## Split Column

**Split Column > By Delimiter** tách một cột thành nhiều cột theo dấu phân cách:

- **Each occurrence**: tách ở mọi vị trí, ra Tên.1, Tên.2, Tên.3...
- **Left-most / Right-most**: chỉ tách ở dấu đầu tiên hoặc cuối cùng, luôn ra 2 cột.

Sau khi tách, Power Query tự thêm bước Changed Type cho các cột mới, giống sau Promote Headers.

```pqrun
let
    Source = Excel.Workbook(File.Contents("products.xlsx"), null, true),
    Products_Sheet = Source{[Item="Products",Kind="Sheet"]}[Data],
    #"Promoted Headers" = Table.PromoteHeaders(Products_Sheet, [PromoteAllScalars=true]),
    #"Split Column by Delimiter" = Table.SplitColumn(#"Promoted Headers", "Category - Subcategory", Splitter.SplitTextByDelimiter(" - ", QuoteStyle.Csv), {"Category", "Subcategory"})
in
    #"Split Column by Delimiter"
```

```tip
Trong code M, danh sách tên cột cuối cùng quyết định tên cột mới. Sửa thẳng ở đây thay vì thêm bước Renamed Columns cũng được.
```

## Fill Down

Báo cáo Excel hay để trống các ô lặp lại: tên miền chỉ ghi ở dòng đầu của nhóm. **Transform > Fill > Down** thay mỗi ô null bằng giá trị gần nhất phía trên. M: `Table.FillDown`.

```note
Fill Down chỉ điền ô **null**. Ô chứa chuỗi rỗng "" không được điền. Nếu dữ liệu nguồn dùng chuỗi rỗng, thêm bước Replace Values: tìm ô trống, thay bằng null, rồi mới Fill Down.
```

```quiz
{"q": "Sau Trim và Capitalize Each Word, giá trị 'TP.HCM' thành gì?", "options": ["TP.HCM", "Tp.hcm", "Tp.Hcm", "Tp.HCM"], "answer": 2, "explain": "Text.Proper viết hoa chữ cái đầu sau mỗi ký tự không phải chữ (dấu cách, dấu chấm) và viết thường phần còn lại, nên ra Tp.Hcm. Cần thêm một bước Replace Values."}
```

```quiz
{"q": "Cột Miền có 'Miền Bắc' ở dòng đầu nhóm và null ở các dòng dưới. Thao tác nào điền đúng?", "options": ["Fill Up", "Fill Down", "Replace Values null thành Miền Bắc", "Remove Empty"], "answer": 1, "explain": "Fill Down lấy giá trị phía trên điền xuống các ô null. Replace Values sẽ điền Miền Bắc cho cả các nhóm miền khác."}
```

Tham khảo: [Text functions trong M](https://learn.microsoft.com/en-us/powerquery-m/text-functions), [Replace values](https://learn.microsoft.com/en-us/power-query/replace-values), [Split columns by delimiter](https://learn.microsoft.com/en-us/power-query/split-columns-delimiter), [Fill values](https://learn.microsoft.com/en-us/power-query/fill-values-column).
