## Notebook là gì

Người làm dữ liệu hiếm khi viết Python thành một tệp dài rồi chạy một lần. Họ dùng **notebook**: một tài liệu xen kẽ đoạn chữ giải thích và các **cell** code. Chạy cell nào thì kết quả hiện ngay bên dưới cell đó, nên vừa thử vừa xem dữ liệu được. Jupyter, Google Colab, VS Code và Databricks đều làm việc theo cách này.

Mỗi bài trong khóa này là một notebook. Python chạy ngay trong trình duyệt của bạn bằng **Pyodide** (Python biên dịch sang WebAssembly), có sẵn pandas, numpy và matplotlib. Lần đầu mở trang sẽ mất vài giây để tải; khi thanh trạng thái báo "Python sẵn sàng", các cell của bài tự chạy một lượt từ trên xuống.

| Thao tác | Cách làm |
|---|---|
| Chạy một cell | nút ▶ bên trái, hoặc **Shift+Enter** khi đang gõ trong cell |
| Chạy mà con trỏ vẫn ở lại cell | **Ctrl+Enter** |
| Chạy mọi cell từ trên xuống | nút **Chạy tất cả** trên thanh notebook |
| Xóa hết biến rồi chạy lại từ đầu | **Chạy lại từ đầu** (giống Restart and Run all của Jupyter) |
| Dừng một cell chạy mãi không xong | **Dừng** |

Muốn làm tiếp trên máy hoặc trên Colab, bấm **Tải .ipynb** hay **Mở trong Colab** ở đầu bài.

## Cell đầu tiên

Sửa chữ trong ngoặc kép rồi bấm ▶ (hoặc Shift+Enter) để chạy lại:

```pyrun
print("Xin chào, Python")
2025 - 2004
```

Có hai loại kết quả:

- `print(...)` in ra mọi thứ bạn đưa vào, ở bất kỳ dòng nào của cell.
- **Giá trị của dòng cuối cùng** được notebook tự hiện ra, không cần `print`. Ở trên là `21`.

Chỉ dòng cuối mới được hiện tự động. Ba phép tính dưới đây chỉ hiện kết quả phép cuối:

```pyrun
10 + 5
10 * 5
10 / 4
```

Số `[n]` bên trái cho biết cell được chạy lần thứ mấy trong notebook. Nó giúp nhận ra cell nào chạy trước, cell nào chạy sau.

## Biến

Dấu `=` **gán** một giá trị cho một tên. Từ đó trở đi, dùng tên là dùng giá trị.

```pyrun
don_gia = 149000
so_luong = 3
thanh_tien = don_gia * so_luong
thanh_tien
```

Biến tạo ở một cell **vẫn còn** ở các cell sau. Cell này dùng lại `thanh_tien` ở trên:

```pyrun
giam_gia = 0.1
thanh_tien * (1 - giam_gia)
```

Quy tắc đặt tên: chữ cái, chữ số và dấu gạch dưới, không bắt đầu bằng số, không dấu cách. Python **phân biệt hoa thường**: `Thanh_tien` và `thanh_tien` là hai biến khác nhau. Người viết Python quen dùng chữ thường nối bằng gạch dưới (snake_case) như `doanh_thu_thang`. Tên có dấu tiếng Việt chạy được nhưng nên tránh vì khó gõ và dễ sai.

Dòng bắt đầu bằng `#` là **chú thích**: Python bỏ qua, chỉ để người đọc hiểu.

```pyrun
# Doanh thu sau giảm giá, làm tròn tới nghìn đồng
sau_giam = round(thanh_tien * (1 - giam_gia), -3)
print("Sau giảm giá:", sau_giam)
```

## Thứ tự chạy quan trọng hơn vị trí

