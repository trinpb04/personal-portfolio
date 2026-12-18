## Lũy kế không reset: FILTER trên ALL của cột ngày

```daxrun
// visual: {"rows": ["'Date'[YearMonth]"], "extras": ["[Total Sales]"]}
Lũy kế =
VAR NgayCuoi = MAX ( 'Date'[Date] )
RETURN
    CALCULATE ( [Total Sales], FILTER ( ALL ( 'Date'[Date] ), 'Date'[Date] <= NgayCuoi ) )
```

Biến `NgayCuoi` được tính **trước**, trong ngữ cảnh của ô. Bên trong FILTER, `'Date'[Date]` là ngày của dòng đang lặp.

## Cửa sổ trượt: DATESINPERIOD

`DATESINPERIOD('Date'[Date], ngày mốc, -3, MONTH)` trả về các ngày của 3 tháng tính lùi từ ngày mốc. Dùng cho trung bình trượt hay "12 tháng gần nhất" (MAT):

```daxrun
// visual: {"rows": ["'Date'[YearMonth]"], "filters": ["'Date'[Year] = 2025"], "extras": ["[Total Sales]"]}
Doanh thu 12 tháng = CALCULATE ( [Total Sales], DATESINPERIOD ( 'Date'[Date], MAX ( 'Date'[Date] ), -12, MONTH ) )
```

## Semi-additive: tồn kho không cộng theo thời gian

Tồn kho cộng được theo sản phẩm, nhưng cộng tồn của 12 tháng là vô nghĩa. Measure **semi-additive** lấy giá trị tại thời điểm cuối kỳ (PL-300: "create semi-additive measures"):

```daxrun
// visual: {"rows": ["'Date'[Year]", "'Date'[Quarter]"], "subtotals": true}
Tồn cuối kỳ = CALCULATE ( SUM ( Stock[OnHand] ), LASTDATE ( 'Date'[Date] ) )
```

```tip
Nếu ảnh chụp không nằm đúng ngày cuối kỳ (ví dụ chỉ có ngày làm việc), dùng `LASTNONBLANK('Date'[Date], CALCULATE(SUM(Stock[OnHand])))` để lấy ngày gần nhất có dữ liệu. Có sẵn các hàm gói gọn như `CLOSINGBALANCEMONTH`.
```

## Bảng khác độ chi tiết: TREATAS

`Target` có chỉ tiêu theo tháng và **ngành hàng**, không có quan hệ với Product. `TREATAS(bảng giá trị, cột đích)` áp các giá trị đó làm bộ lọc lên cột đích, như một quan hệ ảo:

```daxrun
// visual: {"rows": ["Product[Category]"], "filters": ["'Date'[Year] = 2025"], "extras": ["[Total Sales]"]}
Chỉ tiêu = CALCULATE ( SUM ( Target[TargetAmount] ), TREATAS ( VALUES ( Product[Category] ), Target[Category] ) )
```

Theo tháng thì không cần TREATAS vì Target nối với Date qua `MonthStart`. Nhưng đặt ngày cụ thể lên visual sẽ thấy chỉ tiêu chỉ nằm ở ngày đầu tháng: hãy hiển thị chỉ tiêu ở cấp tháng trở lên.

```key
- Lũy kế: FILTER(ALL('Date'[Date]), 'Date'[Date] <= MAX lưu trong biến).
- Cửa sổ trượt: DATESINPERIOD. Semi-additive: LASTDATE / LASTNONBLANK.
- Bảng không có quan hệ: TREATAS tạo bộ lọc ảo.
```

```quiz
{"q": "Tồn kho cuối quý 1 năm 2025 nên tính thế nào?", "options": ["Tổng OnHand của 3 tháng", "Trung bình OnHand của 3 tháng", "OnHand tại ngày cuối cùng của quý", "OnHand lớn nhất trong quý"], "answer": 2, "explain": "Số dư (balance) lấy tại một thời điểm, không cộng theo thời gian."}
```

Tham khảo: [DATESINPERIOD](https://learn.microsoft.com/en-us/dax/datesinperiod-function-dax), [LASTNONBLANK](https://learn.microsoft.com/en-us/dax/lastnonblank-function-dax), [TREATAS](https://learn.microsoft.com/en-us/dax/treatas-function).
