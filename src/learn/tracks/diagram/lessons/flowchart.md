## Lưu đồ trả lời câu hỏi "làm thế nào"

Lưu đồ (flowchart) mô tả các bước của một quy trình và chỗ rẽ nhánh. Với người làm dữ liệu, nó hữu ích ở hai chỗ:

- **trước khi viết code**: vẽ logic làm sạch, kiểm tra dữ liệu, xử lý lỗi để thống nhất với nghiệp vụ;
- **khi giải thích một chỉ số**: "đơn hoàn trong 7 ngày thì trừ khỏi doanh thu, quá 7 ngày thì không" dễ hiểu hơn khi là hình.

## Bốn hình cơ bản

| Hình | Ý nghĩa |
|---|---|
| viên thuốc | bắt đầu, kết thúc |
| chữ nhật | một bước làm |
| thoi | câu hỏi có / không |
| bình hành | dữ liệu vào, ra (nhận tệp, xuất báo cáo) |

```diagram caption="Lưu đồ xử lý đơn hàng"
flowchart TB
    s([Nhận đơn]) --> k[Kiểm tra tồn kho] --> d{Còn hàng?}
    d -->|Có| g[Đóng gói và giao]
    d -->|Không| b[Báo khách hết hàng]
    g --> e([Kết thúc])
    b --> e
```

## Quy tắc cho khối quyết định

1. Viết câu hỏi **trả lời được bằng có / không**: "Còn hàng?", không phải "Tồn kho".
2. Mỗi lối ra **có nhãn**. Thiếu nhãn là người đọc phải đoán nhánh nào là "có".
3. Mọi nhánh phải **đi tới đâu đó**: kết thúc, quay lại, hoặc nhập vào nhánh khác. Nhánh cụt là lỗi logic, không chỉ lỗi vẽ.

## Vòng lặp và xử lý lỗi

Quy trình dữ liệu thật hay có "thử lại": tải tệp lỗi thì chờ rồi tải lại, tối đa ba lần. Vẽ mũi tên quay ngược về bước trước, có nhãn rõ ràng:

```mermaid
flowchart TB
    s([Đến giờ chạy]) --> t[Tải tệp từ SFTP]
    t --> ok{Tải được?}
    ok -->|Có| v[Kiểm tra cột và kiểu]
    ok -->|Không, dưới 3 lần| w[Chờ 10 phút]
    w --> t
    ok -->|Không, đủ 3 lần| al[Báo lỗi cho nhóm dữ liệu]:::monitor
    v --> e([Nạp vào kho])
```

Đây cũng là chỗ lưu đồ gặp Airflow: `retries=3, retry_delay=timedelta(minutes=10)` chính là nhánh "Không, dưới 3 lần".

## Chiều dọc hay ngang

Lưu đồ quy trình thường vẽ **từ trên xuống** (`flowchart TB`): các bước nối tiếp như đọc một danh sách. Khi quy trình đi qua nhiều phòng ban, chia thành các **làn** (swimlane): mỗi phòng một khung dọc, bước của ai nằm trong khung của người đó.

```tip
Lưu đồ quá 15 khối thì tách: một hình tổng quan với các bước lớn, mỗi bước lớn có hình chi tiết riêng. Người đọc không cần thấy mọi nhánh lỗi trong hình tổng quan.
```

```quiz
{"q": "Khối quyết định nào viết đúng?", "options": ["\"Tồn kho\"", "\"Kiểm tra tồn kho\"", "\"Còn hàng trong kho?\"", "\"Tồn kho: có hoặc không hoặc đang về\""], "answer": 2, "explain": "Khối thoi là một câu hỏi trả lời được bằng có / không. Ba lựa chọn thì tách thành hai câu hỏi nối tiếp."}
```

```quiz
{"q": "Lưu đồ có khối \"Hợp lệ?\" với hai mũi tên ra không nhãn. Vấn đề là gì?", "options": ["Không có vấn đề, hình thoi là đủ", "Người đọc không biết nhánh nào là có, nhánh nào là không", "Thoi chỉ được có một lối ra", "Phải đổi sang nét đứt"], "answer": 1, "explain": "Hình thoi cho biết có rẽ nhánh, nhãn mới cho biết rẽ theo điều kiện nào."}
```

Tham khảo: [Mermaid: Flowcharts syntax](https://mermaid.js.org/syntax/flowchart.html), [draw.io documentation](https://www.drawio.com/doc/), [Airflow: Tasks (retries)](https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/tasks.html).
