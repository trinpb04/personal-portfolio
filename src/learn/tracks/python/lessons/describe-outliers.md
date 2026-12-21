## Chuẩn bị: bảng đơn hàng

Bảng `sales` có mỗi dòng là một sản phẩm trong đơn. Câu hỏi "một đơn thường đáng bao nhiêu tiền" cần bảng **mỗi đơn một dòng**, nên gộp trước:

```pyrun
import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
sales = pd.read_csv("sales.csv", parse_dates=["OrderDate", "ShipDate"])
orders = (
    sales.groupby("OrderID")
         .agg(OrderDate=("OrderDate", "first"), Channel=("Channel", "first"),
              CustomerKey=("CustomerKey", "first"), Items=("Quantity", "sum"), Value=("SalesAmount", "sum"))
         .reset_index()
)
print(len(orders), "đơn")
orders.head(3)
```

## describe: tóm tắt một cột số

```pyrun
orders["Value"].describe().round(0)
```

Đọc từ trên xuống: `count` số đơn, `mean` trung bình, `std` độ lệch chuẩn (giá trị cách trung bình bao xa, tính trung bình), `min`, ba **phân vị** 25%, 50%, 75% và `max`.

- 50% chính là **trung vị** (median): một nửa số đơn nhỏ hơn 409.900, một nửa lớn hơn.
- Trung bình 614.417 lớn hơn trung vị nhiều. Đó là dấu hiệu phân bố bị **lệch phải**: vài đơn rất lớn kéo trung bình lên, còn phần đông đơn nhỏ hơn trung bình.

`describe()` trên cả bảng tóm tắt mọi cột số một lúc. Với cột chữ, `describe(include="object")` hay `include="str"` cho số giá trị khác nhau và giá trị hay gặp nhất.

```pyrun
orders[["Items", "Value"]].describe().round(1)
```

## Nhìn hình dạng phân bố

Con số tóm tắt dễ đánh lừa; luôn nhìn histogram trước khi kết luận:

```pyrun
fig, ax = plt.subplots(figsize=(8, 3))
ax.hist(orders["Value"] / 1e6, bins=40, color="#4C72B0")
ax.axvline(orders["Value"].mean() / 1e6, color="red", label="Trung bình")
ax.axvline(orders["Value"].median() / 1e6, color="black", linestyle="--", label="Trung vị")
ax.set_xlabel("Giá trị đơn (triệu đồng)")
ax.set_ylabel("Số đơn")
ax.legend()
plt.show()
```

Đuôi dài bên phải: đa số đơn dưới 1 triệu, lác đác vài đơn 3 tới 6 triệu. Với dữ liệu kiểu này (doanh thu, thu nhập, thời gian chờ), **trung vị** mô tả "đơn điển hình" tốt hơn trung bình. Độ lệch đo bằng `skew()`: 0 là cân đối, dương là lệch phải.

```pyrun
print("skew:", round(orders["Value"].skew(), 2))
```

## Phân vị với quantile

`quantile` lấy phân vị bất kỳ, ví dụ "10% đơn lớn nhất bắt đầu từ bao nhiêu":

```pyrun
orders["Value"].quantile([0.5, 0.9, 0.95, 0.99])
```

Đọc: 90% số đơn dưới 1,38 triệu; 1% đơn lớn nhất từ khoảng 3 triệu trở lên. Phân vị cũng hay dùng để chia nhóm đều nhau (`pd.qcut`, gặp lại trong bài RFM).

## Ngoại lai theo quy tắc IQR

Khoảng tứ phân vị **IQR = Q3 - Q1** là độ rộng của 50% đơn ở giữa. Quy tắc phổ biến (cũng là cách box plot vẽ "râu"): giá trị nằm ngoài khoảng `[Q1 - 1.5 × IQR, Q3 + 1.5 × IQR]` là **ngoại lai** (outlier).

```pyrun
q1, q3 = orders["Value"].quantile([0.25, 0.75])
iqr = q3 - q1
low, high = q1 - 1.5 * iqr, q3 + 1.5 * iqr
print(f"Q1 = {q1:,.0f} | Q3 = {q3:,.0f} | IQR = {iqr:,.0f}")
print(f"Ngưỡng: dưới {low:,.0f} hoặc trên {high:,.0f}")
outliers = orders[(orders["Value"] < low) | (orders["Value"] > high)]
print(len(outliers), "đơn ngoại lai")
```

Ngưỡng dưới âm nên không đơn nào lọt ở phía dưới; 56 đơn vượt ngưỡng trên. Box plot cho thấy cùng điều đó, tách theo kênh:

```pyrun
fig, ax = plt.subplots(figsize=(7, 4))
kenh = ["App", "Web", "Cửa hàng"]
ax.boxplot([orders.loc[orders["Channel"] == c, "Value"] / 1e6 for c in kenh])
ax.set_xticklabels(kenh)
ax.set_ylabel("Giá trị đơn (triệu đồng)")
plt.show()
```

