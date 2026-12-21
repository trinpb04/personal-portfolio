## Chuẩn bị

Bài này dùng ba bảng sạch của cửa hàng:

```pyrun
import pandas as pd
sales = pd.read_csv("sales.csv", parse_dates=["OrderDate", "ShipDate"])
products = pd.read_csv("products.csv")
customers = pd.read_csv("customers.csv")
products.head()
```

## Chọn cột

| Cách viết | Kết quả |
|---|---|
| `df["Cot"]` | một **Series** |
| `df[["Cot1", "Cot2"]]` | một **DataFrame** (chú ý hai lớp ngoặc vuông: bên trong là một list tên cột) |
| `df.Cot` | Series, gõ nhanh nhưng không dùng được khi tên có dấu cách hoặc trùng tên phương thức |

```pyrun
products[["ProductName", "Category", "ListPrice"]].head(3)
```

## Lọc dòng bằng điều kiện

So sánh một cột với một giá trị cho ra một Series **True/False**, gọi là **mặt nạ** (mask). Đưa mặt nạ vào ngoặc vuông để giữ các dòng True:

```pyrun
la_thoi_trang = products["Category"] == "Thời trang"
la_thoi_trang.head()
```

```pyrun
products[la_thoi_trang]
```

Kết hợp nhiều điều kiện bằng `&` (và), `|` (hoặc), `~` (phủ định). **Mỗi điều kiện phải nằm trong ngoặc tròn**:

```pyrun
app_nhieu = sales[(sales["Channel"] == "App") & (sales["Quantity"] >= 2)]
print(len(app_nhieu))
app_nhieu.head(3)
```

```mistake
Viết `sales["Channel"] == "App" & sales["Quantity"] >= 2` (thiếu ngoặc) hoặc dùng `and`/`or` thay cho `&`/`|`. Với Series, `and` báo lỗi "The truth value of a Series is ambiguous"; thiếu ngoặc thì Python tính `&` trước `==` và báo lỗi khó hiểu.
```

Hai cách viết gọn hay dùng:

```pyrun
# isin: giá trị nằm trong một danh sách
web_app = sales[sales["Channel"].isin(["Web", "App"])]
# between: trong khoảng, gồm cả hai đầu
tam_trung = sales[sales["UnitPrice"].between(200000, 500000)]
print(len(web_app), len(tam_trung))
# ~ để đảo điều kiện: các dòng KHÔNG phải kênh Web
len(sales[~(sales["Channel"] == "Web")])
```

Lọc theo ngày cũng là so sánh bình thường, vì cột ngày đã đúng kiểu:

```pyrun
sales[sales["OrderDate"] >= "2025-12-01"].shape
```

## loc và iloc

`loc` chọn **dòng và cột cùng lúc** theo nhãn hoặc điều kiện: `df.loc[điều_kiện_dòng, danh_sách_cột]`.

```pyrun
sales.loc[sales["Status"] == "Trả hàng", ["OrderID", "OrderDate", "SalesAmount"]].head()
```

`iloc` chọn theo **vị trí** (bắt đầu từ 0, không gồm vị trí cuối, giống cắt list):

```pyrun
sales.iloc[:5, :4]     # 5 dòng đầu, 4 cột đầu
```

```pyrun
sales.iloc[-1]         # dòng cuối, dưới dạng Series
```

| | Chọn theo | Ví dụ |
|---|---|---|
| `loc` | nhãn index, tên cột, điều kiện | `df.loc[df["X"] > 0, "Y"]` |
| `iloc` | vị trí số | `df.iloc[0:10, [0, 2]]` |

Sau khi lọc, index giữ nhãn cũ (ví dụ 3, 17, 42...). Muốn đánh số lại từ 0 thì `reset_index(drop=True)`.

### Sửa giá trị trên các dòng đã lọc

Dùng `loc` với cả điều kiện và tên cột ở bên trái dấu `=`:

```pyrun
demo = products.copy()
demo.loc[demo["IsActive"] == False, "ListPrice"] = 0
demo[["ProductName", "IsActive", "ListPrice"]].tail(4)
```

```warning
Từ pandas 3, viết hai lần ngoặc như `df[df["IsActive"] == False]["ListPrice"] = 0` **không sửa** bảng gốc (pandas còn cảnh báo ChainedAssignmentError). Một phép lọc luôn cho ra bảng mới; muốn sửa bảng gốc phải dùng một lần `loc`.
```

## query: lọc bằng một câu

`query` nhận điều kiện viết như chữ, dễ đọc khi có nhiều điều kiện. Biến Python bên ngoài được gọi bằng `@`:

```pyrun
nguong = 1000000
products.query("Category == 'Điện tử' and ListPrice >= @nguong")
```

Tên cột có dấu cách thì đặt trong dấu backtick: `` df.query("`Tên cột` > 0") ``.

## Đếm nhanh giá trị

```pyrun
print(customers["Region"].nunique(), customers["Region"].unique())
customers["Region"].value_counts()
```

`value_counts(normalize=True)` cho tỉ lệ thay vì số đếm. Đây là cách nhanh nhất để hiểu một cột phân loại.

```key
- df["A"] là Series, df[["A", "B"]] là DataFrame.
- Lọc: df[điều_kiện]; kết hợp bằng & | ~, mỗi điều kiện trong ngoặc tròn.
- isin cho danh sách, between cho khoảng (gồm hai đầu).
- loc theo nhãn và điều kiện, iloc theo vị trí; sửa giá trị bằng df.loc[đk, "Cột"] = ...
- query cho điều kiện dài; value_counts, unique, nunique để xem nhanh một cột.
```

```quiz
{"q": "Câu nào lọc đúng các đơn kênh App có số lượng từ 2 trở lên?", "options": ["sales[sales[\"Channel\"] == \"App\" and sales[\"Quantity\"] >= 2]", "sales[(sales[\"Channel\"] == \"App\") & (sales[\"Quantity\"] >= 2)]", "sales[(sales[\"Channel\"] == \"App\") + (sales[\"Quantity\"] >= 2)]", "sales.loc[\"App\", 2]"], "answer": 1, "explain": "Dùng & và đặt mỗi điều kiện trong ngoặc tròn."}
```

```quiz
{"q": "`df.iloc[0:3, 1]` lấy gì?", "options": ["Dòng 0 tới 3 của cột tên \"1\"", "3 dòng đầu của cột thứ hai (vị trí 1)", "4 dòng đầu, cột đầu tiên", "Báo lỗi"], "answer": 1, "explain": "iloc dùng vị trí: dòng 0, 1, 2 và cột ở vị trí 1."}
```

```quiz
{"q": "Muốn đặt Discount = 0 cho mọi dòng kênh Cửa hàng ngay trên bảng sales. Cách nào đúng?", "options": ["sales[sales[\"Channel\"] == \"Cửa hàng\"][\"Discount\"] = 0", "sales.loc[sales[\"Channel\"] == \"Cửa hàng\", \"Discount\"] = 0", "sales.query(\"Channel == 'Cửa hàng'\").Discount = 0", "sales.iloc[\"Cửa hàng\", \"Discount\"] = 0"], "answer": 1, "explain": "Một lần loc với điều kiện và tên cột. Hai lần ngoặc tạo bảng tạm nên không sửa bảng gốc."}
```

Tham khảo: [Indexing and selecting data](https://pandas.pydata.org/docs/user_guide/indexing.html), [DataFrame.query](https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.query.html), [Copy-on-Write](https://pandas.pydata.org/docs/user_guide/copy_on_write.html).
