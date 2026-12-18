## Mẫu số cần ít bộ lọc hơn tử số

Tỉ trọng = giá trị của ô / giá trị của "nhóm lớn hơn". Mẫu số là cùng measure nhưng **bỏ bớt bộ lọc**. Họ hàm làm việc này:

| Hàm (làm tham số CALCULATE) | Gỡ bộ lọc trên |
|---|---|
| `REMOVEFILTERS(Product)` hoặc `ALL(Product)` | mọi cột của bảng Product |
| `ALL(Product[Subcategory])` | chỉ một cột |
| `ALLEXCEPT('Date', 'Date'[Year])` | mọi cột của Date trừ Year |

```daxrun
// visual: {"rows": ["Product[Category]", "Product[Subcategory]"], "subtotals": true, "extras": ["[Total Sales]"]}
% tổng = DIVIDE ( [Total Sales], CALCULATE ( [Total Sales], REMOVEFILTERS ( Product ) ) )
```

Thử đổi `REMOVEFILTERS(Product)` thành `ALL(Product[Subcategory])`: mẫu số thành doanh thu của ngành, và mỗi nhóm hàng hiện tỉ trọng **trong ngành**.

## ALLEXCEPT và bảng Date

Muốn "tháng này chiếm bao nhiêu phần trăm của năm", mẫu số phải bỏ mọi bộ lọc thời gian **trừ** năm:

```daxrun
// visual: {"rows": ["'Date'[Year]", "'Date'[Month]"], "extras": ["[Total Sales]"]}
% của năm = DIVIDE ( [Total Sales], CALCULATE ( [Total Sales], ALLEXCEPT ( 'Date', 'Date'[Year] ) ) )
```

## ALL làm bảng, khác ALL làm bộ lọc

Đặt trong CALCULATE, ALL là lệnh **gỡ bộ lọc**. Đặt ở chỗ cần bảng (FILTER, COUNTROWS, SUMX...), ALL **trả về bảng** mọi giá trị, bỏ qua bộ lọc:

```daxrun
// visual: {"rows": ["Product[Category]"]}
Số nhóm hàng (mọi ngành) = COUNTROWS ( ALL ( Product[Subcategory] ) )
```

```note
REMOVEFILTERS chỉ dùng được làm tham số của CALCULATE, nên đọc rõ nghĩa hơn ALL. Microsoft Learn khuyên dùng REMOVEFILTERS khi ý định là gỡ bộ lọc.
```

```key
- Mẫu số = CALCULATE(measure, gỡ bớt bộ lọc).
- ALL(bảng) gỡ cả bảng; ALL(cột) gỡ một cột; ALLEXCEPT giữ lại cột được liệt kê.
- ALL trong vị trí bảng trả về mọi giá trị, không quan tâm bộ lọc.
```

```quiz
{"q": "Ma trận Category > Subcategory. Mẫu số nào cho tỉ trọng của nhóm hàng trong ngành của nó?", "options": ["CALCULATE([Total Sales], ALL(Product))", "CALCULATE([Total Sales], ALL(Product[Subcategory]))", "CALCULATE([Total Sales], ALL(Product[Category]))", "[Total Sales]"], "answer": 1, "explain": "Gỡ bộ lọc nhóm hàng, giữ bộ lọc ngành."}
```

```quiz
{"q": "`ALLEXCEPT('Date', 'Date'[Year])` khi báo cáo còn lọc YearMonth = 2025-03 thì sao?", "options": ["Giữ bộ lọc YearMonth", "Gỡ bộ lọc YearMonth, chỉ giữ Year", "Báo lỗi", "Gỡ luôn Year"], "answer": 1, "explain": "ALLEXCEPT gỡ mọi cột của bảng trừ cột được liệt kê."}
```

Tham khảo: [ALL](https://learn.microsoft.com/en-us/dax/all-function-dax), [REMOVEFILTERS](https://learn.microsoft.com/en-us/dax/removefilters-function-dax), [ALLEXCEPT](https://learn.microsoft.com/en-us/dax/allexcept-function-dax).
