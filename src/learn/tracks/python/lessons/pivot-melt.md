## Bảng dọc và bảng ngang

Cùng một dữ liệu có thể trình bày hai cách:

- **Dọc (long)**: mỗi dòng là một quan sát, ví dụ `Tháng, Ngành, Chỉ tiêu`. Dễ lọc, dễ groupby, dễ ghép, dễ vẽ bằng seaborn. Dữ liệu nên được **lưu** ở dạng này.
- **Ngang (wide)**: một chiều trải ra thành cột, ví dụ mỗi ngành một cột. Dễ **đọc** cho người, giống PivotTable, hay dùng để trình bày.

Bài này đổi qua lại giữa hai dạng.

```pyrun
import pandas as pd
import numpy as np
sales = pd.read_csv("sales.csv", parse_dates=["OrderDate", "ShipDate"])
products = pd.read_csv("products.csv")
customers = pd.read_csv("customers.csv")
sales = (
    sales.merge(products[["ProductKey", "Category"]], on="ProductKey", how="left", validate="m:1")
         .merge(customers[["CustomerKey", "Region", "Segment"]], on="CustomerKey", how="left", validate="m:1")
)
sales["Year"] = sales["OrderDate"].dt.year
```

## pivot_table: PivotTable trong pandas

Bốn tham số tương ứng bốn ô của PivotTable trong Excel: `index` (Rows), `columns` (Columns), `values` (Values) và `aggfunc` (Summarize by):

```pyrun
pt = sales.pivot_table(
    index="Category",
    columns="Channel",
    values="SalesAmount",
    aggfunc="sum",
    margins=True,
    margins_name="Tổng",
)
pt
```

`margins=True` thêm dòng và cột tổng. Thật ra đây chính là `groupby(["Category", "Channel"]).sum()` rồi xoay kênh lên thành cột; `pivot_table` chỉ gói các bước lại.

So sánh năm, và đếm số đơn thay vì cộng tiền (`aggfunc` nhận mọi hàm của groupby):

```pyrun
yoy = sales.pivot_table(index="Category", columns="Year", values="SalesAmount", aggfunc="sum")
yoy["TangTruong%"] = ((yoy[2025] / yoy[2024] - 1) * 100).round(1)
yoy
```

```pyrun
sales.pivot_table(index="Region", columns="Channel", values="OrderID", aggfunc="nunique", fill_value=0)
```

`fill_value=0` điền 0 vào ô không có dữ liệu (thay vì NaN), hợp lý khi đếm hoặc cộng.

```tip
Tên cột sau pivot là giá trị dữ liệu, có thể là số (2024, 2025) chứ không phải chữ. Vì vậy ở trên viết `yoy[2025]`, không phải `yoy["2025"]`.
```

## crosstab: đếm chéo

`pd.crosstab` đếm số dòng theo hai chiều, không cần `values`. Bao nhiêu khách mỗi phân khúc ở mỗi miền:

```pyrun
pd.crosstab(customers["Region"], customers["Segment"], margins=True)
```

`normalize="index"` đổi thành tỉ lệ theo từng dòng (mỗi dòng cộng lại bằng 1):

```pyrun
(pd.crosstab(customers["Region"], customers["Segment"], normalize="index") * 100).round(1)
```

Miền Trung có tỉ lệ khách VIP cao nhất dù số khách ít nhất: một điều bảng đếm thô không cho thấy ngay.

## pivot: xoay không tổng hợp

`pivot` (không có `_table`) chỉ xoay, **không tổng hợp**. Dùng khi mỗi cặp (index, columns) có đúng một giá trị, như bảng chỉ tiêu: mỗi tháng, mỗi ngành một con số.

```pyrun
targets = pd.read_csv("targets.csv", parse_dates=["MonthStart"])
wide = targets.pivot(index="MonthStart", columns="Category", values="TargetAmount")
wide.head(4)
```

