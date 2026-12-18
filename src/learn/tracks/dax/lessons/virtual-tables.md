## Biến có thể chứa cả một bảng

`VAR T = ADDCOLUMNS(VALUES(Sales[CustomerKey]), "Chi", [Total Sales])` tạo một **bảng ảo** sống trong phạm vi measure. Bảng ảo dùng được ở mọi chỗ cần bảng: FILTER, SUMX, COUNTROWS, làm bộ lọc của CALCULATE. Cột lấy từ mô hình vẫn giữ **lineage** (dòng dõi), nên bảng ảo lọc ngược được về mô hình.

```daxrun
// visual: {"rows": ["Customer[Region]"]}
Khách chi trên TB =
VAR Khach = ADDCOLUMNS ( VALUES ( Sales[CustomerKey] ), "Chi", [Total Sales] )
VAR TrungBinh = AVERAGEX ( Khach, [Chi] )
RETURN COUNTROWS ( FILTER ( Khach, [Chi] > TrungBinh ) )
```

## Khách mới và khách quay lại

Khách mới của tháng: có mua trong tháng, và lần mua đầu tiên (trên toàn lịch sử) không sớm hơn đầu tháng.

```daxrun
// visual: {"rows": ["'Date'[YearMonth]"], "filters": ["'Date'[Year] = 2025"], "extras": ["[Order Count]"]}
Khách mới =
VAR DauKy = MIN ( 'Date'[Date] )
RETURN
    COUNTROWS (
        FILTER ( VALUES ( Sales[CustomerKey] ), CALCULATE ( MIN ( Sales[OrderDate] ), ALL ( 'Date' ) ) >= DauKy )
    )
```

## So sánh hai tập khách: INTERSECT, EXCEPT

```daxrun
// visual: {"rows": ["Customer[Segment]"], "filters": ["'Date'[Year] = 2025"]}
Khách 2024 còn mua 2025 =
VAR NamNay = VALUES ( Sales[CustomerKey] )
VAR NamTruoc = CALCULATETABLE ( VALUES ( Sales[CustomerKey] ), PREVIOUSYEAR ( 'Date'[Date] ) )
RETURN COUNTROWS ( INTERSECT ( NamNay, NamTruoc ) )
```

Đổi INTERSECT thành `EXCEPT(NamTruoc, NamNay)` để đếm khách **rời bỏ**.

## Phân nhóm theo measure trong truy vấn

Số đơn mỗi khách là một measure, nên không thể làm trục nhóm trực tiếp. Tạo bảng ảo khách kèm số đơn, rồi đếm theo từng mức:

```daxrun
EVALUATE
VAR Khach = ADDCOLUMNS ( VALUES ( Sales[CustomerKey] ), "Đơn", [Order Count] )
RETURN
    ADDCOLUMNS (
        DISTINCT ( SELECTCOLUMNS ( Khach, "Số đơn", [Đơn] ) ),
        "Số khách", VAR n = [Số đơn] RETURN COUNTROWS ( FILTER ( Khach, [Đơn] = n ) )
    )
ORDER BY [Số đơn]
```

```warning
Bảng ảo lớn (hàng chục nghìn dòng) trong measure được tính lại cho **mỗi ô**. Giữ bảng ảo nhỏ: lặp trên cột khóa thay vì cả bảng fact, và lưu vào biến để chỉ tính một lần.
```

```key
- Biến dạng bảng = bảng ảo; cột từ mô hình giữ lineage nên vẫn lọc được.
- Khách mới: lần mua đầu (ALL('Date')) >= đầu kỳ. Quay lại: có mua trước đầu kỳ.
- INTERSECT, EXCEPT, UNION so sánh các tập giá trị.
```

```quiz
{"q": "Vì sao cần `ALL('Date')` khi tìm ngày mua đầu tiên của khách?", "options": ["Để chạy nhanh hơn", "Để bỏ bộ lọc tháng của ô, nhìn toàn bộ lịch sử", "Để lấy cả khách chưa mua", "Không cần"], "answer": 1, "explain": "Không có ALL('Date'), MIN chỉ nhìn trong tháng đang xét nên khách nào cũng thành khách mới."}
```

Tham khảo: [ADDCOLUMNS](https://learn.microsoft.com/en-us/dax/addcolumns-function-dax), [INTERSECT](https://learn.microsoft.com/en-us/dax/intersect-function-dax), [EXCEPT](https://learn.microsoft.com/en-us/dax/except-function-dax), [CALCULATETABLE](https://learn.microsoft.com/en-us/dax/calculatetable-function-dax).
