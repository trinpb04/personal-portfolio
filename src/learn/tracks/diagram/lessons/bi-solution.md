## Một giải pháp Power BI đầy đủ

Báo cáo đẹp mới là phần nổi. Một giải pháp chạy được hằng ngày còn có: dữ liệu ở đâu, đường nào lên đám mây, ai được xem gì, làm mới lúc nào, hỏng thì ai biết. Sơ đồ giải pháp gom tất cả vào một hình.

```diagram caption="Giải pháp Power BI: tại công ty và trên Power BI Service"
flowchart LR
    subgraph co[Tại công ty]
        db[(SQL Server)]
        xls[Tệp Excel mục tiêu]:::file
        gw[On-premises gateway]:::gateway
    end
    subgraph cloud[Power BI Service]
        m[Semantic model]:::model
        r[Báo cáo và dashboard]:::report
        sec[Phân quyền RLS]:::security
    end
    u[Người dùng]:::user
    db --> gw
    xls --> gw
    gw --> m --> r --> u
    sec -.-> m
```

## Ranh giới: tại công ty và trên đám mây

Vẽ **hai khung**: một cho những gì nằm trong mạng công ty, một cho đám mây. Ranh giới là chỗ người duyệt bảo mật nhìn đầu tiên: dữ liệu nào đi ra ngoài, đi bằng đường nào.

**On-premises data gateway** là phần mềm cài trên một máy **trong mạng công ty**. Nó tự gọi ra ngoài tới Power BI Service để lấy yêu cầu làm mới, nên không phải mở cổng cho SQL Server ra Internet. Vì vậy gateway luôn nằm **trong** khung tại công ty, trên đường giữa nguồn và semantic model.

```mistake
title: Vẽ gateway trên đám mây
Gateway nằm trong khung Power BI Service khiến người đọc hiểu nhầm là SQL Server đang mở ra Internet. Nguồn trên đám mây (Azure SQL, SharePoint Online) thì không cần gateway; vẽ thừa gateway cho chúng cũng là lỗi.
```

## Phân quyền

Row-level security (RLS) định nghĩa trong semantic model: người dùng miền Bắc chỉ thấy dòng miền Bắc. Vẽ khối **bảo mật** nối **nét đứt** tới semantic model: nó không chuyển dữ liệu, nó lọc. Workspace và app thì ghi bằng nhãn hoặc ghi chú (ai có quyền Viewer, ai là Admin), không cần khối riêng.

## Vận hành

Phần hay bị quên nhất. Thêm vào sơ đồ, bằng nét đứt:

- **lịch chạy**: Airflow (hoặc lịch làm mới của Service) ra lệnh chạy ETL và làm mới semantic model;
- **cảnh báo**: lỗi thì gửi email hoặc Teams cho ai;
- **giám sát**: xem lịch sử làm mới ở đâu.

```diagram caption="Pipeline có phần vận hành (nét đứt)"
flowchart LR
    src[(CSDL bán hàng)] --> py[Python ETL]:::notebook --> dwh[Kho dữ liệu]:::warehouse --> m[Semantic model]:::model --> r[Báo cáo]:::report
    af[Airflow]:::orchestrator -.-> py
    af -.->|làm mới| m
    af -.-> al[Cảnh báo qua email]:::monitor
    %% @pos src 20 20
    %% @pos py 250 20
    %% @pos dwh 480 20
    %% @pos m 710 20
    %% @pos r 940 20
    %% @pos af 480 190
    %% @pos al 710 190
```

```tip
Đặt phần vận hành ở một **lớp** riêng trong bảng vẽ. Trình bày cho nghiệp vụ thì ẩn lớp đó; họp với kỹ thuật thì bật lại. Tệp draw.io xuất ra vẫn giữ các lớp.
```

## Dự án cuối khóa

Vẽ kiến trúc cho chính chuỗi khóa học bạn vừa làm, rồi đặt vào README của portfolio:

1. Khung **Nguồn**: CSDL bán hàng, tệp Excel mục tiêu.
2. Khung **Nền tảng dữ liệu**: Python ETL (khóa Python), kho dữ liệu (khóa SQL).
3. Khung **Báo cáo**: semantic model (khóa DAX), dashboard Power BI (khóa Power BI).
4. **Airflow** (khóa Airflow) ngoài các khung, nét đứt tới Python ETL.
5. Luồng trái sang phải, không đường cắt. Xuất PNG cho slide, Mermaid cho README.

Bài luyện **Dự án: kiến trúc từ đầu tới cuối** chấm đúng các yêu cầu này.

```quiz
{"q": "Semantic model trên Power BI Service cần đọc SQL Server trong mạng công ty. Gateway đặt ở đâu?", "options": ["Trong Power BI Service", "Trên một máy trong mạng công ty", "Trên máy của từng người xem báo cáo", "Không cần gateway"], "answer": 1, "explain": "Gateway chạy trong mạng có quyền tới nguồn và tự gọi ra Service; không phải mở cổng cho nguồn ra Internet."}
```

```quiz
{"q": "Khối RLS (phân quyền theo dòng) nối với semantic model bằng gì?", "options": ["Nét liền, vì dữ liệu đi qua RLS", "Nét đứt, vì RLS là quy tắc lọc, không phải một chặng của dữ liệu", "Không nối", "Mũi tên hai chiều"], "answer": 1, "explain": "Nét đứt cho quan hệ điều khiển: RLS quyết định ai thấy dòng nào, dữ liệu không chảy qua nó."}
```

Tham khảo: [Microsoft Learn: What is an on-premises data gateway?](https://learn.microsoft.com/power-bi/connect-data/service-gateway-onprem), [Microsoft Learn: Row-level security with Power BI](https://learn.microsoft.com/fabric/security/service-admin-row-level-security), [Microsoft Learn: Configure scheduled refresh](https://learn.microsoft.com/power-bi/connect-data/refresh-scheduled-refresh).
