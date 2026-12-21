// Starting points for the free drawing page (Bảng vẽ): Mermaid text with :::kind, opened as a copy.
export const TEMPLATES = [
  {
    id: 'pipeline',
    name: 'Pipeline dữ liệu cơ bản',
    source: `flowchart LR
    subgraph src[Nguồn]
        db[(CSDL bán hàng)]
        xls[Tệp Excel]:::file
    end
    subgraph plat[Nền tảng dữ liệu]
        etl[Python ETL]:::notebook
        dwh[Kho dữ liệu]:::warehouse
    end
    subgraph bi[Báo cáo]
        m[Semantic model]:::model
        r[Dashboard]:::report
    end
    af[Airflow]:::orchestrator
    db --> etl
    xls --> etl
    etl --> dwh --> m --> r
    af -.-> etl`,
  },
  {
    id: 'flowchart',
    name: 'Lưu đồ có quyết định',
    source: `flowchart TB
    s([Bắt đầu]) --> p[Bước xử lý] --> d{Điều kiện?}
    d -->|Có| a[Làm việc A]
    d -->|Không| b[Làm việc B]
    a --> e([Kết thúc])
    b --> e`,
  },
  {
    id: 'star',
    name: 'Star schema bán hàng',
    source: `erDiagram
    Product ||--o{ Sales : ""
    Customer ||--o{ Sales : ""
    Date ||--o{ Sales : ""
    Product {
        int ProductKey PK
        string ProductName
        string Category
    }
    Customer {
        int CustomerKey PK
        string CustomerName
        string City
    }
    Sales {
        int ProductKey FK
        int CustomerKey FK
        date OrderDate FK
        decimal SalesAmount
    }
    Date {
        date Date PK
        int Year
        int Month
    }`,
  },
  {
    id: 'medallion',
    name: 'Lakehouse medallion',
    source: `flowchart LR
    app[Ứng dụng]:::app
    subgraph b[Bronze]
        raw[Dữ liệu thô]:::lake
    end
    subgraph s[Silver]
        clean[Đã làm sạch]:::lake
    end
    subgraph g[Gold]
        agg[Bảng phục vụ báo cáo]:::warehouse
    end
    rpt[Dashboard]:::report
    app --> raw --> clean --> agg --> rpt`,
  },
  {
    id: 'powerbi',
    name: 'Giải pháp Power BI có gateway',
    source: `flowchart LR
    subgraph co[Tại công ty]
        db[(SQL Server)]
        gw[On-premises gateway]:::gateway
    end
    subgraph cloud[Power BI Service]
        m[Semantic model]:::model
        r[Báo cáo và dashboard]:::report
        sec[Phân quyền RLS]:::security
    end
    u[Người dùng]:::user
    db --> gw --> m --> r --> u
    sec -.-> m`,
  },
];
