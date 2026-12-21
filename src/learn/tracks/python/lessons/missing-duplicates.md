## Dữ liệu của bài

`raw/feedback.csv` là các phiếu đánh giá khách gửi sau khi nhận hàng: điểm 1 tới 5 (`Rating`), số ngày giao (`DeliveryDays`), có giới thiệu cho người khác không (`Recommend`) và bình luận (`Comment`). Khách được phép bỏ trống, và công cụ khảo sát thỉnh thoảng xuất trùng.

```pyrun
import pandas as pd
import numpy as np
fb = pd.read_csv("raw/feedback.csv", parse_dates=["SubmittedAt"])
fb.shape
```

```pyrun
fb.head(8)
```

Ô trống trong CSV thành `NaN` (với cột ngày là `NaT`). Hiển thị là `NaN`, nhưng đừng so sánh `== np.nan`: theo quy ước, `NaN` không bằng chính nó. Dùng các hàm riêng bên dưới.

## Đếm giá trị thiếu

`isna()` cho bảng True/False cùng kích thước; cộng theo cột ra số ô trống, lấy trung bình ra tỉ lệ:

```pyrun
pd.DataFrame({
    "SoOTrong": fb.isna().sum(),
    "TiLe%": (fb.isna().mean() * 100).round(1),
})
```

Đọc bảng này trước mọi quyết định: Comment trống hơn một nửa là bình thường (bình luận không bắt buộc), còn Rating trống thì đáng chú ý hơn vì đó là câu hỏi chính.

Các dòng có ít nhất một ô trống, và các dòng thiếu Rating:

```pyrun
print("Dòng có ô trống:", fb.isna().any(axis=1).sum())
fb[fb["Rating"].isna()].head(4)
```

## NaN ảnh hưởng tới phép tính thế nào

Các hàm tổng hợp của pandas **bỏ qua** NaN. Điều này thường đúng ý, nhưng cần biết để đọc số cho đúng:

```pyrun
print("count (không tính ô trống):", fb["Rating"].count())
print("size (mọi dòng):", fb["Rating"].size)
print("mean bỏ qua NaN:", round(fb["Rating"].mean(), 3))
print("mean nếu coi trống là 0:", round(fb["Rating"].fillna(0).mean(), 3))
```

Điền 0 cho điểm trống kéo điểm trung bình xuống rất nhiều, mà khách không hề cho 0 điểm. Đó là lý do không được điền bừa.

## Xử lý: bỏ hay điền

**Bỏ dòng** bằng `dropna`. Nên luôn nói rõ cột nào bằng `subset`, nếu không một ô Comment trống cũng làm mất cả dòng:

```pyrun
print("dropna() không subset:", len(fb.dropna()))
print("dropna(subset=['Rating']):", len(fb.dropna(subset=["Rating"])))
```

`how="all"` chỉ bỏ dòng **trống hết**, đúng cho dòng trống trong tệp đơn tháng 1:

```pyrun
orders = pd.read_csv("raw/orders_2025_01.csv")
len(orders), len(orders.dropna(how="all"))
```

**Điền** bằng `fillna`. Truyền dict để mỗi cột một cách:

```pyrun
filled = fb.fillna({
    "Comment": "",
    "Recommend": "Chưa trả lời",
    "DeliveryDays": fb["DeliveryDays"].median(),
})
filled[["Recommend", "DeliveryDays", "Comment"]].isna().sum()
```

| Tình huống | Nên làm |
|---|---|
| Dòng trống hoàn toàn, dòng rác | `dropna(how="all")` |
| Thiếu đúng giá trị cần phân tích (Rating khi tính điểm) | bỏ khỏi phép tính đó, ghi rõ đã bỏ bao nhiêu dòng |
| Chữ không bắt buộc (Comment) | để trống, hoặc điền `""` |
| Câu trả lời trống có ý nghĩa riêng | điền một nhãn như "Chưa trả lời" |
| Số đo bị thiếu ít, cần đủ dòng cho mô hình | median theo nhóm, và ghi chú lại |

```warning
Điền giá trị là **tạo ra dữ liệu không có thật**. Làm khi có lý do, và tạo thêm một cột đánh dấu (`fb["DeliveryDays_filled"] = fb["DeliveryDays"].isna()`) để sau này còn biết dòng nào đã được điền.
```

Điền theo nhóm hợp lý hơn điền một số cho tất cả. Ví dụ số ngày giao ở Cửa hàng khác hẳn giao online, nên điền median **của từng kênh** bằng `groupby(...).transform` (bài groupby sẽ nói kỹ):

