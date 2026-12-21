## Hàm: đặt tên cho một việc làm nhiều lần

Khi cùng một phép tính xuất hiện ở nhiều chỗ, gói nó vào một **hàm** bằng `def`. Hàm nhận **tham số**, xử lý, rồi **trả về** kết quả bằng `return`.

```pyrun
def gia_sau_giam(gia, giam=0.0):
    """Giá sau giảm, làm tròn tới đồng."""
    return round(gia * (1 - giam))

print(gia_sau_giam(289000))            # giam dùng giá trị mặc định 0
print(gia_sau_giam(289000, 0.1))
print(gia_sau_giam(gia=1190000, giam=0.05))   # gọi theo tên tham số
```

- Tham số có `=` là **tham số mặc định**: không truyền thì lấy giá trị đó. Tham số mặc định phải đứng sau tham số bắt buộc.
- Chuỗi ba nháy ngay dưới `def` là **docstring**, mô tả hàm; `help(gia_sau_giam)` sẽ hiện nó.
- Hàm có thể trả về nhiều giá trị dưới dạng tuple: `return tong, trung_binh`.

```mistake
Dùng `print` thay cho `return`. Hàm chỉ print thì trông như chạy đúng, nhưng giá trị trả về là `None`, nên không dùng tiếp được: `x = ham()` rồi `x + 1` sẽ báo TypeError.
```

```pyrun
def chi_in(gia):
    print(gia * 2)

x = chi_in(100)   # in ra 200 ...
print(x)          # ... nhưng x là None
```

Biến tạo bên trong hàm chỉ sống trong hàm. Muốn dùng kết quả bên ngoài, hãy `return` nó.

## lambda: hàm một dòng

`lambda tham_số: biểu_thức` là hàm ngắn không tên, hay dùng làm **key** khi sắp xếp hoặc tìm lớn nhất:

```pyrun
san_pham = [("Áo thun", 149000), ("Nồi chiên", 1190000), ("Ốp lưng", 99000)]
print(sorted(san_pham, key=lambda sp: sp[1]))                 # theo giá tăng dần
print(sorted(san_pham, key=lambda sp: sp[1], reverse=True)[0])
max(san_pham, key=lambda sp: sp[1])[0]
```

Ở pandas bạn sẽ gặp lại lambda trong `assign` và `apply`.

## Xử lý lỗi bằng try/except

Dữ liệu thật có những ô bẩn. Không muốn cả chương trình dừng vì một ô, ta **bắt lỗi**:

```pyrun
def doi_so(text):
    """Đổi chữ thành số; ô không hợp lệ trả về None."""
    try:
        return float(text)
    except ValueError:
        return None

[doi_so(x) for x in ["12", "3.5", "abc", ""]]
```

- Code trong `try` chạy bình thường; nếu gặp lỗi đúng loại ghi ở `except`, Python nhảy vào khối `except` thay vì dừng.
- Luôn ghi **loại lỗi cụ thể** (`ValueError`, `KeyError`...). `except:` trống bắt cả lỗi gõ sai tên biến của chính bạn, làm bug trốn mất.

Kết hợp với những gì đã học để đọc số tiền và giảm giá kiểu Việt Nam:

```pyrun
def doc_tien(text):
    """'1.190.000' -> 1190000"""
    return int(text.strip().replace(".", ""))

def doc_giam_gia(text):
    """'5%' -> 0.05; ô trống -> 0.0"""
    text = text.strip()
    if text == "":
        return 0.0
    return float(text.rstrip("%")) / 100

print(doc_tien(" 1.190.000"), doc_giam_gia("5%"), doc_giam_gia(""))
```

Muốn báo lỗi khi dữ liệu không như mong đợi, dùng `raise`:

```pyrun error
def kiem_tra_so_luong(q):
    if q <= 0:
        raise ValueError(f"Số lượng phải dương, nhận {q}")
    return q

kiem_tra_so_luong(-2)
```

## Đọc traceback khi lỗi nằm trong hàm

Khi hàm A gọi hàm B và lỗi xảy ra trong B, traceback liệt kê **từng tầng gọi**, tầng gây lỗi nằm cuối:

```pyrun error
def ti_le(a, b):
    return a / b

def bao_cao(doanh_thu, so_don):
    return f"Giá trị đơn trung bình: {ti_le(doanh_thu, so_don):,.0f}"

bao_cao(5000000, 0)
```

Đọc từ dưới lên: `ZeroDivisionError` (chia cho 0) ở dòng `return a / b` của `ti_le`, được gọi từ `bao_cao`. Cách sửa thường là chặn trường hợp đặc biệt: `if b == 0: return None`.

```key
- def ten(tham_so, mac_dinh=...): ... return ket_qua; return chứ không print.
- lambda dùng làm key trong sorted, max, min.
- try/except LoạiLỗi để vượt qua ô dữ liệu bẩn; luôn ghi loại lỗi cụ thể.
- raise để tự báo lỗi khi dữ liệu sai; traceback đọc từ dưới lên, tầng cuối là nơi lỗi xảy ra.
```

```quiz
{"q": "`def f(x): print(x * 2)`. Sau `y = f(3)`, y bằng gì?", "options": ["6", "None", "\"6\"", "Báo lỗi"], "answer": 1, "explain": "Hàm không có return nên trả về None; 6 chỉ được in ra."}
```

```quiz
{"q": "Khai báo hàm nào hợp lệ?", "options": ["def f(giam=0, gia):", "def f(gia, giam=0):", "def f(gia=, giam):", "def f(gia giam):"], "answer": 1, "explain": "Tham số mặc định phải đứng sau tham số bắt buộc."}
```

```quiz
{"q": "Vì sao không nên viết `except:` trống?", "options": ["Chạy chậm hơn", "Nó bắt mọi lỗi, kể cả lỗi gõ sai tên biến, làm bug khó tìm", "Python không cho phép", "Không bắt được ValueError"], "answer": 1, "explain": "Hãy bắt đúng loại lỗi bạn dự tính, các lỗi khác để chúng hiện ra."}
```

Tham khảo: [Defining Functions](https://docs.python.org/3/tutorial/controlflow.html#defining-functions), [Lambda Expressions](https://docs.python.org/3/tutorial/controlflow.html#lambda-expressions), [Errors and Exceptions](https://docs.python.org/3/tutorial/errors.html).
