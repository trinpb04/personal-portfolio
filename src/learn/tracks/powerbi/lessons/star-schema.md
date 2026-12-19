## Từ bảng phẳng tới mô hình

Dữ liệu xuất từ hệ thống thường là **một bảng phẳng** (flat table): mỗi dòng bán hàng lặp lại tên sản phẩm, ngành hàng, tên khách, thành phố, vùng... Bảng phẳng dễ đọc trong Excel nhưng là điểm bắt đầu tệ cho Power BI:

- **Tốn bộ nhớ**: tên ngành hàng lặp lại hàng triệu lần.
- **Khó mở rộng**: thêm bảng chỉ tiêu theo ngành hàng thì không có chỗ nào để nối.
- **Dễ tính sai**: đếm số khách trên bảng dòng hàng cần DISTINCTCOUNT, đếm sản phẩm chưa bán được thì bó tay vì sản phẩm đó không có dòng nào.

Power BI (và mọi công cụ BI dựa trên mô hình tabular) được thiết kế cho **mô hình sao** (star schema).

## Fact và dimension

| | Bảng fact | Bảng dimension |
|---|---|---|
| Chứa gì | sự kiện, giao dịch, số đo | đối tượng mô tả: ai, cái gì, ở đâu, khi nào |
| Ví dụ | Sales, Stock, Target | Product, Customer, Date |
| Số dòng | nhiều, tăng liên tục | ít, thay đổi chậm |
| Cột | khóa ngoại + cột số để tổng hợp | khóa + thuộc tính để lọc, nhóm |
| Vai trò trong báo cáo | measure (tổng, đếm, trung bình) | trục, slicer, bộ lọc |

Mỗi bảng fact có một **độ chi tiết** (grain): mỗi dòng của Sales là một dòng hàng của một đơn; mỗi dòng của Stock là tồn kho của một sản phẩm vào cuối một tháng. Xác định grain là việc đầu tiên khi thiết kế, vì nó quyết định measure nào cộng được, measure nào không.

Bảng fact nằm giữa, các dimension xếp quanh và nối vào nó bằng quan hệ một nhiều: nhìn từ trên xuống giống một ngôi sao.

```pbimodel
{"start": {}, "visuals": [{"rows": ["Product[Category]"], "measure": "[Total Sales]"}, {"rows": ["Customer[Region]"], "measure": "[Order Count]"}, {"rows": ["Date[Year]"], "measure": "Tồn kho = SUM ( Stock[OnHand] )"}], "height": 600}
```

Đây là mô hình của khóa học, dùng chung với khóa DAX. Kéo các thẻ bảng để xem rõ hơn, đổi visual kiểm tra ở bên phải. Sales, Stock và Target là ba bảng fact dùng chung dimension Product và Date: mô hình nhiều sao như vậy gọi là **galaxy** hay **fact constellation**.

## Star hay snowflake

Nếu bảng Product được tách tiếp thành Product, Subcategory, Category nối nối tiếp nhau, mô hình thành **bông tuyết** (snowflake). Trong Power BI nên **gộp ngược lại** thành một bảng Product (bằng Merge trong Power Query):

- ít quan hệ hơn, bộ lọc đi ít bước hơn, nhanh hơn;
- danh sách field gọn: người làm báo cáo tìm Category ngay trong Product;
- hierarchy Category > Subcategory > Product nằm gọn trong một bảng.

```mistake
Giữ nguyên bảng phẳng rồi viết DAX "cho chạy được". Mô hình sai thì DAX càng ngày càng phức tạp. Nếu thấy mình viết quá nhiều ALL, FILTER, RELATEDTABLE chỉ để cộng cho đúng, hãy xem lại mô hình trước.
```

## Tách bảng phẳng thành mô hình sao

Quy trình trong Power Query:

1. **Reference** bảng phẳng thành một query mới cho mỗi dimension.
2. Ở query dimension, chọn các cột thuộc tính (Choose Columns), **Remove Duplicates** theo khóa.
3. Nếu nguồn không có khóa, thêm **Index Column** làm khóa thay thế (surrogate key), rồi Merge ngược vào bảng fact để lấy khóa.
4. Ở bảng fact, bỏ các cột thuộc tính, chỉ giữ khóa ngoại và cột số.
5. Tắt **Enable load** cho query bảng phẳng gốc để nó không vào mô hình.

```key
- Fact: giao dịch và số đo, nhiều dòng. Dimension: thuộc tính để lọc và nhóm, ít dòng.
- Grain của bảng fact quyết định cách tổng hợp.
- Ưu tiên star schema; gộp snowflake thành một dimension.
- Mô hình đúng giúp DAX đơn giản.
```

```quiz
{"q": "Bảng nào là bảng fact?", "options": ["Danh sách cửa hàng với địa chỉ và quản lý", "Danh mục sản phẩm với giá niêm yết", "Lượt truy cập website theo ngày, trang và thiết bị", "Danh sách nhân viên"], "answer": 2, "explain": "Lượt truy cập là sự kiện, tăng liên tục và có số đo để cộng. Ba bảng còn lại mô tả đối tượng, là dimension."}
```

```quiz
{"q": "Bảng Product được chuẩn hóa thành Product → Subcategory → Category. Trong Power BI nên làm gì?", "options": ["Giữ nguyên, Power BI thích chuẩn hóa", "Gộp thành một bảng Product có cột Subcategory và Category", "Gộp cả ba vào bảng Sales", "Xóa Category"], "answer": 1, "explain": "Gộp snowflake về một dimension: ít quan hệ hơn, nhanh hơn và dễ dùng hơn."}
```

```quiz
{"q": "Bảng Target có chỉ tiêu theo tháng và ngành hàng. Grain của nó là gì?", "options": ["Dòng hàng", "Ngày và sản phẩm", "Tháng và ngành hàng", "Đơn hàng"], "answer": 2, "explain": "Mỗi dòng là một tháng của một ngành hàng. Vì thế Target không nối thẳng tới Product (mức sản phẩm) hay tới từng ngày được."}
```

Tham khảo: [Understand star schema and the importance for Power BI](https://learn.microsoft.com/en-us/power-bi/guidance/star-schema), [Model relationships](https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-relationships-understand).
