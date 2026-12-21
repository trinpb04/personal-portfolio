## Hai cách ghép bảng

- **merge**: ghép **theo cột khóa**, thêm cột từ bảng khác vào. Giống VLOOKUP/XLOOKUP, `JOIN` trong SQL, Merge Queries trong Power Query.
- **concat**: nối **chồng** các bảng cùng cấu trúc lên nhau (thêm dòng). Giống Append Queries, `UNION ALL`.

```pyrun
import pandas as pd
import numpy as np
sales = pd.read_csv("sales.csv", parse_dates=["OrderDate", "ShipDate"])
products = pd.read_csv("products.csv")
customers = pd.read_csv("customers.csv")
sales.shape, products.shape, customers.shape
```

## merge: thêm thông tin sản phẩm và khách

Bảng bán hàng có `ProductKey`; bảng sản phẩm cũng có `ProductKey` cùng tên, ngành hàng... Ghép theo khóa chung bằng `on`:

```pyrun
sp = sales.merge(
    products[["ProductKey", "ProductName", "Category"]],
    on="ProductKey",
    how="left",
    validate="m:1",
)
print(sp.shape)
sp[["OrderID", "ProductKey", "ProductName", "Category", "SalesAmount"]].head(3)
```

Ba tham số đáng nhớ:

- `on`: cột khóa. Nếu hai bảng đặt tên khác nhau thì dùng `left_on="..."`, `right_on="..."`.
- `how`: kiểu ghép (bên dưới).
- `validate="m:1"`: khẳng định "nhiều dòng bên trái ứng với **một** dòng bên phải". Nếu bảng sản phẩm lỡ có mã trùng, merge báo lỗi ngay thay vì âm thầm nhân bản dòng.

Số dòng vẫn là 1.481 như bảng bán hàng: đúng điều mong đợi khi tra thông tin. Ghép tiếp bảng khách rồi tổng hợp theo miền:

```pyrun
full = sp.merge(customers[["CustomerKey", "Region", "Segment"]], on="CustomerKey", how="left", validate="m:1")
full.groupby("Region")["SalesAmount"].sum().sort_values(ascending=False)
```

## Các kiểu ghép: how

| how | Giữ lại | Giống |
|---|---|---|
| `"left"` | mọi dòng bảng trái, bảng phải không khớp thì NaN | LEFT JOIN, Left Outer |
| `"inner"` | chỉ dòng khớp ở cả hai bảng | INNER JOIN |
| `"right"` | mọi dòng bảng phải | RIGHT JOIN |
| `"outer"` | mọi dòng của cả hai | FULL OUTER JOIN |

Mặc định là `"inner"`, nên dòng không khớp sẽ **biến mất mà không báo**. Khi tra thông tin cho một bảng chính, hãy viết rõ `how="left"`.

`indicator=True` thêm cột `_merge` cho biết dòng đến từ đâu, rất tiện để kiểm tra. Ví dụ khách hàng nào **không mua gì** trong năm 2025 (anti join):

```pyrun
mua_2025 = sales.loc[sales["OrderDate"].dt.year == 2025, ["CustomerKey"]].drop_duplicates()
chk = customers.merge(mua_2025, on="CustomerKey", how="left", indicator=True)
print(chk["_merge"].value_counts())
chk.loc[chk["_merge"] == "left_only", ["CustomerKey", "CustomerName", "City"]].head()
```

## Ghép với dữ liệu trả hàng

Tệp trả hàng ghi mã đơn, ngày trả, lý do. Gắn vào bảng bán hàng để biết dòng nào thuộc đơn bị trả:

```pyrun
returns = pd.read_csv("raw/returns.csv", parse_dates=["ReturnDate"])
with_ret = sales.merge(returns, on="OrderID", how="left")
with_ret["Returned"] = with_ret["ReturnDate"].notna()
with_ret.loc[with_ret["Returned"], ["OrderID", "OrderDate", "ReturnDate", "Reason", "SalesAmount"]]
```

Bốn đơn bị trả tương ứng sáu dòng bán hàng, vì có đơn gồm nhiều sản phẩm.

## Hai lỗi kinh điển

**Khóa khác kiểu.** Đọc mã đơn của tệp trả hàng thành chữ rồi ghép với cột mã đơn dạng số:

```pyrun error
returns_txt = pd.read_csv("raw/returns.csv", dtype=str)
sales.merge(returns_txt, on="OrderID")
```

pandas từ chối vì `250008` (số) và `"250008"` (chữ) không bao giờ bằng nhau. Sửa bằng cách đưa hai cột về cùng kiểu trước khi ghép (`astype(int)` hoặc `astype(str)`).

