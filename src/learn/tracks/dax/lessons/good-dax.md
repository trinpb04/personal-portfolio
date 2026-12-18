## Đọc được trước, nhanh sau

Phần "Optimize model performance" của PL-300 và trang **DAX best practices** trên Microsoft Learn xoay quanh vài thói quen. Bài này gom lại thành checklist và cho bạn so sánh trực tiếp.

## 1. Dùng biến thay vì lặp lại biểu thức

```daxrun
// visual: {"rows": ["Product[Category]"], "filters": ["'Date'[Year] = 2025"]}
Tăng trưởng (gọn) =
VAR HienTai = [Total Sales]
VAR NamTruoc = CALCULATE ( [Total Sales], DATEADD ( 'Date'[Date], -1, YEAR ) )
RETURN IF ( NOT ISBLANK ( NamTruoc ), DIVIDE ( HienTai - NamTruoc, NamTruoc ) )
```

Không có biến, `CALCULATE(... DATEADD ...)` phải viết (và có thể bị tính) hai, ba lần.

## 2. Lọc cột, đừng lọc cả bảng

```daxrun
DEFINE
    MEASURE Sales[Lọc cột] = CALCULATE ( [Total Sales], Sales[Quantity] >= 2 )
    MEASURE Sales[Lọc bảng] = CALCULATE ( [Total Sales], FILTER ( Sales, Sales[Quantity] >= 2 ) )
EVALUATE
SUMMARIZECOLUMNS ( Product[Category], "Lọc cột", [Lọc cột], "Lọc bảng", [Lọc bảng] )
```

Ở đây hai cách cho cùng số, nhưng `FILTER(Sales, ...)` phải duyệt mọi dòng của bảng fact và đưa **mọi cột** của Sales vào bộ lọc. Trên bảng hàng chục triệu dòng, khác biệt rất lớn; và khi visual có thêm bộ lọc trên cột Sales khác, hai cách có thể ra số khác nhau.

## 3. Dùng đúng hàm

| Thay vì | Dùng |
|---|---|
| `IF(b = 0, BLANK(), a / b)` | `DIVIDE(a, b)` |
| `COUNTROWS(VALUES(cột))` | `DISTINCTCOUNT(cột)` |
| `IF(HASONEVALUE(c), VALUES(c))` | `SELECTEDVALUE(c)` |
| `FILTER(ALL(T[c]), T[c] = x)` trong CALCULATE | `T[c] = x` |
| `ISBLANK([m])` rồi trả 0 khắp nơi | để BLANK, visual tự ẩn dòng trống |

## 4. Tối ưu mô hình (PL-300)

- Bỏ cột và dòng không dùng; giảm độ chi tiết (ví dụ gom theo ngày thay vì theo giây).
- Ưu tiên measure hơn calculated column khi cần tổng hợp; cột tính toán tốn bộ nhớ.
- Quan hệ một nhiều, lọc một chiều; tránh quan hệ hai chiều tràn lan.
- Dùng **Performance Analyzer** để xem visual nào chậm, bấm **Copy query** rồi phân tích trong **DAX query view**.

## 5. Calculation group và quick measure

Khi có 10 measure gốc và muốn YTD, cùng kỳ, YoY cho **từng** measure, thay vì viết 40 measure, PL-300 giới thiệu **calculation group**: một bảng đặc biệt chứa các "calculation item" dùng hàm `SELECTEDMEASURE()`, ví dụ item YTD là `CALCULATE(SELECTEDMEASURE(), DATESYTD('Date'[Date]))`. Người xem chọn item trên slicer và mọi measure đổi theo.

**Quick measure** là trình tạo measure có sẵn trong Power BI (tỉ trọng, lũy kế...). Nó viết DAX hộ bạn; hãy mở ra đọc lại công thức để hiểu và chỉnh.

```note
Trình giả lập của khóa chỉ chạy một phần DAX: measure, calculated column, truy vấn EVALUATE. Calculation group, visual calculations, RLS và Performance Analyzer cần Power BI Desktop thật.
```

```key
- Biến trước, rồi tới hàm đúng, rồi tới lọc cột thay vì bảng.
- Mô hình gọn (ít cột, đúng độ chi tiết, quan hệ một chiều) quan trọng không kém công thức.
- Đo bằng Performance Analyzer và DAX query view, đừng đoán.
```

```quiz
{"q": "Cách nào thường nhanh hơn trong CALCULATE?", "options": ["FILTER(Sales, Sales[Channel] = \"Web\")", "Sales[Channel] = \"Web\"", "Như nhau trong mọi trường hợp", "FILTER(ALL(Sales), Sales[Channel] = \"Web\")"], "answer": 1, "explain": "Điều kiện True/False chỉ lọc một cột (FILTER trên ALL của cột đó), không duyệt cả bảng fact."}
```

```quiz
{"q": "Muốn YTD và YoY cho 12 measure khác nhau mà không viết 24 measure, PL-300 gợi ý gì?", "options": ["Calculated column", "Calculation group", "Quan hệ hai chiều", "Thêm bảng Date thứ hai"], "answer": 1, "explain": "Calculation item dùng SELECTEDMEASURE() để áp một phép biến đổi lên measure đang được hiển thị."}
```

Tham khảo: [DAX best practices](https://learn.microsoft.com/en-us/dax/best-practices/dax-variables), [Performance Analyzer](https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-performance-analyzer), [Calculation groups](https://learn.microsoft.com/en-us/power-bi/transform-model/calculation-groups), [Quick measures](https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-quick-measures).
