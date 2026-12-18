## Ngữ cảnh dòng không tự lọc

Trong `SUMX(Customer, ...)`, mỗi lần lặp có một dòng khách hiện tại, nhưng **ngữ cảnh lọc không đổi**. Vì thế `SUM(Sales[SalesAmount])` bên trong vẫn cộng mọi dòng Sales của ô, không riêng khách đó.

```daxrun
EVALUATE
TOPN ( 5,
    ADDCOLUMNS (
        Customer,
        "SUM thường", SUM ( Sales[SalesAmount] ),
        "CALCULATE(SUM)", CALCULATE ( SUM ( Sales[SalesAmount] ) )
    ),
    Customer[CustomerKey], ASC
)
```

## CALCULATE biến dòng hiện tại thành bộ lọc

Khi CALCULATE chạy trong ngữ cảnh dòng, nó lấy giá trị mọi cột của dòng hiện tại làm bộ lọc. Đó là **context transition**. Bộ lọc khách đó đi theo quan hệ sang Sales, nên cột thứ hai ra chi tiêu riêng từng khách.

Gọi một **measure** trong ngữ cảnh dòng cũng vậy: DAX tự bọc measure trong CALCULATE.

```daxrun
// visual: {"rows": ["Sales[Channel]"], "extras": ["[Total Sales]", "[Order Count]"]}
Giá trị đơn TB = AVERAGEX ( VALUES ( Sales[OrderID] ), [Total Sales] )
```

`VALUES(Sales[OrderID])` là danh sách mã đơn đang thấy. Với từng mã, `[Total Sales]` tính doanh thu **của đơn đó**.

## Lọc theo measure: FILTER trên một bảng nhỏ

Điều kiện True/False không chứa được measure. Muốn "các đơn trên 1 triệu", lọc bảng mã đơn bằng FILTER:

```daxrun
// visual: {"rows": ["'Date'[Year]"], "extras": ["[Order Count]"]}
Đơn lớn = COUNTROWS ( FILTER ( VALUES ( Sales[OrderID] ), [Total Sales] > 1000000 ) )
```

```warning
Context transition lọc theo **mọi cột** của dòng. Lặp trên bảng fact (`SUMX(Sales, [measure])`) mà bảng có dòng trùng hệt nhau sẽ cho kết quả sai và rất chậm. Lặp trên cột khóa (`VALUES(Sales[OrderID])`, `VALUES(Customer[CustomerKey])`) thay vì cả bảng.
```

```key
- Ngữ cảnh dòng không lọc gì cả; CALCULATE (hoặc gọi measure) chuyển nó thành ngữ cảnh lọc.
- Mẫu "trung bình theo X": AVERAGEX(VALUES(X), [measure]).
- Lọc theo measure: FILTER(VALUES(cột khóa), [measure] điều kiện).
```

```quiz
{"q": "Calculated column `Customer[Chi] = SUM(Sales[SalesAmount])` cho kết quả gì?", "options": ["Chi tiêu của từng khách", "Tổng doanh thu cả bảng ở mọi dòng", "Lỗi", "BLANK"], "answer": 1, "explain": "Cột tính toán có ngữ cảnh dòng nhưng không có ngữ cảnh lọc. Cần CALCULATE để có context transition."}
```

```quiz
{"q": "Vì sao `AVERAGEX(VALUES(Sales[OrderID]), [Total Sales])` khác `AVERAGE(Sales[SalesAmount])`?", "options": ["Không khác", "Cái đầu là trung bình theo đơn, cái sau theo dòng hàng", "Cái đầu bỏ qua giảm giá", "Cái sau chậm hơn"], "answer": 1, "explain": "Một đơn có nhiều dòng hàng. Context transition gom các dòng của một đơn lại trước khi lấy trung bình."}
```

Tham khảo: [CALCULATE và context transition](https://learn.microsoft.com/en-us/dax/calculate-function-dax), [VALUES](https://learn.microsoft.com/en-us/dax/values-function-dax), [AVERAGEX](https://learn.microsoft.com/en-us/dax/averagex-function-dax).
