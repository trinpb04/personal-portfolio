## Quan hệ làm gì

Quan hệ (relationship) nối một cột của bảng này với một cột của bảng kia. Nó không gộp bảng lại: nó cho phép **bộ lọc đi từ bảng này sang bảng kia**. Khi bạn chọn ngành hàng "Điện tử" trên slicer, bộ lọc nằm trên bảng Product; nhờ quan hệ Sales[ProductKey] → Product[ProductKey], nó đi tiếp sang Sales, và measure `[Total Sales]` chỉ cộng các dòng bán sản phẩm điện tử.

Thử ngay: mô hình dưới đây **chưa có quan hệ nào**. Visual cho cùng một số ở mọi ngành hàng. Kéo cột `ProductKey` của thẻ Sales thả lên `ProductKey` của thẻ Product, bấm OK và xem visual thay đổi.

```pbimodel
{"tables": ["Date", "Sales", "Product", "Customer"], "start": {"rels": "none"}, "visuals": [{"rows": ["Product[Category]"], "measure": "[Total Sales]"}, {"rows": ["Customer[Region]"], "measure": "[Total Sales]"}], "height": 560}
```

## Cardinality

| Loại | Ý nghĩa | Ví dụ |
|---|---|---|
| Nhiều - một (*:1) | cột phía một có giá trị duy nhất | Sales[ProductKey] → Product[ProductKey] |
| Một - một (1:1) | cả hai phía duy nhất | Product và bảng thông số kỹ thuật của sản phẩm |
| Nhiều - nhiều (*:*) | cả hai phía lặp lại | Target[Category] và Product[Category] |

Power BI tự đoán cardinality khi bạn tạo quan hệ, dựa vào dữ liệu. Trong mô hình sao gần như mọi quan hệ là nhiều - một từ fact tới dimension. Quan hệ một - một thường là dấu hiệu nên gộp hai bảng; quan hệ nhiều - nhiều nên tránh bằng cách thêm một dimension trung gian (ví dụ bảng Category một dòng mỗi ngành).

```tip
Hộp thoại tạo quan hệ của trình mô phỏng cho biết bao nhiêu dòng của bảng phía nhiều tìm thấy khóa. Nối đúng khóa thì gần như 100% khớp. Tỉ lệ khớp thấp là dấu hiệu nối nhầm cột hoặc dữ liệu thiếu.
```

## Hướng lọc chéo

- **Single** (mặc định): bộ lọc đi từ phía một sang phía nhiều. Product lọc Sales, Sales không lọc ngược Product.
- **Both**: bộ lọc đi cả hai chiều.

Trong sơ đồ, mũi tên giữa đường quan hệ chỉ hướng bộ lọc đi. Ví dụ: đếm số khách đã mua mỗi ngành hàng cần bộ lọc đi Product → Sales → Customer, mà bước Sales → Customer là đi ngược. Đổi quan hệ Sales → Customer thành Both trong mô hình dưới (nút bút chì trong danh sách quan hệ) và xem cột Số khách.

```pbimodel
{"tables": ["Date", "Sales", "Product", "Customer"], "start": {}, "visuals": [{"rows": ["Product[Category]"], "measure": "Số khách = COUNTROWS ( Customer )", "extras": ["[Total Sales]"]}], "height": 540}
```

```warning
Lọc hai chiều tiện nhưng nguy hiểm: dễ tạo đường lọc nhập nhằng, làm mô hình chậm và cho kết quả khó đoán. Microsoft khuyên giữ Single, chỉ bật hai chiều trong measure cần nó bằng `CROSSFILTER(..., BOTH)`.
```

## Active, inactive và đường lọc nhập nhằng

Giữa hai bảng, hoặc dọc một chuỗi bảng, chỉ được có **một đường lọc active**. Nếu bộ lọc có hai đường khác nhau để đi từ Date tới Sales (theo ngày đặt và theo ngày giao), Power BI không biết chọn đường nào. Vì thế quan hệ thứ hai phải **inactive** (nét đứt trong sơ đồ) và chỉ được bật trong measure bằng `USERELATIONSHIP`:

```dax
Doanh thu theo ngày giao =
CALCULATE ( [Total Sales], USERELATIONSHIP ( Sales[ShipDate], 'Date'[Date] ) )
```

Bảng Date ở đây đóng hai vai (ngày đặt, ngày giao), gọi là **role-playing dimension**. Trình mô phỏng, giống Power BI, sẽ chặn bạn kích hoạt một quan hệ nếu nó tạo ra hai đường lọc.

```key
- Quan hệ cho bộ lọc đi giữa các bảng; không có quan hệ thì visual ra cùng một số ở mọi dòng.
- Mô hình sao: nhiều - một, hướng Single, từ dimension tới fact.
- Mỗi cặp bảng chỉ một đường lọc active; quan hệ còn lại để inactive và dùng USERELATIONSHIP.
- Both chỉ khi thật cần, tốt nhất là trong measure.
```

```quiz
{"q": "Visual doanh thu theo vùng ra cùng một số ở mọi vùng. Nguyên nhân khả dĩ nhất?", "options": ["Measure viết sai", "Bảng Customer chưa có quan hệ (active) tới Sales", "Dữ liệu vùng bị trùng", "Thiếu bảng Date"], "answer": 1, "explain": "Bộ lọc trên Customer[Region] không đi tới Sales được, nên mọi ô đều cộng toàn bộ Sales."}
```

```quiz
{"q": "Sales có OrderDate và ShipDate, cả hai cần nối với Date. Làm thế nào?", "options": ["Hai quan hệ cùng active", "Một active, một inactive và dùng USERELATIONSHIP khi cần", "Chỉ nối OrderDate, bỏ ShipDate", "Đặt cả hai thành Both"], "answer": 1, "explain": "Hai quan hệ active tạo hai đường lọc từ Date tới Sales, Power BI không cho phép. Quan hệ phụ để inactive."}
```

```quiz
{"q": "Hướng lọc mặc định Single đi theo chiều nào?", "options": ["Từ phía nhiều sang phía một", "Từ phía một sang phía nhiều", "Cả hai chiều", "Tùy visual"], "answer": 1, "explain": "Bộ lọc trên dimension (phía một) đi sang bảng fact (phía nhiều)."}
```

Tham khảo: [Model relationships in Power BI Desktop](https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-relationships-understand), [Bi-directional relationship guidance](https://learn.microsoft.com/en-us/power-bi/guidance/relationships-bidirectional-filtering), [Active vs inactive relationship guidance](https://learn.microsoft.com/en-us/power-bi/guidance/relationships-active-inactive).
