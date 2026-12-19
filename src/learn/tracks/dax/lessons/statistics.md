## Vì sao BI cần thống kê

Trung bình là con số được hỏi nhiều nhất, nhưng cũng dễ gây hiểu lầm nhất. Một khách mua đơn 50 triệu có thể đẩy "giá trị đơn trung bình" của cả tháng lên cao, trong khi đa số đơn vẫn chỉ vài trăm nghìn. Trước khi báo cáo một con số trung bình, hãy hỏi thêm ba câu:

1. **Điểm giữa ở đâu?** Trung vị (median), phân vị (percentile).
2. **Dữ liệu phân tán cỡ nào?** Độ lệch chuẩn (standard deviation), phương sai (variance), khoảng tứ phân vị (IQR).
3. **Có giá trị bất thường không?** Ngoại lai (outlier), z-score.

DAX có đủ hàm cho cả ba câu, và hầu hết có hai bản: bản cột (`MEDIAN(cột)`) và bản lặp X (`MEDIANX(bảng, biểu thức)`).

| Câu hỏi | Bản cột | Bản lặp |
|---|---|---|
| Trung bình | `AVERAGE` | `AVERAGEX` |
| Trung vị | `MEDIAN` | `MEDIANX` |
| Phân vị | `PERCENTILE.INC`, `PERCENTILE.EXC` | `PERCENTILEX.INC`, `PERCENTILEX.EXC` |
| Độ lệch chuẩn | `STDEV.S`, `STDEV.P` | `STDEVX.S`, `STDEVX.P` |
| Phương sai | `VAR.S`, `VAR.P` | `VARX.S`, `VARX.P` |
| Trung bình nhân | `GEOMEAN` | `GEOMEANX` |

## Trung bình và trung vị

Trung vị là giá trị đứng giữa khi xếp dữ liệu từ nhỏ tới lớn. Đặt hai số cạnh nhau là cách nhanh nhất để thấy độ lệch:

```daxrun
// visual: {"rows": ["Product[Category]"]}
Giá TB và trung vị = FORMAT ( AVERAGE ( Product[ListPrice] ), "#,0" ) & "  |  " & FORMAT ( MEDIAN ( Product[ListPrice] ), "#,0" )
```

Trung bình lớn hơn hẳn trung vị nghĩa là phân phối **lệch phải**: phần lớn giá trị nhỏ, một ít giá trị rất lớn kéo trung bình lên. Doanh thu, giá trị đơn, thu nhập gần như luôn lệch phải, nên báo cáo trung vị thường trung thực hơn.

```mistake
Bảng `Sales` có một dòng cho mỗi **dòng hàng**, không phải mỗi đơn. `MEDIAN(Sales[SalesAmount])` là trung vị của dòng hàng. Muốn trung vị của **đơn hàng**, phải tính doanh thu từng đơn trước: `MEDIANX(VALUES(Sales[OrderID]), [Total Sales])`.
```

## Phân vị: P25, P75, P90

Phân vị k cho biết k phần trăm dữ liệu nằm dưới nó. Trung vị chính là phân vị 0.5. Hai phân vị hay dùng nhất là Q1 (0.25) và Q3 (0.75): một nửa số đơn nằm giữa Q1 và Q3.

```daxrun
// visual: {"rows": ["Sales[Channel]"], "extras": ["[Order Count]"]}
Q1 đơn = PERCENTILEX.INC ( VALUES ( Sales[OrderID] ), [Total Sales], 0.25 )
```

**INC hay EXC?** Hai cách nội suy khác nhau ở hai đầu:

- `.INC` (inclusive) cho k từ 0 tới 1: k = 0 là min, k = 1 là max. Giống hàm `PERCENTILE` cũ của Excel và giống box plot của đa số công cụ.
- `.EXC` (exclusive) không cho k quá sát hai đầu (k phải nằm giữa 1/(n+1) và n/(n+1)), nên báo lỗi khi nhóm có ít dữ liệu.

Không có lý do đặc biệt thì dùng `.INC`.

```daxrun
EVALUATE
VAR Prices = VALUES ( Product[ListPrice] )
RETURN
    {
        ( "INC 0.25", PERCENTILEX.INC ( Prices, [ListPrice], 0.25 ) ),
        ( "EXC 0.25", PERCENTILEX.EXC ( Prices, [ListPrice], 0.25 ) ),
        ( "INC 0.75", PERCENTILEX.INC ( Prices, [ListPrice], 0.75 ) ),
        ( "EXC 0.75", PERCENTILEX.EXC ( Prices, [ListPrice], 0.75 ) )
    }
```

