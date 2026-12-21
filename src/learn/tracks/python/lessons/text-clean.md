## Chữ nhập tay

`raw/customers.csv` là danh sách khách do nhân viên gõ tay. Cột thành phố trông chỉ có 7 thành phố, nhưng:

```pyrun
import pandas as pd
import numpy as np
cus = pd.read_csv("raw/customers.csv", dtype={"Phone": str})
print("Số giá trị khác nhau:", cus["City"].nunique())
cus["City"].value_counts()
```

Với máy, `"TP.HCM"`, `"Tp.HCM "`, `" TP.HCM"` và `"tp.hcm"` là bốn thành phố khác nhau. Đếm khách theo thành phố, ghép với bảng miền, lọc `== "TP.HCM"`, việc gì cũng sai. Cột tên cũng vậy: `"vũ quốc huy"`, `"  Bùi Ngọc Hoa"`, `"PHAN KHÁNH VY"`.

Mọi phương thức chuỗi đã học ở phần nền tảng (`strip`, `lower`, `title`, `replace`, `split`...) đều có bản dùng cho **cả cột** qua `.str`:

```pyrun
cus["FullName"].str.strip().str.title().head(6)
```

Ô trống (NaN) đi qua `.str` vẫn là NaN, không báo lỗi.

## Chuẩn hóa thành phố

Bỏ khoảng trắng hai đầu, đưa về một kiểu hoa thường, rồi đếm lại:

```pyrun
city = cus["City"].str.strip().str.title()
city.value_counts()
```

Còn 7 giá trị. `title()` biến `TP.HCM` thành `Tp.Hcm`, nên đổi lại cho đúng cách viết của bảng miền bằng `replace` với một dict:

```pyrun
cus["City"] = city.replace({"Tp.Hcm": "TP.HCM"})
regions = pd.read_csv("raw/regions.csv")
print("Thành phố không có trong bảng miền:", set(cus["City"]) - set(regions["City"]))
cus["FullName"] = cus["FullName"].str.strip().str.title()
cus.head()
```

Tập hợp rỗng nghĩa là mọi thành phố đã khớp bảng miền. Kiểm tra kiểu này (so với một danh sách chuẩn) nên làm sau mỗi lần chuẩn hóa.

```tip
Khi biến thể nhiều và lộn xộn, một cách chắc chắn là: đưa về chữ thường đã bỏ khoảng trắng, rồi tra một dict ánh xạ về tên chuẩn, ví dụ `{"tp.hcm": "TP.HCM", "hà nội": "Hà Nội", ...}` với `.map(...)`. Giá trị nào không có trong dict thành NaN, dễ thấy để bổ sung.
```

## Cắt, tách và ghép

Lấy ký tự theo vị trí bằng `.str[...]` như cắt chuỗi thường; độ dài bằng `.str.len()`:

```pyrun
print("Độ dài số điện thoại:", cus["Phone"].str.len().unique())
cus["Phone"].str[:3].value_counts().head(4)
```

Nhờ đọc với `dtype={"Phone": str}`, số 0 ở đầu vẫn còn. Đọc thành số thì `0923630593` thành `923630593` và mọi thao tác trên mất ý nghĩa.

Tách họ và tên: `split()` cho list từng từ, `.str[0]` lấy từ đầu, `.str[-1]` lấy từ cuối. `expand=True` tách thẳng ra nhiều cột:

```pyrun
parts = cus["FullName"].str.split()
cus["Ho"] = parts.str[0]
cus["Ten"] = parts.str[-1]
cus[["FullName", "Ho", "Ten"]].head(4)
```

```pyrun
cus["FullName"].str.split(n=1, expand=True).rename(columns={0: "Ho", 1: "TenDem_Ten"}).head(3)
```

Ghép chữ dùng `+` giữa các cột chữ (cột số phải `astype(str)` trước):

```pyrun
("KH" + cus["CustomerID"].astype(str).str.zfill(4) + " - " + cus["Ten"]).head(3)
```

## Tìm chữ: contains

Bình luận nào nhắc tới giao chậm? `str.contains` cho mặt nạ True/False để lọc:

```pyrun
fb = pd.read_csv("raw/feedback.csv")
cham = fb["Comment"].str.contains("chậm", case=False, na=False)
print("Số phiếu:", cham.sum())
fb.loc[cham, "Comment"].value_counts()
```

Hai tham số cần nhớ: `case=False` để không phân biệt hoa thường (bắt được `GIAO CHẬM`), và `na=False` để ô Comment trống tính là "không chứa" (nếu không, mặt nạ có NaN và việc lọc báo lỗi).

## Biểu thức chính quy: replace và extract

