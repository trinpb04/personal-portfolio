## Chuẩn bị

Câu hỏi hay gặp nhất của một Data Analyst là theo thời gian: tháng này so với tháng trước, so với cùng kỳ năm ngoái, xu hướng ra sao, đạt bao nhiêu phần trăm chỉ tiêu. Bài này trả lời từng câu bằng pandas.

```pyrun
import pandas as pd
import numpy as np
sales = pd.read_csv("sales.csv", parse_dates=["OrderDate", "ShipDate"])
products = pd.read_csv("products.csv")
sales = sales.merge(products[["ProductKey", "Category"]], on="ProductKey", how="left", validate="m:1")
print(sales["OrderDate"].min(), "->", sales["OrderDate"].max())
```

## Gom theo tháng: resample

`resample` là `groupby` theo **khoảng thời gian**. Nó cần cột ngày làm index, nên `set_index` trước. `"MS"` nghĩa là gom theo tháng, nhãn là ngày đầu tháng (Month Start):

```pyrun
monthly = sales.set_index("OrderDate")["SalesAmount"].resample("MS").sum()
print(len(monthly), "tháng")
monthly.head()
```

| Mã | Khoảng | Nhãn |
|---|---|---|
| `"D"` | ngày | |
| `"W-MON"` | tuần | tuần bắt đầu thứ Hai |
| `"MS"`, `"ME"` | tháng | đầu tháng, cuối tháng |
| `"QS"` | quý | đầu quý |
| `"YS"` | năm | đầu năm |

Không muốn đổi index thì dùng `pd.Grouper` trong `groupby`, cho cùng kết quả và kết hợp được với cột khác:

```pyrun
by_cat = sales.groupby([pd.Grouper(key="OrderDate", freq="MS"), "Category"])["SalesAmount"].sum()
by_cat.head(6)
```

Một khác biệt quan trọng giữa `resample` và `groupby` theo ngày: `resample` tạo đủ **mọi** khoảng, kể cả khoảng không có giao dịch (tổng bằng 0), còn `groupby` chỉ có những ngày có dữ liệu:

```pyrun
daily_g = sales.groupby("OrderDate")["SalesAmount"].sum()
daily_r = sales.set_index("OrderDate")["SalesAmount"].resample("D").sum()
print("groupby:", len(daily_g), "ngày | resample:", len(daily_r), "ngày | ngày không bán được gì:", (daily_r == 0).sum())
```

Tính "doanh thu trung bình mỗi ngày" trên `daily_g` sẽ bỏ sót 199 ngày bằng 0 và cho con số cao hơn thực tế.

## So với kỳ trước: pct_change và shift

`shift(1)` dời chuỗi xuống một dòng: mỗi tháng nhận giá trị của tháng trước. Từ đó tính tăng trưởng. `pct_change()` làm sẵn phép `hiện tại / trước - 1`:

```pyrun
m = monthly.to_frame("Revenue")
m["PrevMonth"] = m["Revenue"].shift(1)
m["MoM%"] = (m["Revenue"].pct_change() * 100).round(1)
m["SameMonthLY"] = m["Revenue"].shift(12)
m["YoY%"] = (m["Revenue"].pct_change(12) * 100).round(1)
m.tail(6)
```

So với **cùng kỳ năm trước** (YoY) là `shift(12)` hay `pct_change(12)` trên chuỗi tháng. Các tháng 2024 có YoY trống vì không có năm 2023 để so. Chỉ dùng `shift(12)` khi chuỗi **liên tục đủ tháng**, nếu không sẽ so nhầm tháng; `resample` đảm bảo điều đó.

```warning
Tăng trưởng tháng (MoM) của dữ liệu bán lẻ dao động rất mạnh theo mùa: tháng 7/2025 giảm 34% so với tháng 6 nhưng vẫn tăng so với tháng 7/2024. Khi báo cáo, YoY thường nói lên xu hướng thật đáng tin hơn MoM.
```

## Xu hướng: rolling và cumsum

Trung bình trượt 3 tháng làm mượt các dao động, dễ thấy xu hướng hơn. `rolling(3)` lấy cửa sổ 3 dòng gần nhất (2 dòng đầu chưa đủ cửa sổ nên trống):

```pyrun
m["MA3"] = m["Revenue"].rolling(3).mean().round(0)
m[["Revenue", "MA3"]].tail(6)
```