## Độ lệch chuẩn và phương sai

Độ lệch chuẩn đo các giá trị cách trung bình **trung bình bao xa**, cùng đơn vị với dữ liệu (đồng, sản phẩm...). Phương sai là bình phương của nó, ít khi hiển thị trực tiếp nhưng là thành phần của nhiều công thức.

- `.P` (population) chia cho n: khi dữ liệu là **toàn bộ** tổng thể, ví dụ mọi đơn của tháng.
- `.S` (sample) chia cho n − 1: khi dữ liệu là **mẫu** đại diện cho cái lớn hơn, ví dụ khảo sát 200 khách để nói về mọi khách.

Với hàng trăm dòng, hai bản chênh nhau không đáng kể; với vài dòng, `.S` lớn hơn rõ rệt.

```daxrun
// visual: {"rows": ["Customer[Segment]"], "extras": ["[Order Count]"]}
Độ lệch chuẩn đơn = STDEVX.S ( VALUES ( Sales[OrderID] ), [Total Sales] )
```

Độ lệch chuẩn khó so sánh giữa hai nhóm có quy mô khác nhau (nhóm đơn lớn đương nhiên lệch nhiều đồng hơn). Chia cho trung bình để ra **hệ số biến thiên** (CV), một tỉ lệ không đơn vị: CV 0.3 nghĩa là các giá trị thường lệch khoảng 30% so với trung bình.

## Ngoại lai: quy tắc IQR và z-score

Hai cách phổ biến để đánh dấu giá trị bất thường:

| Cách | Ngưỡng | Khi nào dùng |
|---|---|---|
| IQR (box plot) | ngoài khoảng `Q1 − 1.5 × IQR` tới `Q3 + 1.5 × IQR`, với IQR = Q3 − Q1 | dữ liệu lệch, có đuôi dài; ít bị chính ngoại lai làm sai ngưỡng |
| Z-score | `|x − trung bình| / độ lệch chuẩn > 2` (hoặc 3) | dữ liệu gần phân phối chuẩn, đối xứng |

Mẫu DAX cho IQR: dựng bảng ảo các đơn kèm giá trị, lưu vào biến để chỉ tính một lần, rồi dùng lại cho Q1, Q3 và bộ lọc.

```daxrun
// visual: {"rows": ["Sales[Channel]"], "extras": ["[Order Count]"]}
Ngưỡng trên IQR =
VAR Orders = ADDCOLUMNS ( VALUES ( Sales[OrderID] ), "@v", [Total Sales] )
VAR Q1 = PERCENTILEX.INC ( Orders, [@v], 0.25 )
VAR Q3 = PERCENTILEX.INC ( Orders, [@v], 0.75 )
RETURN
    Q3 + 1.5 * ( Q3 - Q1 )
```

Z-score cần trung bình và độ lệch chuẩn **cố định** (không đổi theo ô), nên phải gỡ bộ lọc của trục, ví dụ `ALL('Date'[YearMonth])`, khi tính chúng:

```daxrun
// visual: {"rows": ["'Date'[YearMonth]"], "extras": ["[Total Sales]"]}
Z-score tháng =
VAR Months = ADDCOLUMNS ( ALL ( 'Date'[YearMonth] ), "@s", [Total Sales] )
VAR Mu = AVERAGEX ( Months, [@s] )
VAR Sd = STDEVX.P ( Months, [@s] )
RETURN
    IF ( HASONEVALUE ( 'Date'[YearMonth] ), DIVIDE ( [Total Sales] - Mu, Sd ) )
```

```mistake
Thống kê **không cộng dồn được**. Trung vị, phân vị, độ lệch chuẩn của cả năm không bằng tổng hay trung bình của 12 tháng. Measure DAX tự tính lại đúng cho mỗi ô; lỗi thường gặp là tính sẵn ở Power Query hay Excel rồi đem cộng trong visual.
```

## Phân phối chuẩn: NORM.DIST và NORM.INV

Khi dữ liệu gần chuẩn, có thể đổi z-score thành xác suất:

- `NORM.S.DIST(z, TRUE)`: xác suất một giá trị nhỏ hơn z (chuẩn tắc). `NORM.S.DIST(1.96, TRUE)` ≈ 0.975.
- `NORM.DIST(x, trung bình, độ lệch chuẩn, TRUE)`: giống trên nhưng nhận số liệu gốc.
- `NORM.INV(p, trung bình, độ lệch chuẩn)`: chiều ngược lại, từ xác suất ra giá trị. Dùng để tính ngưỡng "95% tháng sẽ không vượt quá".