Notebook nhớ **lần chạy gần nhất** của mỗi biến, không quan tâm cell nằm ở đâu trên trang. Thử: sửa `so_luong = 3` ở cell phía trên thành `so_luong = 10` và chỉ chạy lại cell đó, rồi chạy lại cell `thanh_tien * (1 - giam_gia)`. Kết quả không đổi, vì `thanh_tien` được tính ở cell giữa, mà cell đó chưa chạy lại.

```mistake
Chạy các cell lộn xộn rồi gửi notebook cho người khác: trên máy bạn mọi thứ đúng, sang máy họ chạy từ trên xuống lại ra số khác hoặc báo lỗi. Trước khi gửi hay kết luận, hãy **Chạy lại từ đầu** để chắc notebook chạy đúng theo thứ tự trên trang.
```

## Đọc thông báo lỗi

Lỗi là chuyện hằng ngày. Cell dưới đây cố ý dùng một biến chưa có:

```pyrun error
tong = thanh_tien + phi_ship
```

Đọc lỗi **từ dưới lên**:

1. Dòng cuối là **loại lỗi** và lời giải thích: `NameError: name 'phi_ship' is not defined`, tức tên `phi_ship` chưa được định nghĩa.
2. Phía trên là **vị trí**: dòng nào trong cell gây lỗi.

Trang học thêm một dòng gợi ý tiếng Việt cho các lỗi hay gặp. Sửa lỗi này bằng cách tạo biến trước khi dùng:

```pyrun
phi_ship = 30000
tong = thanh_tien + phi_ship
tong
```

| Lỗi | Thường do |
|---|---|
| `NameError` | dùng tên chưa tạo, gõ sai tên, chưa chạy cell phía trên |
| `SyntaxError` | sai cú pháp: thiếu dấu `:`, ngoặc, dấu nháy |
| `TypeError` | phép tính không hợp với kiểu, ví dụ cộng chữ với số |
| `KeyError` | không có khóa hoặc cột với tên đó |

```key
- Notebook gồm các cell; chạy cell bằng ▶ hoặc Shift+Enter, kết quả hiện ngay bên dưới.
- Giá trị dòng cuối của cell được hiện tự động; muốn hiện nhiều thứ thì dùng print.
- Biến sống qua các cell, theo thứ tự chạy chứ không theo vị trí trên trang.
- Đọc lỗi từ dưới lên: loại lỗi, lời giải thích, rồi dòng gây lỗi.
- Trước khi gửi notebook: Chạy lại từ đầu.
```

```quiz
{"q": "Cell có ba dòng: `a = 5`, `a * 2`, `a + 1`. Notebook tự hiện ra gì?", "options": ["10 và 6", "Chỉ 6", "Chỉ 10", "Không hiện gì"], "answer": 1, "explain": "Chỉ giá trị của dòng cuối được hiện tự động. Muốn thấy cả `a * 2` thì dùng print."}
```

```quiz
{"q": "Cell 1: `x = 1`. Cell 2: `y = x + 1`. Bạn sửa cell 1 thành `x = 100` và chỉ chạy lại cell 1. Lúc này `y` bằng bao nhiêu?", "options": ["101", "2", "Báo lỗi", "100"], "answer": 1, "explain": "y được tính khi cell 2 chạy, lúc đó x là 1. Phải chạy lại cell 2 thì y mới thành 101."}
```

```quiz
{"q": "Thông báo `NameError: name 'doanh_thu' is not defined` thường có nghĩa là gì?", "options": ["Dữ liệu sai kiểu", "Tên doanh_thu chưa được tạo (hoặc gõ sai, hoặc chưa chạy cell tạo ra nó)", "Thiếu thư viện pandas", "Chia cho 0"], "answer": 1, "explain": "NameError: Python không biết tên đó. Kiểm tra chính tả và chạy các cell phía trên."}
```

Tham khảo: [The Python Tutorial: An Informal Introduction](https://docs.python.org/3/tutorial/introduction.html), [Jupyter Notebook documentation](https://jupyter-notebook.readthedocs.io/en/latest/notebook.html), [Pyodide](https://pyodide.org/en/stable/).
