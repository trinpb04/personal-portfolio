## Đề bài

Phòng marketing hỏi hai câu:

1. **Khách nào đáng giữ nhất, khách nào sắp mất?** Để gửi ưu đãi đúng người. Trả lời bằng phân tích **RFM**.
2. **Khách mới có quay lại không?** Khách vào đầu năm 2024 và khách vào năm 2025, nhóm nào giữ chân tốt hơn? Trả lời bằng phân tích **cohort**.

Bài này đi từ đọc tệp tới kết luận, dùng lại hầu hết kỹ năng của các phần trước.

## Bước 1: dữ liệu và phạm vi

Chỉ tính đơn hoàn tất (đơn trả hàng không phải là mua). Ngày "hôm nay" của phân tích (**snapshot**) là ngày sau đơn cuối cùng trong dữ liệu.

```pyrun
import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
sales = pd.read_csv("sales.csv", parse_dates=["OrderDate", "ShipDate"])
done = sales[sales["Status"] == "Hoàn tất"]
snapshot = done["OrderDate"].max() + pd.Timedelta(days=1)
print("Snapshot:", snapshot.date(), "| dòng:", len(done), "| khách:", done["CustomerKey"].nunique())
```

## Bước 2: ba con số R, F, M của mỗi khách

- **Recency** (R): bao nhiêu ngày từ lần mua gần nhất tới snapshot. Càng nhỏ càng tốt.
- **Frequency** (F): số đơn đã mua. Càng lớn càng tốt.
- **Monetary** (M): tổng tiền đã chi. Càng lớn càng tốt.

```pyrun
rfm = done.groupby("CustomerKey").agg(
    LastOrder=("OrderDate", "max"),
    Frequency=("OrderID", "nunique"),
    Monetary=("SalesAmount", "sum"),
)
rfm["Recency"] = (snapshot - rfm["LastOrder"]).dt.days
rfm = rfm[["Recency", "Frequency", "Monetary"]]
rfm.describe().round(0)
```

Cả ba cột đều lệch phải (trung bình lớn hơn trung vị), nên chấm điểm theo **thứ hạng** thay vì theo giá trị tuyệt đối.

## Bước 3: chấm điểm 1 tới 5 bằng qcut

`pd.qcut(cột, 5)` chia khách thành 5 nhóm **đông bằng nhau** theo phân vị. Với Recency, ít ngày là tốt nên nhãn đảo ngược (5 cho nhóm mua gần nhất).

```pyrun
rfm["R"] = pd.qcut(rfm["Recency"], 5, labels=[5, 4, 3, 2, 1]).astype(int)
rfm["F"] = pd.qcut(rfm["Frequency"].rank(method="first"), 5, labels=[1, 2, 3, 4, 5]).astype(int)
rfm["M"] = pd.qcut(rfm["Monetary"], 5, labels=[1, 2, 3, 4, 5]).astype(int)
rfm.head()
```

Vì sao Frequency phải `rank(method="first")` trước: rất nhiều khách có cùng số đơn (2, 3, 4...). `qcut` không được tách những khách cùng giá trị sang hai nhóm, nên các nhóm lệch cỡ nhau; khi quá nhiều giá trị trùng, các mốc phân vị trùng nhau và `qcut` báo lỗi `Bin edges must be unique`. Xem cỡ các nhóm của hai cách:

```pyrun
print("qcut thẳng:   ", pd.qcut(rfm["Frequency"], 5).value_counts(sort=False).tolist())
print("qcut thứ hạng:", rfm["F"].value_counts().sort_index().tolist())
```

Xếp hạng trước làm mỗi khách có một thứ hạng riêng, nên 5 nhóm đông bằng nhau. Cái giá: hai khách cùng số đơn có thể rơi vào hai nhóm kề nhau.

## Bước 4: từ điểm thành phân khúc

Cách gọi tên phổ biến dựa trên R và F (M thường đi cùng F):

| Phân khúc | Điều kiện | Ý nghĩa |
|---|---|---|
| Vô địch | R ≥ 4 và F ≥ 4 | Mua gần đây và mua nhiều |
| Trung thành | R ≥ 3 và F ≥ 3 | Mua đều |
| Mới | R ≥ 4 và F ≤ 2 | Vừa mua, chưa mua nhiều |
| Có nguy cơ | R ≤ 2 và F ≥ 3 | Từng mua nhiều, lâu rồi không quay lại |
| Ngủ đông | R ≤ 2 và F ≤ 2 | Mua ít, đã lâu |
| Cần chú ý | còn lại | |

