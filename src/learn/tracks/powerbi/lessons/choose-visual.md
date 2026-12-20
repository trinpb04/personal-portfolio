## Bắt đầu từ câu hỏi, không phải từ biểu đồ

Một visual tốt trả lời **một câu hỏi** nhanh nhất có thể. Trước khi kéo field, hãy viết câu hỏi ra: "Doanh thu tháng này tăng hay giảm?", "Ngành nào bán chạy nhất?", "Kênh App chiếm bao nhiêu phần?". Loại câu hỏi gần như quyết định loại visual.

| Loại câu hỏi | Ví dụ | Visual hợp |
|---|---|---|
| **So sánh** giữa các mục | Ngành nào doanh thu cao nhất? | Bar chart (thanh ngang), column chart |
| **Xu hướng** theo thời gian | Doanh thu 24 tháng qua thế nào? | Line chart, area chart |
| **Cơ cấu**, phần của tổng | Mỗi kênh chiếm bao nhiêu %? | Donut / pie (ít phần), stacked bar, treemap |
| **Phân bố** | Đơn giá thường rơi vào khoảng nào? | Histogram (column chart trên bin), box plot |
| **Quan hệ** giữa hai số đo | Bán nhiều có thu nhiều? | Scatter chart |
| **Một con số** quan trọng | Doanh thu năm nay là bao nhiêu? | Card, KPI, gauge |
| **Tra cứu chi tiết** | Doanh thu từng sản phẩm, từng tháng? | Table, matrix |
| **Địa lý** | Tỉnh nào bán nhiều? | Map, filled map (chỉ khi vị trí thật sự quan trọng) |

## Thử trên trang báo cáo

Trang dưới đây vẽ doanh thu theo tháng bằng **column chart**. Bấm vào visual để chọn, rồi bấm biểu tượng **Line chart** trong khung Visualizations: field được giữ nguyên, chỉ đổi cách vẽ. Với 24 điểm theo thời gian, line chart cho thấy xu hướng rõ hơn hẳn.

```pbireport
{"start": {"visuals": [{"type": "column", "x": 10, "y": 10, "w": 620, "h": 300, "fields": {"axis": ["Date[YearMonth]"], "values": ["[Total Sales]"]}, "sort": {"by": "axis", "desc": false}}, {"type": "card", "x": 640, "y": 10, "w": 310, "h": 145, "fields": {"values": ["[Total Sales]"]}}, {"type": "pie", "x": 640, "y": 165, "w": 310, "h": 145, "fields": {"axis": ["Sales[Channel]"], "values": ["[Total Sales]"]}}, {"type": "bar", "x": 10, "y": 320, "w": 940, "h": 210, "fields": {"axis": ["Product[Subcategory]"], "values": ["[Total Sales]"]}}]}}
```

Thử thêm: kéo `Product[Category]` vào ô **Legend** của biểu đồ tháng, đổi sang **Stacked column chart**, hoặc kéo một measure khác vào Y-axis. Bấm một phần của donut để xem các visual khác lọc theo kênh đó.

## Các field nằm ở đâu

Mỗi visual có các ô (field well) riêng. Thả một cột văn bản vào ô giá trị, hoặc một measure vào ô trục, là lỗi thường gặp.

| Visual | Ô chính |
|---|---|
| Column / bar / line | X-axis (hoặc Y-axis với bar): cột phân loại; Y-axis: giá trị; Legend: chia series; Tooltips: số đo thêm |
| Donut / pie | Legend: cột phân loại; Values: một giá trị |
| Card | Fields: một giá trị |
| Table | Columns: cả cột lẫn giá trị, theo thứ tự hiển thị |
| Scatter | Values: cột tạo ra từng điểm; X Axis, Y Axis: hai giá trị; Size: cỡ bong bóng |

