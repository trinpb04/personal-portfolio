## pandas và DataFrame

**pandas** là thư viện chính để làm việc với dữ liệu dạng bảng trong Python. Hai đối tượng trung tâm:

| Đối tượng | Giống với | Gồm |
|---|---|---|
| **Series** | một cột Excel | các giá trị cùng kiểu + **index** (nhãn của từng dòng) |
| **DataFrame** | một sheet, một bảng SQL | nhiều Series dùng chung một index, mỗi Series là một cột có tên |

Theo quy ước, pandas được import với tên ngắn `pd`, numpy là `np`:

```pyrun
import pandas as pd
import numpy as np
pd.__version__
```

Khóa này dùng **pandas 3**. Nếu đọc tài liệu cũ, bạn sẽ thấy cột chữ có kiểu `object`; từ pandas 3, cột chữ có kiểu riêng là `str`.

Tạo bằng tay để thấy cấu trúc:

```pyrun
gia = pd.Series([149000, 289000, 99000], name="Gia")
gia
```

```pyrun
don = pd.DataFrame({
    "SanPham": ["Áo thun", "Nồi chiên", "Ốp lưng"],
    "SoLuong": [2, 1, 3],
    "DonGia": [149000, 1190000, 99000],
})
don
```

Cột ngoài cùng bên trái, in đậm, là **index**. Mặc định index là 0, 1, 2,... Lấy một cột ra sẽ được một Series:

```pyrun
don["DonGia"] * don["SoLuong"]
```

Phép tính áp cho **cả cột một lúc**, không cần vòng lặp.

## Đọc tệp CSV

Thực tế ta không gõ dữ liệu mà đọc từ tệp. Khóa có sẵn các tệp của một cửa hàng bán lẻ (xem khung **Dữ liệu**). `read_csv` đọc tệp thành DataFrame:

```pyrun
sales = pd.read_csv("sales.csv")
sales.head()
```

Năm câu lệnh nên chạy ngay sau khi đọc bất kỳ tệp nào:

```pyrun
print(sales.shape)        # (số dòng, số cột)
print(sales.columns.tolist())
sales.tail(3)             # 3 dòng cuối
```

```pyrun
sales.info()
```

`info()` cho biết số dòng, từng cột có bao nhiêu ô **không trống** (Non-Null Count) và **kiểu** (Dtype). Đây là chỗ phát hiện sớm vấn đề: cột ngày đang là `str`, nghĩa là pandas đọc ngày như chữ, chưa tính toán theo thời gian được.

```pyrun
sales.dtypes
```

## Các tham số hay dùng của read_csv

| Tham số | Khi nào cần | Ví dụ |
|---|---|---|
| `parse_dates` | đọc cột ngày thành kiểu ngày giờ | `parse_dates=["OrderDate"]` |
| `date_format` | ngày không theo dạng năm-tháng-ngày | `date_format="%d/%m/%Y"` |
| `thousands` | số có dấu ngăn cách nghìn | `thousands="."` |
| `decimal` | dấu thập phân là dấu phẩy | `decimal=","` |
| `dtype` | giữ nguyên dạng chữ, ví dụ số 0 đầu số điện thoại | `dtype={"Phone": str}` |
| `sep` | tệp không ngăn bằng dấu phẩy | `sep=";"` |
| `usecols` | chỉ đọc vài cột | `usecols=["OrderID", "SalesAmount"]` |
| `encoding` | tệp không phải UTF-8 (tệp Excel cũ xuất ra) | `encoding="cp1258"` |

```pyrun
sales = pd.read_csv("sales.csv", parse_dates=["OrderDate", "ShipDate"])
sales.dtypes[["OrderDate", "ShipDate"]]
```

Giờ cột ngày có kiểu `datetime64`, tính được khoảng cách: `(sales["ShipDate"] - sales["OrderDate"]).dt.days` là số ngày giao hàng.

## Đọc một tệp thô

