## Bài toán: trang thanh toán mới có tốt hơn không?

Tháng 11/2025, mỗi khách vào trang thanh toán được chia **ngẫu nhiên** vào nhóm A (trang cũ) hoặc B (trang mới). Tệp `ab_test.csv` ghi lại từng lượt: nhóm, thiết bị, có mua không (`Converted` là 1 hoặc 0), doanh thu.

```pyrun
import pandas as pd
import numpy as np
from scipy import stats
ab = pd.read_csv("ab_test.csv", parse_dates=["VisitDate"])
print(ab.shape)
ab.head()
```

Kiểm tra trước tiên: hai nhóm có cỡ gần bằng nhau không (chia ngẫu nhiên 50/50 thì phải gần bằng):

```pyrun
ab["Group"].value_counts()
```

## Tỉ lệ chuyển đổi của mỗi nhóm

Trung bình của một cột 0/1 chính là tỉ lệ số 1:

```pyrun
summary = ab.groupby("Group").agg(Visitors=("UserID", "size"), Buyers=("Converted", "sum"), Rate=("Converted", "mean"))
summary["Rate%"] = (summary["Rate"] * 100).round(2)
summary
```

B mua 12,81%, A 10,45%: B cao hơn khoảng 2,4 điểm phần trăm. Nhưng nếu chia ngẫu nhiên 6.000 người làm hai nhóm **mà không đổi gì cả**, tỉ lệ hai nhóm cũng sẽ lệch nhau một chút do may rủi. Câu hỏi thật là: **chênh lệch 2,4 điểm có quá lớn để chỉ là may rủi không?**

## Ý tưởng của kiểm định

1. **Giả thuyết không** (H0): hai trang như nhau, mọi chênh lệch là do may rủi.
2. Tính **p-value**: nếu H0 đúng, xác suất thấy chênh lệch **lớn ít nhất như vậy** là bao nhiêu.
3. Chọn trước **mức ý nghĩa** α, thường 0,05. p < α thì bác bỏ H0, gọi là chênh lệch **có ý nghĩa thống kê**. p ≥ α thì **chưa đủ bằng chứng** (không có nghĩa là chứng minh hai bên bằng nhau).

p-value **không** phải "xác suất B tốt hơn", cũng không đo chênh lệch lớn hay nhỏ. Nó chỉ trả lời: dữ liệu này có khó xảy ra nếu hai trang như nhau không.

## Kiểm định chi bình phương cho tỉ lệ

Hai cột phân loại (nhóm × có mua) thì dùng **chi-square** trên bảng đếm chéo:

```pyrun
table = pd.crosstab(ab["Group"], ab["Converted"])
print(table)
res = stats.chi2_contingency(table)
print(f"chi2 = {res.statistic:.2f}, p-value = {res.pvalue:.4f}")
```

p ≈ 0,005 < 0,05: chênh lệch này rất khó là may rủi, trang B thật sự làm tăng tỉ lệ mua.

## Chênh lệch bao nhiêu: khoảng tin cậy

p-value nói "có khác", **khoảng tin cậy** nói "khác khoảng bao nhiêu". Khoảng tin cậy 95% cho chênh lệch hai tỉ lệ (công thức xấp xỉ chuẩn):

```pyrun
pa, pb = summary.loc["A", "Rate"], summary.loc["B", "Rate"]
na, nb = summary.loc["A", "Visitors"], summary.loc["B", "Visitors"]
diff = pb - pa
se = np.sqrt(pa * (1 - pa) / na + pb * (1 - pb) / nb)
low, high = diff - 1.96 * se, diff + 1.96 * se
print(f"Chênh lệch: {diff * 100:.2f} điểm %, khoảng tin cậy 95%: {low * 100:.2f} tới {high * 100:.2f}")
```

Đọc: trang mới tăng tỉ lệ mua khoảng 0,7 tới 4 điểm phần trăm. Khoảng không chứa 0, khớp với p < 0,05. Báo cáo cho người ra quyết định nên dùng câu này, dễ hiểu hơn p-value nhiều.

## t-test: so sánh hai trung bình

