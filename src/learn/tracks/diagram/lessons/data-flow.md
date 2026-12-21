## Luồng dữ liệu: đi từ đâu tới đâu

Sơ đồ luồng dữ liệu (data flow) trả lời: dữ liệu **bắt đầu ở đâu, đi qua những bước nào, kết thúc ở đâu**. Nó không nói chi tiết bảng có cột gì (việc của ERD) hay bước nào chạy lúc mấy giờ (việc của DAG).

```diagram caption="Luồng dữ liệu của khóa học: từ tệp nguồn tới báo cáo"
flowchart LR
    subgraph src[Nguồn]
        csv[orders.csv]:::file
        app[Ứng dụng bán hàng]:::app
    end
    stg[Staging]:::etl
    dwh[Kho dữ liệu]:::warehouse
    m[Semantic model]:::model
    r[Báo cáo doanh thu]:::report
    csv --> stg
    app --> stg
    stg --> dwh --> m --> r
```

Một quy tắc quan trọng: **báo cáo không đọc thẳng hệ thống bán hàng**. Mỗi lần làm mới, báo cáo đọc lại cả bảng; nếu đọc thẳng CSDL bán hàng thì làm chậm chính hệ thống đang bán hàng. Staging và kho tách hai việc đó ra.

## Lineage: số này lấy từ đâu

**Lineage** là luồng dữ liệu vẽ ngược từ một con số. Khi giám đốc hỏi "doanh thu thuần tháng trước sao thấp vậy", lineage cho bạn biết phải kiểm tra những gì:

```diagram caption="Lineage của chỉ số Doanh thu thuần"
flowchart LR
    s1[sales.csv]:::file --> stg[Staging]:::etl
    s2[returns.csv]:::file --> stg
    stg --> f[fact_sales]:::warehouse
    f --> m[Semantic model]:::model
    m --> r[Báo cáo doanh thu]:::report
```

Đi ngược mũi tên: measure trong semantic model, bảng fact_sales, bước staging (có trừ hàng trả không?), hai tệp nguồn (returns.csv hôm qua có về không?). Power BI Service và Microsoft Fabric có sẵn **Lineage view** vẽ phần này cho các đối tượng trong workspace; phần trước khi dữ liệu vào Power BI thì bạn tự vẽ.

## DAG: thứ tự chạy

DAG (đồ thị có hướng, không vòng) là cách Airflow mô tả **task nào chạy trước task nào**. Đây vẫn là hộp và mũi tên, nhưng mũi tên nghĩa là "chạy xong cái này mới tới cái kia", không phải dữ liệu đi qua.

```mermaid
flowchart LR
    eo[extract_orders] --> b[build_fact_sales]
    ec[extract_customers] --> b
    b --> q[quality_check] --> r[refresh_dataset]
```

Trong code Airflow, hình trên là:

```python
[extract_orders, extract_customers] >> build_fact_sales >> quality_check >> refresh_dataset
```

Hai task không có mũi tên giữa chúng thì **chạy song song**. "Không vòng" nghĩa là không có đường nào quay về chính nó: Airflow báo lỗi khi DAG có vòng.

```tip
Đặt tên khối trong DAG đúng bằng task_id. Khi một task đỏ trên giao diện Airflow, người trực chỉ cần tìm đúng tên đó trên sơ đồ.
```

## Ba sơ đồ, ba câu hỏi

| Sơ đồ | Mũi tên nghĩa là | Câu hỏi |
|---|---|---|
| Luồng dữ liệu | dữ liệu đi qua | Dữ liệu đi đường nào? |
| Lineage | chỉ số được tính từ | Số này lấy từ đâu? |
| DAG | chạy xong mới tới | Cái gì chạy trước? |

```quiz
{"q": "Trong DAG, task A và B cùng trỏ tới C và không có mũi tên giữa A và B. Airflow chạy thế nào?", "options": ["A xong rồi tới B rồi tới C", "A và B có thể chạy cùng lúc; C chạy khi cả hai xong", "C chạy trước", "Báo lỗi vì C có hai đầu vào"], "answer": 1, "explain": "Không có phụ thuộc giữa A và B nên chúng chạy song song; C mặc định chờ mọi task phía trước thành công (trigger rule all_success)."}
```

```quiz
{"q": "Dashboard đang đọc thẳng CSDL của ứng dụng bán hàng. Nên vẽ lại luồng thế nào?", "options": ["Giữ nguyên, đọc thẳng là nhanh nhất", "CSDL bán hàng → Staging → Kho dữ liệu → Dashboard", "Dashboard → CSDL bán hàng", "Thêm mũi tên từ Dashboard về Staging"], "answer": 1, "explain": "Tách staging và kho để hệ thống bán hàng chỉ bị đọc một lần, báo cáo đọc từ kho bao nhiêu lần cũng được."}
```

Tham khảo: [Airflow: DAGs](https://airflow.apache.org/docs/apache-airflow/stable/core-concepts/dags.html), [Microsoft Learn: Data lineage in Power BI](https://learn.microsoft.com/power-bi/collaborate-share/service-data-lineage), [Mermaid: Flowcharts syntax](https://mermaid.js.org/syntax/flowchart.html).
