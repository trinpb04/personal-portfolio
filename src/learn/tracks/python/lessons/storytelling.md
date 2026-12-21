## Biểu đồ để người xem hiểu một điều

Biểu đồ khám phá (vẽ cho mình xem, nhanh, nhiều) khác biểu đồ trình bày (vẽ cho người khác, chậm, ít). Biểu đồ trình bày tốt trả lời được câu hỏi: **người xem cần nhớ điều gì sau 5 giây?** Bài này làm lại cùng một biểu đồ từng bước, mỗi bước bỏ bớt thứ gây nhiễu và làm nổi điều cần nói.

```pyrun
import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
sales = pd.read_csv("sales.csv", parse_dates=["OrderDate", "ShipDate"])
products = pd.read_csv("products.csv")
sales = sales.merge(products[["ProductKey", "Category"]], on="ProductKey", how="left", validate="m:1")
sales["Year"] = sales["OrderDate"].dt.year
yearly = sales.pivot_table(index="Category", columns="Year", values="SalesAmount", aggfunc="sum") / 1e6
yearly
```

## Bước 0: biểu đồ mặc định

```pyrun
ax = yearly.plot(kind="bar", figsize=(7, 3.5))
plt.show()
```

Đủ dữ liệu, nhưng người xem phải tự tìm điều đáng chú ý: không có tiêu đề, nhãn trục xiên, đơn vị không rõ, hai màu không nói lên gì.

## Bước 1: chọn một thông điệp

Nhìn bảng: ngành nào cũng tăng, nhưng Thời trang tăng mạnh nhất (82%, so với 56% và 40%). Thông điệp: **"Thời trang tăng 82% năm 2025, mạnh nhất trong ba ngành."** Thông điệp là về **mức tăng**, nên vẽ chính mức tăng thay vì hai cột doanh thu rồi bắt người xem tự trừ:

```pyrun
growth = ((yearly[2025] / yearly[2024] - 1) * 100).sort_values()
growth
```

## Bước 2: tiêu đề nói ra kết luận, tô màu điều cần nhìn

```pyrun
colors = ["#C44E52" if cat == "Thời trang" else "#BBBBBB" for cat in growth.index]
fig, ax = plt.subplots(figsize=(7, 2.8))
ax.barh(growth.index, growth.values, color=colors)
ax.set_title("Thời trang tăng 82% năm 2025, mạnh nhất trong ba ngành", loc="left", fontsize=12, fontweight="bold")
plt.show()
```

- **Tiêu đề là một câu kết luận**, không phải "Biểu đồ tăng trưởng theo ngành". Người chỉ đọc tiêu đề vẫn mang về đúng ý.
- **Màu dùng để nhấn mạnh**, không để trang trí: một màu nổi cho điều cần nói, xám cho phần còn lại.
- Thanh ngang, xếp theo giá trị: tên ngành đọc ngang, thứ tự cho thấy ngay ai đứng đầu.

## Bước 3: bỏ thứ thừa, ghi số trực tiếp

Mỗi đường kẻ, mỗi nhãn trục phải có lý do tồn tại. Ghi thẳng giá trị lên thanh (`bar_label`) thì không cần trục x nữa:

```pyrun
fig, ax = plt.subplots(figsize=(7, 2.8))
bars = ax.barh(growth.index, growth.values, color=colors)
ax.bar_label(bars, labels=[f"+{v:.0f}%" for v in growth.values], padding=4, fontsize=11)
ax.set_title("Thời trang tăng 82% năm 2025, mạnh nhất trong ba ngành", loc="left", fontsize=12, fontweight="bold")
for side in ["top", "right", "bottom"]:
    ax.spines[side].set_visible(False)
ax.xaxis.set_visible(False)
ax.tick_params(axis="y", length=0, labelsize=11)
ax.set_xlim(0, growth.max() * 1.15)
fig.text(0.01, -0.04, "Tăng trưởng doanh thu 2025 so với 2024. Nguồn: sales.csv", fontsize=9, color="gray")
plt.show()
```

- `ax.spines[...]`: các đường viền khung; tắt viền trên, phải, dưới.
- `fig.text` thêm dòng ghi chú nguồn và định nghĩa ở chân hình: người xem biết con số đo cái gì.
- `set_xlim` chừa chỗ cho nhãn số ở thanh dài nhất.

So với bước 0: cùng dữ liệu, nhưng người xem hiểu ngay trong vài giây.

## Chú thích một điểm trên biểu đồ đường

Với chuỗi thời gian, thường có một đoạn cần giải thích. `ax.annotate` viết chữ kèm mũi tên chỉ vào đúng điểm:

