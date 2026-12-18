## Truy vấn DAX trả về một bảng

Measure trả về một giá trị. **Truy vấn** DAX thì trả về một bảng, bắt đầu bằng `EVALUATE`. Bạn chạy truy vấn trong **DAX query view** của Power BI Desktop, DAX Studio, hay tab **Sân chơi** của khóa này.

```daxrun
EVALUATE
TOPN ( 5, Product, Product[ListPrice], DESC )
ORDER BY Product[ListPrice] DESC
```

## SUMMARIZECOLUMNS: gom nhóm và tính measure

```daxrun
EVALUATE
SUMMARIZECOLUMNS (
    'Date'[Year],
    Product[Category],
    "Doanh thu", [Total Sales],
    "Số đơn", [Order Count]
)
ORDER BY 'Date'[Year], [Doanh thu] DESC
```

Đây chính là dạng truy vấn mỗi visual gửi xuống mô hình. Tổ hợp nào mà mọi measure đều BLANK sẽ bị bỏ.

## FILTER, SELECTCOLUMNS, ADDCOLUMNS

- `FILTER(bảng, điều kiện)`: giữ dòng thỏa điều kiện (là hàm lặp, có ngữ cảnh dòng).
- `SELECTCOLUMNS(bảng, "Tên", biểu thức, ...)`: chọn, đổi tên, tính cột.
- `ADDCOLUMNS(bảng, "Tên", biểu thức, ...)`: giữ cột cũ, thêm cột mới.

```daxrun
EVALUATE
ADDCOLUMNS (
    FILTER ( VALUES ( Product[Subcategory] ), Product[Subcategory] <> "Trang trí" ),
    "Doanh thu", [Total Sales]
)
ORDER BY [Doanh thu] DESC
```

## DEFINE: measure tạm trong truy vấn

```daxrun
DEFINE
    MEASURE Sales[Biên %] = DIVIDE ( [Total Sales] - [Total Cost], [Total Sales] )
EVALUATE
SUMMARIZECOLUMNS ( Sales[Channel], "Doanh thu", [Total Sales], "Biên", [Biên %] )
```

```tip
Trong Power BI, mở **Performance Analyzer**, bấm **Copy query** ở một visual rồi dán vào DAX query view để xem visual đó thực sự hỏi gì. PL-300 có mục "use DAX query view".
```

```key
- `EVALUATE <bảng>`; thêm `ORDER BY` khi cần thứ tự.
- SUMMARIZECOLUMNS = gom nhóm + measure, bỏ dòng trống.
- DEFINE MEASURE để thử measure mà không sửa mô hình.
```

```quiz
{"q": "`EVALUATE [Total Sales]` có hợp lệ không?", "options": ["Có", "Không, EVALUATE cần một bảng; viết EVALUATE { [Total Sales] } hoặc ROW(\"x\", [Total Sales])", "Chỉ trong Power BI", "Chỉ khi có ORDER BY"], "answer": 1, "explain": "Truy vấn luôn trả về bảng. Dấu ngoặc nhọn tạo bảng một cột từ các giá trị."}
```

Tham khảo: [EVALUATE](https://learn.microsoft.com/en-us/dax/evaluate-statement-dax), [SUMMARIZECOLUMNS](https://learn.microsoft.com/en-us/dax/summarizecolumns-function-dax), [DAX query view](https://learn.microsoft.com/en-us/power-bi/transform-model/dax-query-view).
