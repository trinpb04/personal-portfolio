## Một trang, một câu chuyện

Người xem báo cáo thường chỉ có vài giây trước khi quyết định đọc tiếp hay không. Vài nguyên tắc bố cục:

- **Mỗi trang một mục đích**: "Tổng quan doanh thu", "Hiệu quả theo kênh". Quá 6 tới 8 visual trên một trang là dấu hiệu nên tách trang.
- **Đọc theo chữ Z**: mắt đi từ góc trên trái sang phải rồi xuống. Đặt **KPI** (card) ở trên cùng bên trái, biểu đồ tổng quan ở giữa, bảng chi tiết ở dưới.
- **Slicer gom một chỗ**: dọc bên trái hoặc một hàng trên cùng, để người xem biết chỗ lọc.
- **Căn thẳng hàng, cách đều**: dùng lưới và tính năng Align / Distribute trong tab Format. Khoảng trắng giúp các nhóm visual tách bạch.
- **Tiêu đề nói điều cần thấy**: "Quý 4/2025 tăng gấp đôi cùng kỳ" hữu ích hơn "Total Sales by YearMonth".

## Theme và màu

**Theme** (View > Themes) đặt bảng màu, font, nền cho cả báo cáo. Có thể tải theme dạng JSON để mọi báo cáo của công ty đồng bộ.

- Dùng màu **có chủ đích**: một màu chính cho dữ liệu, một màu nhấn cho thứ cần chú ý, xám cho phần còn lại.
- Màu mang nghĩa phải nhất quán: nếu "App" màu xanh ở visual này thì cũng xanh ở visual khác.
- **Không chỉ dựa vào màu** để truyền thông tin: khoảng 1 trên 12 nam giới có dạng mù màu. Đỏ - xanh lá là cặp khó phân biệt nhất; thêm nhãn, icon hoặc vị trí.

## Định dạng có điều kiện

Conditional formatting đổi màu theo giá trị: **background color** (thang màu), **font color** theo quy tắc, **data bars**, **icons** trong table/matrix; màu cột theo giá trị trong biểu đồ. Nó làm nổi bật ngoại lệ mà không cần thêm visual.

## Bộ lọc: visual, page, report

Khung **Filters** có ba cấp: bộ lọc trên **visual** (chỉ visual đó), trên **trang** (mọi visual của trang), trên **mọi trang**. Kiểu lọc **Top N** xếp hạng theo một giá trị và chỉ giữ N mục đầu. Người làm báo cáo có thể khóa hoặc ẩn bộ lọc để người xem không đổi được.

## Accessibility

| Việc | Ở đâu |
|---|---|
| **Alt text** cho mỗi visual, viết điều visual muốn nói | Format > General > Alt text |
| **Thứ tự tab** hợp lý khi dùng bàn phím | View > Selection pane > Tab order |
| **Tiêu đề** rõ ràng cho mọi visual | Format > Title |
| **Data labels** hoặc bảng thay thế, không bắt dò trục | Format > Data labels |
| **Tương phản** đủ giữa chữ và nền (ít nhất 4.5:1) | Theme |
| Ẩn visual trang trí khỏi thứ tự tab | Selection pane |

Người xem có thể bấm **Show as a table** (Alt+Shift+F11) để đọc dữ liệu của một visual dưới dạng bảng.

## Sửa một trang báo cáo

Trang dưới đây chạy được nhưng khó đọc. Thử: đổi theme sang **Dễ phân biệt màu**, đặt tiêu đề có ý nghĩa, viết alt text, bật data labels cho biểu đồ ngành hàng, thêm **Data bars** cho cột doanh thu của bảng, và đặt bộ lọc **Top 5** cho bảng.

```pbireport
{"start": {"visuals": [{"type": "column", "x": 10, "y": 10, "w": 460, "h": 260, "fields": {"axis": ["Product[Category]"], "values": ["[Total Sales]"]}}, {"type": "pie", "x": 480, "y": 10, "w": 470, "h": 260, "fields": {"axis": ["Product[Subcategory]"], "values": ["[Total Sales]"]}}, {"type": "table", "x": 10, "y": 280, "w": 940, "h": 250, "fields": {"columns": ["Product[ProductName]", "[Total Sales]", "[Order Count]"]}}]}}
```

Donut với 9 nhóm hàng con ở trên cũng là một vấn đề: bấm nó rồi đổi sang **Clustered bar chart** sẽ dễ so hơn nhiều.

```mistake
Báo cáo "cây thông Noel": mỗi visual một màu, viền đậm, nền ảnh, hiệu ứng bóng. Trang càng nhiều trang trí, dữ liệu càng khó thấy.
```

```key
- Một trang một mục đích, KPI trên trái, slicer gom một chỗ, căn lưới.
- Theme cho đồng bộ; màu có chủ đích và không chỉ dựa vào màu.
- Conditional formatting và Top N giúp làm nổi bật mà không thêm visual.
- Alt text, tab order, tiêu đề, data labels, tương phản: tối thiểu cho accessibility.
```

```quiz
{"q": "Alt text tốt cho một biểu đồ doanh thu theo ngành là gì?", "options": ["Biểu đồ cột", "Total Sales by Category", "Doanh thu theo ngành: Thời trang cao nhất 227 triệu, Nhà cửa thấp nhất 179 triệu", "Để trống, trình đọc màn hình tự đọc"], "answer": 2, "explain": "Alt text nên nói điều người xem cần biết từ visual, không chỉ tên loại biểu đồ."}
```

```quiz
{"q": "Một bộ lọc chỉ cần áp cho một visual. Đặt ở cấp nào?", "options": ["Filters on all pages", "Filters on this page", "Filters on this visual", "Trong Power Query"], "answer": 2, "explain": "Bộ lọc cấp visual chỉ tác động tới visual đó."}
```

```quiz
{"q": "Biểu đồ tô đỏ ngành dưới chỉ tiêu, xanh lá ngành vượt. Vấn đề accessibility?", "options": ["Không có", "Người mù màu đỏ - lục khó phân biệt; nên thêm nhãn hoặc icon", "Màu quá nhạt", "Thiếu Top N"], "answer": 1, "explain": "Đừng chỉ dựa vào màu: thêm nhãn 'Dưới chỉ tiêu', icon hoặc dùng bảng màu dễ phân biệt."}
```

Tham khảo: [Tips for designing a great report](https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-tips-and-tricks-for-creating-reports), [Design reports for accessibility](https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-accessibility-creating-reports), [Report themes](https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-report-themes), [Conditional formatting in tables](https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-conditional-table-formatting), [Filters in reports](https://learn.microsoft.com/en-us/power-bi/create-reports/power-bi-report-add-filter).