`np.select` xét điều kiện **theo thứ tự**, nên điều kiện hẹp hơn đứng trước:

```pyrun
conditions = [
    (rfm["R"] >= 4) & (rfm["F"] >= 4),
    (rfm["R"] >= 3) & (rfm["F"] >= 3),
    (rfm["R"] >= 4) & (rfm["F"] <= 2),
    (rfm["R"] <= 2) & (rfm["F"] >= 3),
    (rfm["R"] <= 2) & (rfm["F"] <= 2),
]
names = ["Vô địch", "Trung thành", "Mới", "Có nguy cơ", "Ngủ đông"]
rfm["Segment"] = np.select(conditions, names, default="Cần chú ý")
rfm["Segment"].value_counts()
```

## Bước 5: mỗi phân khúc đáng bao nhiêu

```pyrun
seg = rfm.groupby("Segment").agg(
    Customers=("R", "size"),
    MedianRecency=("Recency", "median"),
    MedianOrders=("Frequency", "median"),
    Revenue=("Monetary", "sum"),
)
seg["Revenue%"] = (seg["Revenue"] / seg["Revenue"].sum() * 100).round(1)
seg.sort_values("Revenue", ascending=False)
```

Đọc: 28 khách "Vô địch" (23% số khách) mang về 47% doanh thu; cộng thêm nhóm "Trung thành" là hơn 70%. Nhóm "Có nguy cơ" đáng lo nhất: 19 khách từng mua trung bình 6 đơn, chiếm 13,6% doanh thu, nhưng đã khoảng 5 tháng không quay lại.

```pyrun
fig, ax = plt.subplots(figsize=(7, 3))
order = seg.sort_values("Revenue")
colors = ["#C44E52" if s == "Có nguy cơ" else "#BBBBBB" for s in order.index]
bars = ax.barh(order.index, order["Revenue%"], color=colors)
ax.bar_label(bars, labels=[f"{v:.0f}%" for v in order["Revenue%"]], padding=3)
ax.set_title("19 khách 'Có nguy cơ' giữ 14% doanh thu: ưu tiên kéo họ quay lại", loc="left", fontweight="bold")
for side in ["top", "right", "bottom"]:
    ax.spines[side].set_visible(False)
ax.xaxis.set_visible(False)
plt.show()
```

Danh sách để marketing gửi ưu đãi, xếp theo số tiền đã chi:

```pyrun
customers = pd.read_csv("customers.csv")
at_risk = (
    rfm[rfm["Segment"] == "Có nguy cơ"]
    .join(customers.set_index("CustomerKey")[["CustomerName", "City"]])
    .sort_values("Monetary", ascending=False)
)
at_risk[["CustomerName", "City", "Recency", "Frequency", "Monetary"]].head(5)
```

## Bước 6: cohort, khách có quay lại không

**Cohort** là nhóm khách bắt đầu cùng một thời điểm. Ở đây nhóm theo **quý của đơn đầu tiên** (theo tháng thì mỗi nhóm quá ít khách). Với mỗi đơn, tính nó cách quý đầu tiên của khách bao nhiêu quý.

```pyrun
q = done[["CustomerKey", "OrderDate"]].copy()
q["OrderQ"] = q["OrderDate"].dt.to_period("Q")
q["CohortQ"] = q.groupby("CustomerKey")["OrderQ"].transform("min")
q["QuarterIndex"] = (q["OrderQ"] - q["CohortQ"]).apply(lambda d: d.n)
q.head()
```

Hiệu hai `Period` là một khoảng "bao nhiêu quý"; `.n` lấy con số đó. Đếm số khách khác nhau của mỗi cohort ở mỗi quý:

```pyrun
counts = q.pivot_table(index="CohortQ", columns="QuarterIndex", values="CustomerKey", aggfunc="nunique")
counts
```

Cột 0 là cỡ cohort (số khách bắt đầu quý đó). Chia mỗi dòng cho cột 0 ra **tỉ lệ giữ chân**:

```pyrun
retention = counts.div(counts[0], axis=0) * 100
retention.round(0)
```

Ô trống ở góc dưới phải là các quý chưa tới (cohort 2025Q4 mới có một quý). Vẽ heatmap:

```pyrun
fig, ax = plt.subplots(figsize=(8, 3.5))
im = ax.imshow(retention.values, cmap="Blues", vmin=0, vmax=100, aspect="auto")
ax.set_xticks(range(len(retention.columns)))
ax.set_xticklabels([f"+{c}" for c in retention.columns])
ax.set_yticks(range(len(retention.index)))
ax.set_yticklabels([f"{p} ({n})" for p, n in zip(retention.index.astype(str), counts[0])])
for i in range(retention.shape[0]):
    for j in range(retention.shape[1]):
        v = retention.iloc[i, j]
        if not np.isnan(v) and j > 0:
            ax.text(j, i, f"{v:.0f}", ha="center", va="center", fontsize=8, color="white" if v > 60 else "black")
ax.set_xlabel("Số quý sau quý mua đầu tiên")
ax.set_title("Tỉ lệ khách quay lại (%) theo quý bắt đầu (cỡ cohort)", loc="left")
plt.show()
```

Đọc heatmap theo **dòng** để xem một cohort giữ chân ra sao theo thời gian, theo **cột** để so các cohort ở cùng "tuổi". Lưu ý số trong ngoặc: các cohort sau 2024Q1 chỉ có 8 tới 15 khách, nên một hai khách đã làm tỉ lệ nhảy cả chục điểm phần trăm; đừng kết luận mạnh từ một ô.

## Bước 7: viết kết luận

Một phân tích chỉ xong khi có câu trả lời cho người hỏi, kèm giới hạn:

- **Khách nào đáng giữ**: 28 khách "Vô địch" và 26 khách "Trung thành" làm ra hơn 70% doanh thu. Ưu tiên chăm sóc, không cần giảm giá sâu.
- **Khách sắp mất**: 19 khách "Có nguy cơ" (danh sách ở bước 5) từng mua nhiều nhưng khoảng 5 tháng không quay lại. Đây là nhóm đáng gửi ưu đãi nhất.
- **Giữ chân**: khách của shop quay lại khá đều. Cohort lớn nhất (51 khách đầu năm 2024) giữ được 53% tới 71% khách mua lại ở mỗi quý sau đó, suốt hai năm. Các cohort 2025 ở quý +1 dao động 50% tới 75%, cùng tầm với 2024: chưa thấy dấu hiệu khách mới kém trung thành hơn. Cohort nhỏ nên chỉ xem xu hướng chung.
- **Giới hạn**: chỉ 122 khách và 2 năm dữ liệu; điểm RFM chia theo phân vị nên là so sánh tương đối giữa các khách của shop, không phải ngưỡng tuyệt đối.

```quiz
{"q": "Vì sao điểm Recency được gán nhãn ngược (5, 4, 3, 2, 1)?", "options": ["Vì qcut bắt buộc", "Vì Recency nhỏ (mua gần đây) là tốt, phải được điểm cao", "Để xếp theo tên", "Không có lý do"], "answer": 1, "explain": "qcut xếp nhóm từ giá trị nhỏ tới lớn. Ít ngày kể từ lần mua cuối là tốt, nên nhóm nhỏ nhất nhận điểm 5."}
```

```quiz
{"q": "Cột có rất nhiều giá trị trùng, `pd.qcut(cột, 5)` báo lỗi mốc trùng. Cách xử lý trong bài?", "options": ["Dùng pd.cut", "Xếp hạng trước: rank(method=\"first\") rồi mới qcut", "Bỏ cột đó", "Chia 10 nhóm"], "answer": 1, "explain": "Nhiều giá trị trùng làm mốc phân vị trùng nhau. Thứ hạng là duy nhất cho mỗi dòng nên chia được 5 nhóm đều."}
```

```quiz
{"q": "Trong bảng retention, ô (cohort 2024Q3, cột +2) = 73 nghĩa là gì?", "options": ["73 khách mua trong 2024Q3", "73% khách mua lần đầu trong 2024Q3 có mua trong quý 2 quý sau đó (2025Q1)", "Doanh thu tăng 73%", "73% khách mới"], "answer": 1, "explain": "Mỗi ô là số khách của cohort có mua ở quý đó, chia cho cỡ cohort ở cột 0."}
```

Tham khảo: [pandas: qcut](https://pandas.pydata.org/docs/reference/api/pandas.qcut.html), [Series.rank](https://pandas.pydata.org/docs/reference/api/pandas.Series.rank.html), [Time spans (Period)](https://pandas.pydata.org/docs/user_guide/timeseries.html#time-span-representation), [numpy.select](https://numpy.org/doc/stable/reference/generated/numpy.select.html).
