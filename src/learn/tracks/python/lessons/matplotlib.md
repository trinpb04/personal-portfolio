## Figure và Axes

matplotlib có hai lớp cần nhớ:

- **Figure**: cả tấm hình, có kích thước (`figsize`, đơn vị inch).
- **Axes**: một khung biểu đồ bên trong hình, có trục x, trục y, tiêu đề. Một Figure có thể chứa nhiều Axes.

Cách viết nên dùng: tạo cả hai bằng `plt.subplots()`, rồi gọi phương thức trên `ax`:

```pyrun
import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
sales = pd.read_csv("sales.csv", parse_dates=["OrderDate", "ShipDate"])
products = pd.read_csv("products.csv")
sales = sales.merge(products[["ProductKey", "Category"]], on="ProductKey", how="left", validate="m:1")
monthly = sales.set_index("OrderDate")["SalesAmount"].resample("MS").sum() / 1e6

fig, ax = plt.subplots(figsize=(8, 3))
ax.plot(monthly.index, monthly.values)
ax.set_title("Doanh thu theo tháng")
ax.set_ylabel("Triệu đồng")
plt.show()
```

`plt.show()` hiện hình. Trên trang học và Jupyter, hình cũng tự hiện ở cuối cell; viết `plt.show()` cho rõ ràng và để chạy được cả trong tệp .py.

Có cách viết ngắn hơn, `plt.plot(...)`, `plt.title(...)`, vẽ vào "Axes hiện tại". Nó tiện khi thử nhanh nhưng dễ rối khi hình có nhiều khung, nên khóa này dùng `fig, ax`.

## Các loại biểu đồ chính

| Muốn cho thấy | Biểu đồ | Phương thức |
|---|---|---|
| Xu hướng theo thời gian | Đường | `ax.plot(x, y)` |
| So sánh các nhóm | Cột / thanh ngang | `ax.bar(x, h)`, `ax.barh(y, w)` |
| Phân bố một cột số | Histogram | `ax.hist(x, bins=...)` |
| Quan hệ hai cột số | Chấm | `ax.scatter(x, y)` |
| Phân bố theo nhóm | Hộp | `ax.boxplot([...])` |

Biểu đồ cột cho doanh thu theo ngành:

```pyrun
by_cat = sales.groupby("Category")["SalesAmount"].sum().sort_values(ascending=False) / 1e6
fig, ax = plt.subplots(figsize=(6, 3))
ax.bar(by_cat.index, by_cat.values, color="#4C72B0")
ax.set_title("Doanh thu theo ngành hàng, 2024-2025")
ax.set_ylabel("Triệu đồng")
plt.show()
```

Tên dài hoặc nhiều nhóm thì dùng **thanh ngang**, chữ dễ đọc hơn. Với `barh`, mục đầu tiên nằm dưới cùng, nên xếp tăng dần để mục lớn nhất ở trên:

```pyrun
top = sales.merge(products[["ProductKey", "ProductName"]], on="ProductKey").groupby("ProductName")["SalesAmount"].sum().nlargest(8).sort_values() / 1e6
fig, ax = plt.subplots(figsize=(7, 3.5))
ax.barh(top.index, top.values, color="#4C72B0")
ax.set_title("8 sản phẩm doanh thu cao nhất")
ax.set_xlabel("Triệu đồng")
plt.show()
```

## Nhiều đường, chú thích

Mỗi lần gọi `ax.plot` thêm một đường; đặt `label` rồi gọi `ax.legend()`:

```pyrun
by_month_cat = sales.groupby([pd.Grouper(key="OrderDate", freq="MS"), "Category"])["SalesAmount"].sum().unstack() / 1e6
fig, ax = plt.subplots(figsize=(8, 3))
for cat in by_month_cat.columns:
    ax.plot(by_month_cat.index, by_month_cat[cat], label=cat)
ax.set_title("Doanh thu theo tháng và ngành")
ax.set_ylabel("Triệu đồng")
ax.legend()
plt.show()
```

pandas có sẵn `.plot()` gọi matplotlib cho mình: mỗi cột một đường, tự có chú thích. Nó trả về `ax`, nên vẫn chỉnh tiếp được:

