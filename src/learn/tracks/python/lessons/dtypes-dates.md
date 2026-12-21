## Vì sao kiểu dữ liệu quan trọng

Phần làm sạch dùng các tệp thô trong thư mục `raw/`. Đọc tệp đơn tháng 1 mà không truyền tham số gì:

```pyrun
import pandas as pd
import numpy as np
orders = pd.read_csv("raw/orders_2025_01.csv")
orders.dtypes
```

Mọi cột trông như số đều có vấn đề:

- `OrderID`, `CustomerID`, `ProductID` là `float64` thay vì số nguyên, vì có một dòng trống (ô trống thành `NaN`, mà `NaN` là một số thực).
- `Quantity` là `str` vì có một ô ghi `1 cái`.
- `UnitPrice` là `str` vì tệp ghi `149.000` (dấu chấm ngăn cách nghìn).
- `Discount` là `str` vì có dấu `%`.
- `OrderDate` là `str`: pandas không tự đoán ngày.

Sai kiểu thì phép tính sai mà **không báo lỗi**. Cộng ba ô số lượng đầu tiên:

```pyrun
orders["Quantity"].head(3).sum()
```

Kết quả là chuỗi `'111'`: ba chữ `"1"` được **nối** lại, không phải cộng thành 3. Vì vậy việc đầu tiên khi nhận một tệp mới luôn là xem `dtypes`.

## Đổi kiểu: astype và to_numeric

`astype` đổi cả cột sang một kiểu, nhưng dừng ngay ở giá trị đầu tiên không đổi được:

```pyrun error
orders["Quantity"].astype(int)
```

Ở đây nó dừng ngay ở ô trống của dòng trống: `NaN` không thể là số nguyên. Bỏ được ô trống thì nó lại dừng tiếp ở `1 cái`. Sửa từng lỗi một như vậy rất mất công.

`pd.to_numeric(..., errors="coerce")` dễ chịu hơn: giá trị nào không đọc được thành `NaN`, phần còn lại thành số. Sau đó lọc ra để xem đó là những giá trị gì:

```pyrun
qty = pd.to_numeric(orders["Quantity"], errors="coerce")
loi = orders.loc[qty.isna() & orders["Quantity"].notna(), ["OrderID", "Quantity"]]
loi
```

Chỉ có `1 cái`. Với dữ liệu thật, bạn quyết định sửa thế nào: ở đây rõ ràng là 1, nên bỏ chữ trước rồi mới đổi:

```pyrun
orders["Quantity"] = pd.to_numeric(orders["Quantity"].str.replace("cái", "").str.strip(), errors="coerce")
print(orders["Quantity"].dtype, orders["Quantity"].sum())
```

```tip
Mẫu `to_numeric(errors="coerce")` rồi lọc `isna() & notna()` của cột gốc là cách nhanh nhất để tìm "những ô nào làm hỏng cột số".
```

Đơn giá và giảm giá: bỏ ký tự thừa rồi đổi kiểu. Với `str.replace`, thêm `regex=False` để dấu chấm được hiểu là dấu chấm thật (trong biểu thức chính quy, `.` nghĩa là "bất kỳ ký tự nào"):

```pyrun
orders["UnitPrice"] = pd.to_numeric(orders["UnitPrice"].str.replace(".", "", regex=False))
orders["Discount"] = orders["Discount"].str.rstrip("%").astype(float) / 100
orders[["UnitPrice", "Discount"]].head()
```

Cột vẫn là `float64` vì dòng trống còn đó (bài sau sẽ bỏ nó). Cột mã cũng vậy: có `NaN` nên phải là số thực. pandas có kiểu số nguyên **cho phép trống** là `"Int64"` (chữ I hoa):

```pyrun
orders["OrderID"].astype("Int64").head(3)
```

Cách gọn hơn là xử lý ngay lúc đọc, như bài DataFrame: `read_csv(..., thousands=".")` cho đơn giá. Nhưng không phải tệp nào cũng đọc gọn được bằng tham số, nên các hàm trên là đồ nghề cần có.

## Ngày tháng: to_datetime

Ngày trong tệp ghi kiểu Việt Nam, ngày trước tháng sau. Đổi mà không nói định dạng:

```pyrun error
pd.to_datetime(orders["OrderDate"])
```

pandas đoán định dạng từ giá trị đầu tiên, `02/01/2025`, và đoán là **tháng/ngày/năm** kiểu Mỹ. Tới `13/01/2025` thì không có tháng 13 nên báo lỗi. Tệp này may mắn vì có ngày lớn hơn 12; nếu tệp chỉ có ngày từ 1 tới 12, pandas sẽ đọc sai **mà không báo gì**: 2 tháng 1 thành 1 tháng 2.

Luôn nói rõ định dạng:

```pyrun
orders["OrderDate"] = pd.to_datetime(orders["OrderDate"], format="%d/%m/%Y")
orders["OrderDate"].head(3)
```

| Mã | Nghĩa | Ví dụ |
|---|---|---|
| `%d` | ngày, 2 chữ số | 02 |
| `%m` | tháng, 2 chữ số | 01 |
| `%Y` | năm, 4 chữ số | 2025 |
| `%H:%M` | giờ:phút | 14:05 |

`dayfirst=True` cũng được nhưng chỉ là gợi ý; `format` chặt chẽ hơn và báo lỗi khi có ngày không đúng mẫu. Thêm `errors="coerce"` nếu muốn ô sai thành `NaT` (ngày trống) thay vì báo lỗi.