Lũy kế từ đầu năm (YTD): `cumsum` theo từng năm, tức `groupby` năm rồi `cumsum`:

```pyrun
m["YTD"] = m.groupby(m.index.year)["Revenue"].cumsum()
m.loc["2025", ["Revenue", "YTD"]].tail(3)
```

Với index là ngày, `m.loc["2025"]` lấy cả năm 2025, `m.loc["2025-03":"2025-06"]` lấy một khoảng tháng: tiện hơn viết điều kiện lọc.

Vẽ nhanh để nhìn (phần trực quan sẽ học kỹ):

```pyrun
import matplotlib.pyplot as plt
ax = m[["Revenue", "MA3"]].plot(figsize=(9, 3.5), title="Doanh thu theo tháng và trung bình trượt 3 tháng")
ax.set_xlabel("")
plt.show()
```

## So với chỉ tiêu

Bảng chỉ tiêu theo tháng và ngành. Gom doanh thu theo đúng hai chiều đó, đổi tên cột ngày cho khớp, rồi `merge`:

```pyrun
targets = pd.read_csv("targets.csv", parse_dates=["MonthStart"])
actual = (
    sales.groupby([pd.Grouper(key="OrderDate", freq="MS"), "Category"])["SalesAmount"].sum()
         .reset_index()
         .rename(columns={"OrderDate": "MonthStart"})
)
vs = targets.merge(actual, on=["MonthStart", "Category"], how="left", validate="1:1")
vs["Achieved%"] = (vs["SalesAmount"] / vs["TargetAmount"] * 100).round(1)
vs.head(6)
```

Bao nhiêu (tháng, ngành) đạt chỉ tiêu mỗi năm:

```pyrun
vs["Hit"] = vs["Achieved%"] >= 100
vs.groupby(vs["MonthStart"].dt.year)["Hit"].agg(["sum", "count", "mean"])
```

`mean` của cột True/False là tỉ lệ True: một mẹo rất hay dùng.

```key
- `set_index(ngày).resample("MS").sum()` hoặc `groupby(pd.Grouper(key=ngày, freq="MS"))`; resample tạo đủ mọi khoảng.
- `shift(n)` dời chuỗi; `pct_change()` cho MoM, `pct_change(12)` cho YoY trên chuỗi tháng liên tục.
- `rolling(3).mean()` làm mượt; `groupby(năm).cumsum()` cho lũy kế từ đầu năm.
- Index là ngày thì lọc nhanh bằng `.loc["2025"]`, `.loc["2025-03":"2025-06"]`.
- So chỉ tiêu: tổng hợp đúng cùng chiều với bảng chỉ tiêu rồi merge theo các khóa đó.
```

```quiz
{"q": "Chuỗi doanh thu tháng liên tục từ 1/2024 tới 12/2025. `s.pct_change(12)` tại tháng 3/2025 so với?", "options": ["Tháng 2/2025", "Tháng 3/2024", "Trung bình 12 tháng trước", "Tháng 1/2025"], "answer": 1, "explain": "Dời 12 dòng trên chuỗi tháng là cùng tháng năm trước, tức tăng trưởng YoY."}
```

```quiz
{"q": "Vì sao trung bình doanh thu mỗi ngày tính từ `sales.groupby(\"OrderDate\").sum()` có thể sai?", "options": ["Vì groupby không cộng được ngày", "Vì những ngày không có đơn không xuất hiện, nên bị bỏ khỏi phép chia", "Vì OrderDate có giờ", "Không sai"], "answer": 1, "explain": "groupby chỉ có các ngày có dữ liệu. resample(\"D\") tạo đủ mọi ngày, ngày không bán có tổng 0."}
```

```quiz
{"q": "`m[\"Revenue\"].rolling(3).mean()` ở dòng đầu tiên cho gì?", "options": ["Doanh thu tháng đầu", "NaN", "0", "Trung bình 3 tháng đầu"], "answer": 1, "explain": "Cửa sổ 3 dòng chưa đủ ở hai dòng đầu nên kết quả là NaN (có thể đổi bằng min_periods)."}
```

Tham khảo: [pandas: Time series / date functionality](https://pandas.pydata.org/docs/user_guide/timeseries.html), [DataFrame.resample](https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.resample.html), [pandas: Windowing operations](https://pandas.pydata.org/docs/user_guide/window.html), [Series.pct_change](https://pandas.pydata.org/docs/reference/api/pandas.Series.pct_change.html).
