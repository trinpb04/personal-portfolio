## Quan hệ đang bật và quan hệ tắt

Giữa hai bảng chỉ có **một** quan hệ được bật. `Sales` nối `Date` qua `OrderDate` (bật) và `ShipDate` (tắt). `USERELATIONSHIP` bật quan hệ phụ **trong phạm vi một CALCULATE**:

```daxrun
DEFINE
    MEASURE Sales[Theo ngày giao] =
        CALCULATE ( [Total Sales], USERELATIONSHIP ( Sales[ShipDate], 'Date'[Date] ) )
EVALUATE
SUMMARIZECOLUMNS (
    'Date'[YearMonth],
    TREATAS ( { "2025-10", "2025-11", "2025-12" }, 'Date'[YearMonth] ),
    "Theo ngày đặt", [Total Sales],
    "Theo ngày giao", [Theo ngày giao]
)
```

Một bảng Date đóng nhiều vai như vậy gọi là **role-playing dimension**. Cách khác là nhân bản bảng Date (Order Date, Ship Date), đổi lại mô hình to hơn.

## Hướng lọc và CROSSFILTER

Mặc định bộ lọc chỉ đi từ phía một sang phía nhiều. `CROSSFILTER(cột nhiều, cột một, BOTH)` cho phép lọc ngược **chỉ trong một measure**, an toàn hơn đặt quan hệ hai chiều cho cả mô hình:

```daxrun
// visual: {"rows": ["Product[Category]"]}
Khách đã mua = CALCULATE ( COUNTROWS ( Customer ), CROSSFILTER ( Sales[CustomerKey], Customer[CustomerKey], BOTH ) )
```

```warning
Quan hệ hai chiều trên toàn mô hình có thể tạo nhiều đường lọc mơ hồ giữa hai bảng và làm báo cáo chậm. PL-300 hỏi về "cardinality và cross-filter direction": mặc định nên là một nhiều, lọc một chiều.
```

## Đi từ phía một sang phía nhiều: RELATEDTABLE

Trong ngữ cảnh dòng của `Customer`, `RELATEDTABLE(Sales)` trả về các dòng Sales của khách đó (nó là CALCULATETABLE có context transition):

```daxrun
EVALUATE
TOPN ( 5,
    ADDCOLUMNS ( Customer, "Số dòng mua", COUNTROWS ( RELATEDTABLE ( Sales ) ) ),
    [Số dòng mua], DESC
)
```

```key
- USERELATIONSHIP bật quan hệ phụ trong một CALCULATE.
- CROSSFILTER đổi hướng lọc cục bộ; tránh hai chiều trên cả mô hình.
- RELATED: nhiều sang một. RELATEDTABLE: một sang nhiều.
```

```quiz
{"q": "Cần doanh thu theo ngày giao mà vẫn giữ quan hệ ngày đặt là chính. Cách nào?", "options": ["Xóa quan hệ OrderDate", "CALCULATE([Total Sales], USERELATIONSHIP(Sales[ShipDate], 'Date'[Date]))", "RELATED('Date'[Date])", "Đặt quan hệ ShipDate hai chiều"], "answer": 1, "explain": "USERELATIONSHIP bật quan hệ phụ chỉ trong phép tính đó."}
```

Tham khảo: [USERELATIONSHIP](https://learn.microsoft.com/en-us/dax/userelationship-function-dax), [CROSSFILTER](https://learn.microsoft.com/en-us/dax/crossfilter-function), [Quan hệ hai chiều](https://learn.microsoft.com/en-us/power-bi/guidance/relationships-bidirectional-filtering).