**Khóa bên phải bị trùng.** Nếu bảng tra có một thành phố xuất hiện hai lần, mỗi khách ở thành phố đó bị **nhân đôi** sau khi ghép, và mọi con số tổng hợp phía sau đều phình ra:

```pyrun
regions = pd.read_csv("raw/regions.csv")
regions_dup = pd.concat([regions, pd.DataFrame({"City": ["Huế"], "Region": ["Miền Trung"]})])
print("Khách:", len(customers), "| Sau khi ghép:", len(customers.merge(regions_dup, on="City", suffixes=("", "_tra"))))
```

```pyrun error
customers.merge(regions_dup, on="City", suffixes=("", "_tra"), validate="m:1")
```

`validate` bắt được ngay. `suffixes` đặt hậu tố cho các cột trùng tên ở hai bảng (ở đây cả hai bảng đều có cột `Region`).

```tip
Sau mỗi lần merge, so số dòng trước và sau. Tra thông tin (`how="left"`, `m:1`) thì số dòng **không được đổi**. Nếu tăng lên, có khóa trùng ở bảng phải.
```

## concat: nối các tháng

Hai tệp đơn tháng 1 và tháng 2 có cùng cột. Đọc từng tệp rồi nối:

```pyrun
thang1 = pd.read_csv("raw/orders_2025_01.csv", thousands=".").dropna(how="all")
thang2 = pd.read_csv("raw/orders_2025_02.csv", thousands=".")
orders = pd.concat([thang1, thang2], ignore_index=True)
print(len(thang1), "+", len(thang2), "=", len(orders))
orders["OrderID"] = orders["OrderID"].astype(int)
orders.tail(3)
```

`ignore_index=True` đánh số lại index từ 0; không có nó, index của tháng 2 bắt đầu lại từ 0 và bị trùng với tháng 1. Có nhiều tệp thì đọc trong một vòng lặp hoặc list comprehension rồi `concat` một lần:

```pyrun
files = ["raw/orders_2025_01.csv", "raw/orders_2025_02.csv"]
orders2 = pd.concat([pd.read_csv(f, thousands=".").assign(SourceFile=f) for f in files], ignore_index=True)
orders2["SourceFile"].value_counts()
```

Cột `SourceFile` ghi lại dòng nào đến từ tệp nào, rất có ích khi cần dò lỗi ngược về tệp gốc.

```key
- `merge(bảng, on=khóa, how="left", validate="m:1")` để tra thêm cột; mặc định how là "inner".
- `indicator=True` để kiểm tra, tìm dòng không khớp (anti join: lọc `_merge == "left_only"`).
- Khóa phải cùng kiểu; khóa bảng phải trùng sẽ nhân bản dòng. So số dòng trước và sau mỗi lần merge.
- `pd.concat([bảng1, bảng2], ignore_index=True)` nối dòng; thêm cột nguồn bằng `assign`.
```

```quiz
{"q": "`sales.merge(returns, on=\"OrderID\")` (không ghi how) trả về những dòng nào?", "options": ["Mọi dòng bán hàng", "Chỉ dòng bán hàng thuộc đơn bị trả", "Mọi dòng của cả hai bảng", "Báo lỗi vì thiếu how"], "answer": 1, "explain": "Mặc định là inner join: chỉ giữ dòng khớp ở cả hai bảng."}
```

```quiz
{"q": "Bảng sales có 1.481 dòng. Sau `sales.merge(products, on=\"ProductKey\", how=\"left\")` có 1.530 dòng. Điều đó cho biết gì?", "options": ["Bình thường", "Có ProductKey bị trùng trong products", "Có sản phẩm không có trong sales", "Có NaN trong SalesAmount"], "answer": 1, "explain": "Tra thông tin kiểu left m:1 thì số dòng không đổi; tăng lên là có khóa trùng ở bảng phải. validate=\"m:1\" sẽ báo lỗi ngay."}
```

```quiz
{"q": "Nối đơn tháng 1 và tháng 2 thành một bảng dùng gì?", "options": ["thang1.merge(thang2, on=\"OrderID\")", "pd.concat([thang1, thang2], ignore_index=True)", "thang1 + thang2", "pd.concat([thang1, thang2], axis=1)"], "answer": 1, "explain": "concat nối chồng các dòng. axis=1 sẽ ghép theo chiều ngang, đặt cột cạnh nhau."}
```

Tham khảo: [pandas: Merge, join, concatenate and compare](https://pandas.pydata.org/docs/user_guide/merging.html), [DataFrame.merge](https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.merge.html), [pandas.concat](https://pandas.pydata.org/docs/reference/api/pandas.concat.html).
