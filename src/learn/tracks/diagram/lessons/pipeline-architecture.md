## Sơ đồ kiến trúc khác luồng dữ liệu ở đâu

Luồng dữ liệu nói dữ liệu **đi đường nào**. Sơ đồ kiến trúc nói thêm: **chạy trên thành phần nào, thuộc tầng nào, ai điều khiển**. Người đọc thường là kỹ sư, kiến trúc sư hay người duyệt chi phí, nên hình cần trả lời được "nếu thành phần này hỏng thì sao" và "thêm nguồn mới thì gắn vào đâu".

## ETL và ELT

**ETL** (Extract, Transform, Load): lấy dữ liệu, biến đổi bên ngoài kho (bằng Python, SSIS...), rồi mới nạp vào kho.

```diagram caption="ETL: biến đổi xong mới nạp"
flowchart LR
    app[Ứng dụng bán hàng]:::app --> tf[Biến đổi bằng Python]:::notebook --> dwh[Kho dữ liệu]:::warehouse --> rpt[Báo cáo]:::report
```

**ELT**: nạp nguyên bản vào vùng thô trước, rồi biến đổi **bên trong** nền tảng bằng SQL (dbt, stored procedure, notebook trên lakehouse).

```diagram caption="ELT: nạp trước, biến đổi sau"
flowchart LR
    app[Ứng dụng bán hàng]:::app --> raw[Vùng thô]:::lake --> tf[Biến đổi bằng SQL]:::etl --> dwh[Kho dữ liệu]:::warehouse --> rpt[Báo cáo]:::report
```

ELT phổ biến hơn trên đám mây vì lưu trữ rẻ và kho dữ liệu đủ mạnh để biến đổi tại chỗ. Lợi ích lớn nhất: **bản gốc luôn còn**, đổi logic thì chạy lại từ vùng thô mà không phải kéo lại từ nguồn.

## Data lake, warehouse, lakehouse

| Thành phần | Chứa | Hình trong bảng vẽ |
|---|---|---|
| Data lake | tệp thô mọi định dạng (CSV, JSON, Parquet) | Data lake |
| Data warehouse | bảng đã mô hình hóa, truy vấn bằng SQL | Kho dữ liệu |
| Lakehouse | tệp mở (Delta, Parquet) trên lake nhưng truy vấn như kho | Data lake hoặc Kho, ghi rõ tên |

## Medallion: Bronze, Silver, Gold

Cách chia tầng phổ biến trên lakehouse (Databricks, Microsoft Fabric):

```diagram caption="Kiến trúc medallion"
flowchart LR
    app[Ứng dụng bán hàng]:::app
    subgraph b[Bronze]
        raw[Dữ liệu thô]:::lake
    end
    subgraph s[Silver]
        clean[Dữ liệu đã làm sạch]:::lake
    end
    subgraph g[Gold]
        agg[Bảng tổng hợp doanh thu]:::warehouse
    end
    rpt[Dashboard]:::report
    app --> raw --> clean --> agg --> rpt
```

- **Bronze**: giữ nguyên như nguồn, chỉ thêm cột thời điểm nạp. Để chạy lại và để đối soát.
- **Silver**: đã làm sạch, đúng kiểu, bỏ trùng, chuẩn hóa tên (việc của khóa Python và Power Query).
- **Gold**: bảng phục vụ báo cáo, thường là star schema hoặc bảng tổng hợp.

Vẽ mỗi tầng là một **khung**: người đọc thấy ngay một bảng thuộc tầng nào, và biết báo cáo chỉ được đọc từ Gold.

## Batch và streaming

**Batch** (theo lô): chạy theo lịch, ví dụ 6 giờ sáng mỗi ngày. Đủ cho hầu hết báo cáo. **Streaming** (luồng): xử lý từng sự kiện ngay khi tới, cho con số "ngay bây giờ".

```mermaid
flowchart LR
    app[Ứng dụng bán hàng]:::app --> q[Hàng đợi sự kiện]:::queue
    q --> sp[Xử lý luồng]:::etl --> rt[Dashboard thời gian thực]:::report
    q --> lake[Data lake]:::lake --> bp[Xử lý theo lô]:::etl --> dwh[Kho dữ liệu]:::warehouse --> daily[Báo cáo hằng ngày]:::report
```

Hàng đợi sự kiện (Kafka, Event Hubs, Pub/Sub) cho phép nhiều bên cùng đọc một luồng: đường nhanh cho số liệu tức thời, đường lô cho số đã đối soát.

```warning
Đừng vẽ streaming chỉ vì nghe hiện đại. Nếu người xem mở báo cáo mỗi sáng thì batch rẻ hơn, dễ vận hành hơn, và sơ đồ cũng đơn giản hơn.
```

```quiz
{"q": "Khác biệt cốt lõi giữa ETL và ELT là gì?", "options": ["ELT không có bước biến đổi", "ETL biến đổi trước khi nạp vào kho, ELT nạp nguyên bản rồi biến đổi bên trong nền tảng", "ETL chỉ dùng cho streaming", "ELT không cần kho dữ liệu"], "answer": 1, "explain": "Cả hai đều có E, T, L; chỉ khác thứ tự và nơi biến đổi."}
```

```quiz
{"q": "Bảng đã bỏ dòng trùng, đúng kiểu ngày và chuẩn hóa tên thành phố nhưng chưa tổng hợp thuộc tầng nào?", "options": ["Bronze", "Silver", "Gold", "Không thuộc tầng nào"], "answer": 1, "explain": "Silver là dữ liệu đã làm sạch, còn ở mức chi tiết. Gold mới là bảng đã mô hình hóa hoặc tổng hợp cho báo cáo."}
```

Tham khảo: [Microsoft Learn: Implement medallion lakehouse architecture in Fabric](https://learn.microsoft.com/fabric/onelake/onelake-medallion-lakehouse-architecture), [Microsoft Learn: Extract, transform, load (ETL)](https://learn.microsoft.com/azure/architecture/data-guide/relational-data/etl), [Microsoft Learn: Azure architecture icons](https://learn.microsoft.com/azure/architecture/icons/).
