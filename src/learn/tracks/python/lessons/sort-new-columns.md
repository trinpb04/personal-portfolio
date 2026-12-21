## Chuẩn bị

```pyrun
import pandas as pd
import numpy as np
sales = pd.read_csv("sales.csv", parse_dates=["OrderDate", "ShipDate"])
products = pd.read_csv("products.csv")
```

## Sắp xếp

`sort_values` sắp xếp theo một hay nhiều cột; `ascending=False` để giảm dần:

```pyrun
products.sort_values("ListPrice", ascending=False).head(5)
```

Nhiều cột: truyền list tên cột, và list chiều tương ứng. Dưới đây: theo ngành hàng A tới Z, trong mỗi ngành giá cao trước:

```pyrun
products.sort_values(["Category", "ListPrice"], ascending=[True, False])[["Category", "ProductName", "ListPrice"]].head(8)
```

Lấy N dòng lớn nhất có cách ngắn hơn là `nlargest` (và `nsmallest`):

```pyrun
sales.nlargest(3, "SalesAmount")[["OrderID", "OrderDate", "SalesAmount"]]
```

Sau khi sắp xếp, index vẫn giữ nhãn cũ. Thêm `.reset_index(drop=True)` nếu muốn đánh số lại; `sort_index()` để xếp lại theo index.

## Tạo cột mới từ cột có sẵn

Gán vào một tên cột mới. Phép tính áp cho từng dòng, theo cả cột:

```pyrun
products["Margin"] = products["ListPrice"] - products["UnitCost"]
products["MarginPct"] = (products["Margin"] / products["ListPrice"] * 100).round(1)
products[["ProductName", "ListPrice", "UnitCost", "Margin", "MarginPct"]].head()
```

Một vài phép trên cột hay dùng: `+ - * /`, `.round(n)`, `.abs()`, so sánh ra True/False, `.clip(lower, upper)` để chặn trong một khoảng. Với cột ngày: `sales["OrderDate"].dt.year`, `.dt.month`.

```pyrun
sales["Year"] = sales["OrderDate"].dt.year
sales["ShipDays"] = (sales["ShipDate"] - sales["OrderDate"]).dt.days
sales[["OrderDate", "ShipDate", "Year", "ShipDays"]].head(3)
```

Đổi tên và bỏ cột:

```pyrun
gon = products.rename(columns={"ListPrice": "Gia", "ProductName": "Ten"}).drop(columns=["Subcategory", "LaunchDate"])
gon.head(3)
```

## Cột theo điều kiện: np.where và np.select

`np.where(điều_kiện, nếu_đúng, nếu_sai)` giống hàm IF của Excel:

```pyrun
sales["OrderSize"] = np.where(sales["SalesAmount"] >= 1000000, "Lớn", "Nhỏ")
sales["OrderSize"].value_counts()
```

Nhiều nhánh thì dùng `np.select(danh_sách_điều_kiện, danh_sách_giá_trị, default=...)`. Điều kiện được xét **theo thứ tự**, dòng thỏa điều kiện đầu tiên sẽ nhận giá trị tương ứng:

```pyrun
dieu_kien = [products["ListPrice"] >= 1000000, products["ListPrice"] >= 300000]
gia_tri = ["Cao", "Trung bình"]
products["PriceBand"] = np.select(dieu_kien, gia_tri, default="Thấp")
products["PriceBand"].value_counts()
```

## assign và chuỗi phương thức

`assign` thêm cột nhưng **trả về bảng mới**, không sửa bảng gốc. Kết hợp với ngoặc tròn bao ngoài, ta viết từng bước xuống dòng như một công thức, giống Applied Steps của Power Query:

```pyrun
top_margin = (
    products
    .assign(Margin=lambda d: d["ListPrice"] - d["UnitCost"])
    .query("IsActive")
    .sort_values("Margin", ascending=False)
    [["ProductName", "Category", "Margin"]]
    .head(5)
)
top_margin
```

`lambda d:` nhận bảng ở bước ngay trước, nên dùng được cả cột vừa tạo ở các bước trên.

## Vì sao tránh apply theo từng dòng

`apply` với `axis=1` gọi một hàm Python cho **từng dòng**. Nó dễ viết nhưng chậm hơn phép tính trên cả cột hàng chục tới hàng trăm lần:

```pyrun
import time
t = time.perf_counter()
cach_1 = sales.apply(lambda r: r["Quantity"] * r["UnitPrice"], axis=1)
t1 = time.perf_counter() - t
t = time.perf_counter()
cach_2 = sales["Quantity"] * sales["UnitPrice"]
t2 = time.perf_counter() - t
print(f"apply: {t1 * 1000:.1f} ms, cả cột: {t2 * 1000:.2f} ms, kết quả giống nhau: {cach_1.equals(cach_2)}")
```

Với 1.481 dòng, chênh lệch chỉ vài chục mili giây nên chưa cảm thấy; với bảng vài triệu dòng, đó là vài giây so với vài phút. Ưu tiên phép tính trên cột, `np.where`, `np.select`; chỉ dùng `apply` khi không còn cách nào khác.

```key
- sort_values(cột hoặc list cột, ascending=...); nlargest, nsmallest cho top N.
- Cột mới: df["Mới"] = phép tính trên các cột; .dt.year, .dt.month cho ngày.
- rename(columns={...}), drop(columns=[...]).
- np.where cho hai nhánh, np.select cho nhiều nhánh (xét theo thứ tự).
- assign + ngoặc tròn để viết từng bước; tránh apply theo dòng khi có thể tính cả cột.
```

```quiz
{"q": "Sắp xếp theo Category tăng dần, trong mỗi Category theo ListPrice giảm dần?", "options": ["sort_values([\"Category\", \"ListPrice\"], ascending=False)", "sort_values([\"Category\", \"ListPrice\"], ascending=[True, False])", "sort_values(\"Category\").sort_values(\"ListPrice\")", "sort_values({\"Category\": True, \"ListPrice\": False})"], "answer": 1, "explain": "Truyền list cột và list chiều tương ứng."}
```

```quiz
{"q": "`np.select([x >= 100, x >= 50], [\"A\", \"B\"], default=\"C\")` với x = 120 cho ra gì?", "options": ["\"A\"", "\"B\"", "\"A\" và \"B\"", "\"C\""], "answer": 0, "explain": "Điều kiện xét theo thứ tự, điều kiện đầu tiên đúng thắng."}
```

```quiz
{"q": "Sau `products.assign(Margin=...)`, bảng products có cột Margin chưa?", "options": ["Có", "Chưa: assign trả về bảng mới, phải gán lại nếu muốn giữ", "Chỉ có khi dùng inplace=True", "Báo lỗi"], "answer": 1, "explain": "assign không sửa bảng gốc."}
```

Tham khảo: [DataFrame.sort_values](https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.sort_values.html), [DataFrame.assign](https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.assign.html), [numpy.where](https://numpy.org/doc/stable/reference/generated/numpy.where.html), [numpy.select](https://numpy.org/doc/stable/reference/generated/numpy.select.html).
