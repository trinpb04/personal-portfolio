## Các visual nói chuyện với nhau

Trên một trang Power BI, bấm vào một phần dữ liệu của visual này sẽ tác động tới các visual khác. Đây là điểm khác lớn nhất giữa báo cáo Power BI và một bộ biểu đồ Excel.

| Kiểu tác động | Visual đích làm gì |
|---|---|
| **Cross-filter** | chỉ còn dữ liệu liên quan tới điểm vừa bấm |
| **Cross-highlight** | vẫn vẽ toàn bộ, phần liên quan đậm, phần còn lại mờ (mặc định với nhiều biểu đồ cột, thanh) |
| **None** | không bị ảnh hưởng |

Bấm lại điểm đó hoặc bấm vào khoảng trống trong visual để bỏ chọn. Giữ **Ctrl** để chọn nhiều điểm.

Thử trên trang dưới: chọn một miền trong slicer, bấm một phần của donut, một cột, một dòng trong bảng. Mọi lựa chọn kết hợp lại theo kiểu **và**.

```pbireport
{"start": {"visuals": [{"type": "slicer", "x": 10, "y": 10, "w": 180, "h": 170, "fields": {"field": ["Customer[Region]"]}}, {"type": "card", "x": 10, "y": 190, "w": 180, "h": 110, "fields": {"values": ["[Total Sales]"]}}, {"type": "column", "x": 200, "y": 10, "w": 450, "h": 290, "fields": {"axis": ["Date[Year]", "Date[Quarter]", "Date[Month]"], "values": ["[Total Sales]"]}, "sort": {"by": "axis", "desc": false}}, {"type": "pie", "x": 660, "y": 10, "w": 290, "h": 290, "fields": {"axis": ["Sales[Channel]"], "values": ["[Total Sales]"]}}, {"type": "table", "x": 10, "y": 310, "w": 940, "h": 220, "fields": {"columns": ["Product[Category]", "Product[Subcategory]", "[Total Sales]", "[Order Count]"]}}]}}
```

Trình mô phỏng luôn dùng cross-filter; Power BI dùng cross-highlight cho nhiều loại biểu đồ, nhưng ý tưởng giống nhau.

## Edit interactions

Không phải lúc nào cũng muốn mọi visual lọc nhau. Ví dụ card "Doanh thu toàn công ty" nên đứng yên để so. Trong Power BI Desktop: chọn visual **nguồn**, bật **Format > Edit interactions**; trên mỗi visual khác hiện các nút **Filter**, **Highlight**, **None**.

Trên trang ở trên: bật **Edit interactions** trên thanh công cụ, chọn slicer, rồi bấm **None** trên card. Chọn lại một miền: card giữ nguyên tổng công ty, các visual khác vẫn lọc.

## Slicer

Slicer là visual chỉ để lọc. Các dạng: **list** (danh sách tích chọn), **dropdown**, **between** (khoảng số, khoảng ngày), **relative date** ("30 ngày gần nhất"), **tile/button**. Vài tính năng hay dùng:

- **Single select** hoặc cho chọn nhiều, ô **Select all**.
- **Sync slicers** (View > Sync slicers): một slicer tác động tới nhiều trang.
- Slicer cũng bị lọc bởi visual khác: slicer thành phố chỉ hiện thành phố của miền đang chọn.

Slicer chiếm chỗ trên trang; nếu chỉ cần lọc thỉnh thoảng, khung **Filters** gọn hơn.

## Drill: hierarchy và drill through

Kéo nhiều cột vào cùng một ô trục (Year, Quarter, Month) tạo **hierarchy**. Các nút trên đầu visual:

| Nút | Làm gì |
|---|---|
| ↑ Drill up | lên một cấp |
| ↓ Drill down (drill mode) | bật chế độ: bấm một cột để đi vào cấp dưới của riêng nó |
| ⇊ Go to the next level | xuống cấp dưới cho mọi giá trị, gộp chung (Q1 của mọi năm cộng lại) |
| ⤓ Expand all down one level | xuống cấp dưới mà giữ cấp trên (2024 Q1, 2024 Q2...) |

Thử với biểu đồ năm trên trang ở trên. **Drill through** là kiểu khác: chuột phải vào một điểm > Drill through để sang một **trang chi tiết** đã lọc sẵn theo điểm đó (ví dụ trang "Chi tiết khách hàng").

## Tooltip, bookmark, button

- **Tooltips**: kéo thêm số đo vào ô Tooltips để hiện khi rê chuột. **Report page tooltip** là một trang nhỏ, hiện ra như tooltip, chứa cả visual.
- **Bookmark** lưu trạng thái trang: bộ lọc, slicer, visual nào đang ẩn hiện. Kết hợp với **button** để làm nút chuyển "Xem theo doanh thu / Xem theo số đơn", hay nút "Xóa mọi bộ lọc".
- **Page navigator** và button điều hướng biến báo cáo thành một ứng dụng nhỏ.

Trình mô phỏng chưa có bookmark, button và drill through; các phần này chỉ đọc lý thuyết.

```key
- Bấm vào dữ liệu ở một visual sẽ cross-filter hoặc cross-highlight các visual khác.
- Edit interactions đặt Filter / Highlight / None cho từng cặp visual nguồn và đích.
- Slicer để lọc, Sync slicers cho nhiều trang; khung Filters gọn hơn khi ít dùng.
- Hierarchy trên trục cho drill up, drill down, next level, expand; drill through sang trang chi tiết.
- Tooltip thêm ngữ cảnh; bookmark và button làm báo cáo như ứng dụng.
```

```quiz
{"q": "Card 'Doanh thu toàn công ty' bị slicer Region lọc mất. Cách sửa nhanh nhất trên báo cáo?", "options": ["Xóa slicer", "Edit interactions: slicer → card đặt None", "Tạo trang mới", "Đổi card thành table"], "answer": 1, "explain": "Edit interactions tắt tác động của slicer lên riêng card đó."}
```

```quiz
{"q": "Trục Year > Quarter. Nút nào cho thấy 2024 Q1, 2024 Q2, ..., 2025 Q4?", "options": ["Drill up", "Go to the next level", "Expand all down one level", "Drill through"], "answer": 2, "explain": "Expand giữ cấp trên và mở cấp dưới. Go to the next level gộp Q1 của mọi năm làm một."}
```

```quiz
{"q": "Muốn bấm một khách hàng trên biểu đồ rồi sang trang chi tiết đơn của khách đó. Dùng gì?", "options": ["Tooltip", "Drill through", "Sync slicers", "Top N"], "answer": 1, "explain": "Drill through chuyển sang trang đích và lọc theo giá trị đã chọn."}
```

Tham khảo: [Change how visuals interact](https://learn.microsoft.com/en-us/power-bi/create-reports/service-reports-visual-interactions), [Slicers](https://learn.microsoft.com/en-us/power-bi/visuals/power-bi-visualization-slicers), [Drill mode in a visual](https://learn.microsoft.com/en-us/power-bi/consumer/end-user-drill), [Drillthrough](https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-drillthrough), [Bookmarks](https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-bookmarks).
