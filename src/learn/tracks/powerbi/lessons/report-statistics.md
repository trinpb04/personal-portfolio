## Vì sao cần thống kê trên báo cáo

Một con số trung bình hay một tổng thường che mất câu chuyện. "Giá trị đơn trung bình 450 nghìn" có thể là mọi đơn quanh 450 nghìn, hoặc đa số đơn 200 nghìn và vài đơn vài triệu. Báo cáo tốt cho người xem thấy **phân bố**, **mức điển hình** và **ngoại lai**.

Phần này dùng các công cụ có sẵn trên báo cáo. Các hàm DAX như MEDIAN, PERCENTILE, STDEV, NORM.DIST nằm trong [bài Thống kê của khóa DAX](#/dax/learn/statistics).

| Khái niệm | Ý nghĩa | Trên báo cáo |
|---|---|---|
| **Trung bình** (mean) | tổng chia số phần tử | Average (implicit), AVERAGE, Average line |
| **Trung vị** (median) | giá trị ở giữa khi xếp thứ tự | Median (implicit), MEDIAN, Median line |
| **Bách phân vị** P90 | 90% giá trị nằm dưới mức này | PERCENTILE.INC, Percentile line |
| **Độ lệch chuẩn** | các giá trị tản ra quanh trung bình bao xa | Standard deviation (implicit), STDEV.S / STDEV.P |
| **Tứ phân vị**, IQR | Q1, Q3 và khoảng giữa Q3 - Q1 | box plot |

## Phân bố: histogram bằng bin

Power BI không có visual histogram riêng. Cách làm: tạo **group dạng bin** cho cột số (khung Data > chuột phải cột > New group > Bin), rồi vẽ column chart với cột bin ở trục và số dòng ở giá trị.

Trang dưới đã có bin `UnitPrice (bins)` cỡ 200.000. Biểu đồ trái là histogram đơn giá của các dòng bán; biểu đồ phải đếm số dòng theo số lượng mỗi dòng.

```pbireport
{"start": {"bins": [{"name": "UnitPrice (bins)", "ref": "Sales[UnitPrice]", "size": 200000}], "visuals": [{"type": "column", "x": 10, "y": 10, "w": 560, "h": 300, "fields": {"axis": ["Sales[UnitPrice (bins)]"], "values": ["count(Sales[SalesKey])"]}, "sort": {"by": "axis", "desc": false}, "title": "Số dòng bán theo khoảng đơn giá"}, {"type": "column", "x": 580, "y": 10, "w": 370, "h": 300, "fields": {"axis": ["Sales[Quantity]"], "values": ["count(Sales[SalesKey])"]}, "sort": {"by": "axis", "desc": false}, "title": "Số dòng bán theo số lượng"}, {"type": "card", "x": 10, "y": 320, "w": 300, "h": 120, "fields": {"values": ["avg(Sales[UnitPrice])"]}}, {"type": "card", "x": 320, "y": 320, "w": 300, "h": 120, "fields": {"values": ["median(Sales[UnitPrice])"]}}, {"type": "card", "x": 630, "y": 320, "w": 320, "h": 120, "fields": {"values": ["stdev(Sales[UnitPrice])"]}}]}}
```

Đơn giá **lệch phải**: phần lớn dòng dưới 400 nghìn, một số hàng rất đắt kéo đuôi dài. Vì vậy trung bình (card trái) cao hơn hẳn trung vị (card giữa). Với phân bố lệch, **trung vị** đại diện tốt hơn cho "mức điển hình".

Thử: nút ⋯ bên cạnh `UnitPrice (bins)` trong khung Data > **Edit group** đổi bin thành 100.000 hoặc 500.000. Bin quá nhỏ cho histogram lởm chởm, quá lớn che mất hình dạng.

## Analytics pane

Tab **Analytics** của column, bar, line, scatter chart thêm các đường tham chiếu: **Constant**, **Min**, **Max**, **Average**, **Median**, **Percentile**, **Trend line**; line chart còn có **Forecast**, scatter có **Symmetry shading**. Các đường được tính trên **các điểm đang vẽ**.

```pbireport
{"start": {"visuals": [{"type": "column", "x": 10, "y": 10, "w": 940, "h": 330, "fields": {"axis": ["Product[ProductName]"], "values": ["[Total Sales]"]}, "analytics": [{"type": "average"}, {"type": "median"}, {"type": "percentile", "value": 90}], "title": "Doanh thu theo sản phẩm, kèm trung bình, trung vị và P90"}]}}
```

Ở đây mỗi điểm là doanh thu của một sản phẩm, nên Median line là trung vị của 32 con số đó. Sản phẩm trên đường P90 là nhóm 10% bán chạy nhất. Chọn visual > tab Analytics để thêm, bớt hoặc đổi phần trăm.

## Box plot và ngoại lai

Box plot (hộp và râu) tóm tắt một phân bố trong một hình: hộp từ **Q1** tới **Q3**, vạch giữa là **trung vị**, râu kéo tới giá trị xa nhất trong khoảng **1,5 × IQR**, các chấm ngoài râu là **ngoại lai**. Rất hợp để **so phân bố giữa các nhóm**.

Power BI không có box plot sẵn; dùng custom visual từ AppSource. Ô **Sampling** quyết định mỗi điểm dữ liệu là gì: ở dưới, mỗi đơn hàng là một điểm, giá trị là doanh thu đơn.

```pbireport
{"start": {"visuals": [{"type": "boxplot", "x": 10, "y": 10, "w": 600, "h": 330, "fields": {"axis": ["Product[Category]"], "sample": ["Sales[OrderID]"], "values": ["[Total Sales]"]}, "title": "Giá trị đơn hàng theo ngành"}, {"type": "slicer", "x": 620, "y": 10, "w": 160, "h": 160, "fields": {"field": ["Sales[Channel]"]}}, {"type": "slicer", "x": 790, "y": 10, "w": 160, "h": 160, "fields": {"field": ["Date[Year]"]}}]}}
```

Rê chuột lên hộp để xem số liệu. Dùng slicer kênh và năm để xem phân bố thay đổi thế nào.

Hai cách đánh dấu ngoại lai phổ biến:

| Cách | Quy tắc | Khi nào hợp |
|---|---|---|
| **IQR** | ngoài [Q1 - 1,5 IQR; Q3 + 1,5 IQR] | phân bố lệch, có đuôi dài |
| **z-score** | \|giá trị - trung bình\| / độ lệch chuẩn > 2 hoặc 3 | phân bố gần chuẩn |

Z-score là một measure DAX; kết hợp với **conditional formatting** để tô màu dòng bất thường trong bảng (bài luyện cuối của phần này).

## Quan hệ giữa hai số đo

**Scatter chart** cộng **Trend line** cho thấy hai số đo có đi cùng nhau không. Quick measure **Correlation coefficient** tính hệ số tương quan Pearson giữa hai measure. Nhớ: tương quan không phải nhân quả, và một vài điểm cực lớn có thể kéo đường xu hướng.

```pbireport
{"start": {"visuals": [{"type": "scatter", "x": 10, "y": 10, "w": 620, "h": 340, "fields": {"details": ["Customer[CustomerName]"], "x": ["[Order Count]"], "y": ["[Total Sales]"], "legend": ["Customer[Segment]"]}, "analytics": [{"type": "trend"}]}, {"type": "slicer", "x": 640, "y": 10, "w": 310, "h": 200, "fields": {"field": ["Customer[Region]"]}}]}}
```

## Visual AI có sẵn

- **Key influencers**: yếu tố nào làm một chỉ số tăng hoặc giảm (ví dụ phân khúc khách nào hay trả hàng).
- **Decomposition tree**: bóc tách một tổng theo nhiều chiều, tự gợi ý chiều có giá trị cao nhất.
- **Anomaly detection** trên line chart: đánh dấu điểm bất thường so với dự báo, kèm giải thích.
- **Forecast** trên line chart: dự báo kèm khoảng tin cậy.

Trình mô phỏng chưa có các tính năng này. Chúng tiện để khám phá, nhưng hãy kiểm tra lại kết luận bằng số liệu trước khi đưa vào báo cáo cho người khác.

```key
- Nhìn phân bố trước khi tin một con số trung bình: histogram (bin) hoặc box plot.
- Phân bố lệch: dùng trung vị, bách phân vị; trung bình bị đuôi kéo lệch.
- Analytics pane: các đường tham chiếu tính trên điểm đang vẽ.
- Ngoại lai: IQR cho phân bố lệch, z-score cho phân bố gần chuẩn; tô màu bằng conditional formatting.
- Scatter + trend line cho quan hệ hai số đo; tương quan không phải nhân quả.
```

```quiz
{"q": "Trung bình giá trị đơn 450 nghìn, trung vị 250 nghìn. Điều này cho thấy gì?", "options": ["Dữ liệu sai", "Phân bố lệch phải: vài đơn rất lớn kéo trung bình lên", "Phân bố lệch trái", "Không có ngoại lai"], "answer": 1, "explain": "Trung bình nhạy với giá trị cực lớn, trung vị thì không. Trung bình lớn hơn nhiều trung vị là dấu hiệu lệch phải."}
```

```quiz
{"q": "Median line trên column chart doanh thu theo sản phẩm là trung vị của gì?", "options": ["Của mọi dòng Sales[SalesAmount]", "Của doanh thu từng sản phẩm đang vẽ trên biểu đồ", "Của đơn giá", "Của tổng doanh thu"], "answer": 1, "explain": "Các đường Analytics tính trên các điểm của visual."}
```

```quiz
{"q": "Power BI không có visual histogram. Cách làm histogram thường dùng?", "options": ["Pie chart", "Tạo group dạng bin cho cột số, vẽ column chart đếm số dòng theo bin", "Line chart theo ngày", "Card"], "answer": 1, "explain": "Bin chia cột số thành các khoảng đều nhau, column chart đếm số dòng mỗi khoảng."}
```

```quiz
{"q": "Doanh thu khách hàng lệch phải mạnh. Cách đánh dấu ngoại lai nào ổn định hơn?", "options": ["z-score với ngưỡng 2", "Quy tắc 1,5 × IQR", "Chỉ nhìn trung bình", "Top N"], "answer": 1, "explain": "Z-score dựa vào trung bình và độ lệch chuẩn, hai thứ bị chính các ngoại lai kéo lệch. IQR dựa vào tứ phân vị nên ít bị ảnh hưởng hơn."}
```

Tham khảo: [Analytics pane in Power BI](https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-analytics-pane), [Use grouping and binning](https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-grouping-and-binning), [Key influencers visual](https://learn.microsoft.com/en-us/power-bi/visuals/power-bi-visualization-influencers), [Decomposition tree](https://learn.microsoft.com/en-us/power-bi/visuals/power-bi-visualization-decomposition-tree), [Anomaly detection](https://learn.microsoft.com/en-us/power-bi/visuals/power-bi-visualization-anomaly-detection), [Quick measures](https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-quick-measures).