Hộp là 50% đơn ở giữa, vạch trong hộp là trung vị, các chấm phía trên là ngoại lai theo quy tắc 1,5 × IQR.

## Ngoại lai theo z-score

**z-score** = (giá trị - trung bình) / độ lệch chuẩn: giá trị cách trung bình bao nhiêu lần độ lệch chuẩn. Thường coi |z| > 3 là ngoại lai.

```pyrun
orders["z"] = (orders["Value"] - orders["Value"].mean()) / orders["Value"].std()
print((orders["z"].abs() > 3).sum(), "đơn có |z| > 3")
orders.sort_values("z", ascending=False).head(3)[["OrderID", "Channel", "Items", "Value", "z"]]
```

z-score dựa trên trung bình và độ lệch chuẩn, mà hai số này lại bị chính các ngoại lai kéo lệch. Với dữ liệu lệch như giá trị đơn, quy tắc IQR (dựa trên phân vị) đáng tin hơn. z-score hợp với dữ liệu gần hình chuông.

## Ngoại lai rồi làm gì?

Ngoại lai **không** có nghĩa là sai. Trước khi xử lý, hỏi:

1. **Có phải lỗi không?** Số lượng âm, ngày ở tương lai, giá gấp 1000 lần giá niêm yết: sửa hoặc bỏ, và ghi lại.
2. **Có thật nhưng hiếm?** Đơn 6,7 triệu ở cửa hàng có thể là khách mua sỉ: giữ lại. Đó thường là thông tin quan trọng nhất.
3. **Nó có làm lệch con số báo cáo không?** Báo trung vị bên cạnh trung bình, hoặc **cắt ngọn** (clip) khi tính chỉ số nhạy với ngoại lai:

```pyrun
capped = orders["Value"].clip(upper=high)
print(f"Trung bình gốc: {orders['Value'].mean():,.0f}")
print(f"Trung bình sau khi cắt ở ngưỡng IQR: {capped.mean():,.0f}")
print(f"Trung vị (không đổi): {orders['Value'].median():,.0f}")
```

Cắt ngọn đổi con số, nên chỉ dùng khi có lý do và luôn nói rõ trong báo cáo.

## Tóm tắt theo nhóm

`groupby(...).describe()` cho cả bảng tóm tắt mỗi nhóm; chọn vài cột cho dễ đọc:

```pyrun
orders.groupby("Channel")["Value"].describe()[["count", "mean", "50%", "max"]].round(0)
```

Cửa hàng có trung bình cao nhất nhưng trung vị gần bằng App: chênh lệch đến từ vài đơn rất lớn, không phải đơn điển hình lớn hơn.

```quiz
{"q": "Trung bình 614 nghìn, trung vị 410 nghìn. Điều nào đúng?", "options": ["Phân bố lệch trái", "Phần lớn đơn lớn hơn 614 nghìn", "Có vài đơn rất lớn kéo trung bình lên", "Dữ liệu có lỗi"], "answer": 2, "explain": "Trung bình lớn hơn trung vị là dấu hiệu lệch phải: đuôi các giá trị lớn kéo trung bình lên, còn nửa số đơn dưới 410 nghìn."}
```

```quiz
{"q": "Q1 = 200, Q3 = 800. Theo quy tắc 1,5 × IQR, giá trị nào là ngoại lai?", "options": ["1.600", "1.800", "-100", "Cả ba"], "answer": 1, "explain": "IQR = 600, ngưỡng trên = 800 + 900 = 1.700, ngưỡng dưới = 200 - 900 = -700. Chỉ 1.800 vượt ngưỡng."}
```

```quiz
{"q": "Vì sao z-score kém tin cậy với dữ liệu lệch nhiều?", "options": ["Vì không tính được với số âm", "Vì trung bình và độ lệch chuẩn bị chính các ngoại lai kéo lệch", "Vì chỉ dùng cho cột chữ", "Vì luôn cho ra 0"], "answer": 1, "explain": "Các giá trị cực lớn làm tăng cả trung bình lẫn độ lệch chuẩn, nên z của chúng nhỏ đi. Quy tắc IQR dựa trên phân vị nên ít bị ảnh hưởng."}
```

Tham khảo: [pandas: Series.describe](https://pandas.pydata.org/docs/reference/api/pandas.Series.describe.html), [Series.quantile](https://pandas.pydata.org/docs/reference/api/pandas.Series.quantile.html), [Series.clip](https://pandas.pydata.org/docs/reference/api/pandas.Series.clip.html), [matplotlib: Axes.boxplot](https://matplotlib.org/stable/api/_as_gen/matplotlib.axes.Axes.boxplot.html).
