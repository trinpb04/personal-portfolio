## Ngữ cảnh dòng

Calculated column được tính **một lần cho mỗi dòng** khi nạp dữ liệu. Trong lúc tính, DAX biết "dòng hiện tại" là dòng nào: đó là **ngữ cảnh dòng**. Nhờ vậy `Product[ListPrice] - Product[UnitCost]` có nghĩa là giá trừ vốn **của dòng này**.

Measure thì không có ngữ cảnh dòng. Viết `Sales[Quantity] * 2` trong measure sẽ báo lỗi: DAX không biết lấy Quantity của dòng nào.

```daxrun
// visual: {"rows": ["'Date'[Year]"], "expectError": true}
Thử lỗi = Sales[Quantity] * Sales[UnitPrice]
```

## Hàm lặp X tạo ngữ cảnh dòng trong measure

`SUMX(bảng, biểu thức)` lặp qua từng dòng của bảng (chỉ những dòng nằm trong ngữ cảnh lọc của ô), tính biểu thức trong ngữ cảnh dòng rồi cộng lại. Họ hàm X gồm SUMX, AVERAGEX, MINX, MAXX, COUNTX, MEDIANX, CONCATENATEX...

```daxrun
// visual: {"rows": ["'Date'[Year]"], "extras": ["[Total Sales]"]}
Doanh thu gốc = SUMX ( Sales, Sales[Quantity] * Sales[UnitPrice] )
```

```mistake
`SUM(Sales[Quantity]) * SUM(Sales[UnitPrice])` là tích của hai tổng, không phải tổng của các tích. Khi phép tính cần từng dòng, dùng hàm lặp.
```

## RELATED: lấy cột từ bảng phía một

Trong ngữ cảnh dòng của `Sales`, `RELATED(Product[UnitCost])` đi theo quan hệ để lấy giá vốn của sản phẩm trên dòng đó.

```daxrun
// visual: {"rows": ["Product[Category]"]}
Lãi theo giá niêm yết = SUMX ( Sales, Sales[Quantity] * ( RELATED ( Product[ListPrice] ) - RELATED ( Product[UnitCost] ) ) )
```

## Cột hay measure?

| Dùng calculated column khi | Dùng measure khi |
|---|---|
| cần giá trị cố định theo dòng để lọc, nhóm, làm slicer | cần tổng hợp phản ứng theo bộ lọc |
| ví dụ: nhóm giá, tuổi khách, cờ cuối tuần | ví dụ: doanh thu, tỉ lệ, tăng trưởng |

Cột tốn bộ nhớ (lưu cho mọi dòng) và chỉ tính lại khi refresh. PL-300 hỏi đúng điều này: "use cases for calculated columns".

```key
- Calculated column: có ngữ cảnh dòng, tính một lần, tốn bộ nhớ.
- Measure: có ngữ cảnh lọc, không có ngữ cảnh dòng; cần hàm X để đi từng dòng.
- RELATED đi từ phía nhiều sang phía một trong ngữ cảnh dòng.
```

```quiz
{"q": "Trong measure, biểu thức nào hợp lệ?", "options": ["Sales[Quantity] * 2", "SUMX(Sales, Sales[Quantity] * 2)", "RELATED(Product[Category])", "Product[ListPrice] - Product[UnitCost]"], "answer": 1, "explain": "Chỉ SUMX tạo ngữ cảnh dòng. Ba biểu thức còn lại cần một dòng hiện tại mà measure không có."}
```

```quiz
{"q": "Nhóm khách theo độ tuổi để làm slicer nên là gì?", "options": ["Measure", "Calculated column", "Calculated table", "Không làm được"], "answer": 1, "explain": "Slicer và trục nhóm cần giá trị cố định theo từng dòng, đó là cột."}
```

Tham khảo: [SUMX](https://learn.microsoft.com/en-us/dax/sumx-function-dax), [RELATED](https://learn.microsoft.com/en-us/dax/related-function-dax), [Calculated columns và measures](https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-calculated-columns).
