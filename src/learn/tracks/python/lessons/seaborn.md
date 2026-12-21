## seaborn là gì

seaborn là thư viện vẽ dựng trên matplotlib, làm việc thẳng với DataFrame: đưa bảng vào `data=`, gọi tên cột cho `x`, `y`, `hue` (màu theo nhóm), seaborn tự gom, tự tô màu, tự thêm chú thích. Mọi hàm vẽ một khung đều nhận `ax=` và trả về `ax`, nên các lệnh matplotlib của bài trước vẫn dùng để chỉnh tiếp.

Trên trang học, lần `import seaborn` đầu tiên sẽ tự cài thư viện (mất vài giây). Ở Colab và Anaconda, seaborn có sẵn; ở máy khác thì `pip install seaborn`.

```pyrun
import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns
sales = pd.read_csv("sales.csv", parse_dates=["OrderDate", "ShipDate"])
products = pd.read_csv("products.csv")
sales = sales.merge(products[["ProductKey", "Category"]], on="ProductKey", how="left", validate="m:1")
orders = (
    sales.groupby("OrderID")
         .agg(OrderDate=("OrderDate", "first"), Channel=("Channel", "first"), Items=("Quantity", "sum"), Value=("SalesAmount", "sum"))
         .reset_index()
)
print(sns.__version__)
```

## Phân bố: histplot và boxplot

```pyrun
fig, ax = plt.subplots(figsize=(7, 3))
sns.histplot(data=orders, x="Value", bins=30, kde=True, ax=ax)
ax.set_title("Phân bố giá trị đơn")
plt.show()
```

`kde=True` vẽ thêm đường cong làm mượt hình dạng phân bố. So sánh phân bố giữa các nhóm bằng box plot, chỉ cần nêu cột nhóm và cột số:

```pyrun
fig, ax = plt.subplots(figsize=(7, 3.5))
sns.boxplot(data=orders, x="Channel", y="Value", ax=ax)
ax.set_title("Giá trị đơn theo kênh")
plt.show()
```

Bài trước phải tự tách thành list từng nhóm cho `ax.boxplot`; seaborn làm việc đó từ cột `Channel`.

## Đếm và tổng: countplot, barplot

`countplot` đếm số dòng mỗi nhóm; `hue` chia mỗi cột thành các màu:

```pyrun
fig, ax = plt.subplots(figsize=(7, 3))
sns.countplot(data=orders, x="Channel", hue=orders["OrderDate"].dt.year, ax=ax)
ax.set_title("Số đơn theo kênh và năm")
plt.show()
```

`barplot` mặc định vẽ **trung bình** kèm thanh sai số (khoảng tin cậy). Muốn tổng thì đặt `estimator="sum"` và tắt thanh sai số:

```pyrun
fig, ax = plt.subplots(figsize=(7, 3))
sns.barplot(data=sales, x="Category", y="SalesAmount", hue="Channel", estimator="sum", errorbar=None, ax=ax)
ax.set_title("Doanh thu theo ngành và kênh")
plt.show()
```

Hay quên điểm này: không đặt `estimator`, biểu đồ cho thấy doanh thu **trung bình mỗi dòng**, không phải tổng doanh thu.

## Quan hệ: scatterplot và lineplot

```pyrun
fig, ax = plt.subplots(figsize=(7, 3.5))
sns.scatterplot(data=orders, x="Items", y="Value", hue="Channel", alpha=0.6, ax=ax)
ax.set_title("Số món trong đơn và giá trị đơn")
plt.show()
```

`lineplot` cần bảng **dọc** (mỗi dòng một tháng, một ngành): đúng dạng mà `groupby(...).reset_index()` hay `melt` tạo ra.

```pyrun
monthly = (
    sales.groupby([pd.Grouper(key="OrderDate", freq="MS"), "Category"])["SalesAmount"].sum()
         .reset_index()
)
fig, ax = plt.subplots(figsize=(8, 3))
sns.lineplot(data=monthly, x="OrderDate", y="SalesAmount", hue="Category", marker="o", ax=ax)
ax.set_title("Doanh thu theo tháng và ngành")
plt.show()
```

## Bảng nhiệt: heatmap

`heatmap` tô màu một bảng ngang (pivot): mỗi ô một màu theo giá trị, rất hợp cho bảng tháng × nhóm.

```pyrun
s25 = sales[sales["OrderDate"].dt.year == 2025].assign(Month=lambda d: d["OrderDate"].dt.month)
grid = s25.pivot_table(index="Category", columns="Month", values="SalesAmount", aggfunc="sum") / 1e6
fig, ax = plt.subplots(figsize=(10, 2.8))
sns.heatmap(grid, annot=True, fmt=".0f", cmap="Blues", cbar_kws={"label": "Triệu đồng"}, ax=ax)
ax.set_title("Doanh thu 2025 theo ngành và tháng (triệu đồng)")
ax.set_xlabel("Tháng")
ax.set_ylabel("")
plt.show()
```

