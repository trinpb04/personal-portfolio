## Bỏ cột không dùng

Mỗi cột nạp vào mô hình đều tốn bộ nhớ và làm danh sách field dài thêm. Nguyên tắc: **chỉ giữ cột thật sự dùng**.

- **Remove Columns**: chọn cột cần bỏ, bấm Remove. M: `Table.RemoveColumns`.
- **Remove Other Columns** (hoặc Home > Choose Columns): chọn cột cần giữ. M: `Table.SelectColumns`.

```tip
Remove Other Columns an toàn hơn khi nguồn hay thêm cột mới: query luôn chỉ lấy đúng các cột đã chọn, cột mới xuất hiện ở nguồn không tự lọt vào mô hình.
```

## Lọc dòng

Bấm mũi tên ở tiêu đề cột để mở bảng lọc: sắp xếp, Remove Empty, danh sách giá trị để tick, và **Text Filters / Number Filters / Date Filters** cho điều kiện như "bắt đầu bằng", "lớn hơn hoặc bằng".

```pqrun
let
    Source = Excel.Workbook(File.Contents("products.xlsx"), null, true),
    Products_Sheet = Source{[Item="Products",Kind="Sheet"]}[Data],
    #"Promoted Headers" = Table.PromoteHeaders(Products_Sheet, [PromoteAllScalars=true]),
    #"Filtered Rows" = Table.SelectRows(#"Promoted Headers", each [Active] = "Có" and [ListPrice] >= 500000)
in
    #"Filtered Rows"
```

`each [Active] = "Có"` đọc là: với mỗi dòng, giữ lại nếu cột Active bằng "Có". Phần `each` sẽ được giải thích ở bài ngôn ngữ M.

```warning
Lọc bằng cách tick giá trị ghi cứng danh sách giá trị lúc đó vào M. Ví dụ bỏ tick "Không" sinh ra `[Active] = "Có"`, nhưng tick chọn 3 trên 10 thành phố sinh ra danh sách 3 thành phố: tháng sau có thành phố mới sẽ bị loại mà không ai hay. Khi điều kiện có quy luật, dùng Text Filters hoặc Number Filters.
```

## Dòng trống và dòng trùng

- **Home > Remove Rows > Remove Blank Rows**: bỏ dòng mà mọi ô đều trống hoặc null.
- **Remove Duplicates**: bỏ dòng trùng **theo các cột đang chọn**. Không chọn cột nào thì xét cả dòng.

```mistake
title: Bỏ trùng theo sai cột
Một đơn hàng có nhiều dòng sản phẩm, cùng OrderID. Chọn cột OrderID rồi Remove Duplicates sẽ giữ lại một dòng mỗi đơn và xóa mất các sản phẩm còn lại. Tổng doanh thu chỉ hụt một phần nên rất khó phát hiện. Hãy tự hỏi: hai dòng thế nào mới thật sự là một?
```

## Báo cáo có tiêu đề: Remove Top Rows và Use First Row as Headers

Tệp Excel làm cho người đọc thường có tên báo cáo ở dòng 1, vài dòng trống, rồi mới tới tiêu đề cột thật. Khi lấy vào, Power Query lại tự Promote dòng đầu làm tiêu đề, nên tiêu đề sai ngay từ đầu.

Cách xử lý:

1. Xóa hai bước Promoted Headers và Changed Type tự sinh (dấu x cạnh tên bước).
2. **Home > Remove Rows > Remove Top Rows**: bỏ đúng số dòng phía trên tiêu đề thật. M: `Table.Skip`.
3. **Use First Row as Headers**. Power Query tự thêm lại bước Changed Type, lần này đúng.
4. Bỏ các dòng tổng: để Power BI tự cộng, không nạp số tổng vào mô hình.

```pqrun
let
    Source = Excel.Workbook(File.Contents("store_report.xlsx"), null, true),
    #"Báo_cáo_Sheet" = Source{[Item="Báo cáo",Kind="Sheet"]}[Data],
    #"Removed Top Rows" = Table.Skip(#"Báo_cáo_Sheet",2),
    #"Promoted Headers" = Table.PromoteHeaders(#"Removed Top Rows", [PromoteAllScalars=true])
in
    #"Promoted Headers"
```

Bảng trên vẫn còn các dòng "Tổng ..." và ô Miền trống. Bài luyện **Báo cáo Excel có dòng tiêu đề** và **Điền tên miền bị trống** sẽ xử lý nốt.

```key
Một bảng cho mô hình phải "phẳng": một dòng tiêu đề, mỗi dòng là một bản ghi cùng mức chi tiết, không dòng tổng, không dòng trang trí.
```

```quiz
{"q": "Tệp đơn hàng có các dòng giống hệt nhau do lỗi xuất file. Cách bỏ đúng là gì?", "options": ["Chọn OrderID rồi Remove Duplicates", "Không chọn cột nào (xét cả dòng) rồi Remove Duplicates", "Keep Top Rows", "Remove Blank Rows"], "answer": 1, "explain": "Dòng trùng do lỗi xuất file giống nhau ở mọi cột. Xét cả dòng mới không xóa nhầm các dòng sản phẩm khác của cùng đơn."}
```

```quiz
{"q": "Bảng báo cáo có dòng 'TỔNG CỘNG' ở cuối. Có nên giữ lại khi nạp vào Power BI?", "options": ["Có, để báo cáo hiện tổng", "Không, Power BI tự tính tổng; giữ lại sẽ làm mọi phép cộng bị gấp đôi", "Có, nhưng đổi tên cột", "Tùy visual"], "answer": 1, "explain": "Visual và measure tự cộng các dòng. Dòng tổng nằm trong dữ liệu sẽ bị cộng thêm một lần nữa."}
```

Tham khảo: [Chọn hoặc bỏ cột](https://learn.microsoft.com/en-us/power-query/choose-remove-columns), [Lọc theo giá trị](https://learn.microsoft.com/en-us/power-query/filter-values), [Bỏ dòng trùng](https://learn.microsoft.com/en-us/power-query/working-with-duplicates), [Promote headers](https://learn.microsoft.com/en-us/power-query/table-headers).
