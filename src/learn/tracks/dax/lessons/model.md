## Bạn đang làm việc với một mô hình, không phải một bảng

DAX (Data Analysis Expressions) là ngôn ngữ công thức của Power BI, Analysis Services và Power Pivot. Khác với SQL, bạn hiếm khi tự JOIN: các bảng đã được nối sẵn bằng **quan hệ** trong mô hình, và DAX đi theo các quan hệ đó.

Mô hình của khóa này là một cửa hàng bán lẻ năm 2024 đến 2025, dạng **mô hình sao** (star schema):

| Bảng | Loại | Một dòng là |
|---|---|---|
| `Sales` | fact | một dòng hàng của một đơn (1.481 dòng, 967 đơn) |
| `Product` | dimension | một sản phẩm (32 sản phẩm, 3 ngành hàng) |
| `Customer` | dimension | một khách hàng (140 khách, 17 khách chưa mua) |
| `Date` | dimension | một ngày từ 1/1/2024 tới 31/12/2025 |
| `Stock` | fact | tồn kho cuối tháng của một sản phẩm |
| `Target` | fact | chỉ tiêu theo tháng và ngành hàng |

Bảng **fact** chứa sự kiện và con số (bán được bao nhiêu). Bảng **dimension** chứa thuộc tính để lọc và nhóm (ngành hàng, thành phố, năm). Xem đầy đủ cột và quan hệ ở tab **Sân chơi**.

## Quan hệ một nhiều và hướng lọc

`Sales[ProductKey]` trỏ tới `Product[ProductKey]`: một sản phẩm có nhiều dòng bán. Khi bạn lọc `Product[Category] = "Điện tử"`, bộ lọc **chảy** theo mũi tên từ phía một (Product) sang phía nhiều (Sales). Chiều ngược lại thì không, trừ khi quan hệ được đặt lọc hai chiều.

```daxrun
EVALUATE
SUMMARIZECOLUMNS (
    Product[Category],
    "Số dòng bán", COUNTROWS ( Sales ),
    "Số khách trong bảng Customer", COUNTROWS ( Customer )
)
```

Cột thứ hai đổi theo ngành hàng vì bộ lọc đi từ Product tới Sales. Cột thứ ba luôn là 140: bộ lọc không đi ngược từ Sales sang Customer.

```key
Bộ lọc đi từ bảng dimension (phía một) sang bảng fact (phía nhiều). Muốn biết một con số bị lọc bởi gì, hãy lần theo mũi tên quan hệ.
```

## Vì sao có bảng Date riêng

Các hàm thời gian như lũy kế năm hay cùng kỳ năm trước cần một bảng lịch **liền mạch** (đủ mọi ngày), có cột ngày là khóa và được **Mark as date table**. Bảng `Date` của khóa có sẵn Year, Quarter, Month (sắp theo MonthNumber), YearMonth, Weekday, IsWeekend.

`Sales` nối với `Date` hai lần: qua `OrderDate` (quan hệ đang bật) và qua `ShipDate` (quan hệ tắt, dùng khi cần). Đây là **role-playing dimension**, một mục trong đề PL-300.

```daxrun
EVALUATE
SUMMARIZECOLUMNS ( 'Date'[Year], "Doanh thu", [Total Sales], "Số đơn", [Order Count] )
```

```note
`'Date'` có dấu nháy đơn vì Date trùng tên hàm. Tên bảng có dấu cách hay ký tự đặc biệt cũng phải đặt trong nháy đơn. Cột luôn viết `Bảng[Cột]`, measure viết `[Tên measure]`.
```

```quiz
{"q": "Lọc `Customer[City] = \"Huế\"` thì bảng nào bị lọc theo?", "options": ["Chỉ Customer", "Customer và Sales", "Customer, Sales và Product", "Mọi bảng"], "answer": 1, "explain": "Bộ lọc đi từ Customer (phía một) sang Sales (phía nhiều). Product nằm ở phía một của một quan hệ khác với Sales, nên không bị lọc."}
```

```quiz
{"q": "Vì sao `Sales` nên nối tới bảng `Date` thay vì nhóm thẳng theo `Sales[OrderDate]`?", "options": ["Vì DAX không đọc được cột ngày", "Để có thuộc tính năm, quý, tháng dùng chung và để time intelligence hoạt động", "Để tiết kiệm dung lượng", "Không có lý do"], "answer": 1, "explain": "Bảng lịch chung cho mọi bảng fact cùng một cách nhóm theo thời gian, và các hàm như TOTALYTD cần một bảng ngày liền mạch."}
```

Tham khảo: [Tổng quan DAX](https://learn.microsoft.com/en-us/dax/dax-overview), [Mô hình sao trong Power BI](https://learn.microsoft.com/en-us/power-bi/guidance/star-schema), [Đề cương PL-300](https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/pl-300).