```warning
Thói quen an toàn: mỗi khi đổi ngày, kiểm tra `min()` và `max()` có nằm trong khoảng hợp lý không. Tệp đơn tháng 1 mà ra ngày tháng 12 là dấu hiệu đọc nhầm ngày và tháng.
```

```pyrun
orders["OrderDate"].min(), orders["OrderDate"].max()
```

## Lấy thông tin từ ngày: .dt

Cột ngày có bộ thuộc tính `.dt`, giống như cột chữ có `.str`. Dùng bảng bán hàng sạch:

```pyrun
sales = pd.read_csv("sales.csv", parse_dates=["OrderDate", "ShipDate"])
d = sales["OrderDate"]
pd.DataFrame({
    "Ngay": d,
    "Nam": d.dt.year,
    "Thang": d.dt.month,
    "Quy": d.dt.quarter,
    "Thu": d.dt.dayofweek,      # 0 = thứ Hai, 6 = Chủ nhật
    "ThangNam": d.dt.to_period("M"),
    "VN": d.dt.strftime("%d/%m/%Y"),
}).head(3)
```

Trừ hai cột ngày ra **khoảng thời gian** (Timedelta); `.dt.days` lấy số ngày:

```pyrun
sales["ShipDays"] = (sales["ShipDate"] - sales["OrderDate"]).dt.days
sales["ShipDays"].describe()
```

So sánh và lọc theo ngày viết thẳng chuỗi ngày dạng năm-tháng-ngày:

```pyrun
q1_2025 = sales[sales["OrderDate"].between("2025-01-01", "2025-03-31")]
len(q1_2025), q1_2025["OrderDate"].min(), q1_2025["OrderDate"].max()
```

Ngày có cả giờ, ví dụ thời điểm khách gửi đánh giá trong `raw/feedback.csv`:

```pyrun
fb = pd.read_csv("raw/feedback.csv")
fb["SubmittedAt"] = pd.to_datetime(fb["SubmittedAt"], format="%Y-%m-%d %H:%M")
fb["SubmittedAt"].dt.hour.value_counts().sort_index().head(6)
```

```mistake
`sales["OrderDate"].year` báo lỗi AttributeError: thuộc tính ngày nằm sau `.dt`, tức `sales["OrderDate"].dt.year`. Và `.dt` chỉ dùng được khi cột đã là datetime; cột còn là chữ sẽ báo "Can only use .dt accessor with datetimelike values".
```

```key
- Xem `dtypes` đầu tiên: cột số mà là `str` thì phép cộng thành phép nối chuỗi.
- `astype` đổi kiểu, dừng ở giá trị lỗi; `pd.to_numeric(errors="coerce")` biến giá trị lỗi thành NaN để tìm và sửa.
- `str.replace(".", "", regex=False)`, `str.rstrip("%")` trước khi đổi số; `"Int64"` là số nguyên cho phép trống.
- `pd.to_datetime(cột, format="%d/%m/%Y")`: luôn nói rõ định dạng với ngày kiểu Việt Nam; kiểm tra min, max.
- `.dt.year`, `.dt.month`, `.dt.dayofweek`, `.dt.to_period("M")`, `.dt.strftime`; trừ hai ngày rồi `.dt.days`.
```

```quiz
{"q": "Cột Quantity có kiểu str. `orders[\"Quantity\"].head(3).sum()` với ba ô \"1\", \"1\", \"1\" cho ra gì?", "options": ["3", "'111'", "Báo lỗi TypeError", "NaN"], "answer": 1, "explain": "Cộng chuỗi là nối chuỗi, nên ra '111' mà không báo lỗi gì. Đó là lý do phải xem dtypes trước."}
```

```quiz
{"q": "Đọc ngày \"05/03/2025\" (5 tháng 3) bằng `pd.to_datetime(s)` không có format, trong một cột mà mọi ngày đều nhỏ hơn hoặc bằng 12. Chuyện gì xảy ra?", "options": ["Báo lỗi", "Đọc đúng ngày 5 tháng 3", "Đọc thành 3 tháng 5 mà không báo gì", "Thành NaT"], "answer": 2, "explain": "pandas mặc định đoán tháng/ngày. Không có ngày nào lớn hơn 12 để lộ ra lỗi, nên dữ liệu sai lặng lẽ. Hãy luôn truyền format=\"%d/%m/%Y\"."}
```

```quiz
{"q": "Muốn biết đơn giao sau bao nhiêu ngày, viết thế nào?", "options": ["sales[\"ShipDate\"] - sales[\"OrderDate\"]", "(sales[\"ShipDate\"] - sales[\"OrderDate\"]).dt.days", "sales[\"ShipDate\"].dt.day - sales[\"OrderDate\"].dt.day", "pd.to_numeric(sales[\"ShipDate\"] - sales[\"OrderDate\"])"], "answer": 1, "explain": "Hiệu hai ngày là Timedelta, .dt.days lấy số ngày. Trừ .dt.day (ngày trong tháng) sẽ sai khi đơn giao sang tháng sau."}
```

Tham khảo: [pandas: dtypes](https://pandas.pydata.org/docs/user_guide/basics.html#dtypes), [pandas.to_numeric](https://pandas.pydata.org/docs/reference/api/pandas.to_numeric.html), [pandas.to_datetime](https://pandas.pydata.org/docs/reference/api/pandas.to_datetime.html), [Mã định dạng ngày của Python](https://docs.python.org/3/library/datetime.html#format-codes), [Thuộc tính .dt](https://pandas.pydata.org/docs/user_guide/basics.html#dt-accessor).