`contains`, `replace`, `extract` nhận **biểu thức chính quy** (regex): một mẫu mô tả chuỗi. Vài ký hiệu đủ dùng cho phần lớn việc làm sạch:

| Mẫu | Nghĩa |
|---|---|
| `\d` | một chữ số; `\d+` một hoặc nhiều chữ số |
| `\s` | khoảng trắng |
| `.` | ký tự bất kỳ (muốn dấu chấm thật thì viết `\.`) |
| `a\|b` | a hoặc b |
| `( )` | nhóm: phần muốn lấy ra |
| `^`, `$` | đầu, cuối chuỗi |

Định dạng số điện thoại thành `0923 630 593`: ba nhóm 4, 3, 3 chữ số, rồi ghép lại bằng `\1 \2 \3`:

```pyrun
cus["Phone"].str.replace(r"(\d{4})(\d{3})(\d{3})", r"\1 \2 \3", regex=True).head(3)
```

`extract` lấy các nhóm ra thành cột. Tên sản phẩm có ghi dung tích, kích thước; tách số và đơn vị:

```pyrun
products = pd.read_csv("products.csv")
size = products["ProductName"].str.extract(r"(\d+)\s*(cm|ml|mAh|W|L|m)\b")
size.columns = ["Value", "Unit"]
pd.concat([products["ProductName"], size], axis=1).dropna()
```

Chữ `r` trước chuỗi (raw string) để Python không hiểu `\d` là ký tự đặc biệt của chính nó. Luôn viết mẫu regex trong `r"..."`.

```mistake
`cus["City"].str.replace(".", "")` hiện nay chỉ thay dấu chấm thật vì mặc định `regex=False`, nhưng với `contains` thì mặc định **là regex**: `str.contains("TP.HCM")` cũng khớp `"TPxHCM"`. Muốn tìm chuỗi đúng từng ký tự thì thêm `regex=False`.
```

```key
- Mọi phương thức chuỗi dùng cho cả cột qua `.str`: `strip`, `lower`, `title`, `replace`, `split`, `len`, `zfill`, `.str[a:b]`.
- Chuẩn hóa: `strip` rồi một kiểu hoa thường, rồi `replace`/`map` về tên chuẩn; kiểm tra lại với danh sách chuẩn.
- `str.contains(mẫu, case=False, na=False)` để lọc theo chữ.
- Regex: `\d`, `\s`, `( )`, `|`; `str.replace(..., regex=True)` để đổi, `str.extract` để lấy nhóm ra cột. Viết mẫu trong `r"..."`.
- Đọc mã, số điện thoại bằng `dtype=str` để giữ số 0 đầu.
```

```quiz
{"q": "Sau `cus[\"City\"].str.strip().str.title()`, giá trị \" tp.hcm\" thành gì?", "options": ["\"TP.HCM\"", "\"Tp.Hcm\"", "\"Tp.hcm\"", "\"tp.hcm\""], "answer": 1, "explain": "title() viết hoa chữ cái đầu của mỗi phần, kể cả sau dấu chấm. Vì vậy cần thêm bước replace về \"TP.HCM\"."}
```

```quiz
{"q": "Lọc bình luận có chữ \"chậm\" mà cột Comment có ô trống. Viết thế nào để không lỗi và bắt được cả \"GIAO CHẬM\"?", "options": ["fb[fb[\"Comment\"].str.contains(\"chậm\")]", "fb[fb[\"Comment\"].str.contains(\"chậm\", case=False, na=False)]", "fb[\"chậm\" in fb[\"Comment\"]]", "fb[fb[\"Comment\"] == \"chậm\"]"], "answer": 1, "explain": "case=False bỏ qua hoa thường, na=False coi ô trống là không chứa."}
```

```quiz
{"q": "`products[\"ProductName\"].str.extract(r\"(\\d+)\\s*(cm|ml)\")` trả về gì với \"Chảo chống dính 26cm\"?", "options": ["Chuỗi \"26cm\"", "Một dòng có hai cột: \"26\" và \"cm\"", "Số 26", "True"], "answer": 1, "explain": "Mỗi nhóm trong ngoặc tròn thành một cột. Kết quả là chữ; cần astype(int) nếu muốn tính toán."}
```

Tham khảo: [pandas: Working with text data](https://pandas.pydata.org/docs/user_guide/text.html), [Series.str.contains](https://pandas.pydata.org/docs/reference/api/pandas.Series.str.contains.html), [Series.str.extract](https://pandas.pydata.org/docs/reference/api/pandas.Series.str.extract.html), [Python: Regular expression HOWTO](https://docs.python.org/3/howto/regex.html).
