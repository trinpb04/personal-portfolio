## Dữ liệu trên Service cập nhật thế nào

Với mô hình **Import**, dữ liệu nằm trong mô hình là một bản chụp tại lần **refresh** gần nhất. Publish lên Service xong, số liệu không tự mới: phải cấu hình refresh.

| Chế độ lưu trữ | Cần refresh dữ liệu? |
|---|---|
| **Import** | có: chạy lại Power Query, nạp lại toàn bộ (hoặc một phần) dữ liệu |
| **DirectQuery** | không cần nạp dữ liệu; mỗi visual hỏi nguồn khi mở. Service vẫn làm mới cache của dashboard tile |
| **Live connection** | không: dùng dữ liệu của semantic model gốc |
| **Direct Lake** (Fabric) | đọc thẳng bảng Delta trong OneLake; "refresh" chỉ cập nhật metadata, rất nhanh |

## Scheduled refresh

Trong Service: semantic model > **Settings** > **Scheduled refresh**: bật, chọn tần suất và giờ, múi giờ. Một số giới hạn:

| | Shared capacity (Pro) | Premium / PPU / Fabric capacity |
|---|---|---|
| Số lần refresh theo lịch mỗi ngày | tối đa 8 | tối đa 48 |
| Thời gian tối đa một lần refresh | 2 giờ | 5 giờ |

Ngoài lịch còn có **Refresh now** (bấm tay), refresh qua **REST API** hay **Power Automate** khi pipeline phía trước chạy xong. Bật thông báo lỗi refresh cho chủ sở hữu; một mô hình refresh lỗi nhiều lần liên tiếp có thể bị tạm tắt lịch.

**Data source credentials** (Settings > Data source credentials) phải được nhập trên Service: tài khoản dùng để Service đăng nhập vào nguồn, không phải tài khoản của từng người xem.

## Khi nào cần gateway

Service chạy trên đám mây của Microsoft. Nó tự kết nối được tới nguồn **trên đám mây công khai** (Azure SQL, SharePoint Online, Snowflake...). Nguồn nằm **trong mạng nội bộ** (SQL Server trong công ty, thư mục chia sẻ, tệp Excel trên máy chủ nội bộ) thì Service không với tới được: cần **on-premises data gateway**.

Gateway là một phần mềm cài trên một máy trong mạng nội bộ, mở kết nối **ra ngoài** tới Azure (không cần mở cổng vào), nhận yêu cầu từ Service rồi truy vấn nguồn hộ.

| Loại gateway | Dùng cho |
|---|---|
| **Standard mode** | dùng chung cho nhiều người, nhiều dịch vụ (Power BI, Power Apps, Fabric...), quản lý tập trung, hỗ trợ DirectQuery; cách dùng chính trong tổ chức |
| **Personal mode** | một người, chỉ Power BI, chỉ Import; tiện để thử, không hợp cho sản xuất |
| **VNet data gateway** | nguồn nằm trong mạng ảo Azure, Microsoft quản lý, không cần máy riêng |

Máy cài gateway nên chạy liên tục và đặt gần nguồn dữ liệu; tổ chức lớn dùng **cluster** nhiều gateway để chịu lỗi.

```mistake
Dữ liệu lấy từ một tệp Excel trên ổ C: của máy cá nhân. Publish xong, refresh trên Service thất bại vì Service không đọc được ổ C: của bạn. Hãy để tệp trên SharePoint hoặc OneDrive (nguồn đám mây), hoặc dùng gateway trỏ tới thư mục chia sẻ.
```

## Incremental refresh

Bảng fact lớn (hàng chục triệu dòng, nhiều năm) mà mỗi lần refresh lại nạp toàn bộ là phí: dữ liệu năm cũ không đổi. **Incremental refresh** chia bảng thành các **partition** theo thời gian và chỉ nạp lại phần gần đây.

Cách làm trong Desktop:

1. Tạo hai **parameter** kiểu Date/Time, tên chính xác là `RangeStart` và `RangeEnd`.
2. Lọc bảng fact theo cột ngày: `>= RangeStart` và `< RangeEnd` (một bên có dấu bằng, bên kia không, để dòng không bị nạp hai lần).
3. Chuột phải bảng > **Incremental refresh**: chọn **lưu** bao lâu (ví dụ 3 năm) và **refresh** bao lâu gần nhất (ví dụ 10 ngày). Có thể bật **Detect data changes** và **Get the latest data in real time with DirectQuery**.
4. Publish. Lần refresh đầu nạp toàn bộ; các lần sau chỉ nạp các partition trong khoảng refresh.

