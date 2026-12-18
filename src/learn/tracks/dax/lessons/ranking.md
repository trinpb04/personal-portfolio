## RANKX: so giá trị của ô với từng dòng của một bảng

```
RANKX ( bảng, biểu thức [, giá trị] [, ASC|DESC] [, SKIP|DENSE] )
```

RANKX tính biểu thức cho **từng dòng của bảng** (có context transition), tính biểu thức cho **ô hiện tại**, rồi đếm xem ô hiện tại đứng thứ mấy. Mặc định giảm dần, đồng hạng thì nhảy số (SKIP).

```daxrun
// visual: {"rows": ["Product[ProductName]"], "filters": ["Product[Category] = \"Điện tử\""], "extras": ["[Total Sales]"]}
Hạng = IF ( ISINSCOPE ( Product[ProductName] ), RANKX ( ALL ( Product[ProductName] ), [Total Sales] ) )
```

```mistake
`RANKX(VALUES(Product[ProductName]), ...)` trong ô của một sản phẩm: bảng chỉ có đúng sản phẩm đó, hạng luôn là 1. Bảng để xếp hạng phải chứa **mọi** đối thủ, thường là `ALL(...)` hoặc `ALLSELECTED(...)`.
```

## Bộ lọc còn sót lại quyết định "xếp hạng trong nhóm nào"

Trong ô chạy thử phía trên, bộ lọc trang `Category = "Điện tử"` **không bị** ALL(Product[ProductName]) gỡ. Vì thế các sản phẩm ngành khác có doanh thu BLANK và đứng cuối: bạn đang xếp hạng trong ngành Điện tử. Muốn hạng toàn cục, gỡ cả cột Category: `ALL(Product[Category], Product[ProductName])` hoặc `ALL(Product)`.

## TOPN trả về bảng

`TOPN(n, bảng, biểu thức)` trả về n dòng đứng đầu (có thể nhiều hơn nếu đồng hạng ở vị trí cuối). Dùng làm bộ lọc để tính "doanh thu của top 3":

```daxrun
// visual: {"rows": ["'Date'[Year]"], "extras": ["[Total Sales]"]}
Doanh thu top 3 SP = CALCULATE ( [Total Sales], TOPN ( 3, ALL ( Product[ProductName] ), [Total Sales] ) )
```

TOPN được tính trong ngữ cảnh của ô: top 3 của 2024 khác top 3 của 2025.

## Top N cho từng nhóm: GENERATE

```daxrun
EVALUATE
GENERATE (
    VALUES ( Customer[Region] ),
    TOPN ( 2,
        ADDCOLUMNS ( CALCULATETABLE ( VALUES ( Customer[CustomerName] ) ), "Chi tiêu", [Total Sales] ),
        [Chi tiêu]
    )
)
ORDER BY Customer[Region], [Chi tiêu] DESC
```

```key
- RANKX cần bảng chứa mọi đối thủ; bộ lọc không bị gỡ sẽ giới hạn nhóm xếp hạng.
- ISINSCOPE để dòng Tổng không hiện hạng vô nghĩa.
- TOPN trả về bảng: dùng làm bộ lọc, hoặc với GENERATE cho top N từng nhóm.
```

```quiz
{"q": "Hai sản phẩm đồng doanh thu đứng thứ 2. Sản phẩm kế tiếp có hạng mấy với RANKX mặc định?", "options": ["3", "4", "2", "5"], "answer": 1, "explain": "Mặc định SKIP: sau hai hạng 2 là hạng 4. Dùng DENSE để ra 3."}
```

Tham khảo: [RANKX](https://learn.microsoft.com/en-us/dax/rankx-function-dax), [TOPN](https://learn.microsoft.com/en-us/dax/topn-function-dax), [GENERATE](https://learn.microsoft.com/en-us/dax/generate-function-dax).