Câu hỏi khác: **những người đã mua** ở nhóm B có chi nhiều hơn nhóm A không? Cột số, hai nhóm độc lập: dùng **t-test hai mẫu**. Đặt `equal_var=False` (Welch's t-test) để không phải giả định hai nhóm có độ phân tán như nhau; đây là lựa chọn mặc định an toàn.

```pyrun
buyers = ab[ab["Converted"] == 1]
rev_a = buyers.loc[buyers["Group"] == "A", "Revenue"]
rev_b = buyers.loc[buyers["Group"] == "B", "Revenue"]
print(f"Trung bình A: {rev_a.mean():,.0f} | B: {rev_b.mean():,.0f}")
t = stats.ttest_ind(rev_b, rev_a, equal_var=False)
print(f"t = {t.statistic:.2f}, p-value = {t.pvalue:.3f}")
```

p ≈ 0,83: không có bằng chứng người mua ở B chi khác người mua ở A. Kết luận chung: trang mới giúp **nhiều người mua hơn**, còn mỗi người mua chi tiêu như cũ.

Doanh thu lệch phải (vài đơn rất lớn), t-test vẫn dùng được khi mỗi nhóm có vài trăm quan sát. Với mẫu nhỏ và lệch nhiều, kiểm định **Mann-Whitney U** (so thứ hạng thay vì trung bình) an toàn hơn:

```pyrun
u = stats.mannwhitneyu(rev_b, rev_a)
print(f"Mann-Whitney p-value = {u.pvalue:.3f}")
```

## Cẩn thận khi chia nhỏ

Tách theo thiết bị:

```pyrun
for device, part in ab.groupby("Device"):
    t = pd.crosstab(part["Group"], part["Converted"])
    rates = part.groupby("Group")["Converted"].mean() * 100
    p = stats.chi2_contingency(t).pvalue
    print(f"{device:8} A {rates['A']:.2f}%  B {rates['B']:.2f}%  p = {p:.4f}")
```

Trên Mobile chênh lệch rõ (p ≈ 0,002), trên Desktop thì không. Hợp lý nếu trang mới chủ yếu sửa lỗi hiển thị trên điện thoại. Nhưng nhớ hai điều:

- Mỗi lần kiểm định với α = 0,05 có 5% khả năng "thấy khác" do may rủi. Chia thành 20 nhóm nhỏ thì gần như chắc chắn có một nhóm "có ý nghĩa" vì may rủi. Chỉ tin phân tích nhóm nhỏ nếu đã định ra **trước** khi xem dữ liệu, hoặc kiểm tra lại bằng thí nghiệm mới.
- Nhóm nhỏ có ít người nên khó phát hiện khác biệt nhỏ: "không có ý nghĩa" trên Desktop có thể chỉ do thiếu dữ liệu.

## Chọn kiểm định nào

| Câu hỏi | Dữ liệu | Hàm scipy |
|---|---|---|
| Tỉ lệ hai (hay nhiều) nhóm có khác? | Hai cột phân loại | `stats.chi2_contingency(pd.crosstab(...))` |
| Trung bình hai nhóm độc lập có khác? | Một cột số, một cột nhóm | `stats.ttest_ind(a, b, equal_var=False)` |
| Như trên, mẫu nhỏ hoặc rất lệch | | `stats.mannwhitneyu(a, b)` |
| Cùng một đối tượng đo hai lần (trước/sau)? | Hai cột số ghép cặp | `stats.ttest_rel(truoc, sau)` |
| Trung bình nhiều nhóm có khác? | Một cột số, cột nhóm 3+ giá trị | `stats.f_oneway(g1, g2, g3)` |

Ví dụ cuối: điểm đánh giá trung bình của ba kênh có khác nhau không (ANOVA một chiều)?

```pyrun
fb = pd.read_csv("raw/feedback.csv").drop_duplicates()
groups = [g["Rating"].dropna() for _, g in fb.groupby("Channel")]
print(f"p-value = {stats.f_oneway(*groups).pvalue:.2e}")
```

p cực nhỏ: điểm trung bình các kênh khác nhau. ANOVA chỉ nói "có ít nhất một kênh khác", muốn biết kênh nào thì so từng cặp.

```quiz
{"q": "p-value = 0,005 trong A/B test nghĩa là gì?", "options": ["Xác suất B tốt hơn A là 99,5%", "Nếu hai trang như nhau, chỉ khoảng 0,5% khả năng thấy chênh lệch lớn như vậy", "B tốt hơn A 0,5%", "Thí nghiệm có 0,5% lỗi"], "answer": 1, "explain": "p-value là xác suất thấy dữ liệu chênh như thế (hoặc hơn) khi giả thuyết không đúng. Nó không phải xác suất một bên tốt hơn và không đo độ lớn chênh lệch."}
```

```quiz
{"q": "t-test doanh thu cho p = 0,83. Kết luận đúng?", "options": ["Chứng minh doanh thu hai nhóm bằng nhau", "Chưa có bằng chứng doanh thu mỗi người mua khác nhau", "Trang B làm giảm doanh thu", "Phải dùng chi-square"], "answer": 1, "explain": "p lớn chỉ nghĩa là không bác bỏ được H0, không phải chứng minh H0 đúng."}
```

```quiz
{"q": "So tỉ lệ khách giới thiệu (Có/Không) giữa 3 kênh dùng kiểm định nào?", "options": ["t-test", "chi-square trên bảng crosstab kênh × giới thiệu", "ttest_rel", "Tính corr"], "answer": 1, "explain": "Hai cột phân loại: đếm chéo bằng crosstab rồi dùng chi2_contingency, áp dụng được cho bảng nhiều dòng nhiều cột."}
```

Tham khảo: [SciPy: chi2_contingency](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.chi2_contingency.html), [ttest_ind](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.ttest_ind.html), [mannwhitneyu](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.mannwhitneyu.html), [f_oneway](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.f_oneway.html).