```pyrun
median_kenh = fb.groupby("Channel")["DeliveryDays"].transform("median")
fb["DeliveryDays_filled"] = fb["DeliveryDays"].fillna(median_kenh)
fb.groupby("Channel")["DeliveryDays"].median()
```

## Dòng trùng

`duplicated()` đánh dấu dòng giống hệt một dòng **phía trên** nó (mọi cột):

```pyrun
print("Dòng trùng hoàn toàn:", fb.duplicated().sum())
fb[fb.duplicated(keep=False)].sort_values("FeedbackID").head(4)
```

`keep=False` đánh dấu cả bản gốc lẫn bản lặp để xem cạnh nhau. Bỏ đi bằng `drop_duplicates()`:

```pyrun
fb1 = fb.drop_duplicates()
len(fb), len(fb1)
```

Trùng **theo khóa** khó hơn: mỗi đơn chỉ nên có một phiếu, nhưng vài khách gửi lại phiếu mới mấy ngày sau. Các dòng này khác FeedbackID nên `duplicated()` không bắt được:

```pyrun
print("Đơn có hơn một phiếu:", fb1.duplicated(subset=["OrderID"]).sum())
fb1[fb1.duplicated(subset=["OrderID"], keep=False)].sort_values(["OrderID", "SubmittedAt"]).head(4)[["FeedbackID", "OrderID", "SubmittedAt", "Rating", "Comment"]]
```

Giữ **phiếu mới nhất** của mỗi đơn: xếp theo thời gian rồi `keep="last"`:

```pyrun
clean = fb1.sort_values("SubmittedAt").drop_duplicates(subset=["OrderID"], keep="last")
print(len(clean), "phiếu, mỗi đơn một phiếu:", clean["OrderID"].is_unique)
```

```mistake
`drop_duplicates(subset=["OrderID"])` khi chưa sắp xếp giữ dòng **xuất hiện trước trong bảng**, không chắc là phiếu cũ hay mới. Muốn "mới nhất" hay "lớn nhất" thì luôn `sort_values` trước rồi chọn `keep`.
```

```key
- `isna().sum()`, `isna().mean()`: đếm và tỉ lệ ô trống từng cột; đọc trước khi quyết định.
- Hàm tổng hợp bỏ qua NaN; `count()` đếm ô có giá trị, `size` đếm mọi dòng.
- `dropna(subset=[...])` hoặc `how="all"`; `fillna({cột: giá trị})`; điền là tạo dữ liệu, nên có cột đánh dấu.
- `duplicated()` và `drop_duplicates()` cho trùng hoàn toàn; `subset=[khóa]` cho trùng theo khóa.
- Giữ bản mới nhất: `sort_values(thời_gian).drop_duplicates(subset=[khóa], keep="last")`.
```

```quiz
{"q": "Cột Rating có 10 dòng: 8 dòng có điểm, 2 dòng trống. `fb[\"Rating\"].count()` và `fb[\"Rating\"].size` lần lượt là?", "options": ["10 và 10", "8 và 10", "10 và 8", "8 và 8"], "answer": 1, "explain": "count chỉ đếm ô có giá trị; size là số dòng."}
```

```quiz
{"q": "Vì sao `fb.dropna()` (không subset) thường là ý tồi với bảng phản hồi?", "options": ["Vì nó chậm", "Vì nó sửa bảng gốc", "Vì một ô trống ở bất kỳ cột nào (kể cả Comment không bắt buộc) cũng làm mất cả dòng", "Vì nó không bỏ dòng trống hoàn toàn"], "answer": 2, "explain": "Hãy chỉ ra cột thật sự cần có giá trị bằng subset."}
```

```quiz
{"q": "Mỗi đơn chỉ giữ phiếu đánh giá gửi sau cùng. Cách nào đúng?", "options": ["fb.drop_duplicates(subset=[\"OrderID\"])", "fb.drop_duplicates(subset=[\"OrderID\"], keep=\"last\")", "fb.sort_values(\"SubmittedAt\").drop_duplicates(subset=[\"OrderID\"], keep=\"last\")", "fb.drop_duplicates().sort_values(\"SubmittedAt\")"], "answer": 2, "explain": "keep=\"last\" chỉ có nghĩa là mới nhất khi bảng đã được xếp theo thời gian."}
```

Tham khảo: [pandas: Working with missing data](https://pandas.pydata.org/docs/user_guide/missing_data.html), [DataFrame.fillna](https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.fillna.html), [DataFrame.duplicated](https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.duplicated.html), [DataFrame.drop_duplicates](https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.drop_duplicates.html).
