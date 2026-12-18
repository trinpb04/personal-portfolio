## IF và SWITCH

`IF(điều kiện, khi đúng, khi sai)`. Bỏ nhánh sai thì kết quả là BLANK. Nhiều điều kiện thì dùng `SWITCH(TRUE(), đk1, kq1, đk2, kq2, mặc định)`: lấy kết quả của điều kiện đúng **đầu tiên**.

```daxrun
EVALUATE
SELECTCOLUMNS (
    Product,
    "Sản phẩm", Product[ProductName],
    "Giá", Product[ListPrice],
    "Nhóm giá", SWITCH ( TRUE (), Product[ListPrice] < 200000, "Rẻ", Product[ListPrice] < 600000, "Vừa", "Cao" )
)
ORDER BY [Giá]
```

## Biến: VAR ... RETURN

Biến đặt tên cho kết quả trung gian. Nó được tính **một lần, tại chỗ khai báo**, rồi dùng lại bao nhiêu lần cũng được.

```daxrun
// visual: {"rows": ["Product[Category]"]}
Đánh giá biên =
VAR Bien = DIVIDE ( [Total Sales] - [Total Cost], [Total Sales] )
RETURN
    IF ( Bien >= 0.4, "Tốt", "Cần xem lại" ) & " (" & FORMAT ( Bien, "0.0%" ) & ")"
```

```tip
Gặp công thức dài, tách thành nhiều biến có tên rõ nghĩa. Muốn xem giá trị trung gian, tạm `RETURN` biến đó.
```

## BLANK không phải 0

Ô không có dữ liệu cho kết quả BLANK. Visual tự ẩn dòng mà mọi measure đều BLANK. Quy tắc cần nhớ:

| Biểu thức | Kết quả |
|---|---|
| `BLANK() + 1` | 1 |
| `BLANK() * 5` | BLANK |
| `DIVIDE(1, 0)` | BLANK |
| `BLANK() = 0` | TRUE |

```daxrun
EVALUATE
{ ( BLANK () + 1, BLANK () * 5, DIVIDE ( 1, 0 ), IF ( BLANK () = 0, "bằng 0", "khác" ) ) }
```

```warning
Viết `[Total Sales] + 0` để "hiện số 0" sẽ làm visual hiện **mọi** dòng, kể cả tổ hợp không có dữ liệu. Chỉ làm vậy khi thật sự cần.
```

## Measure dạng chữ

Measure có thể trả về chữ, thường dùng cho tiêu đề động. `SELECTEDVALUE(cột, thay thế)` trả về giá trị duy nhất đang được chọn, hoặc giá trị thay thế khi có nhiều.

```daxrun
// visual: {"rows": ["Customer[Region]"]}
Tiêu đề = "Khách " & SELECTEDVALUE ( Customer[Region], "cả nước" ) & ": " & FORMAT ( [Order Count], "#,##0" ) & " đơn"
```

```key
- `SWITCH(TRUE(), ...)` thay cho IF lồng nhau.
- Biến tính một lần tại chỗ khai báo; dùng để đọc dễ và chạy nhanh.
- BLANK cộng số ra số, nhân ra BLANK; `DIVIDE` trả về BLANK khi chia cho 0.
```

```quiz
{"q": "`IF([Total Sales] > 1000000, \"Lớn\")` trả về gì khi doanh thu bằng 500.000?", "options": ["\"Nhỏ\"", "0", "BLANK", "Lỗi"], "answer": 2, "explain": "Không có nhánh sai thì IF trả về BLANK."}
```

```quiz
{"q": "Một biến khai báo bằng `VAR x = [Total Sales]` ở đầu measure được tính khi nào?", "options": ["Mỗi lần dùng x", "Một lần, trong ngữ cảnh lọc của ô, tại chỗ khai báo", "Khi refresh dữ liệu", "Chỉ ở dòng Tổng"], "answer": 1, "explain": "Biến là hằng số trong phần còn lại của biểu thức, kể cả khi dùng bên trong CALCULATE hay FILTER."}
```

Tham khảo: [SWITCH](https://learn.microsoft.com/en-us/dax/switch-function-dax), [VAR](https://learn.microsoft.com/en-us/dax/var-dax), [SELECTEDVALUE](https://learn.microsoft.com/en-us/dax/selectedvalue-function), [FORMAT](https://learn.microsoft.com/en-us/dax/format-function-dax).
