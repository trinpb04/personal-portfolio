## Bộ lọc của một ô đến từ đâu

Một ô trong báo cáo Power BI có thể bị lọc bởi: dòng và cột của visual, slicer, bộ lọc của visual, trang, báo cáo, và cả việc người xem bấm chọn trên visual khác (cross-filter). Tất cả gộp lại thành **ngữ cảnh lọc** của ô. Measure không biết bộ lọc đến từ đâu, nó chỉ thấy tập bộ lọc cuối cùng.

Trong ô chạy thử, `filters` giả lập bộ lọc của trang và `rows` là dòng của ma trận:

```daxrun
// visual: {"rows": ["Customer[Segment]"], "filters": ["Customer[Region] = \"Miền Nam\"", "'Date'[Year] = 2025"]}
Doanh thu = [Total Sales]
```

## CALCULATE ghi đè, KEEPFILTERS giữ lại

Nhắc lại: bộ lọc của CALCULATE trên một cột **thay thế** bộ lọc có sẵn trên cột đó. `KEEPFILTERS` đổi hành vi thành **giao** với bộ lọc có sẵn.

```daxrun
DEFINE
    MEASURE Sales[Ghi đè] = CALCULATE ( [Total Sales], Sales[Channel] IN { "Web", "App" } )
    MEASURE Sales[Giữ lại] = CALCULATE ( [Total Sales], KEEPFILTERS ( Sales[Channel] IN { "Web", "App" } ) )
EVALUATE
SUMMARIZECOLUMNS ( Sales[Channel], "Doanh thu", [Total Sales], "Ghi đè", [Ghi đè], "Giữ lại", [Giữ lại] )
```

Ở dòng "Cửa hàng": cột Ghi đè vẫn ra doanh thu Web + App, còn Giữ lại ra trống vì giao của {Cửa hàng} và {Web, App} là rỗng.

```tip
Khi viết measure "doanh thu của nhóm X" để đặt trong visual có thể chứa chính cột đó, hãy nghĩ: người xem muốn thấy X ở mọi dòng (ghi đè) hay chỉ phần giao (KEEPFILTERS)?
```

## Lọc bằng một bảng

Tham số lọc của CALCULATE có thể là một **bảng**: các cột của bảng đó trở thành bộ lọc. `FILTER` trả về bảng, nên dùng được khi điều kiện phức tạp:

```daxrun
// visual: {"rows": ["Product[Category]"], "extras": ["[Total Sales]"]}
Doanh thu giảm sâu = CALCULATE ( [Total Sales], FILTER ( ALL ( Sales[Discount] ), Sales[Discount] >= 0.1 ) )
```

```warning
`FILTER(Sales, ...)` lọc **cả bảng fact**, chậm và còn kéo theo mọi cột của Sales vào bộ lọc. Khi điều kiện chỉ dùng một vài cột, lọc trên `ALL(cột)` hoặc dùng điều kiện True/False.
```

```key
- Ngữ cảnh lọc = gộp mọi bộ lọc của ô; measure chỉ thấy kết quả cuối.
- CALCULATE ghi đè bộ lọc cùng cột; KEEPFILTERS lấy giao.
- Tham số lọc dạng bảng: mọi cột của bảng thành bộ lọc.
```

```quiz
{"q": "Ma trận có Sales[Status] ở dòng. `CALCULATE([Total Sales], KEEPFILTERS(Sales[Status] = \"Trả hàng\"))` ở dòng Hoàn tất ra gì?", "options": ["Doanh thu trả hàng", "Doanh thu hoàn tất", "BLANK", "Tổng doanh thu"], "answer": 2, "explain": "Giao của {Hoàn tất} và {Trả hàng} là rỗng nên không có dòng Sales nào."}
```

```quiz
{"q": "Slicer chọn năm 2025. Measure `CALCULATE([Total Sales], 'Date'[Year] = 2024)` hiện gì?", "options": ["Doanh thu 2025", "Doanh thu 2024", "BLANK", "Doanh thu hai năm"], "answer": 1, "explain": "Bộ lọc năm của CALCULATE thay bộ lọc năm từ slicer."}
```

Tham khảo: [KEEPFILTERS](https://learn.microsoft.com/en-us/dax/keepfilters-function-dax), [FILTER](https://learn.microsoft.com/en-us/dax/filter-function-dax), [Tránh dùng FILTER làm tham số lọc](https://learn.microsoft.com/en-us/dax/best-practices/dax-avoid-avoid-filter-as-filter-argument).
