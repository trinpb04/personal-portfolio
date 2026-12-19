## Cửa sổ Power Query

Trong Power BI Desktop, bấm **Home > Transform data** để mở Power Query Editor. Trình mô phỏng của khóa (tab **Sân chơi**) có bố cục giống bản thật:

- **Ribbon** ở trên: các tab Home, Transform, Add Column chứa nút thao tác.
- **Queries** bên trái: mỗi query thường là một bảng sẽ được nạp vào mô hình.
- **Thanh công thức** (fx): code M của bước đang chọn. Sửa trực tiếp được.
- **Lưới dữ liệu** ở giữa: kết quả tại bước đang chọn. Biểu tượng cạnh tên cột cho biết kiểu dữ liệu, thanh mảnh dưới tiêu đề cho biết tỉ lệ ô hợp lệ, lỗi và trống.
- **Applied Steps** bên phải: danh sách bước. Bấm một bước để xem dữ liệu lúc đó.

## New Source và ba bước tự sinh

Khi lấy tệp CSV bằng **Home > New Source**, Power Query tạo sẵn ba bước:

| Bước | Làm gì |
|---|---|
| `Source` | đọc tệp, mọi cột tên Column1, Column2... và đều là chữ |
| `Promoted Headers` | dùng dòng đầu tiên làm tiêu đề cột |
| `Changed Type` | tự đoán kiểu dữ liệu từ 200 dòng đầu |

Bấm **Chạy** rồi bấm lần lượt từng bước để thấy dữ liệu thay đổi:

```pqrun
let
    Source = Csv.Document(File.Contents("returns.csv"),[Delimiter=",", Columns=3, Encoding=65001, QuoteStyle=QuoteStyle.None]),
    #"Promoted Headers" = Table.PromoteHeaders(Source, [PromoteAllScalars=true]),
    #"Changed Type" = Table.TransformColumnTypes(#"Promoted Headers",{{"OrderID", Int64.Type}, {"ReturnDate", type date}, {"Reason", type text}})
in
    #"Changed Type"
```

Mỗi dòng `Tên = biểu thức` là một bước. Bước sau dùng tên bước trước làm đầu vào. Tên có dấu cách được viết `#"Promoted Headers"`.

## Kiểu dữ liệu

| Biểu tượng | Kiểu | M |
|---|---|---|
| ABC | Text | `type text` |
| 1.2 | Decimal Number | `type number` |
| 123 | Whole Number | `Int64.Type` |
| % | Percentage | `Percentage.Type` |
| lịch | Date | `type date` |
| ABC/123 | Any (chưa đặt kiểu) | `type any` |

Kiểu quyết định cách Power BI dùng cột: cột Text không cộng được, cột Date mới có lọc theo năm tháng, cột Any bị coi như chữ khi nạp vào mô hình.

```mistake
title: Changed Type đoán sai
Power Query đoán theo nội dung, không theo ý nghĩa. Số điện thoại `0923630593` trông như số nên bị đổi thành Whole Number và mất số 0. Mã bưu chính, mã nhân viên có số 0 ở đầu cũng vậy. Những cột như thế phải là Text.
```

Sửa bằng cách chọn bước `Changed Type` rồi sửa thẳng trên thanh công thức, hoặc xóa bước đó và tự đặt kiểu. Nếu chỉ thêm một bước đổi sang Text ở cuối thì đã muộn: số 0 mất từ bước trước rồi.

## Dữ liệu Việt Nam và Using Locale

Tệp đơn hàng ghi ngày `15/01/2025` và giá `149.000`. Máy cài vùng tiếng Anh (en-US) hiểu `01/02/2025` là ngày 2 tháng 1, còn `15/01/2025` không phải ngày hợp lệ, và `149.000` là 149. Kết quả là ô **Error** hoặc tệ hơn: số sai mà không báo lỗi.

Cách đúng: **chuột phải tiêu đề > Change Type > Using Locale...**, chọn kiểu và vùng **Vietnamese (Vietnam)**. Power Query ghi thêm tham số vùng vào bước:

```pqrun
let
    Source = Csv.Document(File.Contents("orders_2025_02.csv"),[Delimiter=",", Columns=9, Encoding=65001, QuoteStyle=QuoteStyle.None]),
    #"Promoted Headers" = Table.PromoteHeaders(Source, [PromoteAllScalars=true]),
    #"Changed Type with Locale" = Table.TransformColumnTypes(#"Promoted Headers", {{"OrderDate", type date}, {"UnitPrice", Int64.Type}, {"Discount", Percentage.Type}}, "vi-VN")
in
    #"Changed Type with Locale"
```

Thử xóa `, "vi-VN"` ở cuối bước rồi chạy lại: cột OrderDate sẽ đầy Error. Bấm vào một ô Error để đọc lý do.

```tip
Lỗi trong ô (cell error) không làm hỏng cả query: các ô khác vẫn có giá trị. Lỗi của cả bước (step error, ví dụ gọi tên cột không tồn tại) thì làm query dừng hẳn. Bài về ngôn ngữ M sẽ nói kỹ hơn.
```

```quiz
{"q": "Cột Phone có giá trị 0923630593 bị Changed Type đổi thành 923630593. Cách sửa đúng là gì?", "options": ["Thêm bước đổi Phone sang Text ở cuối", "Sửa bước Changed Type để Phone là type text", "Thêm cột Custom: \"0\" & [Phone]", "Không sửa được"], "answer": 1, "explain": "Số 0 mất ngay tại bước Changed Type. Đổi sang Text sau đó chỉ còn chuỗi 923630593. Phải sửa ở chính bước đã làm mất nó. Ghép thêm \"0\" là chữa cháy và sai với số không bắt đầu bằng 0."}
```

```quiz
{"q": "Cột UnitPrice có giá trị 149.000 (một trăm bốn mươi chín nghìn). Đổi sang Whole Number không chọn locale trên máy en-US cho ra gì?", "options": ["149000", "149", "Error", "149.000"], "answer": 1, "explain": "Với en-US, dấu chấm là dấu thập phân nên 149.000 là 149. Không có lỗi nào báo, nên đây là kiểu sai nguy hiểm nhất. Dùng Using Locale vi-VN."}
```

Tham khảo: [Giao diện Power Query](https://learn.microsoft.com/en-us/power-query/power-query-ui), [Kiểu dữ liệu trong Power Query](https://learn.microsoft.com/en-us/power-query/data-types), [Lỗi trong Power Query](https://learn.microsoft.com/en-us/power-query/dealing-with-errors).
