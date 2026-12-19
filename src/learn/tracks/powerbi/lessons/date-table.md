## Vì sao cần bảng Date riêng

Gần như báo cáo nào cũng phân tích theo thời gian: theo năm, quý, tháng, thứ trong tuần, so với cùng kỳ năm trước. Bảng Date (bảng lịch) là dimension cho mọi câu hỏi đó. Yêu cầu của một bảng Date đúng chuẩn:

- **Mỗi ngày một dòng**, liên tục, không thiếu ngày nào (kể cả ngày không có giao dịch).
- **Phủ trọn năm**: từ 1/1 của năm đầu tới 31/12 của năm cuối.
- Có các cột để nhóm: Year, Quarter, MonthNumber, Month, YearMonth, Weekday...
- Được **đánh dấu là bảng ngày** (Mark as date table).

```note
Power BI có tùy chọn **Auto date/time**: tự tạo một bảng ngày ẩn cho **mỗi** cột ngày. Tiện khi mới học nhưng làm mô hình to ra và không dùng chung được giữa các bảng fact. Với mô hình thật, tắt nó (File > Options > Data Load) và dùng một bảng Date của riêng bạn.
```

## Tạo bảng Date

Ba cách thường gặp:

1. **Lấy từ kho dữ liệu** (data warehouse thường có sẵn bảng lịch): cách tốt nhất.
2. **Power Query**: `List.Dates` rồi chuyển thành bảng, thêm cột bằng Add Column > Date.
3. **DAX, bảng tính toán** (Modeling > New table):

```dax
Lịch =
VAR FirstYear = YEAR ( MIN ( Sales[OrderDate] ) )
VAR LastYear = YEAR ( MAX ( Sales[OrderDate] ) )
RETURN
    ADDCOLUMNS (
        CALENDAR ( DATE ( FirstYear, 1, 1 ), DATE ( LastYear, 12, 31 ) ),
        "Year", YEAR ( [Date] ),
        "Quarter", "Q" & QUARTER ( [Date] ),
        "MonthNumber", MONTH ( [Date] ),
        "Month", "Tháng " & MONTH ( [Date] ),
        "YearMonth", FORMAT ( [Date], "yyyy-mm" )
    )
```

`CALENDAR(start, end)` cho bảng một cột `[Date]` liên tục. `CALENDARAUTO()` tự quét mọi cột ngày trong mô hình để chọn khoảng, nhưng dễ ra khoảng quá rộng vì nó tính cả ngày sinh, ngày đăng ký và các cột ngày không liên quan.

## Mark as date table

Đánh dấu một bảng là bảng ngày cho Power BI biết đây là lịch chuẩn của mô hình. Power BI kiểm tra cột ngày: duy nhất, không trống, liên tục. Các hàm time intelligence như `TOTALYTD`, `SAMEPERIODLASTYEAR`, `DATEADD` hoạt động đúng nhất trên bảng như vậy.

Trong trình mô phỏng: bấm nút **⋯** trên đầu thẻ bảng Date, chọn **Mark as date table**. Thử đánh dấu bảng Stock và đọc thông báo lỗi: cột Date của Stock có ngày lặp lại.

## Sort by column

Cột `Month` là văn bản nên mặc định sắp theo chữ cái: Tháng 1, Tháng 10, Tháng 11, Tháng 12, Tháng 2... **Sort by column** bảo Power BI dùng cột `MonthNumber` làm thứ tự cho `Month`. Mô hình dưới đây đã bị gỡ Sort by column: xem visual, rồi bấm vào cột `Month` trong thẻ Date và đặt lại.

```pbimodel
{"tables": ["Date", "Sales", "Product", "Customer"], "start": {"sortBy": {}}, "visuals": [{"rows": ["Date[Month]"], "measure": "[Total Sales]"}, {"rows": ["Date[Weekday]"], "measure": "[Order Count]"}], "height": 560}
```

Cột dùng để sắp xếp phải có **đúng một giá trị** cho mỗi giá trị của cột được sắp: `Month` sắp theo `MonthNumber` được, nhưng không sắp theo `Year` được vì "Tháng 1" ứng với cả 2024 và 2025.

```key
- Một bảng Date liên tục, trọn năm, dùng chung cho mọi bảng fact.
- Tắt Auto date/time trong mô hình thật.
- Mark as date table để time intelligence chạy đúng.
- Sort by column cho tên tháng, tên thứ; ẩn cột số dùng để sắp.
```

```quiz
{"q": "Bảng Date chỉ có những ngày có đơn hàng. Vấn đề là gì?", "options": ["Không có vấn đề", "Bảng không liên tục: time intelligence và các phép so sánh theo ngày có thể sai", "Bảng quá lớn", "Không tạo quan hệ được"], "answer": 1, "explain": "Bảng ngày phải có mọi ngày, kể cả ngày không bán được gì."}
```

```quiz
{"q": "Cột Month hiện Tháng 1, Tháng 10, Tháng 11... Cách sửa đúng?", "options": ["Đổi tên thành 01, 02...", "Sort by column theo MonthNumber", "Sắp xếp trong Power Query", "Dùng FORMAT"], "answer": 1, "explain": "Sort by column giữ được tên tháng đẹp mà vẫn sắp theo thứ tự số."}
```

Tham khảo: [Create date tables in Power BI Desktop](https://learn.microsoft.com/en-us/power-bi/guidance/model-date-tables), [Set and use date tables](https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-date-tables), [Sort by column](https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-sort-by-column).
