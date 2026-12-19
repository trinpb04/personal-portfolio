## Custom Column

**Add Column > Custom Column** mở hộp thoại để viết công thức M cho từng dòng. Gọi cột bằng `[Tên cột]`, bấm tên cột ở danh sách bên phải để chèn cho nhanh.

```pqrun
let
    Source = Csv.Document(File.Contents("orders_2025_02.csv"),[Delimiter=",", Columns=9, Encoding=65001, QuoteStyle=QuoteStyle.None]),
    #"Promoted Headers" = Table.PromoteHeaders(Source, [PromoteAllScalars=true]),
    #"Changed Type with Locale" = Table.TransformColumnTypes(#"Promoted Headers", {{"OrderDate", type date}, {"Quantity", Int64.Type}, {"UnitPrice", Int64.Type}, {"Discount", Percentage.Type}}, "vi-VN"),
    #"Added Custom" = Table.AddColumn(#"Changed Type with Locale", "LineAmount", each [Quantity] * [UnitPrice] * (1 - [Discount]), type number)
in
    #"Added Custom"
```

Một số phép hay dùng trong công thức:

| Muốn | Viết |
|---|---|
| nối chữ | `[FirstName] & " " & [LastName]` |
| số thành chữ | `Text.From([Quantity])` |
| làm tròn | `Number.Round([LineAmount], 0)` |
| điều kiện | `if [Quantity] >= 3 then "Sỉ" else "Lẻ"` |
| xử lý lỗi | `try Number.From([Quantity]) otherwise null` |

```mistake
title: Quên đặt kiểu cho cột mới
Nếu không chọn Data type, cột mới có kiểu Any (biểu tượng ABC/123). Khi nạp vào mô hình, Power BI coi nó như chữ: không Sum được, không định dạng tiền được. Luôn chọn kiểu trong hộp thoại, hoặc thêm bước Change Type ngay sau.
```

## Conditional Column

**Add Column > Conditional Column** là giao diện cho `if ... then ... else if ...`. Các mệnh đề được xét từ trên xuống, gặp mệnh đề đúng đầu tiên thì dừng, nên sắp mệnh đề từ hẹp tới rộng (hoặc theo ngưỡng tăng dần).

```pqrun
let
    Source = Excel.Workbook(File.Contents("products.xlsx"), null, true),
    Products_Sheet = Source{[Item="Products",Kind="Sheet"]}[Data],
    #"Promoted Headers" = Table.PromoteHeaders(Products_Sheet, [PromoteAllScalars=true]),
    #"Added Conditional Column" = Table.AddColumn(#"Promoted Headers", "Margin", each if [UnitCost] / [ListPrice] < 0.5 then "Cao" else if [UnitCost] / [ListPrice] < 0.65 then "Vừa" else "Thấp", type text)
in
    #"Added Conditional Column"
```

Hộp thoại Conditional Column chỉ so sánh một cột với một giá trị. Điều kiện phức tạp hơn (như tỉ lệ ở trên) phải viết bằng Custom Column.

## Cột từ ngày

Chọn một cột Date rồi **Add Column > Date**: Year, Quarter of Year, Month, Name of Month, Day, Name of Day, Start of Month, End of Month, Week of Year. Mỗi nút sinh một bước `Table.AddColumn` với hàm `Date.*` tương ứng. Tab Transform có các nút cùng tên nhưng **thay** cột cũ thay vì thêm cột mới.

## Cột trong Power Query hay cột tính toán DAX?

Cả hai đều tạo cột mới, nhưng:

| | Cột Power Query | Cột tính toán DAX |
|---|---|---|
| Tính lúc | refresh, trước khi nạp | sau khi nạp, trong mô hình |
| Nén dữ liệu | tốt hơn | kém hơn một chút |
| Dùng được dữ liệu bảng khác qua quan hệ | không (phải Merge) | có (RELATED) |
| Tái sử dụng cho Dataflow, nguồn khác | có | không |

Lời khuyên phổ biến trong cộng đồng Power BI: biến đổi càng sớm càng tốt, càng gần nguồn càng tốt. Cột cố định theo từng dòng (thành tiền, nhóm giá) nên làm ở Power Query. Con số tổng hợp thay đổi theo bộ lọc (doanh thu, tỉ lệ) phải là **measure** DAX, không phải cột.

```quiz
{"q": "Custom Column = [Quantity] * [UnitPrice] mà không chọn Data type. Cột mới có kiểu gì?", "options": ["Decimal Number", "Whole Number", "Any", "Text"], "answer": 2, "explain": "Power Query không tự suy kiểu cho cột tính. Cột Any bị Power BI coi như chữ khi nạp vào mô hình."}
```

```quiz
{"q": "Doanh thu theo tháng (thay đổi khi người xem chọn slicer) nên làm bằng gì?", "options": ["Custom Column trong Power Query", "Conditional Column", "Measure DAX", "Group By trong Power Query"], "answer": 2, "explain": "Giá trị phụ thuộc bộ lọc của người xem phải tính lúc xem, tức là measure. Power Query chỉ chạy lúc refresh."}
```

Tham khảo: [Add a custom column](https://learn.microsoft.com/en-us/power-query/add-custom-column), [Add a conditional column](https://learn.microsoft.com/en-us/power-query/add-conditional-column), [Date functions trong M](https://learn.microsoft.com/en-us/powerquery-m/date-functions).
