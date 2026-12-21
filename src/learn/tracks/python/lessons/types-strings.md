## Các kiểu dữ liệu cơ bản

Mỗi giá trị trong Python có một **kiểu**. Hàm `type()` cho biết kiểu của giá trị.

| Kiểu | Ví dụ | Dùng cho |
|---|---|---|
| `int` | `3`, `-12`, `1_190_000` | số nguyên: số lượng, mã |
| `float` | `0.1`, `149000.0`, `3.5e6` | số thực: tỉ lệ, trung bình |
| `str` | `"Hà Nội"`, `'App'` | chữ |
| `bool` | `True`, `False` | đúng / sai |
| `None` | `None` | "không có giá trị" |

```pyrun
print(type(3), type(0.1), type("App"), type(True), type(None))
gia = 1_190_000   # dấu _ chỉ để dễ đọc, Python bỏ qua
gia
```

## Phép tính

```pyrun
print(7 + 2, 7 - 2, 7 * 2)
print(7 / 2)    # chia thường: luôn ra float
print(7 // 2)   # chia lấy phần nguyên
print(7 % 2)    # chia lấy dư
print(2 ** 10)  # lũy thừa
print(round(2 / 3, 2))
```

So sánh trả về `bool`; kết hợp bằng `and`, `or`, `not`:

```pyrun
don_gia = 289000
so_luong = 2
print(don_gia >= 200000, so_luong == 1, so_luong != 1)
print(don_gia >= 200000 and so_luong > 1)
print(not (so_luong > 1))
```

`=` là gán, `==` là so sánh bằng. Nhầm hai dấu này là lỗi kinh điển.

```warning
Số thực trong máy tính không chính xác tuyệt đối: `0.1 + 0.2` ra `0.30000000000000004`. Khi so sánh số thực, dùng `round` hoặc `math.isclose`, đừng so bằng `==`.
```

## Đổi kiểu

Dữ liệu đọc từ tệp hay ô nhập liệu thường là **chữ**, kể cả khi trông như số. Muốn tính thì phải đổi kiểu:

```pyrun
print(int("12") + 1)
print(float("3.5") * 2)
print(str(2025) + "-01")
print(int(3.9))       # cắt phần thập phân, không làm tròn
```

Chữ có ký tự lạ thì không đổi thẳng được. Số tiền kiểu Việt Nam `"1.190.000"` phải bỏ dấu chấm trước:

```pyrun error
int("1.190.000")
```

```pyrun
int("1.190.000".replace(".", ""))
```

## Chuỗi

Chuỗi đặt trong nháy đơn hoặc nháy kép, như nhau. Một số thao tác hay dùng nhất khi làm sạch dữ liệu nhập tay:

```pyrun
thanh_pho = "  hải phòng "
print(repr(thanh_pho.strip()))    # bỏ khoảng trắng hai đầu
print(thanh_pho.strip().title())  # Viết Hoa Chữ Đầu
print(thanh_pho.upper())
print("Web ".strip() == "Web")
print("Thời trang nam".replace("nam", "nữ"))
print("Nguyễn Văn An".split())    # tách theo khoảng trắng: ra một list
print(len("App"), "Thời" in "Thời trang", "ORD-25".startswith("ORD"))
```

`repr()` hiện cả dấu nháy, giúp thấy khoảng trắng thừa. Các phương thức chuỗi **không sửa** chuỗi gốc mà trả về chuỗi mới; muốn giữ thì gán lại: `thanh_pho = thanh_pho.strip()`.

```mistake
`"TP.HCM".title()` ra `"Tp.Hcm"`: title() viết hoa mọi chữ đứng sau một ký tự không phải chữ. Tên viết tắt nên chuẩn hóa bằng một bảng thay thế riêng, sẽ gặp ở phần làm sạch dữ liệu.
```

### Lấy một phần của chuỗi

Vị trí trong Python **bắt đầu từ 0**. `s[i]` lấy ký tự thứ i, `s[a:b]` lấy từ vị trí a tới **trước** b, số âm đếm từ cuối.

```pyrun
ma = "ORD-2025-000123"
print(ma[0], ma[-1])
print(ma[4:8])        # vị trí 4, 5, 6, 7
print(ma[-6:])        # 6 ký tự cuối
print(ma.split("-"))  # cách gọn hơn khi có dấu phân cách
```

## f-string: ghép chữ và số

Đặt `f` trước dấu nháy, giá trị trong `{}` được chèn vào. Sau dấu `:` là cách định dạng:

```pyrun
ten = "Nồi chiên không dầu"
gia = 1190000
ti_le = 0.0825
print(f"{ten} giá {gia} đồng")
print(f"{gia:,}")          # ngăn cách nghìn kiểu Mỹ
print(f"{ti_le:.1%}")      # phần trăm, 1 chữ số thập phân
print(f"{2 / 3:.2f}")      # 2 chữ số thập phân
print(f"{ten:<25}|")       # căn trái trong 25 ký tự
```

Định dạng tiền Việt Nam (dấu chấm ngăn cách nghìn) bằng cách đổi dấu phẩy:

```pyrun
f"{gia:,}".replace(",", ".") + " đ"
```

```key
- Kiểu cơ bản: int, float, str, bool, None; xem kiểu bằng type().
- `/` luôn ra float, `//` chia nguyên, `%` lấy dư; `==` để so sánh, `=` để gán.
- Dữ liệu đọc vào thường là chữ: đổi bằng int(), float() sau khi bỏ ký tự lạ.
- strip, lower, upper, title, replace, split trả về chuỗi mới.
- Vị trí bắt đầu từ 0; s[a:b] không gồm b; f-string định dạng số với :, :.1% :.2f.
```

```quiz
{"q": "`int(\"149.000\")` cho kết quả gì?", "options": ["149000", "149", "Báo lỗi ValueError", "149.0"], "answer": 2, "explain": "Chuỗi có dấu chấm không phải số nguyên hợp lệ. Bỏ dấu chấm trước: int(\"149.000\".replace(\".\", \"\"))."}
```

```quiz
{"q": "`s = \"Hà Nội\"`. `s[0:2]` là gì?", "options": ["\"Hà\"", "\"Hà \"", "\"H\"", "\"Hà N\""], "answer": 0, "explain": "Lấy vị trí 0 và 1, không gồm vị trí 2."}
```

```quiz
{"q": "Với `ti_le = 0.083`, f-string nào in ra `8.3%`?", "options": ["f\"{ti_le}%\"", "f\"{ti_le:.1%}\"", "f\"{ti_le * 100}\"", "f\"{ti_le:.1f}%\""], "answer": 1, "explain": "Định dạng `.1%` nhân 100, làm tròn 1 chữ số và thêm dấu %."}
```

Tham khảo: [Python Tutorial: Numbers and Text](https://docs.python.org/3/tutorial/introduction.html#using-python-as-a-calculator), [String methods](https://docs.python.org/3/library/stdtypes.html#string-methods), [Format specification mini-language](https://docs.python.org/3/library/string.html#format-specification-mini-language).
