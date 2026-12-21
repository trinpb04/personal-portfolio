## list: một dãy giá trị có thứ tự

```pyrun
gia = [149000, 289000, 99000, 459000, 1190000]
print(len(gia), sum(gia), min(gia), max(gia))
print(gia[0], gia[-1])     # phần tử đầu, phần tử cuối
print(gia[1:3])            # vị trí 1 và 2
print(sorted(gia, reverse=True))
gia.append(129000)         # thêm vào cuối: sửa thẳng list
gia
```

List có thể chứa mọi kiểu, kể cả list khác. `x in danh_sach` kiểm tra có phần tử đó không.

**tuple** giống list nhưng không sửa được, viết bằng ngoặc tròn: `(2025, 1)`. Hàm hay trả về tuple khi có nhiều kết quả. **set** là tập hợp không trùng, không thứ tự: `set(["App", "Web", "App"])` còn `{'App', 'Web'}`.

## dict: tra cứu theo khóa

`dict` lưu các cặp **khóa: giá trị**. Đây là cách tra cứu nhanh, giống một bảng hai cột.

```pyrun
mien = {"Hà Nội": "Miền Bắc", "Đà Nẵng": "Miền Trung", "TP.HCM": "Miền Nam"}
print(mien["Đà Nẵng"])
print(mien.get("Huế"))                  # không có khóa: trả về None thay vì báo lỗi
print(mien.get("Huế", "Chưa rõ"))       # hoặc giá trị mặc định
mien["Huế"] = "Miền Trung"              # thêm hoặc sửa
print(len(mien), "Huế" in mien)
mien
```

Truy cập `mien["Cần Thơ"]` khi chưa có khóa đó sẽ gây `KeyError`; dùng `.get` khi không chắc.

## Vòng lặp for

`for` lặp qua từng phần tử. Khối lệnh bên trong **thụt vào 4 dấu cách** sau dấu hai chấm.

```pyrun
kenh = ["Web", "App", "Web", "Cửa hàng", "App", "Web"]
for k in kenh:
    print("Đơn từ kênh", k)
print("Xong")    # không thụt vào: chạy sau vòng lặp
```

Thêm điều kiện bằng `if`, `elif`, `else`:

```pyrun
for g in [99000, 289000, 1190000]:
    if g >= 1000000:
        nhom = "cao"
    elif g >= 200000:
        nhom = "trung bình"
    else:
        nhom = "thấp"
    print(g, nhom)
```

Ba trợ thủ của vòng lặp:

```pyrun
for i in range(3):                       # 0, 1, 2
    print("lần", i)
for i, k in enumerate(["Web", "App"], start=1):
    print(i, k)                          # kèm số thứ tự
ten = ["Áo thun", "Nồi chiên"]
gia_ban = [149000, 1190000]
for t, g in zip(ten, gia_ban):           # đi song song hai list
    print(t, g)
```

## Đếm bằng dict

Một mẫu rất hay gặp: đếm số lần xuất hiện.

```pyrun
dem = {}
for k in kenh:
    dem[k] = dem.get(k, 0) + 1
dem
```

Thư viện chuẩn có sẵn `Counter` làm đúng việc này:

```pyrun
from collections import Counter
Counter(kenh).most_common()
```

## List comprehension

Tạo list mới từ list cũ trong một dòng: `[biểu_thức for x in danh_sách if điều_kiện]`.

```pyrun
gia = [149000, 289000, 99000, 459000, 1190000]
sau_giam = [round(g * 0.9) for g in gia]
dat_tien = [g for g in gia if g >= 300000]
print(sau_giam)
print(dat_tien)
{k: v for k, v in dem.items() if v >= 2}   # dict comprehension
```

Comprehension ngắn và nhanh hơn vòng `for` có `append`. Khi logic dài nhiều nhánh, viết `for` bình thường cho dễ đọc.

```note
Với pandas (từ bài 5) bạn hiếm khi lặp qua từng dòng dữ liệu: các phép tính áp cho cả cột một lúc, nhanh hơn hàng trăm lần. Nhưng tư duy lọc, đếm, tra cứu ở bài này là nền cho mọi thứ sau đó.
```

```mistake
Thụt lề lệch (3 dấu cách ở dòng này, 4 ở dòng kia) gây `IndentationError`. Trong trình soạn của trang, phím Tab luôn thụt đúng 4 dấu cách, Enter sau dấu hai chấm tự thụt vào.
```

```key
- list có thứ tự, sửa được; tuple không sửa được; set không trùng; dict tra cứu theo khóa.
- dict.get(khóa, mặc_định) an toàn hơn dict[khóa] khi khóa có thể không có.
- for ... in ...: khối lệnh thụt 4 dấu cách; dùng range, enumerate, zip.
- Đếm: dem[k] = dem.get(k, 0) + 1, hoặc Counter.
- Comprehension: [x for x in ds if điều_kiện].
```

```quiz
{"q": "`gia = [10, 20, 30, 40]`. `gia[1:3]` là gì?", "options": ["[10, 20, 30]", "[20, 30]", "[20, 30, 40]", "[10, 20]"], "answer": 1, "explain": "Từ vị trí 1 tới trước vị trí 3."}
```

```quiz
{"q": "`d = {\"App\": 3}`. Biểu thức nào trả về 0 thay vì báo lỗi khi tra \"Web\"?", "options": ["d[\"Web\"]", "d.get(\"Web\", 0)", "d.Web", "d[\"Web\", 0]"], "answer": 1, "explain": "get trả về giá trị mặc định khi không có khóa."}
```

```quiz
{"q": "`[g * 2 for g in [1, 2, 3] if g != 2]` cho ra gì?", "options": ["[2, 4, 6]", "[2, 6]", "[1, 3]", "[4]"], "answer": 1, "explain": "Bỏ g = 2, nhân đôi các phần tử còn lại."}
```

Tham khảo: [Python Tutorial: Data Structures](https://docs.python.org/3/tutorial/datastructures.html), [More Control Flow Tools](https://docs.python.org/3/tutorial/controlflow.html), [collections.Counter](https://docs.python.org/3/library/collections.html#collections.Counter).
