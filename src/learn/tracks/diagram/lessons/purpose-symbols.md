## Sơ đồ để làm gì

Một sơ đồ tốt trả lời **một câu hỏi** cho **một người đọc**. Trước khi vẽ, viết câu hỏi đó ra:

| Người đọc | Câu hỏi | Loại sơ đồ |
|---|---|---|
| Quản lý | Số trên dashboard lấy từ đâu, cập nhật khi nào? | Luồng dữ liệu, mức tổng quan |
| Đồng nghiệp làm dữ liệu | Bảng nào nối bảng nào, khóa là gì? | ERD, star schema |
| Người vận hành | Job nào chạy trước, hỏng thì báo ai? | DAG, sơ đồ vận hành |
| Nghiệp vụ | Đơn hàng đi qua những bước nào? | Lưu đồ quy trình |
| Nhà tuyển dụng xem portfolio | Bạn đã dựng được gì? | Kiến trúc giải pháp |

Cố nhét cả năm câu trả lời vào một hình là cách nhanh nhất để không ai hiểu hình đó. Cần nhiều câu trả lời thì vẽ nhiều hình, mỗi hình một mức chi tiết.

```key
Một sơ đồ = một câu hỏi + một người đọc + một mức chi tiết. Đặt tiêu đề cho sơ đồ bằng chính câu hỏi đó.
```

## Khối: hình nói lên vai trò

Người đọc nhìn **hình** trước khi đọc **chữ**. Dùng đúng hình là họ đoán được vai trò ngay:

```diagram caption="Cùng một luồng, mỗi khối một hình theo vai trò"
flowchart LR
    src[sales.csv]:::file --> py[Làm sạch bằng Python]:::notebook
    py --> dwh[Kho dữ liệu]:::warehouse
    dwh --> rpt[Báo cáo Power BI]:::report
    rpt --> u[Quản lý bán hàng]:::user
```

Các nhóm hình trong bảng vẽ của khóa này:

- **Lưu đồ**: bắt đầu / kết thúc (viên thuốc), bước xử lý (chữ nhật), quyết định (thoi), nhập / xuất (bình hành), tài liệu.
- **Dữ liệu**: cơ sở dữ liệu (trụ), tệp, data lake, kho dữ liệu, bảng ERD, semantic model.
- **Hệ thống**: ứng dụng, API, xử lý / ETL, Python / notebook, điều phối (Airflow), hàng đợi, gateway, báo cáo, người dùng, giám sát, bảo mật.
- **Khung và chữ**: khung nhóm, ghi chú, chữ tự do.

Các công cụ lớn (draw.io, Visio, Lucidchart) có hàng nghìn biểu tượng, kể cả logo của từng hãng đám mây. Khóa này dùng biểu tượng chung kèm tên: người đọc không cần thuộc logo, và sơ đồ vẫn đúng khi bạn đổi nhà cung cấp.

## Mũi tên: chiều, nhãn, nét

Mũi tên là phần hay sai nhất. Ba quy tắc:

1. **Chiều** theo hướng dữ liệu (hoặc công việc) đi. Báo cáo đọc từ kho thì mũi tên đi **từ kho tới báo cáo**, dù về kỹ thuật báo cáo là bên "gọi".
2. **Nhãn** khi mũi tên không tự rõ nghĩa: "mỗi giờ", "API", "Có / Không". Không cần ghi "dữ liệu" lên mọi mũi tên.
3. **Nét liền** là dữ liệu đi qua; **nét đứt** là quan hệ điều khiển (ra lệnh chạy, theo dõi, cấp quyền).

```diagram caption="Nét liền: dữ liệu. Nét đứt: Airflow ra lệnh chạy, không chuyển dữ liệu"
flowchart LR
    db[(CSDL bán hàng)] --> py[Python ETL]:::notebook --> dwh[Kho dữ liệu]:::warehouse
    af[Airflow]:::orchestrator -.->|chạy lúc 6h| py
    %% @pos db 40 40
    %% @pos py 290 40
    %% @pos dwh 540 40
    %% @pos af 290 190
```

```mistake
title: Mũi tên hai chiều khắp nơi
Mũi tên hai đầu nói "dữ liệu đi cả hai hướng". Hiếm khi đúng vậy. Thường người vẽ chỉ chưa chắc chiều nào, và người đọc sẽ hiểu sai theo.
```

## Khung nhóm

Khung gom các khối cùng **tầng** (nguồn, xử lý, phục vụ) hoặc cùng **chỗ đặt** (tại công ty, trên đám mây). Mắt đọc khung trước, rồi mới đọc khối bên trong. Bài *Bố cục dễ đọc* nói kỹ hơn.

## Bảng vẽ của khóa

Mọi hình trong bài mở được bằng nút **Mở trong bảng vẽ**. Vài thao tác hay dùng:

| Muốn | Làm |
|---|---|
| Thêm khối | bấm hoặc kéo hình ở cột trái |
| Đổi chữ | nhấp đúp vào khối hoặc mũi tên, Enter để xong |
| Nối | kéo từ chấm tròn ở cạnh khối sang khối khác |
| Đổi hình, màu, nét | chọn rồi sửa ở bảng thuộc tính bên phải |
| Chọn nhiều | Shift + bấm, hoặc kéo khung chọn trên nền |
| Hoàn tác | Ctrl+Z, làm lại Ctrl+Y |
| Phóng to, thu nhỏ | Ctrl + lăn chuột, hoặc phím + và - |
| Kéo nền | giữ Space rồi kéo, hoặc kéo bằng chuột giữa |

Xong thì **Xuất**: PNG để dán vào slide, SVG để in sắc nét, tệp draw.io để sửa tiếp trong draw.io (app.diagrams.net), hoặc code Mermaid để dán vào README.

```quiz
{"q": "Báo cáo Power BI đọc dữ liệu từ kho dữ liệu. Mũi tên nên vẽ thế nào?", "options": ["Từ báo cáo tới kho, vì báo cáo là bên gửi yêu cầu", "Từ kho tới báo cáo, theo hướng dữ liệu đi", "Hai đầu cho chắc", "Không cần mũi tên"], "answer": 1, "explain": "Sơ đồ dữ liệu vẽ theo hướng dữ liệu chảy. Ai gọi ai là chuyện kỹ thuật, ghi bằng nhãn nếu cần."}
```

```quiz
{"q": "Airflow ra lệnh cho job Python chạy mỗi sáng. Nối Airflow với job đó bằng gì?", "options": ["Nét liền, vì Airflow gửi dữ liệu cho Python", "Nét đứt, vì đây là quan hệ điều khiển", "Không nối, Airflow không liên quan tới dữ liệu", "Mũi tên hai chiều"], "answer": 1, "explain": "Airflow không chứa hay chuyển dữ liệu bán hàng; nó ra lệnh. Nét đứt giúp người đọc không nhầm Airflow là một chặng của dữ liệu."}
```

Tham khảo: [draw.io documentation](https://www.drawio.com/doc/), [The C4 model](https://c4model.com/), [Microsoft Learn: Azure architecture icons](https://learn.microsoft.com/azure/architecture/icons/).
