## Group By

**Transform > Group By** gom các dòng có cùng giá trị ở cột nhóm, rồi tính tổng hợp cho mỗi nhóm, giống `GROUP BY` trong SQL. Kết quả chỉ còn cột nhóm và cột tổng hợp.

- **Basic**: một cột nhóm, một phép tổng hợp.
- **Advanced**: nhiều cột nhóm, nhiều phép tổng hợp.

| Operation | Tính gì |
|---|---|
| Sum, Average, Median, Min, Max | trên một cột số |
| Count Rows | số dòng trong nhóm |
| Count Distinct Rows | số dòng khác nhau trong nhóm |
| All Rows | giữ cả bảng con của nhóm (để xử lý tiếp) |

```pqrun
let
    Source = Csv.Document(File.Contents("orders_2025_02.csv"),[Delimiter=",", Columns=9, Encoding=65001, QuoteStyle=QuoteStyle.None]),
    #"Promoted Headers" = Table.PromoteHeaders(Source, [PromoteAllScalars=true]),
    #"Changed Type with Locale" = Table.TransformColumnTypes(#"Promoted Headers", {{"Quantity", Int64.Type}, {"UnitPrice", Int64.Type}, {"Discount", Percentage.Type}}, "vi-VN"),
    #"Added Custom" = Table.AddColumn(#"Changed Type with Locale", "LineAmount", each [Quantity] * [UnitPrice] * (1 - [Discount]), type number),
    #"Grouped Rows" = Table.Group(#"Added Custom", {"Channel"}, {{"Lines", each Table.RowCount(_), Int64.Type}, {"Revenue", each List.Sum([LineAmount]), type nullable number}, {"AvgLine", each List.Average([LineAmount]), type nullable number}})
in
    #"Grouped Rows"
```

Đọc code: `each Table.RowCount(_)` chạy cho mỗi nhóm, `_` là bảng con của nhóm đó; `[LineAmount]` là cột LineAmount của bảng con, tức một danh sách số.

## Khi nào nên Group By ở Power Query

Group By làm mất chi tiết: sau khi gom theo kênh, bạn không còn lọc theo ngày hay sản phẩm được nữa. Trong Power BI, việc tổng hợp nên để **measure** DAX: dữ liệu giữ ở mức chi tiết, visual tự cộng theo bất kỳ chiều nào người xem chọn.

Group By ở Power Query hợp lý khi:

- Dữ liệu nguồn quá chi tiết so với nhu cầu (log từng giây, chỉ cần theo ngày) và cần giảm dung lượng.
- Cần một bảng dimension từ bảng fact, ví dụ danh sách khách kèm ngày mua đầu tiên.
- Cần một bước trung gian, ví dụ lấy dòng mới nhất của mỗi nhóm bằng All Rows.

```key
Mặc định giữ dữ liệu ở mức chi tiết nhất có ý nghĩa và để DAX tổng hợp. Chỉ Group By ở Power Query khi có lý do về dung lượng hoặc cần một bảng mới.
```

```quiz
{"q": "Sau Group By theo Channel với Sum Quantity, bảng còn những cột nào?", "options": ["Mọi cột cũ và thêm cột tổng", "Chỉ Channel và cột tổng", "Chỉ cột tổng", "Channel, OrderID và cột tổng"], "answer": 1, "explain": "Group By chỉ giữ cột nhóm và các cột tổng hợp, mọi cột khác bị gộp mất."}
```

```quiz
{"q": "Báo cáo cần doanh thu theo kênh, theo tháng và theo sản phẩm, người xem tự chọn. Nên làm gì?", "options": ["Group By sẵn ba bảng ở Power Query", "Giữ bảng đơn hàng chi tiết, viết measure doanh thu", "Pivot theo kênh", "Group By theo tháng"], "answer": 1, "explain": "Một measure trên bảng chi tiết trả lời được mọi cách cắt. Bảng đã Group By chỉ trả lời đúng một câu hỏi."}
```

Tham khảo: [Group by](https://learn.microsoft.com/en-us/power-query/group-by), [Table.Group](https://learn.microsoft.com/en-us/powerquery-m/table-group).
