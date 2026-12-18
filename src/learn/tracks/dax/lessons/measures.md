## Measure được tính lại cho từng ô

Measure là công thức tổng hợp, viết theo dạng `Tên = biểu thức`. Nó **không lưu kết quả**: mỗi ô của visual có một **ngữ cảnh lọc** riêng (năm nào, ngành nào...) và measure được tính lại trong ngữ cảnh đó. Dòng Tổng cũng chỉ là một ô có ít bộ lọc hơn.

Ô bên dưới là một ma trận: dòng là `'Date'[Year]`, giá trị là measure. Sửa công thức rồi bấm Chạy.

```daxrun
// visual: {"rows": ["'Date'[Year]"]}
Doanh thu = SUM ( Sales[SalesAmount] )
```

## Các hàm tổng hợp hay dùng

| Hàm | Trả về |
|---|---|
| `SUM(cột)`, `AVERAGE(cột)` | tổng, trung bình của cột số |
| `MIN(cột)`, `MAX(cột)` | nhỏ nhất, lớn nhất (dùng được cho ngày, chữ) |
| `COUNTROWS(bảng)` | số dòng của bảng |
| `DISTINCTCOUNT(cột)` | số giá trị khác nhau |
| `DIVIDE(a, b)` | a / b, trả về BLANK khi b bằng 0 hoặc trống |

```daxrun
// visual: {"rows": ["Sales[Channel]"]}
Dòng hàng trên mỗi đơn = DIVIDE ( COUNTROWS ( Sales ), DISTINCTCOUNT ( Sales[OrderID] ) )
```

```mistake
`COUNTROWS(Sales)` đếm **dòng hàng**, không phải đơn. Bảng fact của khóa có độ chi tiết là dòng hàng; số đơn là `DISTINCTCOUNT(Sales[OrderID])`, có sẵn trong measure `[Order Count]`.
```

## Measure dùng lại measure

Mô hình có sẵn `[Total Sales]`, `[Total Cost]`, `[Total Quantity]`, `[Order Count]`. Measure mới nên xây trên chúng (measure branching):

```daxrun
// visual: {"rows": ["Product[Category]"], "extras": ["[Total Sales]"]}
Biên LN % = DIVIDE ( [Total Sales] - [Total Cost], [Total Sales] )
```

Biên lợi nhuận ở dòng Tổng **không phải** trung bình của ba ngành: nó được tính lại trên toàn bộ dữ liệu. Đây là ưu điểm lớn nhất của measure so với cộng sẵn trong bảng.

```key
- Measure = công thức tổng hợp, tính lại trong ngữ cảnh lọc của từng ô.
- Chia luôn dùng `DIVIDE`. Đếm đơn dùng `DISTINCTCOUNT`.
- Tỉ lệ của tổng khác trung bình của tỉ lệ.
```

```quiz
{"q": "Measure `[Biên LN %]` ở dòng Tổng được tính thế nào?", "options": ["Trung bình biên của các dòng phía trên", "Tổng biên các dòng", "Tính lại công thức trên toàn bộ dữ liệu không lọc ngành", "Lấy dòng cuối cùng"], "answer": 2, "explain": "Dòng Tổng chỉ là một ô không có bộ lọc ngành hàng. Công thức được tính lại từ đầu trong ngữ cảnh đó."}
```

```quiz
{"q": "`AVERAGE(Sales[UnitPrice])` sai ở đâu khi muốn giá bán bình quân?", "options": ["Không sai", "Coi mỗi dòng nặng như nhau dù số lượng khác nhau, và bỏ qua giảm giá", "AVERAGE không nhận cột số", "Chỉ tính được trong cột tính toán"], "answer": 1, "explain": "Giá bình quân gia quyền là tổng doanh thu chia tổng số lượng."}
```

Tham khảo: [SUM](https://learn.microsoft.com/en-us/dax/sum-function-dax), [DISTINCTCOUNT](https://learn.microsoft.com/en-us/dax/distinctcount-function-dax), [DIVIDE](https://learn.microsoft.com/en-us/dax/divide-function-dax).
