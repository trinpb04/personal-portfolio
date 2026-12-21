## ERD: bảng và quan hệ

Sơ đồ thực thể - quan hệ (ERD) cho thấy **có những bảng nào, mỗi bảng có cột gì, bảng nào nối bảng nào**. Đây là hình bạn vẽ khi thiết kế kho dữ liệu, và cũng là hình Model view của Power BI hiện ra.

Mỗi bảng là một khối có tên ở trên, các cột ở dưới. Đánh dấu:

- **PK** (khóa chính): cột định danh duy nhất mỗi dòng, ví dụ `ProductKey`;
- **FK** (khóa ngoại): cột trỏ sang khóa chính của bảng khác.

## Ký hiệu chân chim

Đầu đường nối cho biết mỗi phía có **một** hay **nhiều** dòng:

| Đầu đường | Đọc là |
|---|---|
| hai vạch `‖` | đúng một |
| chân chim có vòng tròn | không, một hoặc nhiều |
| chân chim có vạch | một hoặc nhiều |

Quan hệ hay gặp nhất là **1 - nhiều**: một sản phẩm xuất hiện trong nhiều dòng bán hàng.

## Star schema

Mô hình bán hàng của các khóa SQL, DAX, Power BI là một **star schema**: bảng **fact** (Sales: mỗi dòng là một lần bán, có số tiền) ở giữa, các bảng **dimension** (Product, Customer, Date: mô tả) xung quanh.

```diagram caption="Star schema bán hàng: dimension ở phía 1, fact ở phía nhiều"
erDiagram
    Product ||--o{ Sales : ""
    Customer ||--o{ Sales : ""
    Date ||--o{ Sales : ""
    Product {
        int ProductKey PK
        string ProductName
        string Category
    }
    Customer {
        int CustomerKey PK
        string CustomerName
        string City
    }
    Sales {
        int OrderID
        int ProductKey FK
        int CustomerKey FK
        date OrderDate FK
        decimal SalesAmount
    }
    Date {
        date Date PK
        int Year
        int Month
    }
    %% @pos Product 40 20
    %% @pos Customer 40 230
    %% @pos Sales 340 110
    %% @pos Date 640 120
```

Cách đặt cho dễ đọc: fact ở giữa, dimension xung quanh, mọi quan hệ đi **từ dimension (1) tới fact (nhiều)**. Power BI lọc theo đúng hướng này: chọn Category trên slicer là Sales được lọc theo.

```mistake
title: Quan hệ nhiều - nhiều vì bảng chiều có khóa trùng
Bảng Date có hai dòng cùng ngày (do nối hai năm tài chính chồng nhau) thì quan hệ Date - Sales thành nhiều - nhiều. Sơ đồ chỉ phản ánh dữ liệu: sửa cho khóa duy nhất trước, rồi quan hệ mới thành 1 - nhiều.
```

## Viết ERD bằng Mermaid

```mermaid
erDiagram
    Customer ||--o{ Orders : "đặt"
    Orders ||--o{ OrderLine : "gồm"
    Product ||--o{ OrderLine : "nằm trong"
    Orders {
        int OrderID PK
        int CustomerKey FK
        date OrderDate
    }
```

- Quan hệ: `A ||--o{ B : "nhãn"`. Bên trái ký hiệu là phía A, bên phải là phía B. `||` là đúng một, `o{` là không hoặc nhiều, `|{` là một hoặc nhiều.
- Cột: `kiểu tên PK` (hoặc `FK`), mỗi cột một dòng trong ngoặc nhọn.
- `--` là nét liền (quan hệ xác định), `..` là nét đứt.

`OrderLine` ở đây là **bảng nối**: một đơn có nhiều sản phẩm, một sản phẩm nằm trong nhiều đơn. Quan hệ nhiều - nhiều được tách thành hai quan hệ 1 - nhiều qua bảng nối.

## Vẽ ERD trong bảng vẽ

Hình **Bảng (ERD)** ở mục Dữ liệu: dòng đầu là tên bảng, các dòng sau là cột (thêm PK, FK ở cuối dòng). Nối hai bảng thì trang tự đặt kiểu ERD, phía bạn kéo **từ** là 1, phía kéo **tới** là nhiều; đổi ở bảng thuộc tính nếu cần.

```quiz
{"q": "Trong star schema, quan hệ giữa Product và Sales thường là gì?", "options": ["Product nhiều - Sales một", "Product một - Sales nhiều", "Một - một", "Nhiều - nhiều"], "answer": 1, "explain": "Mỗi ProductKey có một dòng ở Product nhưng xuất hiện ở nhiều dòng bán hàng."}
```

```quiz
{"q": "Một học viên học nhiều khóa, một khóa có nhiều học viên. Vẽ ERD thế nào cho gọn và đúng?", "options": ["Nối thẳng Student và Course bằng nhiều - nhiều", "Thêm bảng nối Enrollment: Student 1 - nhiều Enrollment, Course 1 - nhiều Enrollment", "Gộp Student và Course thành một bảng", "Không vẽ được bằng ERD"], "answer": 1, "explain": "Bảng nối (ở đây là đăng ký học) tách nhiều - nhiều thành hai quan hệ 1 - nhiều, giống OrderLine giữa Orders và Product."}
```

Tham khảo: [Mermaid: Entity Relationship Diagrams](https://mermaid.js.org/syntax/entityRelationshipDiagram.html), [Microsoft Learn: Understand star schema and the importance for Power BI](https://learn.microsoft.com/power-bi/guidance/star-schema), [Microsoft Learn: Model relationships in Power BI Desktop](https://learn.microsoft.com/power-bi/transform-model/desktop-relationships-understand).
