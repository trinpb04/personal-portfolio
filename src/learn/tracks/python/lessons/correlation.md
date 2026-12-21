## Chuẩn bị

Dùng bảng phiếu đánh giá đã làm sạch ở phần C: bỏ dòng trùng, mỗi đơn giữ phiếu mới nhất.

```pyrun
import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
fb = pd.read_csv("raw/feedback.csv", parse_dates=["SubmittedAt"])
fb = fb.drop_duplicates().sort_values("SubmittedAt").drop_duplicates(subset=["OrderID"], keep="last")
print(len(fb), "phiếu")
fb[["Channel", "Rating", "DeliveryDays"]].head()
```

## Nhìn trước: scatter

Câu hỏi: giao càng lâu thì điểm đánh giá càng thấp? Hai cột số, nên vẽ **scatter** (biểu đồ chấm), mỗi phiếu một chấm:

```pyrun
fig, ax = plt.subplots(figsize=(6, 3.5))
ax.scatter(fb["DeliveryDays"], fb["Rating"], alpha=0.3)
ax.set_xlabel("Số ngày giao")
ax.set_ylabel("Điểm đánh giá")
plt.show()
```

Cả hai cột chỉ có vài giá trị nguyên nên nhiều chấm chồng lên nhau, khó thấy chỗ nào đông. Mẹo: thêm một chút nhiễu ngẫu nhiên (**jitter**) khi vẽ, chỉ để nhìn, không đổi dữ liệu:

```pyrun
rng = np.random.default_rng(0)
x = fb["DeliveryDays"] + rng.uniform(-0.2, 0.2, len(fb))
y = fb["Rating"] + rng.uniform(-0.2, 0.2, len(fb))
fig, ax = plt.subplots(figsize=(6, 3.5))
ax.scatter(x, y, alpha=0.4, s=15)
ax.set_xlabel("Số ngày giao")
ax.set_ylabel("Điểm đánh giá")
plt.show()
```

Đám chấm đi xuống từ trái qua phải: giao lâu hơn thì điểm thấp hơn. Bảng trung bình theo số ngày giao cho thấy cùng điều đó bằng con số:

```pyrun
fb.groupby("DeliveryDays")["Rating"].agg(["mean", "size"]).round(2)
```

## Hệ số tương quan

**Hệ số tương quan Pearson** (r) đo mức độ hai cột cùng tăng giảm **theo đường thẳng**, từ -1 tới 1:

- gần 1: cùng tăng; gần -1: cái này tăng thì cái kia giảm;
- gần 0: không có quan hệ **tuyến tính** (vẫn có thể có quan hệ kiểu khác);
- quy ước thô: |r| < 0,3 yếu, 0,3 tới 0,7 vừa, > 0,7 mạnh.

```pyrun
r = fb["Rating"].corr(fb["DeliveryDays"])
print(f"r = {r:.3f}")
```

`r ≈ -0,72`: tương quan âm, mạnh. Ô trống ở một trong hai cột tự bị bỏ qua khi tính.

**Ma trận tương quan** cho mọi cặp cột số một lúc:

```pyrun
sales = pd.read_csv("sales.csv")
sales[["Quantity", "UnitPrice", "Discount", "SalesAmount"]].corr().round(2)
```

Đường chéo luôn là 1 (một cột với chính nó). Doanh thu đi theo đơn giá (0,84) nhiều hơn theo số lượng (0,40); giảm giá gần như không liên quan tới các cột còn lại.

## Pearson hay Spearman

Pearson nhạy với ngoại lai và chỉ thấy quan hệ đường thẳng. **Spearman** tính trên **thứ hạng** thay vì giá trị, nên bắt được mọi quan hệ "cùng chiều" (đơn điệu) và ít bị ngoại lai kéo:

```pyrun
print(fb[["Rating", "DeliveryDays"]].corr(method="spearman").round(3))
```

Ví dụ nơi Pearson nói "không có quan hệ" dù quan hệ rất rõ:

```pyrun
x = np.linspace(-3, 3, 61)
demo = pd.DataFrame({"x": x, "y": x ** 2})
print("Pearson:", round(demo["x"].corr(demo["y"]), 3))
fig, ax = plt.subplots(figsize=(4, 2.5))
ax.scatter(demo["x"], demo["y"], s=10)
plt.show()
```

r = 0 nhưng y phụ thuộc hoàn toàn vào x (hình chữ U). Bài học: **luôn vẽ scatter**, đừng chỉ nhìn r.

## Tương quan không phải nhân quả

Tách theo kênh:

```pyrun
fb.groupby("Channel")[["Rating", "DeliveryDays"]].mean().round(2)
```