Nếu có cặp bị lặp, `pivot` báo lỗi "Index contains duplicate entries", vì nó không biết gộp hai giá trị thế nào. Khi đó dùng `pivot_table` với một `aggfunc`.

## melt: từ ngang về dọc

Nhiều tệp Excel nhận được ở dạng ngang: mỗi tháng hay mỗi ngành là một cột. `melt` đưa về dạng dọc. `id_vars` là các cột giữ nguyên, các cột còn lại bị "nấu chảy" thành hai cột tên và giá trị:

```pyrun
wide_reset = wide.reset_index()
long = wide_reset.melt(id_vars="MonthStart", var_name="Category", value_name="TargetAmount")
print(wide_reset.shape, "->", long.shape)
long.head(4)
```

24 tháng × 3 ngành = 72 dòng, đúng bằng bảng chỉ tiêu ban đầu. `melt` chính là Unpivot Columns của Power Query.

Khi đã ở dạng dọc, mọi thứ quen thuộc lại dùng được, ví dụ tổng chỉ tiêu theo năm:

```pyrun
long.groupby(long["MonthStart"].dt.year)["TargetAmount"].sum()
```

```mistake
Tính toán trên bảng ngang thường phải viết lặp từng cột (`df["Nhà cửa"] + df["Thời trang"] + ...`) và vỡ khi có thêm ngành mới. Hãy giữ dữ liệu dạng dọc khi xử lý, chỉ xoay sang ngang ở bước cuối để trình bày.
```

```key
- `pivot_table(index, columns, values, aggfunc, margins, fill_value)`: PivotTable, có tổng hợp.
- `pd.crosstab(a, b, normalize=...)`: đếm chéo hai chiều, tỉ lệ theo dòng hoặc cột.
- `pivot`: chỉ xoay, mỗi cặp phải duy nhất.
- `melt(id_vars, var_name, value_name)`: ngang về dọc (Unpivot).
- Lưu và xử lý ở dạng dọc, xoay ngang để trình bày.
```

```quiz
{"q": "Bảng có cột Tháng, Ngành, Doanh thu, nhưng có những tháng một ngành xuất hiện hai dòng. Muốn mỗi ngành một cột với tổng doanh thu, dùng gì?", "options": ["pivot", "pivot_table với aggfunc=\"sum\"", "melt", "crosstab"], "answer": 1, "explain": "pivot báo lỗi khi cặp (index, columns) bị lặp; pivot_table gộp các giá trị lặp bằng aggfunc."}
```

```quiz
{"q": "Tệp Excel có cột Sản phẩm và 12 cột T1 tới T12 (số lượng bán từng tháng). Đưa về 3 cột Sản phẩm, Tháng, Số lượng bằng?", "options": ["df.pivot(index=\"Sản phẩm\")", "df.melt(id_vars=\"Sản phẩm\", var_name=\"Tháng\", value_name=\"Số lượng\")", "pd.crosstab(df[\"Sản phẩm\"], df[\"T1\"])", "df.T"], "answer": 1, "explain": "melt giữ cột id_vars và gộp các cột còn lại thành cặp tên, giá trị."}
```

```quiz
{"q": "`pd.crosstab(customers[\"Region\"], customers[\"Segment\"], normalize=\"index\")`: con số ở mỗi dòng cộng lại bằng?", "options": ["Số khách của miền", "1", "100", "Tổng số khách"], "answer": 1, "explain": "normalize=\"index\" chia mỗi ô cho tổng dòng của nó, nên mỗi dòng cộng lại bằng 1."}
```

Tham khảo: [pandas: Reshaping and pivot tables](https://pandas.pydata.org/docs/user_guide/reshaping.html), [DataFrame.pivot_table](https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.pivot_table.html), [DataFrame.melt](https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.melt.html), [pandas.crosstab](https://pandas.pydata.org/docs/reference/api/pandas.crosstab.html).
