## Bảng rộng và bảng dài

Phòng kế hoạch gửi chỉ tiêu dạng **rộng**: mỗi tháng một cột.

| Category | 2025-01 | 2025-02 | ... | 2025-12 |
|---|---|---|---|---|
| Thời trang | 14.000.000 | 6.000.000 | ... | 25.000.000 |

Dễ đọc, nhưng trong Power BI bạn không thể lọc "tháng 3" hay nối với bảng Date, vì tháng nằm ở **tên cột** chứ không ở **giá trị**. Mô hình cần dạng **dài**: mỗi dòng là một tổ hợp ngành hàng và tháng.

| Category | Month | Target |
|---|---|---|
| Thời trang | 2025-01 | 14.000.000 |
| Thời trang | 2025-02 | 6.000.000 |

## Unpivot

Chọn các cột **giữ nguyên** (ở đây là Category) rồi **Transform > Unpivot Columns > Unpivot Other Columns**. Tên các cột còn lại thành giá trị của cột **Attribute**, nội dung ô thành cột **Value**.

```pqrun
let
    Source = Excel.Workbook(File.Contents("targets_2025.xlsx"), null, true),
    Targets_Sheet = Source{[Item="Targets",Kind="Sheet"]}[Data],
    #"Promoted Headers" = Table.PromoteHeaders(Targets_Sheet, [PromoteAllScalars=true]),
    #"Unpivoted Other Columns" = Table.UnpivotOtherColumns(#"Promoted Headers", {"Category"}, "Attribute", "Value"),
    #"Renamed Columns" = Table.RenameColumns(#"Unpivoted Other Columns",{{"Attribute", "Month"}, {"Value", "Target"}})
in
    #"Renamed Columns"
```

| Nút | M sinh ra | Khi nguồn thêm cột mới |
|---|---|---|
| Unpivot Other Columns (chọn cột giữ) | `Table.UnpivotOtherColumns` với cột giữ | cột mới tự được unpivot |
| Unpivot Columns (chọn cột tháng) | cũng là `UnpivotOtherColumns`, ghi các cột **không** chọn | cột mới tự được unpivot |
| Unpivot Only Selected Columns | `Table.Unpivot` với cột đã chọn | cột mới bị bỏ qua |

```key
Thấy dữ liệu có thông tin nằm trong tên cột (tháng, năm, kênh, chỉ số), hãy nghĩ ngay tới Unpivot. Đây là thao tác "biến bảng cho người đọc thành bảng cho mô hình" quan trọng nhất.
```

## Pivot

Pivot làm ngược lại: mỗi giá trị khác nhau của một cột trở thành một cột mới. Chọn cột chứa tên cột mới, **Transform > Pivot Column**, chọn Values Column và hàm gộp.

```pqrun
let
    Source = Csv.Document(File.Contents("orders_2025_02.csv"),[Delimiter=",", Columns=9, Encoding=65001, QuoteStyle=QuoteStyle.None]),
    #"Promoted Headers" = Table.PromoteHeaders(Source, [PromoteAllScalars=true]),
    #"Changed Type" = Table.TransformColumnTypes(#"Promoted Headers",{{"Quantity", Int64.Type}}),
    #"Removed Other Columns" = Table.SelectColumns(#"Changed Type",{"Status", "Channel", "Quantity"}),
    #"Pivoted Column" = Table.Pivot(#"Removed Other Columns", List.Distinct(#"Removed Other Columns"[Channel]), "Channel", "Quantity", List.Sum)
in
    #"Pivoted Column"
```

```warning
Pivot dùng **mọi cột còn lại** làm khóa dòng. Quên bỏ cột OrderID trước khi pivot thì mỗi đơn vẫn là một dòng, kết quả gần như không gộp được gì. Luôn giữ lại đúng cột khóa, cột tên và cột giá trị.
```

Trong Power BI, bạn hiếm khi cần Pivot ở Power Query: visual **Matrix** đã trình bày dạng rộng từ dữ liệu dài. Pivot hữu ích khi nguồn ghi dạng thuộc tính / giá trị (mỗi dòng một thuộc tính) và bạn cần mỗi thuộc tính một cột.

```quiz
{"q": "Bảng có cột Product và 12 cột Jan...Dec. Để mỗi dòng là một sản phẩm trong một tháng, làm gì?", "options": ["Chọn Product > Unpivot Other Columns", "Chọn Product > Pivot Column", "Transpose", "Group By Product"], "answer": 0, "explain": "Giữ Product, đưa 12 cột tháng xuống thành hai cột Attribute (tháng) và Value."}
```

```quiz
{"q": "Vì sao nên chọn cột giữ rồi Unpivot Other Columns thay vì chọn 12 cột tháng rồi Unpivot Only Selected Columns?", "options": ["Chạy nhanh hơn", "Năm sau thêm cột tháng mới, query vẫn unpivot đủ", "Tên cột đẹp hơn", "Không khác gì"], "answer": 1, "explain": "Unpivot Only Selected ghi cứng danh sách cột. Cột mới xuất hiện ở nguồn sẽ bị bỏ qua mà không báo lỗi."}
```

Tham khảo: [Unpivot columns](https://learn.microsoft.com/en-us/power-query/unpivot-column), [Pivot columns](https://learn.microsoft.com/en-us/power-query/pivot-columns).