Kéo một **cột số** (như `Sales[Quantity]`) vào ô giá trị, Power BI tự tạo **implicit measure** "Sum of Quantity". Mũi tên bên cạnh field cho đổi sang Average, Count, Median... Cách này nhanh nhưng khó tái sử dụng: với số đo quan trọng, hãy viết **measure** riêng (explicit measure) trong mô hình.

```mistake
Ba lỗi phổ biến: pie chart với 10 lát (không ai so được các góc nhỏ), trục Y không bắt đầu từ 0 trên column chart (phóng đại khác biệt), và hai trục Y trên cùng một biểu đồ với hai thang đo khác nhau (người đọc dễ hiểu sai tương quan).
```

```tip
Nếu người đọc cần **con số chính xác**, dùng table hoặc matrix, hoặc bật data labels. Nếu họ cần **thấy hình dạng** (cao thấp, lên xuống), dùng biểu đồ. Một trang tốt thường có cả hai: card và biểu đồ ở trên, bảng chi tiết ở dưới.
```

## Visual có sẵn và visual từ AppSource

Power BI có sẵn khoảng ba chục visual. Ngoài ra **AppSource** có hàng trăm custom visual (box plot, Gantt, sankey...). Tổ chức có thể chặn hoặc chỉ cho phép một số custom visual; trước khi dùng, kiểm tra chính sách của nơi làm và ưu tiên visual được Microsoft chứng nhận (certified). Trình mô phỏng có **Box and whisker** để học thống kê; nó là visual AppSource, không có sẵn trong Power BI.

Visual **AI** có sẵn: Key influencers (yếu tố nào ảnh hưởng tới một chỉ số), Decomposition tree (bóc tách một con số theo nhiều chiều), Q&A (hỏi bằng câu tiếng Anh). Trình mô phỏng chưa có các visual này.

```key
- Viết câu hỏi trước, chọn visual theo loại câu hỏi: so sánh, xu hướng, cơ cấu, phân bố, quan hệ, một con số, chi tiết.
- Bar cho so sánh, line cho xu hướng, donut chỉ khi ít phần, scatter cho quan hệ, card cho KPI.
- Mỗi visual có field well riêng; cột số kéo vào ô giá trị thành implicit measure.
- Measure viết sẵn trong mô hình tốt hơn implicit measure cho số đo quan trọng.
```

```quiz
{"q": "Câu hỏi: 'Doanh thu 24 tháng qua đi lên hay đi xuống?'. Visual nào hợp nhất?", "options": ["Pie chart theo tháng", "Line chart theo tháng", "Card", "Scatter chart"], "answer": 1, "explain": "Xu hướng theo thời gian: line chart."}
```

```quiz
{"q": "Cần so sánh doanh thu của 15 nhóm hàng có tên dài. Visual nào dễ đọc nhất?", "options": ["Donut chart", "Clustered bar chart sắp giảm dần", "Line chart", "Gauge"], "answer": 1, "explain": "Thanh ngang để tên dài nằm ngang và so độ dài chính xác; sắp giảm dần để thấy ngay mục lớn nhất."}
```

```quiz
{"q": "Kéo cột Sales[UnitPrice] vào ô Y-axis, Power BI làm gì?", "options": ["Báo lỗi vì không phải measure", "Tạo implicit measure, mặc định Sum of UnitPrice", "Vẽ từng dòng bán", "Tự tạo measure trong mô hình"], "answer": 1, "explain": "Cột số trong ô giá trị được tổng hợp ngầm (mặc định Sum). Với đơn giá, Sum vô nghĩa: đổi sang Average hoặc viết measure riêng."}
```

Tham khảo: [Visualization types in Power BI](https://learn.microsoft.com/en-us/power-bi/visuals/power-bi-visualizations-overview), [Tips for designing a great report](https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-tips-and-tricks-for-creating-reports), [Custom visuals from AppSource](https://learn.microsoft.com/en-us/power-bi/developer/visuals/power-bi-custom-visuals).