Tệp `raw/orders_2025_01.csv` xuất từ hệ thống bán hàng: ngày kiểu Việt Nam, tiền có dấu chấm ngăn cách nghìn. Đọc không tham số:

```pyrun
raw = pd.read_csv("raw/orders_2025_01.csv")
print(raw.dtypes)
raw.head(3)
```

Ba dấu hiệu bất thường: `UnitPrice` là chữ (`"149.000"`), `OrderDate` là chữ, và `OrderID` là **số thực** (`250001.0`). Mã đơn thành số thực vì tệp có một dòng trống: ô trống được đọc thành `NaN` ("not a number"), mà `NaN` là một số thực, nên cả cột bị đổi sang float.

Thêm tham số cho đúng định dạng:

```pyrun
orders = pd.read_csv(
    "raw/orders_2025_01.csv",
    thousands=".",
    parse_dates=["OrderDate"],
    date_format="%d/%m/%Y",
)
print(orders.dtypes)
orders.head(3)
```

`UnitPrice` và `OrderDate` đã đúng kiểu. `Quantity` và `Discount` vẫn là chữ vì có ô như `"1 cái"` và `"5%"`: phần làm sạch dữ liệu sẽ xử lý.

```mistake
Đọc số điện thoại `0923630593` mà không chỉ định kiểu: pandas coi là số và bỏ số 0 đầu. Mã khách, mã bưu chính, số điện thoại là **định danh**, không phải số để cộng trừ: đọc bằng `dtype={"Phone": str}`.
```

```pyrun
pd.read_csv("raw/customers.csv", dtype={"Phone": str}).head(3)
```

```tip
Dữ liệu có ngày theo dạng ngày/tháng/năm mà quên `date_format` là lỗi khó thấy: 03/01/2025 có thể bị hiểu thành 1 tháng 3. Luôn kiểm tra vài dòng đầu và dòng cuối sau khi đọc.
```

Đọc tệp Excel dùng `pd.read_excel("tep.xlsx", sheet_name="Sheet1")`, cần thêm thư viện openpyxl; cách dùng giống `read_csv`.

```key
- Series là một cột có index; DataFrame là bảng gồm nhiều Series dùng chung index.
- Đọc xong luôn xem: head, tail, shape, info, dtypes.
- parse_dates và date_format cho cột ngày; thousands, decimal cho số kiểu Việt Nam; dtype=str cho mã có số 0 đầu.
- Cột số bỗng thành float thường do có ô trống (NaN); cột số thành str do có ô chứa chữ.
```

```quiz
{"q": "`df.shape` trả về `(1481, 13)`. Nghĩa là gì?", "options": ["1481 cột, 13 dòng", "1481 dòng, 13 cột", "1481 ô trống", "13 bảng"], "answer": 1, "explain": "shape là (số dòng, số cột)."}
```

```quiz
{"q": "Cột mã đơn hàng đọc ra kiểu float64 với giá trị như 250001.0. Nguyên nhân thường gặp nhất?", "options": ["Tệp lưu sai", "Cột có ô trống, NaN là số thực nên cả cột thành float", "pandas luôn đọc số thành float", "Thiếu parse_dates"], "answer": 1, "explain": "Một ô trống là đủ để cột số nguyên thành float."}
```

```quiz
{"q": "Đọc cột tiền dạng `1.190.000` thành số. Dùng tham số nào?", "options": ["decimal=\".\"", "thousands=\".\"", "sep=\".\"", "dtype=int"], "answer": 1, "explain": "thousands cho pandas biết dấu chấm là dấu ngăn cách nghìn."}
```

Tham khảo: [pandas: 10 minutes to pandas](https://pandas.pydata.org/docs/user_guide/10min.html), [pandas.read_csv](https://pandas.pydata.org/docs/reference/api/pandas.read_csv.html), [Intro to data structures](https://pandas.pydata.org/docs/user_guide/dsintro.html).