```daxrun
EVALUATE
{
    ( "P(z < 1.96)", NORM.S.DIST ( 1.96, TRUE ) ),
    ( "z ứng với 95%", NORM.S.INV ( 0.95 ) ),
    ( "Ngưỡng 95% khi TB 100, SD 15", NORM.INV ( 0.95, 100, 15 ) )
}
```

## Ngoài DAX: thống kê trong report

Power BI có sẵn nhiều công cụ thống kê không cần viết DAX (bài **Thống kê trong report** của khóa Power BI sẽ thực hành chi tiết):

- **Analytics pane** của line, bar, scatter chart: đường trung bình, trung vị, phân vị, min, max, đường xu hướng, forecast.
- **Quick measures**: một số phép tính thống kê dựng sẵn.
- **Binning và histogram**: nhóm giá trị số thành khoảng (New group → Bin) để xem hình dạng phân phối.
- **Anomaly detection** trên line chart: tự đánh dấu điểm bất thường theo chuỗi thời gian.
- **Box plot**: dùng visual từ AppSource, hoặc tự dựng bằng các measure Q1, trung vị, Q3 như trên.

```key
- Báo cáo trung bình thì nhìn thêm trung vị; chênh nhiều là dữ liệu lệch.
- Bản cột (MEDIAN) tổng hợp một cột; bản X (MEDIANX) tính biểu thức từng dòng rồi tổng hợp, dùng khi cần thống kê theo đơn, theo khách.
- .S cho mẫu (n − 1), .P cho tổng thể (n); .INC là phân vị mặc định nên dùng.
- Ngoại lai: IQR cho dữ liệu lệch, z-score cho dữ liệu gần chuẩn.
- Thống kê không cộng được: để measure tính lại trong từng ô.
```

```quiz
{"q": "Doanh thu trung bình mỗi đơn là 1,8 triệu, trung vị là 650 nghìn. Điều này nói gì?", "options": ["Dữ liệu bị lỗi", "Phân phối lệch phải: vài đơn rất lớn kéo trung bình lên", "Phân phối lệch trái", "Đa số đơn lớn hơn 1,8 triệu"], "answer": 1, "explain": "Trung vị cho biết một nửa số đơn dưới 650 nghìn. Trung bình cao hơn nhiều chỉ có thể do một nhóm nhỏ đơn rất lớn."}
```

```quiz
{"q": "Muốn trung vị giá trị đơn hàng (mỗi đơn nhiều dòng hàng), viết thế nào?", "options": ["MEDIAN(Sales[SalesAmount])", "MEDIANX(Sales, Sales[SalesAmount])", "MEDIANX(VALUES(Sales[OrderID]), [Total Sales])", "AVERAGEX(VALUES(Sales[OrderID]), [Total Sales])"], "answer": 2, "explain": "Phải lặp qua mã đơn và tính doanh thu của từng đơn (context transition qua measure) rồi mới lấy trung vị. Hai lựa chọn đầu là trung vị của dòng hàng."}
```

```quiz
{"q": "Bạn có doanh thu của mọi cửa hàng trong chuỗi. Nên dùng hàm độ lệch chuẩn nào?", "options": ["STDEV.S vì luôn an toàn hơn", "STDEV.P vì đây là toàn bộ tổng thể", "VAR.S", "Không tính được"], "answer": 1, "explain": ".P dùng khi dữ liệu là toàn bộ tổng thể cần mô tả. .S dùng khi dữ liệu là mẫu để suy ra tổng thể lớn hơn."}
```

```quiz
{"q": "P90 doanh thu năm 2025 bằng gì?", "options": ["Trung bình P90 của 4 quý", "Tổng P90 của 4 quý", "P90 tính lại trên mọi đơn của năm 2025", "P90 của quý lớn nhất"], "answer": 2, "explain": "Phân vị không cộng dồn được. Measure tính lại trên toàn bộ dữ liệu trong ngữ cảnh lọc của ô năm."}
```

Tham khảo: [Statistical functions](https://learn.microsoft.com/en-us/dax/statistical-functions-dax), [MEDIANX](https://learn.microsoft.com/en-us/dax/medianx-function-dax), [PERCENTILEX.INC](https://learn.microsoft.com/en-us/dax/percentilex-inc-function-dax), [STDEVX.S](https://learn.microsoft.com/en-us/dax/stdevx-s-function-dax), [NORM.DIST](https://learn.microsoft.com/en-us/dax/norm-dist-function-dax), [Analytics pane](https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-analytics-pane), [Anomaly detection](https://learn.microsoft.com/en-us/power-bi/visuals/power-bi-visualization-anomaly-detection).
