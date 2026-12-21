## Chuẩn bị

Từ bài này dùng lại các bảng sạch. Bảng bán hàng chỉ có mã sản phẩm; để có ngành hàng, tra từ bảng sản phẩm bằng `map` (giống VLOOKUP; bài sau sẽ dùng `merge` cho việc ghép bảng đầy đủ):

```pyrun
import pandas as pd
import numpy as np
sales = pd.read_csv("sales.csv", parse_dates=["OrderDate", "ShipDate"])
products = pd.read_csv("products.csv")
sales["Category"] = sales["ProductKey"].map(products.set_index("ProductKey")["Category"])
sales[["OrderID", "ProductKey", "Category", "Channel", "SalesAmount"]].head(3)
```

## Ý tưởng: tách, tính, gộp

`groupby` làm ba việc: **tách** bảng thành từng nhóm theo giá trị của một (hoặc vài) cột, **tính** một phép tổng hợp trên mỗi nhóm, rồi **gộp** kết quả lại thành một bảng. Giống PivotTable của Excel, hay `GROUP BY` trong SQL.

```pyrun
sales.groupby("Channel")["SalesAmount"].sum()
```

Đọc từ trái qua: nhóm theo Channel, lấy cột SalesAmount, cộng lại. Kết quả là một Series, index là các kênh. Các phép hay dùng: `sum`, `mean`, `median`, `count`, `size`, `nunique`, `min`, `max`, `std`.

```pyrun
sales.groupby("Status").size()
```

`size()` đếm số dòng của mỗi nhóm; `count()` đếm số ô **có giá trị** của từng cột (khác nhau khi có NaN). Đếm số **đơn** (một đơn có nhiều dòng sản phẩm) thì dùng `nunique`:

```pyrun
sales.groupby("Channel")["OrderID"].nunique()
```

Nhiều cột nhóm: truyền list. Kết quả có index nhiều tầng (MultiIndex):

```pyrun
sales.groupby(["Category", "Channel"])["SalesAmount"].sum()
```

## Nhiều phép tính một lúc: agg

`agg` với **named aggregation** đặt luôn tên cột kết quả, cú pháp `TenMoi=("cột", "hàm")`:

```pyrun
by_channel = sales.groupby("Channel").agg(
    DoanhThu=("SalesAmount", "sum"),
    SoDon=("OrderID", "nunique"),
    SoDong=("SalesKey", "count"),
    TBMoiDong=("SalesAmount", "mean"),
)
by_channel["TBMoiDon"] = (by_channel["DoanhThu"] / by_channel["SoDon"]).round(0)
by_channel.sort_values("DoanhThu", ascending=False)
```

Web có doanh thu lớn nhất, nhưng giá trị trung bình mỗi đơn ở Cửa hàng mới cao nhất. Một bảng tổng hợp tốt thường có cả tổng lẫn trung bình để thấy được những điều như vậy.

## Đưa nhóm về thành cột

Cột nhóm nằm trong index. Muốn nó thành cột bình thường (để lọc, ghép, vẽ, xuất Excel) thì `reset_index()`, hoặc `as_index=False` ngay từ đầu:

```pyrun
sales.groupby(["Category", "Channel"], as_index=False)["SalesAmount"].sum().head(4)
```

Nhóm theo một **phép tính** thay vì một cột có sẵn cũng được, ví dụ theo năm của ngày đặt:

```pyrun
sales.groupby(sales["OrderDate"].dt.year)["SalesAmount"].sum()
```

## transform: kết quả nhóm trên từng dòng

`agg` thu mỗi nhóm về **một dòng**. `transform` tính theo nhóm nhưng trả kết quả về **đúng số dòng ban đầu**, để so từng dòng với nhóm của nó. Ví dụ tỉ trọng của mỗi dòng trong doanh thu ngành hàng:

```pyrun
sales["CatTotal"] = sales.groupby("Category")["SalesAmount"].transform("sum")
sales["SharePct"] = (sales["SalesAmount"] / sales["CatTotal"] * 100).round(3)
sales[["Category", "SalesAmount", "CatTotal", "SharePct"]].head(4)
```

