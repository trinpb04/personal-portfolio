## Một measure, nhiều cấp của ma trận

Ma trận có tổng phụ gồm các ô ở **nhiều cấp**: dòng chi tiết, dòng tổng phụ, dòng Tổng. Cùng một measure được tính ở mọi cấp, và đôi khi mỗi cấp cần công thức khác.

`ISINSCOPE(cột)` trả về TRUE khi cột đang là **cột nhóm** của ô hiện tại. Ở dòng nhóm hàng, cả Category lẫn Subcategory đều "in scope", nên luôn kiểm tra cấp sâu nhất trước:

```daxrun
// visual: {"rows": ["Product[Category]", "Product[Subcategory]"], "subtotals": true}
Cấp = SWITCH ( TRUE (), ISINSCOPE ( Product[Subcategory] ), "nhóm hàng", ISINSCOPE ( Product[Category] ), "ngành", "tổng" )
```

```note
`HASONEVALUE(cột)` chỉ hỏi "cột có đúng một giá trị không". Nếu slicer chọn đúng một ngành, HASONEVALUE(Category) đúng cả ở dòng Tổng, còn ISINSCOPE thì không. Để phân biệt cấp trong ma trận, dùng ISINSCOPE.
```

## % so với cấp cha

```daxrun
// visual: {"rows": ["Product[Category]", "Product[Subcategory]"], "subtotals": true, "extras": ["[Total Sales]"]}
% cấp cha =
SWITCH (
    TRUE (),
    ISINSCOPE ( Product[Subcategory] ), DIVIDE ( [Total Sales], CALCULATE ( [Total Sales], ALL ( Product[Subcategory] ) ) ),
    ISINSCOPE ( Product[Category] ), DIVIDE ( [Total Sales], CALCULATE ( [Total Sales], ALL ( Product[Category] ) ) ),
    1
)
```

## ALLSELECTED: tổng theo lựa chọn của người xem

`ALL` gỡ hết, kể cả bộ lọc người xem chọn trên slicer. `ALLSELECTED` chỉ gỡ bộ lọc do **chính visual** tạo ra (dòng, cột), giữ lại slicer và bộ lọc trang. Nhờ vậy tỉ trọng luôn cộng lại thành 100% của phần đang hiển thị:

```daxrun
// visual: {"rows": ["Product[Category]"], "filters": ["Product[Category] IN { \"Điện tử\", \"Nhà cửa\" }"], "extras": ["[Total Sales]"]}
% trong lựa chọn = DIVIDE ( [Total Sales], CALCULATE ( [Total Sales], ALLSELECTED ( Product ) ) )
```

Đổi `ALLSELECTED` thành `ALL` để thấy hai dòng không còn cộng thành 100%.

```tip
Power BI có **visual calculations** (PL-300 có mục này): các phép như % của tổng, lũy kế, hạng được viết thẳng trên visual bằng hàm như `COLLAPSE`, `RUNNINGSUM`, `RANK`. Chúng tiện cho một visual cụ thể, còn measure dùng lại được khắp báo cáo. Trình giả lập này chưa chạy visual calculations.
```

```key
- ISINSCOPE: ô đang ở cấp nào; kiểm tra từ cấp sâu nhất.
- ALL gỡ cả slicer; ALLSELECTED giữ slicer, chỉ gỡ bộ lọc của visual.
```

```quiz
{"q": "Slicer chọn 2 trong 3 ngành. Muốn tỉ trọng của các ngành hiển thị cộng lại 100%, mẫu số là gì?", "options": ["CALCULATE([Total Sales], ALL(Product))", "CALCULATE([Total Sales], ALLSELECTED(Product))", "[Total Sales]", "SUM(Sales[SalesAmount])"], "answer": 1, "explain": "ALLSELECTED giữ lựa chọn của slicer."}
```

Tham khảo: [ISINSCOPE](https://learn.microsoft.com/en-us/dax/isinscope-function-dax), [ALLSELECTED](https://learn.microsoft.com/en-us/dax/allselected-function-dax), [Visual calculations](https://learn.microsoft.com/en-us/power-bi/transform-model/desktop-visual-calculations-overview).
