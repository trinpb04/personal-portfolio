## Power BI không chỉ là DAX

Khóa DAX dạy cách viết công thức trên một mô hình có sẵn. Nhưng trong thực tế, mô hình đó không tự nhiên mà có: ai đó phải lấy dữ liệu từ các tệp lộn xộn, làm sạch, nối thành mô hình sao, rồi mới tới DAX, báo cáo và chia sẻ. Khóa này đi qua toàn bộ con đường đó.

Power BI là một bộ công cụ gồm ba phần chính:

| Thành phần | Dùng để | Ai dùng |
|---|---|---|
| **Power BI Desktop** | lấy và làm sạch dữ liệu (Power Query), dựng mô hình, viết DAX, thiết kế báo cáo | người làm báo cáo |
| **Power BI Service** (app.powerbi.com) | lưu, chia sẻ, làm mới dữ liệu theo lịch, phân quyền, dashboard | người làm và người xem |
| **Power BI Mobile** | xem báo cáo trên điện thoại | người xem |

```note
Power BI Desktop chỉ chạy trên Windows. Khóa này dùng trình mô phỏng chạy ngay trên trình duyệt, nên học được trên mọi máy. Giao diện và tên nút giữ đúng tiếng Anh như bản thật để bạn chuyển sang Desktop không bỡ ngỡ.
```

## Sáu bước của một dự án báo cáo

1. **Lấy dữ liệu** (Get data): từ Excel, CSV, database, SharePoint, API...
2. **Làm sạch và biến đổi** (Power Query): đổi kiểu, bỏ dòng rác, tách cột, unpivot, ghép bảng.
3. **Dựng mô hình** (Model view): chia bảng fact và dimension, nối quan hệ, tạo bảng Date.
4. **Tính toán** (DAX): measure, cột tính toán. Đây là khóa DAX.
5. **Trình bày** (Report view): chọn visual, bố cục, tương tác, định dạng.
6. **Chia sẻ và vận hành** (Service): publish, phân quyền, làm mới dữ liệu.

Đề **PL-300 (Power BI Data Analyst)** chia gần đúng như vậy: Prepare the data, Model the data, Visualize and analyze the data, Manage and secure Power BI. Khóa này bám theo thứ tự đó.

```key
Phần lớn thời gian của một dự án nằm ở bước 1 và 2. Dữ liệu sạch và mô hình đúng thì DAX ngắn và báo cáo nhanh. Dữ liệu bẩn thì DAX dài, chậm và dễ sai.
```

## Câu chuyện dữ liệu của khóa

Bạn là người làm báo cáo cho một cửa hàng bán lẻ có ba kênh: Web, App và Cửa hàng. Mô hình sạch ở khóa DAX chính là "đích đến". Ở khóa này bạn bắt đầu từ các tệp thô mà các phòng ban gửi:

| Tệp | Nội dung | Vấn đề |
|---|---|---|
| `orders_2025_01.csv`, `orders_2025_02.csv` | dòng đơn hàng hai tháng | ngày kiểu 15/01/2025, giá kiểu 149.000, dòng trống, dòng trùng, khoảng trắng thừa, ô "1 cái" |
| `customers.csv` | khách hàng | tên thành phố gõ tay mỗi người một kiểu, số điện thoại mất số 0 |
| `products.xlsx` | danh mục sản phẩm | Category và Subcategory gộp chung một cột |
| `targets_2025.xlsx` | chỉ tiêu | mỗi tháng một cột |
| `store_report.xlsx` | báo cáo cửa hàng | có tiêu đề, dòng tổng, ô gộp |
| `returns.csv`, `regions.csv` | đơn trả, thành phố và miền | dùng để ghép |

Tất cả là dữ liệu giả lập do mình tạo, nhưng các lỗi đều là lỗi rất hay gặp ngoài đời.

## Power Query là gì

Power Query là công cụ lấy và làm sạch dữ liệu có trong Power BI, Excel và Fabric (Dataflows). Bạn bấm nút trên ribbon, Power Query ghi lại mỗi thao tác thành một **bước** (Applied Steps) viết bằng ngôn ngữ **M**. Lần sau dữ liệu nguồn đổi, chỉ cần Refresh: mọi bước chạy lại từ đầu, không phải làm tay.

Ở bài sau bạn sẽ mở trình mô phỏng và lấy tệp đầu tiên.

```quiz
{"q": "Bước nào thuộc về Power Query?", "options": ["Viết measure tổng doanh thu", "Đổi cột ngày dạng 15/01/2025 thành kiểu Date", "Kéo quan hệ giữa Sales và Product", "Chia sẻ báo cáo cho đồng nghiệp"], "answer": 1, "explain": "Đổi kiểu và làm sạch dữ liệu là việc của Power Query. Measure là DAX, quan hệ là Model view, chia sẻ là Service."}
```

```quiz
{"q": "Vì sao các thao tác trong Power Query được lưu thành từng bước?", "options": ["Để file nhẹ hơn", "Để khi dữ liệu nguồn thay đổi, chỉ cần Refresh là các bước chạy lại", "Vì Power BI không lưu được dữ liệu", "Để in ra giấy"], "answer": 1, "explain": "Applied Steps là một công thức lặp lại được: dữ liệu mới đi qua đúng các bước cũ, không phải làm sạch tay mỗi tháng."}
```

Tham khảo: [Power BI là gì](https://learn.microsoft.com/en-us/power-bi/fundamentals/power-bi-overview), [Power Query là gì](https://learn.microsoft.com/en-us/power-query/power-query-what-is-power-query), [Đề cương PL-300](https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/pl-300).
