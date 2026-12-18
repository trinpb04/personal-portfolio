## Hàm thời gian trả về một tập ngày

Các hàm time intelligence nhận cột ngày của bảng Date và trả về **bảng ngày**, dùng làm bộ lọc trong CALCULATE:

| Hàm | Trả về |
|---|---|
| `DATESYTD('Date'[Date])` | từ 1/1 tới ngày cuối đang thấy |
| `SAMEPERIODLASTYEAR('Date'[Date])` | các ngày đang thấy, lùi một năm |
| `DATEADD('Date'[Date], -1, MONTH)` | lùi một tháng (hoặc DAY, QUARTER, YEAR) |
| `PREVIOUSMONTH('Date'[Date])` | trọn tháng trước |

`TOTALYTD([m], 'Date'[Date])` là viết gọn của `CALCULATE([m], DATESYTD('Date'[Date]))`.

```daxrun
// visual: {"rows": ["'Date'[Year]", "'Date'[Month]"], "extras": ["[Total Sales]"]}
Doanh thu YTD = TOTALYTD ( [Total Sales], 'Date'[Date] )
```

## Vì sao tháng 3 "thấy" được tháng 1

Ô Tháng 3 đang lọc `'Date'[Month] = "Tháng 3"`. DATESYTD trả về các ngày 1/1 tới 31/3 và đặt bộ lọc trên `'Date'[Date]`. Khi một bộ lọc đặt trên **cột ngày của bảng được đánh dấu Date table**, CALCULATE tự gỡ mọi bộ lọc khác trên bảng Date. Nếu không có cơ chế này, bộ lọc Tháng 3 vẫn còn và YTD chỉ bằng doanh thu tháng 3.

```note
Trong Power BI, bạn bật cơ chế đó bằng **Mark as date table**. Nếu quan hệ nối bằng chính cột ngày của bảng Date (như mô hình này), Power BI cũng tự làm vậy.
```

## So sánh với cùng kỳ

```daxrun
// visual: {"rows": ["'Date'[Quarter]"], "filters": ["'Date'[Year] = 2025"], "extras": ["[Total Sales]"]}
YoY % =
VAR NamTruoc = CALCULATE ( [Total Sales], SAMEPERIODLASTYEAR ( 'Date'[Date] ) )
RETURN DIVIDE ( [Total Sales] - NamTruoc, NamTruoc )
```

## Tự tạo bảng lịch

PL-300 yêu cầu biết tạo bảng lịch chung. Một calculated table đơn giản:

```daxrun
EVALUATE
ADDCOLUMNS (
    CALENDAR ( DATE ( 2025, 12, 25 ), DATE ( 2026, 1, 3 ) ),
    "Năm", YEAR ( [Date] ),
    "Tháng", FORMAT ( [Date], "yyyy-mm" ),
    "Thứ", WEEKDAY ( [Date], 2 )
)
```

```key
- Hàm thời gian trả về bảng ngày; dùng trong CALCULATE.
- Bảng Date phải liền mạch và được đánh dấu; bộ lọc trên cột ngày tự gỡ bộ lọc khác của bảng Date.
- TOTALYTD, SAMEPERIODLASTYEAR, DATEADD, PREVIOUSMONTH là bộ tứ hay gặp nhất.
```

```quiz
{"q": "Báo cáo lọc năm 2025. `CALCULATE([Total Sales], PREVIOUSMONTH('Date'[Date]))` ở dòng Tháng 1 ra gì?", "options": ["BLANK vì đang lọc 2025", "Doanh thu tháng 12/2024", "Doanh thu tháng 1/2025", "Lỗi"], "answer": 1, "explain": "Bộ lọc mới trên cột ngày gỡ bộ lọc năm, nên tháng 12/2024 vẫn được tính."}
```

```quiz
{"q": "TOTALYTD có nhận tham số năm tài chính không?", "options": ["Không", "Có, ví dụ TOTALYTD([m], 'Date'[Date], \"6/30\") cho năm tài chính kết thúc 30/6", "Chỉ trong Excel", "Chỉ nhận tháng 12"], "answer": 1, "explain": "Tham số cuối là ngày kết thúc năm dạng tháng/ngày."}
```

Tham khảo: [TOTALYTD](https://learn.microsoft.com/en-us/dax/totalytd-function-dax), [SAMEPERIODLASTYEAR](https://learn.microsoft.com/en-us/dax/sameperiodlastyear-function-dax), [DATEADD](https://learn.microsoft.com/en-us/dax/dateadd-function-dax), [Bảng Date trong Power BI](https://learn.microsoft.com/en-us/power-bi/guidance/model-date-tables).