```pyrun
monthly = sales.set_index("OrderDate")["SalesAmount"].resample("MS").sum() / 1e6
peak = monthly.idxmax()
fig, ax = plt.subplots(figsize=(8, 3.2))
ax.plot(monthly.index, monthly.values, color="#4C72B0", linewidth=2)
ax.annotate(
    f"Tháng 12/2025: {monthly[peak]:.0f} triệu,\ncao nhất từ trước tới nay",
    xy=(peak, monthly[peak]), xytext=(pd.Timestamp("2024-11-01"), monthly[peak] * 0.9),
    arrowprops={"arrowstyle": "->", "color": "gray"}, fontsize=10,
)
ax.set_title("Doanh thu tăng tốc từ tháng 8/2025", loc="left", fontsize=12, fontweight="bold")
ax.set_ylabel("Triệu đồng")
ax.set_ylim(bottom=0)
for side in ["top", "right"]:
    ax.spines[side].set_visible(False)
plt.show()
```

`xy` là điểm được chỉ, `xytext` là chỗ đặt chữ; cả hai theo đơn vị dữ liệu (ngày và triệu đồng).

## Những cách làm người xem hiểu sai

**Cắt trục y của biểu đồ cột.** Chiều dài cột là thứ mắt so sánh, nên trục phải bắt đầu từ 0:

```pyrun
total = yearly.sum()
fig, axes = plt.subplots(1, 2, figsize=(9, 2.8))
axes[0].bar(["2024", "2025"], total.values, color="#BBBBBB")
axes[0].set_ylim(200, total.max() * 1.05)
axes[0].set_title("Trục bắt đầu từ 200: trông như tăng gấp 6", fontsize=10)
axes[1].bar(["2024", "2025"], total.values, color="#4C72B0")
axes[1].set_title("Trục bắt đầu từ 0: tăng khoảng 60%", fontsize=10)
fig.tight_layout()
plt.show()
```

Biểu đồ đường thì được phép không bắt đầu từ 0 khi điều cần xem là dao động, nhưng nên ghi rõ trên trục.

Những điều khác nên tránh:

- **Biểu đồ tròn nhiều miếng**: mắt kém so sánh góc. Từ 4 nhóm trở lên, dùng thanh ngang.
- **Hai trục y** (hai thang đo trên một hình): chọn thang khác là đổi được "câu chuyện". Tách thành hai khung chung trục x.
- **3D, bóng đổ, nhiều màu cầu vồng**: thêm nhiễu, không thêm thông tin.
- **Chú thích ở xa**: thay legend bằng nhãn ngay cạnh đường hoặc thanh khi có thể.

## Danh sách kiểm tra trước khi gửi

1. Tiêu đề có phải một câu kết luận không?
2. Loại biểu đồ có hợp với câu hỏi không (xu hướng: đường; so sánh: thanh; phân bố: histogram, box)?
3. Màu có làm nổi đúng điều cần nói, còn lại là xám không?
4. Đơn vị, nguồn, định nghĩa đã ghi chưa?
5. Trục cột bắt đầu từ 0 chưa? Có viền, lưới, chú thích nào bỏ được không?
6. Đưa cho một người khác xem 5 giây rồi hỏi họ nhớ gì.

```quiz
{"q": "Tiêu đề nào tốt nhất cho biểu đồ trình bày?", "options": ["Biểu đồ doanh thu", "Doanh thu theo ngành 2024-2025", "Thời trang tăng 82% năm 2025, mạnh nhất trong ba ngành", "DOANH THU!!!"], "answer": 2, "explain": "Tiêu đề nói ra kết luận để người chỉ đọc tiêu đề vẫn hiểu đúng ý chính."}
```

```quiz
{"q": "Vì sao trục y của biểu đồ cột nên bắt đầu từ 0?", "options": ["Vì matplotlib bắt buộc", "Vì người xem so chiều dài cột; cắt trục làm chênh lệch trông lớn hơn thật", "Để biểu đồ cao hơn", "Không cần thiết"], "answer": 1, "explain": "Cột 2025 dài gần gấp 6 lần cột 2024 khi trục bắt đầu từ 200, dù doanh thu chỉ tăng khoảng 60%."}
```

```quiz
{"q": "Muốn người xem chú ý tới một ngành trong 6 ngành. Cách tô màu nào tốt?", "options": ["Mỗi ngành một màu sặc sỡ", "Ngành cần chú ý màu nổi, các ngành khác màu xám", "Tất cả màu đỏ", "Dùng gradient cầu vồng"], "answer": 1, "explain": "Màu là công cụ nhấn mạnh: một màu nổi trên nền xám dẫn mắt người xem tới đúng chỗ."}
```

Tham khảo: [matplotlib: Annotations](https://matplotlib.org/stable/users/explain/text/annotations.html), [Axes.bar_label](https://matplotlib.org/stable/api/_as_gen/matplotlib.axes.Axes.bar_label.html), [Spines](https://matplotlib.org/stable/api/spines_api.html).
