## CALCULATE tính một biểu thức trong ngữ cảnh lọc đã sửa

```
CALCULATE ( biểu thức, bộ lọc 1, bộ lọc 2, ... )
```

Các bộ lọc được **thêm** vào bộ lọc có sẵn của ô. Nếu ô đã lọc trên **cùng cột**, bộ lọc của CALCULATE **thay thế** bộ lọc đó.

```daxrun
// visual: {"rows": ["Product[Category]"], "extras": ["[Total Sales]"]}
Doanh thu Web = CALCULATE ( [Total Sales], Sales[Channel] = "Web" )
```

Mỗi ngành vẫn giữ bộ lọc ngành của dòng, chỉ thêm điều kiện kênh Web.

## Ghi đè trên cùng cột

```daxrun
// visual: {"rows": ["Product[Category]"], "extras": ["[Total Sales]"]}
Doanh thu Điện tử = CALCULATE ( [Total Sales], Product[Category] = "Điện tử" )
```

Cả ba dòng đều ra doanh thu Điện tử: bộ lọc `Product[Category]` của CALCULATE thay bộ lọc ngành của dòng. Đây là hành vi cố ý, và cũng là nguồn nhầm lẫn phổ biến nhất. Bài **Ngữ cảnh lọc** ở cấp Trung cấp sẽ chỉ cách giữ cả hai bằng `KEEPFILTERS`.

## Bộ lọc True/False

`Sales[Channel] = "Web"` trong CALCULATE là cách viết gọn của:

```
FILTER ( ALL ( Sales[Channel] ), Sales[Channel] = "Web" )
```

Vì thế nó chỉ được tham chiếu **cột** (có thể nhiều cột của cùng một bảng), không được chứa measure. Nhiều điều kiện cách nhau bằng dấu phẩy được kết hợp như AND.

```daxrun
// visual: {"rows": ["'Date'[Year]"], "extras": ["[Order Count]"]}
Đơn App có giảm giá = CALCULATE ( [Order Count], Sales[Channel] = "App", Sales[Discount] > 0 )
```

```mistake
`CALCULATE([Total Sales], [Total Sales] > 1000000)` báo lỗi: measure không đứng được trong bộ lọc True/False. Lọc theo measure cần `FILTER` trên một bảng (bài **Context transition**).
```

```key
- CALCULATE thêm bộ lọc; trên cùng cột thì thay thế.
- Điều kiện True/False = FILTER(ALL(cột), điều kiện).
- Nhiều tham số lọc kết hợp với nhau như AND.
```

```quiz
{"q": "Ma trận đặt Sales[Channel] ở dòng. `CALCULATE([Total Sales], Sales[Channel] = \"Web\")` ở dòng App ra gì?", "options": ["Doanh thu App", "BLANK", "Doanh thu Web", "Doanh thu App + Web"], "answer": 2, "explain": "Bộ lọc của CALCULATE trên Sales[Channel] thay bộ lọc App của dòng."}
```

```quiz
{"q": "Ma trận đặt Product[Category] ở dòng. Cùng công thức đó ở dòng Nhà cửa ra gì?", "options": ["Doanh thu Nhà cửa qua Web", "Doanh thu Web của mọi ngành", "BLANK", "Doanh thu Nhà cửa"], "answer": 0, "explain": "Hai bộ lọc trên hai cột khác nhau thì cùng áp dụng."}
```

Tham khảo: [CALCULATE](https://learn.microsoft.com/en-us/dax/calculate-function-dax), [Ngữ cảnh trong DAX](https://learn.microsoft.com/en-us/dax/dax-overview#context).