Ví dụ bước lọc trong Power Query (trình mô phỏng chỉ giữ phần ngày của `#datetime`):

```pqrun
// query: RangeStart
#datetime(2025, 1, 10, 0, 0, 0)
// query: RangeEnd
#datetime(2025, 1, 20, 0, 0, 0)
// query: Orders
let
    Source = Csv.Document(File.Contents("orders_2025_01.csv"),[Delimiter=",", Columns=9, Encoding=65001, QuoteStyle=QuoteStyle.None]),
    #"Promoted Headers" = Table.PromoteHeaders(Source, [PromoteAllScalars=true]),
    #"Changed Type with Locale" = Table.TransformColumnTypes(#"Promoted Headers", {{"OrderDate", type date}}, "vi-VN"),
    #"Filtered Rows" = Table.SelectRows(#"Changed Type with Locale", each [OrderDate] >= RangeStart and [OrderDate] < RangeEnd)
in
    #"Filtered Rows"
```

Đổi hai parameter và chạy lại để thấy khoảng dữ liệu đổi theo. Trên Service, Power BI tự thay giá trị `RangeStart`, `RangeEnd` cho từng partition.

```warning
Bước lọc theo RangeStart, RangeEnd phải **fold** được về nguồn (thành mệnh đề WHERE của SQL chẳng hạn). Nếu không fold, Power Query vẫn kéo cả bảng về rồi mới lọc, và incremental refresh mất ý nghĩa. Xem lại bài về query folding.
```

```key
- Import cần refresh; DirectQuery và live connection không nạp dữ liệu.
- Scheduled refresh: tối đa 8 lần mỗi ngày trên Pro, 48 trên capacity; nhập credentials trên Service.
- Nguồn trong mạng nội bộ cần on-premises data gateway (standard mode cho tổ chức).
- Incremental refresh: parameter RangeStart, RangeEnd, lọc fold được, chính sách lưu và refresh.
```

```quiz
{"q": "Mô hình Import đọc SQL Server đặt trong phòng máy công ty. Để refresh theo lịch trên Service cần gì?", "options": ["Không cần gì", "On-premises data gateway", "Chuyển sang Publish to web", "Personal OneDrive"], "answer": 1, "explain": "Service trên đám mây không vào được mạng nội bộ; gateway làm cầu nối."}
```

```quiz
{"q": "Workspace trên shared capacity với giấy phép Pro. Đặt được tối đa bao nhiêu lần refresh theo lịch mỗi ngày?", "options": ["1", "8", "48", "Không giới hạn"], "answer": 1, "explain": "Shared capacity: 8 lần mỗi ngày. Premium, PPU hoặc Fabric capacity: 48."}
```

```quiz
{"q": "Hai parameter bắt buộc cho incremental refresh tên là gì?", "options": ["StartDate và EndDate", "RangeStart và RangeEnd", "From và To", "MinDate và MaxDate"], "answer": 1, "explain": "Power BI nhận diện chính xác hai tên RangeStart và RangeEnd, kiểu Date/Time."}
```

```quiz
{"q": "Vì sao bộ lọc RangeStart, RangeEnd nên fold được?", "options": ["Để đẹp code", "Để nguồn chỉ trả về dữ liệu của partition đang nạp, không kéo cả bảng", "Vì Power BI bắt buộc", "Để RLS chạy"], "answer": 1, "explain": "Không fold thì mỗi partition vẫn đọc cả bảng nguồn, refresh không nhanh hơn."}
```

Tham khảo: [Data refresh in Power BI](https://learn.microsoft.com/en-us/power-bi/connect-data/refresh-data), [Configure scheduled refresh](https://learn.microsoft.com/en-us/power-bi/connect-data/refresh-scheduled-refresh), [On-premises data gateway](https://learn.microsoft.com/en-us/data-integration/gateway/service-gateway-onprem), [Incremental refresh overview](https://learn.microsoft.com/en-us/power-bi/connect-data/incremental-refresh-overview), [Configure incremental refresh](https://learn.microsoft.com/en-us/power-bi/connect-data/incremental-refresh-configure).