Khách mua ở cửa hàng nhận hàng ngay (0 ngày) và cho điểm cao nhất. Một phần của tương quan -0,72 có thể đến từ **kênh mua**: mua ở cửa hàng vừa nhanh vừa được tư vấn trực tiếp, cả hai đều làm điểm cao. Một biến thứ ba ảnh hưởng tới cả hai cột gọi là **biến gây nhiễu** (confounder).

Kiểm tra: chỉ xét đơn online (App và Web), tương quan còn không?

```pyrun
online = fb[fb["Channel"] != "Cửa hàng"]
print(f"r (chỉ đơn online) = {online['Rating'].corr(online['DeliveryDays']):.3f}")
```

Vẫn khoảng -0,65: trong cùng nhóm online, giao lâu vẫn đi kèm điểm thấp. Bằng chứng mạnh hơn, nhưng vẫn chưa phải nhân quả: có thể đơn giao lâu là đơn ở tỉnh xa, hàng cồng kềnh, hay đơn dịp cao điểm. Muốn chứng minh "giao nhanh **làm** điểm tăng" thì cần **thí nghiệm**: chia khách ngẫu nhiên thành hai nhóm, một nhóm được giao nhanh, rồi so sánh. Đó là A/B test, chủ đề bài sau.

Khi báo cáo, viết "điểm đánh giá **đi kèm** với thời gian giao" thay vì "giao chậm **khiến** điểm thấp", trừ khi có thí nghiệm.

## Tương quan giữa các chuỗi thời gian

Hai chuỗi cùng có xu hướng tăng theo thời gian gần như luôn có r cao, dù chẳng liên quan gì nhau. Thử với doanh thu tháng và một chuỗi bịa ra, "số người theo dõi một kênh nấu ăn" tăng đều mỗi tháng cộng nhiễu ngẫu nhiên:

```pyrun
sales = pd.read_csv("sales.csv", parse_dates=["OrderDate"])
monthly = sales.set_index("OrderDate")["SalesAmount"].resample("MS").sum()
rng = np.random.default_rng(3)
followers = pd.Series(800 + 60 * np.arange(24) + rng.normal(0, 80, 24), index=monthly.index)
print("r theo giá trị:", round(monthly.corr(followers), 2))
print("r theo mức thay đổi từng tháng:", round(monthly.pct_change().corr(followers.pct_change()), 2))
```

r = 0,7 chỉ vì cả hai cùng đi lên theo thời gian. So **mức thay đổi** từng tháng (`pct_change` hoặc `diff`) thì r gần 0: tháng doanh thu tăng mạnh không phải tháng người theo dõi tăng mạnh. Với chuỗi thời gian, hãy so mức thay đổi thay vì giá trị gốc.

```quiz
{"q": "r = -0,72 giữa số ngày giao và điểm đánh giá nghĩa là gì?", "options": ["Giao chậm làm điểm giảm 72%", "Giao lâu hơn thường đi kèm điểm thấp hơn, khá chặt theo đường thẳng", "72% khách cho điểm thấp", "Không có quan hệ"], "answer": 1, "explain": "r đo mức độ hai cột cùng biến thiên theo đường thẳng. Nó không phải phần trăm và không nói gì về nguyên nhân."}
```

```quiz
{"q": "Pearson r = 0 giữa x và y. Kết luận nào an toàn?", "options": ["x và y không liên quan", "Không có quan hệ tuyến tính; cần vẽ scatter để xem quan hệ kiểu khác", "y là hằng số", "Dữ liệu có lỗi"], "answer": 1, "explain": "Quan hệ hình chữ U cho r = 0 dù y phụ thuộc hoàn toàn vào x."}
```

```quiz
{"q": "Cách nào chứng minh được \"giao nhanh làm điểm tăng\"?", "options": ["Tính r trên nhiều dữ liệu hơn", "Dùng Spearman thay Pearson", "Thí nghiệm: chia khách ngẫu nhiên, một nhóm được giao nhanh, rồi so sánh", "Vẽ scatter đẹp hơn"], "answer": 2, "explain": "Chia ngẫu nhiên làm hai nhóm giống nhau về mọi thứ khác (kênh, vùng, loại hàng), nên khác biệt còn lại là do cách giao."}
```

Tham khảo: [pandas: DataFrame.corr](https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.corr.html), [Series.corr](https://pandas.pydata.org/docs/reference/api/pandas.Series.corr.html), [matplotlib: Axes.scatter](https://matplotlib.org/stable/api/_as_gen/matplotlib.axes.Axes.scatter.html).
