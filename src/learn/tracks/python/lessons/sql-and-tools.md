## Python và SQL làm việc cùng nhau

Ở công ty, dữ liệu thường nằm trong cơ sở dữ liệu (SQL Server, PostgreSQL, MySQL, BigQuery...), không phải tệp CSV. Cách làm phổ biến: **dùng SQL để lấy và lọc dữ liệu ở phía database**, rồi đưa phần đã gọn vào pandas để phân tích sâu, vẽ, kiểm định. Bài này dùng **SQLite**: một database nằm gọn trong một tệp (hoặc trong bộ nhớ), có sẵn trong Python qua thư viện `sqlite3`, không cần cài server.

## Tạo database và đưa bảng vào

`df.to_sql(tên_bảng, kết_nối)` ghi một DataFrame thành bảng SQL:

```pyrun
import sqlite3
import pandas as pd
con = sqlite3.connect(":memory:")  # database trong bộ nhớ; viết "shop.db" để lưu ra tệp
for name in ["sales", "products", "customers"]:
    pd.read_csv(f"{name}.csv").to_sql(name, con, index=False)
pd.read_sql("SELECT name FROM sqlite_master WHERE type = 'table'", con)
```

## read_sql: chạy câu SQL, nhận về DataFrame

```pyrun
query = """
SELECT p.Category,
       s.Channel,
       COUNT(DISTINCT s.OrderID) AS Orders,
       SUM(s.SalesAmount)        AS Revenue
FROM sales s
JOIN products p ON p.ProductKey = s.ProductKey
WHERE s.Status = 'Hoàn tất'
GROUP BY p.Category, s.Channel
ORDER BY Revenue DESC
"""
by_cat = pd.read_sql(query, con)
by_cat
```

Kết quả là DataFrame thường: tiếp tục bằng pandas như mọi bài trước, ví dụ xoay ngang:

```pyrun
by_cat.pivot(index="Category", columns="Channel", values="Revenue")
```

Cùng câu hỏi, viết bằng pandas thuần, phải ra đúng các con số đó. So hai cách là một cách tự kiểm tra tốt:

```pyrun
sales = pd.read_csv("sales.csv")
products = pd.read_csv("products.csv")
check = (
    sales[sales["Status"] == "Hoàn tất"]
    .merge(products[["ProductKey", "Category"]], on="ProductKey")
    .groupby(["Category", "Channel"])
    .agg(Orders=("OrderID", "nunique"), Revenue=("SalesAmount", "sum"))
    .reset_index()
)
merged = by_cat.merge(check, on=["Category", "Channel"], suffixes=("_sql", "_pd"))
print("Khớp:", (merged["Revenue_sql"] == merged["Revenue_pd"]).all() and (merged["Orders_sql"] == merged["Orders_pd"]).all())
```

## Tham số: không ghép chuỗi vào câu SQL

Khi điều kiện đến từ biến (người dùng chọn kênh, khoảng ngày), **đừng** dùng f-string để ghép vào câu SQL: dễ sai khi giá trị có dấu nháy và là lỗ hổng bảo mật (SQL injection). Dùng `?` làm chỗ giữ, truyền giá trị qua `params`:

```pyrun
channel = "Web"
min_amount = 1_000_000
pd.read_sql(
    "SELECT OrderID, OrderDate, SalesAmount FROM sales WHERE Channel = ? AND SalesAmount >= ? ORDER BY SalesAmount DESC",
    con,
    params=(channel, min_amount),
).head()
```

Ở database khác, kết nối thường tạo bằng thư viện **SQLAlchemy** (`create_engine("postgresql://...")`) rồi truyền vào `pd.read_sql` y như trên; ký hiệu tham số có thể khác (`%s`, `:ten`) tùy thư viện.

## Nên làm việc ở đâu: SQL hay pandas?

- **SQL** khi dữ liệu lớn (hàng triệu dòng trở lên): lọc, nối, gom ở phía database rồi chỉ kéo về kết quả. Đừng `SELECT *` cả bảng lớn về máy.
- **pandas** cho những việc SQL làm vất vả: xoay bảng, chuỗi thời gian (`resample`, `rolling`), làm sạch chữ, thống kê, vẽ biểu đồ, kết hợp với tệp Excel, CSV.

## Xuất kết quả: CSV và Excel

```pyrun
by_cat.to_csv("doanh_thu_nganh_kenh.csv", index=False, encoding="utf-8-sig")
print(open("doanh_thu_nganh_kenh.csv", encoding="utf-8-sig").read()[:200])
```

`encoding="utf-8-sig"` giúp Excel trên Windows hiện đúng tiếng Việt khi mở tệp CSV. `index=False` để không ghi thêm cột số thứ tự.

Ghi Excel cần thư viện `openpyxl` (trên trang học, lần import đầu sẽ tự cài). `ExcelWriter` ghi nhiều sheet vào một tệp:

```pyrun
import openpyxl
with pd.ExcelWriter("bao_cao.xlsx") as writer:
    by_cat.to_excel(writer, sheet_name="Nganh_Kenh", index=False)
    sales.groupby("Channel")["SalesAmount"].sum().to_excel(writer, sheet_name="Theo_Kenh")
print(pd.ExcelFile("bao_cao.xlsx").sheet_names)
```

Đọc lại bằng `pd.read_excel("bao_cao.xlsx", sheet_name="Nganh_Kenh")`. Trên trang học, các tệp này nằm trong thư mục làm việc của trình duyệt; trang Notebook tự do có khung **Tệp** để tải về.

## Môi trường làm việc thật

Trang học chạy Python ngay trong trình duyệt (Pyodide) để bạn không phải cài gì. Khi làm việc thật, bạn sẽ dùng một trong các cách sau:

| Công cụ | Hợp với | Ghi chú |
|---|---|---|
| **Google Colab** | Bắt đầu nhanh, chia sẻ | Không cần cài, có sẵn pandas, seaborn, scipy; mỗi bài học có nút "Mở trong Colab". Tệp tải lên mất khi phiên kết thúc. |
| **Jupyter Notebook / JupyterLab** | Phân tích trên máy mình | Cài bằng `pip install jupyterlab`, chạy `jupyter lab`. |
| **VS Code** | Notebook lẫn tệp .py, làm dự án | Cài extension Python và Jupyter; mở được tệp .ipynb tải từ trang học. |
| **Anaconda** | Người mới trên Windows | Cài một lần có sẵn Python, Jupyter và hầu hết thư viện dữ liệu. |

### Cài Python và thư viện

Tải Python từ python.org (Windows: tích ô "Add python.exe to PATH"). Thư viện cài bằng `pip` trong cửa sổ lệnh (Terminal, PowerShell), không phải trong Python:

```bash
pip install pandas matplotlib seaborn scipy openpyxl jupyterlab
```

### Môi trường ảo (venv)

Mỗi dự án nên có môi trường riêng để phiên bản thư viện của dự án này không ảnh hưởng dự án khác:

```bash
python -m venv .venv
.venv\Scripts\activate          # Windows
source .venv/bin/activate       # macOS, Linux
pip install pandas seaborn
pip freeze > requirements.txt   # ghi lại danh sách thư viện và phiên bản
```

Người khác (hoặc chính bạn trên máy mới) dựng lại đúng môi trường bằng `pip install -r requirements.txt`. Trong VS Code, chọn trình thông dịch `.venv` ở góc dưới phải (hoặc "Select Kernel" trong notebook).

### Thói quen tốt cho dự án phân tích

- Giữ **dữ liệu gốc** nguyên vẹn (thư mục `data/raw`), mọi bước làm sạch viết thành code để chạy lại được.
- Notebook để khám phá; phần code dùng lại nhiều lần thì chuyển thành hàm trong tệp `.py`.
- Trước khi gửi notebook: **Restart & Run All** để chắc nó chạy từ đầu tới cuối mà không phụ thuộc vào thứ tự bạn đã bấm.
- Dùng Git để lưu lịch sử thay đổi; không đưa mật khẩu database vào code (đọc từ biến môi trường).

```quiz
{"q": "Bảng sales trên database có 50 triệu dòng, cần doanh thu theo tháng. Cách nào hợp lý?", "options": ["read_sql(\"SELECT * FROM sales\") rồi groupby bằng pandas", "Viết GROUP BY tháng trong SQL, chỉ kéo về 24 dòng kết quả", "Xuất CSV rồi mở Excel", "Dùng vòng for"], "answer": 1, "explain": "Để database làm phần gom trên dữ liệu lớn, chỉ đưa kết quả nhỏ về pandas."}
```

```quiz
{"q": "Vì sao dùng `params=(...)` thay vì f-string trong câu SQL?", "options": ["Chạy nhanh hơn gấp đôi", "Tránh lỗi khi giá trị có dấu nháy và tránh SQL injection", "pandas bắt buộc", "Để kết quả có tiêu đề cột"], "answer": 1, "explain": "Thư viện tự xử lý giá trị tham số an toàn; ghép chuỗi cho phép giá trị lạ biến thành lệnh SQL."}
```

```quiz
{"q": "`pip install seaborn` gõ ở đâu?", "options": ["Trong một cell Python như mọi lệnh khác", "Trong cửa sổ lệnh (terminal), với môi trường đã kích hoạt", "Trong Excel", "Trong câu SQL"], "answer": 1, "explain": "pip là chương trình dòng lệnh. Trong Jupyter/Colab có thể gõ %pip install seaborn trong cell, ký hiệu % báo đây là lệnh đặc biệt."}
```

Tham khảo: [Python: sqlite3](https://docs.python.org/3/library/sqlite3.html), [pandas: read_sql](https://pandas.pydata.org/docs/reference/api/pandas.read_sql.html), [DataFrame.to_sql](https://pandas.pydata.org/docs/reference/api/pandas.DataFrame.to_sql.html), [ExcelWriter](https://pandas.pydata.org/docs/reference/api/pandas.ExcelWriter.html), [Python: venv](https://docs.python.org/3/library/venv.html).