Đây là cách viết những thứ như "% so với tổng nhóm", "lệch so với trung bình nhóm", "điền median theo nhóm" (bài giá trị thiếu đã dùng).

## Lọc nhóm

Lọc **dòng** sau khi tổng hợp: tổng hợp trước, rồi lọc bảng kết quả như bình thường. Ví dụ khách có từ 15 đơn trở lên:

```pyrun
don_moi_khach = sales.groupby("CustomerKey")["OrderID"].nunique()
than_thiet = don_moi_khach[don_moi_khach >= 15].sort_values(ascending=False)
print(len(than_thiet), "khách")
than_thiet.head()
```

Muốn giữ **mọi dòng bán hàng** của các khách đó thì dùng `isin` với danh sách vừa tìm:

```pyrun
sales_than_thiet = sales[sales["CustomerKey"].isin(than_thiet.index)]
print(len(sales_than_thiet), "dòng, doanh thu", sales_than_thiet["SalesAmount"].sum())
```

```mistake
Lọc **trước** hay **sau** khi nhóm cho ra con số khác nhau. "Doanh thu các đơn hoàn tất theo kênh" là lọc `Status == "Hoàn tất"` trước rồi mới `groupby`. Còn "kênh có doanh thu trên 200 triệu" là `groupby` trước rồi lọc bảng kết quả. Trước khi viết, hãy hỏi: điều kiện áp lên **từng dòng** hay lên **cả nhóm**?
```

```key
- `df.groupby("cột")["cột_số"].sum()`: tách, tính, gộp; nhiều cột nhóm thì truyền list.
- `size()` đếm dòng, `count()` đếm ô có giá trị, `nunique()` đếm giá trị khác nhau (số đơn).
- `agg(TenMoi=("cột", "hàm"), ...)` cho nhiều phép tính và đặt tên cột.
- `as_index=False` hoặc `reset_index()` để cột nhóm thành cột thường.
- `transform` trả kết quả nhóm về từng dòng: tỉ trọng, lệch so với nhóm, điền theo nhóm.
```

```quiz
{"q": "Một đơn có 3 dòng sản phẩm. Đếm số đơn của mỗi kênh dùng gì?", "options": ["groupby(\"Channel\").size()", "groupby(\"Channel\")[\"OrderID\"].count()", "groupby(\"Channel\")[\"OrderID\"].nunique()", "groupby(\"Channel\")[\"OrderID\"].sum()"], "answer": 2, "explain": "size và count đếm dòng, nên một đơn 3 sản phẩm bị đếm 3 lần. nunique đếm mã đơn khác nhau."}
```

```quiz
{"q": "`sales.groupby(\"Category\")[\"SalesAmount\"].transform(\"sum\")` trả về bao nhiêu giá trị?", "options": ["3, mỗi ngành một số", "Bằng số dòng của sales", "1", "Bằng số sản phẩm"], "answer": 1, "explain": "transform trả về cùng số dòng với bảng gốc: mỗi dòng nhận tổng của ngành mình."}
```

```quiz
{"q": "Cần \"doanh thu theo kênh, chỉ tính đơn hoàn tất\". Thứ tự đúng?", "options": ["groupby rồi lọc Status", "Lọc Status == \"Hoàn tất\" rồi groupby", "Hai cách cho cùng kết quả", "Dùng transform"], "answer": 1, "explain": "Điều kiện áp lên từng dòng nên lọc trước. Sau khi groupby theo kênh, cột Status không còn để lọc."}
```

Tham khảo: [pandas: Group by: split-apply-combine](https://pandas.pydata.org/docs/user_guide/groupby.html), [DataFrameGroupBy.agg](https://pandas.pydata.org/docs/reference/api/pandas.core.groupby.DataFrameGroupBy.agg.html), [DataFrameGroupBy.transform](https://pandas.pydata.org/docs/reference/api/pandas.core.groupby.DataFrameGroupBy.transform.html).