`annot=True` ghi số vào ô, `fmt=".0f"` làm tròn. Ma trận tương quan (`df.corr()`) cũng hay vẽ bằng heatmap, với `cmap="RdBu_r", vmin=-1, vmax=1` để 0 ở giữa thang màu.

## Nhiều khung: mỗi nhóm một biểu đồ

Khi các đường chồng lên nhau khó đọc, tách mỗi ngành ra một khung. Đặt **cùng thang đo** cho mọi khung (cùng `set_ylim`) để vẫn so sánh được độ cao giữa các khung:

```pyrun
cats = sorted(monthly["Category"].unique())
top = monthly["SalesAmount"].max() * 1.05
fig, axes = plt.subplots(1, len(cats), figsize=(11, 2.8))
for ax, cat in zip(axes, cats):
    sns.lineplot(data=monthly[monthly["Category"] == cat], x="OrderDate", y="SalesAmount", ax=ax)
    ax.set_title(cat)
    ax.set_xlabel("")
    ax.set_ylabel("")
    ax.set_ylim(0, top)
    ax.tick_params(axis="x", rotation=45)
axes[0].set_ylabel("Doanh thu")
fig.tight_layout()
plt.show()
```

Nếu mỗi khung tự chọn thang đo riêng, một đường đi ngang ở mức thấp có thể trông "cao" ngang đường ở mức gấp đôi: người xem so sai. (`plt.subplots(..., sharey=True)` cũng cho các khung chung trục y.)

seaborn có sẵn các hàm "cấp hình" làm việc này trong một lệnh: `relplot` (đường, chấm), `catplot` (cột, hộp), `displot` (phân bố). Chúng nhận `col=` hoặc `row=` và tự tạo một khung cho mỗi giá trị (đoạn dưới để tham khảo, chạy thử ở trang Notebook tự do hoặc Colab):

```python
g = sns.relplot(data=monthly, x="OrderDate", y="SalesAmount", col="Category", kind="line", height=2.6)
g.set_titles("{col_name}")
```

Các hàm này trả về một **FacetGrid** (lưới), không nhận `ax=`; chỉnh bằng `g.set_titles`, `g.set_axis_labels`, và `g.figure` là Figure bên dưới. 

## Giao diện

`sns.set_theme(style="whitegrid")` đổi giao diện cho **mọi** biểu đồ sau đó (nền, lưới, cỡ chữ); các kiểu khác: `"white"`, `"ticks"`, `"darkgrid"`. Màu theo nhóm chọn bằng `palette=`, ví dụ `palette="Set2"`, nhưng chỉ dùng khi biểu đồ có `hue`.

```quiz
{"q": "`sns.barplot(data=sales, x=\"Category\", y=\"SalesAmount\")` vẽ gì?", "options": ["Tổng doanh thu mỗi ngành", "Doanh thu trung bình mỗi dòng của từng ngành, kèm thanh sai số", "Số dòng mỗi ngành", "Doanh thu lớn nhất"], "answer": 1, "explain": "barplot mặc định estimator là trung bình. Muốn tổng: estimator=\"sum\", errorbar=None."}
```

```quiz
{"q": "Muốn vẽ doanh thu theo tháng, mỗi ngành một đường, với sns.lineplot. Bảng cần có dạng nào?", "options": ["Ngang: mỗi ngành một cột", "Dọc: các cột tháng, ngành, doanh thu", "Chỉ cần Series doanh thu", "Bảng nào cũng được"], "answer": 1, "explain": "seaborn làm việc với bảng dọc và gọi tên cột: x=\"OrderDate\", y=\"SalesAmount\", hue=\"Category\"."}
```

```quiz
{"q": "Muốn một biểu đồ cho mỗi ngành hàng, cùng thang đo, bằng một lệnh seaborn?", "options": ["sns.lineplot(..., hue=\"Category\")", "sns.relplot(..., col=\"Category\", kind=\"line\")", "sns.heatmap", "Không có cách nào"], "answer": 1, "explain": "Hàm cấp hình như relplot nhận col= hoặc row= và tự tạo lưới khung. hue chỉ đổi màu trong cùng một khung."}
```

Tham khảo: [seaborn: An introduction](https://seaborn.pydata.org/tutorial/introduction.html), [API reference](https://seaborn.pydata.org/api.html), [Figure-level vs axes-level functions](https://seaborn.pydata.org/tutorial/function_overview.html).