```pyrun
ax = by_month_cat.plot(figsize=(8, 3), title="Cùng biểu đồ, vẽ bằng pandas")
ax.set_xlabel("")
ax.set_ylabel("Triệu đồng")
plt.show()
```

`df.plot(kind="bar")`, `kind="barh"`, `kind="hist"`, `kind="scatter", x=..., y=...` cho các loại khác.

## Định dạng trục

Số tiền lớn trên trục khó đọc. Thay vì chia cho 1e6 trong dữ liệu, có thể giữ nguyên dữ liệu và chỉ đổi cách **hiện** nhãn bằng `FuncFormatter`:

```pyrun
from matplotlib.ticker import FuncFormatter
raw = sales.set_index("OrderDate")["SalesAmount"].resample("MS").sum()
fig, ax = plt.subplots(figsize=(8, 3))
ax.plot(raw.index, raw.values, marker="o")
ax.yaxis.set_major_formatter(FuncFormatter(lambda v, pos: f"{v / 1e6:.0f} tr"))
ax.set_ylim(bottom=0)
ax.grid(axis="y", alpha=0.3)
ax.set_title("Doanh thu theo tháng")
plt.show()
```

- `marker="o"` đánh dấu từng điểm dữ liệu.
- `set_ylim(bottom=0)` cho trục y bắt đầu từ 0 để không phóng đại chênh lệch.
- `grid(axis="y")` thêm đường kẻ ngang mờ giúp đọc giá trị.

## Nhiều khung trong một hình

`plt.subplots(hàng, cột)` trả về một mảng các Axes:

```pyrun
orders = sales.groupby("OrderID").agg(Channel=("Channel", "first"), Value=("SalesAmount", "sum"))
fig, axes = plt.subplots(1, 2, figsize=(10, 3))
axes[0].hist(orders["Value"] / 1e6, bins=30, color="#4C72B0")
axes[0].set_title("Phân bố giá trị đơn")
axes[0].set_xlabel("Triệu đồng")
counts = orders["Channel"].value_counts()
axes[1].bar(counts.index, counts.values, color="#DD8452")
axes[1].set_title("Số đơn theo kênh")
fig.tight_layout()
plt.show()
```

`fig.tight_layout()` tự giãn khoảng cách để chữ của các khung không đè lên nhau. Lưới 2 × 2 thì `axes[hàng, cột]`.

## Lưu hình

```pyrun
fig.savefig("hai_bieu_do.png", dpi=150, bbox_inches="tight")
import os
print(os.path.exists("hai_bieu_do.png"))
```

`dpi` là độ nét; `bbox_inches="tight"` cắt bớt lề trắng. Đuôi `.svg` hay `.pdf` cho hình vector, phóng to không vỡ. Trên trang học, tệp nằm trong thư mục làm việc của trình duyệt (xem và tải về ở trang Notebook tự do).

```quiz
{"q": "Trong `fig, ax = plt.subplots()`, `ax` là gì?", "options": ["Cả tấm hình", "Một khung biểu đồ với trục x, y", "Trục x", "Dữ liệu"], "answer": 1, "explain": "Figure là cả hình, Axes là một khung vẽ bên trong. Tiêu đề, nhãn trục, các đường đều thuộc về Axes."}
```

```quiz
{"q": "So sánh doanh thu của 12 nhóm hàng có tên dài. Biểu đồ nào dễ đọc nhất?", "options": ["Đường", "Tròn", "Thanh ngang xếp theo giá trị", "Scatter"], "answer": 2, "explain": "Thanh ngang để tên dài nằm ngang dễ đọc, xếp theo giá trị giúp so sánh nhanh. Biểu đồ đường dành cho dữ liệu theo thời gian."}
```

```quiz
{"q": "`axes = plt.subplots(2, 3)[1]`. Khung ở hàng 2, cột 1 là gì?", "options": ["axes[2, 1]", "axes[1, 0]", "axes[0, 1]", "axes[1][1]"], "answer": 1, "explain": "Vị trí đếm từ 0: hàng 2 là chỉ số 1, cột 1 là chỉ số 0."}
```

Tham khảo: [matplotlib: Quick start guide](https://matplotlib.org/stable/users/explain/quick_start.html), [Axes API](https://matplotlib.org/stable/api/axes_api.html), [pandas: Chart visualization](https://pandas.pydata.org/docs/user_guide/visualization.html).
