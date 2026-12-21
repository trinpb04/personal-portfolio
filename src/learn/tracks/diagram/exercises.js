// Diagram practice (original content). Two types:
//   draw     the learner edits a diagram in the editor (starter: Mermaid text, '' = empty board)
//   mermaid  the learner writes Mermaid code (starter: code)
// Solutions, starters, accept and reject are Mermaid text (with :::kind and %% @pos, see lib/diagram/mermaid.js);
// check is the grader spec of lib/diagram/check.js. Verify with tools/verify-dg.mjs:
// every solution and accept passes, every starter and reject fails, and draw.io round trips keep the result.

export const LEVELS = [
  { id: 'easy', label: 'Dễ' },
  { id: 'medium', label: 'Trung bình' },
  { id: 'hard', label: 'Khó' },
];

// keyword sets reused below (matched without case or Vietnamese marks)
const K = {
  report: ['bao cao', 'report', 'dashboard', 'power bi'],
  dwh: ['kho du lieu', 'warehouse', 'dwh', 'kho'],
  python: ['python', 'lam sach', 'clean', 'notebook'],
  airflow: ['airflow', 'dieu phoi', 'orchestr'],
};

const STAR_TABLES = `erDiagram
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
        int OrderID
        int ProductKey FK
        int CustomerKey FK
        date OrderDate FK
        decimal SalesAmount
    }
    Date {
        date Date PK
        int Year
        int Month
    }
    %% @pos Product 40 40
    %% @pos Customer 40 260
    %% @pos Sales 360 130
    %% @pos Date 680 150`;

const STAR_CHECK = {
  nodes: {
    prod: { name: 'Product', label: ['product', 'san pham'], kind: 'entity' },
    cust: { name: 'Customer', label: ['customer', 'khach'], kind: 'entity' },
    date: { name: 'Date', label: ['date', 'ngay'], kind: 'entity' },
    sales: { name: 'Sales', label: ['sales', 'fact', 'ban hang'], kind: 'entity' },
  },
  edges: [
    { from: 'prod', to: 'sales', card: ['one', 'many'] },
    { from: 'cust', to: 'sales', card: ['one', 'many'] },
    { from: 'date', to: 'sales', card: ['one', 'many'] },
  ],
  exact: true,
};

const exercises = [
  // ---------------------------------------------------------------- ký hiệu
  {
    slug: 'dg-first-flow',
    type: 'draw',
    title: 'Sơ đồ đầu tiên: từ tệp tới báo cáo',
    level: 'easy',
    skills: ['khối', 'mũi tên', 'loại hình'],
    prompt: 'Vẽ luồng dữ liệu gồm 4 khối, mũi tên theo đúng chiều dữ liệu đi:\n\n1. Tệp **sales.csv** (hình *Tệp*)\n2. **Làm sạch bằng Python** (hình *Python / notebook*)\n3. **Kho dữ liệu** (hình *Kho dữ liệu*)\n4. **Báo cáo Power BI** (hình *Báo cáo / dashboard*)',
    starter: '',
    solution: `flowchart LR
    src[sales.csv]:::file --> py[Làm sạch bằng Python]:::notebook
    py --> dwh[Kho dữ liệu]:::warehouse
    dwh --> rpt[Báo cáo Power BI]:::report`,
    check: {
      nodes: {
        src: { name: 'sales.csv', label: ['sales'], kind: 'file' },
        py: { name: 'Làm sạch bằng Python', label: K.python, kind: ['notebook', 'etl'] },
        dwh: { name: 'Kho dữ liệu', label: K.dwh, kind: ['warehouse', 'database'] },
        rpt: { name: 'Báo cáo Power BI', label: K.report, kind: 'report' },
      },
      edges: [['src', 'py'], ['py', 'dwh'], ['dwh', 'rpt']],
    },
    accept: [
      `flowchart TB
    a[Tệp sales.csv]:::file --> b[Python: làm sạch]:::etl --> c[(Kho dữ liệu)] --> d[Dashboard Power BI]:::report`,
    ],
    reject: [
      `flowchart LR
    src[sales.csv] --> py[Làm sạch bằng Python]:::notebook --> dwh[Kho dữ liệu]:::warehouse --> rpt[Báo cáo Power BI]:::report`,
      `flowchart LR
    src[sales.csv]:::file --> py[Làm sạch bằng Python]:::notebook
    dwh[Kho dữ liệu]:::warehouse --> py
    dwh --> rpt[Báo cáo Power BI]:::report`,
    ],
    hints: [
      'Bấm hình ở cột trái để thêm, nhấp đúp vào khối để đổi chữ.',
      'Kéo từ chấm tròn ở cạnh khối này sang khối kia để nối. Mũi tên đi theo chiều bạn kéo.',
    ],
    explain: 'Mỗi loại hình mang một nghĩa: tệp, chỗ xử lý, chỗ lưu, chỗ xem. Người đọc nhìn hình là đoán được vai trò trước khi đọc chữ.',
  },
  {
    slug: 'dg-fix-arrow',
    type: 'draw',
    title: 'Sửa mũi tên ngược và mũi tên thiếu',
    level: 'easy',
    skills: ['chiều mũi tên', 'sửa sơ đồ'],
    prompt: 'Dữ liệu đi **API đơn hàng → Python xử lý → Kho dữ liệu → Dashboard**. Sơ đồ có sẵn có một mũi tên vẽ ngược và thiếu một mũi tên. Sửa cho đúng, không thêm mũi tên thừa.',
    starter: `flowchart LR
    api[API đơn hàng]:::api --> py[Python xử lý]:::notebook
    dwh[Kho dữ liệu]:::warehouse --> py
    rpt[Dashboard]:::report
    %% @pos api 40 60
    %% @pos py 280 60
    %% @pos dwh 520 60
    %% @pos rpt 760 60`,
    solution: `flowchart LR
    api[API đơn hàng]:::api --> py[Python xử lý]:::notebook --> dwh[Kho dữ liệu]:::warehouse --> rpt[Dashboard]:::report`,
    check: {
      nodes: {
        api: { name: 'API đơn hàng', label: ['api'], kind: ['api', 'app'] },
        py: { name: 'Python xử lý', label: K.python, kind: ['notebook', 'etl'] },
        dwh: { name: 'Kho dữ liệu', label: K.dwh, kind: ['warehouse', 'database'] },
        rpt: { name: 'Dashboard', label: K.report, kind: 'report' },
      },
      edges: [['api', 'py'], ['py', 'dwh'], ['dwh', 'rpt']],
      exact: true,
    },
    reject: [
      `flowchart LR
    api[API đơn hàng]:::api --> py[Python xử lý]:::notebook --> dwh[Kho dữ liệu]:::warehouse --> rpt[Dashboard]:::report
    api --> rpt`,
    ],
    hints: ['Chọn mũi tên vẽ ngược rồi bấm **Đảo chiều** ở bảng thuộc tính.', 'Còn thiếu mũi tên từ Kho dữ liệu tới Dashboard.'],
    explain: 'Mũi tên của luồng dữ liệu luôn chỉ theo hướng dữ liệu chảy. Vẽ ngược là lỗi hay gặp nhất khi sửa sơ đồ của người khác.',
  },
  {
    slug: 'dg-right-shapes',
    type: 'draw',
    title: 'Chọn đúng hình, phân biệt nét liền và nét đứt',
    level: 'medium',
    skills: ['loại hình', 'nét đứt', 'điều phối'],
    prompt: 'Mọi khối trong sơ đồ đang là hình chữ nhật và mọi mũi tên là nét liền. Hãy:\n\n- đổi **loại hình** cho đúng vai trò: Ứng dụng bán hàng là *ứng dụng nguồn*, CSDL bán hàng là *cơ sở dữ liệu*, Python ETL là *Python / notebook* (hoặc *Xử lý / ETL*), Airflow là *điều phối*, Dashboard doanh thu là *báo cáo*;\n- đổi mũi tên **Airflow → Python ETL** thành **nét đứt**: Airflow ra lệnh chạy, không chuyển dữ liệu.',
    starter: `flowchart LR
    app[Ứng dụng bán hàng] --> db[CSDL bán hàng]
    db --> py[Python ETL]
    py --> rpt[Dashboard doanh thu]
    af[Airflow] --> py
    %% @pos app 40 60
    %% @pos db 280 60
    %% @pos py 520 60
    %% @pos rpt 760 60
    %% @pos af 520 220`,
    solution: `flowchart LR
    app[Ứng dụng bán hàng]:::app --> db[(CSDL bán hàng)]
    db --> py[Python ETL]:::notebook
    py --> rpt[Dashboard doanh thu]:::report
    af[Airflow]:::orchestrator -.-> py`,
    check: {
      nodes: {
        app: { name: 'Ứng dụng bán hàng', label: ['ung dung'], kind: 'app' },
        db: { name: 'CSDL bán hàng', label: ['csdl', 'co so du lieu'], kind: 'database' },
        py: { name: 'Python ETL', label: ['python', 'etl'], kind: ['notebook', 'etl'] },
        rpt: { name: 'Dashboard doanh thu', label: K.report, kind: 'report' },
        af: { name: 'Airflow', label: ['airflow'], kind: 'orchestrator' },
      },
      edges: [
        { from: 'app', to: 'db', dashed: false },
        { from: 'db', to: 'py', dashed: false },
        { from: 'py', to: 'rpt', dashed: false },
        { from: 'af', to: 'py', dashed: true },
      ],
    },
    reject: [
      `flowchart LR
    app[Ứng dụng bán hàng]:::app --> db[(CSDL bán hàng)]
    db --> py[Python ETL]:::notebook
    py --> rpt[Dashboard doanh thu]:::report
    af[Airflow]:::orchestrator --> py`,
    ],
    hints: ['Chọn khối rồi đổi **Loại hình** ở bảng thuộc tính bên phải.', 'Chọn mũi tên từ Airflow, mục **Nét** chọn **Đứt**.'],
    explain: 'Nét liền là dữ liệu đi qua, nét đứt là quan hệ điều khiển (ra lệnh chạy, theo dõi). Trộn hai thứ này là người đọc tưởng Airflow cũng chứa dữ liệu.',
  },
  // ---------------------------------------------------------------- bố cục
  {
    slug: 'dg-layout-lr',
    type: 'draw',
    title: 'Sắp lại cho luồng chảy trái sang phải',
    level: 'medium',
    skills: ['bố cục', 'căn hàng'],
    prompt: 'Sơ đồ có đủ khối và mũi tên nhưng xếp lộn xộn, mắt phải đi ngược đi xuôi. Kéo các khối sao cho **mọi mũi tên đi từ trái sang phải** và **không có khối nào đè lên nhau**. Không cần đổi chữ hay mũi tên.',
    starter: `flowchart LR
    app[Ứng dụng bán hàng]:::app --> ex[Trích xuất]:::etl
    ex --> raw[Vùng thô]:::lake
    raw --> dwh[Kho dữ liệu]:::warehouse
    dwh --> rpt[Dashboard]:::report
    %% @pos app 420 40
    %% @pos ex 60 170
    %% @pos raw 440 300
    %% @pos dwh 80 430
    %% @pos rpt 460 540`,
    solution: `flowchart LR
    app[Ứng dụng bán hàng]:::app --> ex[Trích xuất]:::etl
    ex --> raw[Vùng thô]:::lake
    raw --> dwh[Kho dữ liệu]:::warehouse
    dwh --> rpt[Dashboard]:::report`,
    check: {
      nodes: {
        app: { name: 'Ứng dụng bán hàng', label: ['ung dung'] },
        ex: { name: 'Trích xuất', label: ['trich xuat'] },
        raw: { name: 'Vùng thô', label: ['vung tho'] },
        dwh: { name: 'Kho dữ liệu', label: K.dwh },
        rpt: { name: 'Dashboard', label: K.report },
      },
      edges: [['app', 'ex'], ['ex', 'raw'], ['raw', 'dwh'], ['dwh', 'rpt']],
      flow: 'LR',
      noOverlap: true,
    },
    reject: [
      `flowchart LR
    app[Ứng dụng bán hàng]:::app --> ex[Trích xuất]:::etl
    ex --> raw[Vùng thô]:::lake
    raw --> dwh[Kho dữ liệu]:::warehouse
    dwh --> rpt[Dashboard]:::report
    %% @pos app 40 40
    %% @pos ex 260 40
    %% @pos raw 480 40
    %% @pos dwh 300 40
    %% @pos rpt 920 40`,
    ],
    hints: ['Kéo từng khối sang phải theo thứ tự của mũi tên.', 'Chọn cả 5 khối (kéo khung chọn) rồi bấm **Căn giữa theo chiều ngang** để chúng thẳng một hàng.'],
    explain: 'Người đọc tiếng Việt đọc từ trái sang phải, từ trên xuống dưới. Sơ đồ đi theo đúng hướng đó thì không cần giải thích đâu là điểm bắt đầu.',
  },
  {
    slug: 'dg-no-crossing',
    type: 'draw',
    title: 'Gỡ hai mũi tên cắt nhau',
    level: 'medium',
    skills: ['bố cục', 'đường cắt'],
    prompt: 'Hai mũi tên đang cắt nhau thành hình chữ X. Đổi chỗ các khối để **không còn mũi tên nào cắt nhau**, và luồng vẫn đi **từ trái sang phải**.',
    starter: `flowchart LR
    crm[CRM]:::app --> cust[(Bảng khách hàng)]
    web[Website]:::app --> ord[(Bảng đơn hàng)]
    cust --> dwh[Kho dữ liệu]:::warehouse
    ord --> dwh
    %% @pos crm 40 40
    %% @pos web 40 260
    %% @pos cust 320 250
    %% @pos ord 320 30
    %% @pos dwh 600 140`,
    solution: `flowchart LR
    crm[CRM]:::app --> cust[(Bảng khách hàng)]
    web[Website]:::app --> ord[(Bảng đơn hàng)]
    cust --> dwh[Kho dữ liệu]:::warehouse
    ord --> dwh`,
    check: {
      nodes: {
        crm: { name: 'CRM', label: ['crm'] },
        web: { name: 'Website', label: ['website', 'web'] },
        cust: { name: 'Bảng khách hàng', label: ['khach hang', 'customer'] },
        ord: { name: 'Bảng đơn hàng', label: ['don hang', 'order'] },
        dwh: { name: 'Kho dữ liệu', label: K.dwh },
      },
      edges: [['crm', 'cust'], ['web', 'ord'], ['cust', 'dwh'], ['ord', 'dwh']],
      flow: 'LR',
      noCrossing: true,
    },
    hints: ['Hai khối nguồn ở bên trái, hai bảng ở giữa: đổi chỗ hai bảng (hoặc hai nguồn) cho cùng hàng với nhau.'],
    explain: 'Thứ tự trên dưới của cột sau nên theo thứ tự của cột trước. Đó cũng là cách các công cụ tự xếp sơ đồ (Mermaid, draw.io) giảm đường cắt.',
  },
  {
    slug: 'dg-frames',
    type: 'draw',
    title: 'Nhóm khối vào khung',
    level: 'medium',
    skills: ['khung nhóm', 'ranh giới'],
    prompt: 'Thêm hai **khung nhóm**: khung **Nguồn** chứa *Ứng dụng bán hàng* và *Tệp Excel kế hoạch*; khung **Phân tích** chứa *Kho dữ liệu* và *Báo cáo Power BI*. Khối thuộc khung khi tâm của nó nằm trong khung.',
    starter: `flowchart LR
    app[Ứng dụng bán hàng]:::app --> dwh[Kho dữ liệu]:::warehouse
    xls[Tệp Excel kế hoạch]:::file --> dwh
    dwh --> rpt[Báo cáo Power BI]:::report`,
    solution: `flowchart LR
    subgraph src[Nguồn]
        app[Ứng dụng bán hàng]:::app
        xls[Tệp Excel kế hoạch]:::file
    end
    subgraph ana[Phân tích]
        dwh[Kho dữ liệu]:::warehouse
        rpt[Báo cáo Power BI]:::report
    end
    app --> dwh
    xls --> dwh
    dwh --> rpt`,
    check: {
      nodes: {
        fsrc: { name: 'Nguồn', label: ['nguon'], kind: 'group' },
        fana: { name: 'Phân tích', label: ['phan tich'], kind: 'group' },
        app: { name: 'Ứng dụng bán hàng', label: ['ung dung'], in: 'fsrc' },
        xls: { name: 'Tệp Excel kế hoạch', label: ['excel', 'ke hoach'], in: 'fsrc' },
        dwh: { name: 'Kho dữ liệu', label: K.dwh, in: 'fana' },
        rpt: { name: 'Báo cáo Power BI', label: K.report, in: 'fana' },
      },
      edges: [['app', 'dwh'], ['xls', 'dwh'], ['dwh', 'rpt']],
    },
    reject: [
      `flowchart LR
    subgraph src[Nguồn]
        app[Ứng dụng bán hàng]:::app
        xls[Tệp Excel kế hoạch]:::file
        dwh[Kho dữ liệu]:::warehouse
    end
    subgraph ana[Phân tích]
        rpt[Báo cáo Power BI]:::report
    end
    app --> dwh
    xls --> dwh
    dwh --> rpt`,
    ],
    hints: ['Khung nhóm nằm ở mục **Khung và chữ** của cột hình. Thêm khung, đổi tên, rồi kéo góc dưới phải để chỉnh cỡ.', 'Kéo khung qua là các khối bên trong đi theo; muốn đưa khối vào khung thì kéo khối vào.'],
    explain: 'Khung gom các khối cùng vai trò (nguồn, xử lý, phục vụ) hoặc cùng chỗ đặt (tại công ty, trên đám mây). Người xem đọc khung trước, rồi mới đọc từng khối.',
  },
  // ---------------------------------------------------------------- Mermaid
  {
    slug: 'mm-first',
    type: 'mermaid',
    title: 'Mermaid đầu tiên',
    level: 'easy',
    skills: ['flowchart', 'mũi tên'],
    prompt: 'Viết flowchart Mermaid **chiều trái sang phải** gồm ba bước nối nhau: **Đơn hàng mới → Kiểm tra tồn kho → Giao hàng**.',
    starter: `flowchart LR
    A[Đơn hàng mới]
`,
    solution: `flowchart LR
    A[Đơn hàng mới] --> B[Kiểm tra tồn kho] --> C[Giao hàng]`,
    check: {
      nodes: {
        a: { name: 'Đơn hàng mới', label: ['don hang moi'] },
        b: { name: 'Kiểm tra tồn kho', label: ['kiem tra'] },
        c: { name: 'Giao hàng', label: ['giao hang'] },
      },
      edges: [['a', 'b'], ['b', 'c']],
      direction: 'LR',
    },
    accept: [`flowchart LR
    A[Đơn hàng mới]
    B[Kiểm tra tồn kho]
    C[Giao hàng]
    A --> B
    B --> C`],
    reject: [`flowchart TB
    A[Đơn hàng mới] --> B[Kiểm tra tồn kho] --> C[Giao hàng]`, `flowchart LR
    A[Đơn hàng mới] --> B[Kiểm tra tồn kho]
    C[Giao hàng]`],
    hints: ['Mỗi khối là `mã[chữ hiện ra]`; mũi tên là `-->`.', 'Có thể viết nối liền: `A --> B --> C`.'],
    explain: 'Mã khối (A, B, C) chỉ để nối; chữ trong ngoặc vuông mới là thứ hiện ra. Đặt mã ngắn, có nghĩa thì sơ đồ dài vẫn dễ sửa.',
  },
  {
    slug: 'mm-subgraph',
    type: 'mermaid',
    title: 'Khung nhóm bằng subgraph',
    level: 'medium',
    skills: ['subgraph', 'flowchart LR'],
    prompt: 'Viết flowchart LR: khung **Nguồn** (subgraph) chứa **CRM** và **Website**; cả hai đổ vào **Kho dữ liệu** nằm ngoài khung.',
    starter: `flowchart LR
    crm[CRM]
    web[Website]
    dwh[Kho dữ liệu]
`,
    solution: `flowchart LR
    subgraph src[Nguồn]
        crm[CRM]
        web[Website]
    end
    crm --> dwh[Kho dữ liệu]
    web --> dwh`,
    check: {
      nodes: {
        f: { name: 'Nguồn', label: ['nguon'], kind: 'group' },
        crm: { name: 'CRM', label: ['crm'], in: 'f' },
        web: { name: 'Website', label: ['website', 'web'], in: 'f' },
        dwh: { name: 'Kho dữ liệu', label: K.dwh },
      },
      edges: [['crm', 'dwh'], ['web', 'dwh']],
      direction: 'LR',
    },
    accept: [`flowchart LR
    subgraph Nguồn
        crm[CRM] & web[Website]
    end
    crm & web --> dwh[(Kho dữ liệu)]`],
    reject: [`flowchart LR
    subgraph src[Nguồn]
        crm[CRM]
    end
    web[Website]
    crm --> dwh[Kho dữ liệu]
    web --> dwh`],
    hints: ['`subgraph src[Nguồn]` mở khung, `end` đóng khung; khối khai báo ở giữa thuộc khung.', 'Khai báo khối trong khung trước, nối mũi tên sau.'],
    explain: 'Khối được khai báo lần đầu ở đâu thì thuộc khung đó. Viết khối trong khung trước rồi mới nối là cách an toàn nhất.',
  },
  {
    slug: 'mm-kinds',
    type: 'mermaid',
    title: 'Đặt loại hình bằng :::',
    level: 'medium',
    skills: [':::class', 'hình trụ'],
    prompt: 'Code sẵn vẽ đúng luồng nhưng mọi khối là hình chữ nhật. Sửa để: **Ứng dụng bán hàng** là `:::app`, **Hàng đợi sự kiện** là `:::queue`, **Xử lý luồng** là `:::etl`, **CSDL đơn hàng** là hình trụ (cú pháp `[( ... )]`), **Dashboard** là `:::report`.',
    starter: `flowchart LR
    app[Ứng dụng bán hàng] --> q[Hàng đợi sự kiện]
    q --> proc[Xử lý luồng]
    proc --> db[CSDL đơn hàng]
    db --> rpt[Dashboard]
`,
    solution: `flowchart LR
    app[Ứng dụng bán hàng]:::app --> q[Hàng đợi sự kiện]:::queue
    q --> proc[Xử lý luồng]:::etl
    proc --> db[(CSDL đơn hàng)]
    db --> rpt[Dashboard]:::report`,
    check: {
      nodes: {
        app: { name: 'Ứng dụng bán hàng', label: ['ung dung'], kind: 'app' },
        q: { name: 'Hàng đợi sự kiện', label: ['hang doi'], kind: 'queue' },
        proc: { name: 'Xử lý luồng', label: ['xu ly'], kind: 'etl' },
        db: { name: 'CSDL đơn hàng', label: ['csdl'], kind: 'database' },
        rpt: { name: 'Dashboard', label: K.report, kind: 'report' },
      },
      edges: [['app', 'q'], ['q', 'proc'], ['proc', 'db'], ['db', 'rpt']],
      direction: 'LR',
    },
    accept: [`flowchart LR
    app[Ứng dụng bán hàng] --> q[Hàng đợi sự kiện] --> proc[Xử lý luồng] --> db[(CSDL đơn hàng)] --> rpt[Dashboard]
    class app app
    class q queue
    class proc etl
    class rpt report`],
    reject: [`flowchart LR
    app[Ứng dụng bán hàng]:::app --> q[Hàng đợi sự kiện]:::queue
    q --> proc[Xử lý luồng]:::etl
    proc --> db[CSDL đơn hàng]
    db --> rpt[Dashboard]:::report`],
    hints: ['Gắn `:::tên` ngay sau dấu đóng ngoặc của khối, không có dấu cách: `q[Hàng đợi sự kiện]:::queue`.', 'Hình trụ (cơ sở dữ liệu) là cú pháp gốc của Mermaid: `db[(CSDL đơn hàng)]`.'],
    explain: 'Với Mermaid gốc, `:::queue` chỉ là tên lớp để tô màu (định nghĩa bằng classDef). Trang này dùng chính tên lớp đó để chọn hình, nên code vẫn hợp lệ khi dán lên GitHub.',
  },
  // ---------------------------------------------------------------- lưu đồ
  {
    slug: 'dg-order-flow',
    type: 'draw',
    title: 'Lưu đồ xử lý đơn hàng',
    level: 'medium',
    skills: ['lưu đồ', 'quyết định', 'nhãn nhánh'],
    prompt: 'Vẽ lưu đồ:\n\n1. **Nhận đơn** (hình bắt đầu / kết thúc)\n2. **Kiểm tra tồn kho** (bước xử lý)\n3. **Còn hàng?** (quyết định)\n4. Nhánh **Có** → **Đóng gói và giao**; nhánh **Không** → **Báo khách hết hàng**\n5. Cả hai nhánh cùng tới **Kết thúc** (hình bắt đầu / kết thúc)\n\nHai mũi tên ra từ khối quyết định phải có nhãn *Có* và *Không*.',
    starter: '',
    solution: `flowchart TB
    s([Nhận đơn]) --> k[Kiểm tra tồn kho] --> d{Còn hàng?}
    d -->|Có| g[Đóng gói và giao]
    d -->|Không| b[Báo khách hết hàng]
    g --> e([Kết thúc])
    b --> e`,
    check: {
      nodes: {
        s: { name: 'Nhận đơn', label: ['nhan don'], kind: 'start' },
        k: { name: 'Kiểm tra tồn kho', label: ['kiem tra'], kind: 'process' },
        d: { name: 'Còn hàng?', label: ['con hang'], kind: 'decision' },
        g: { name: 'Đóng gói và giao', label: ['dong goi', 'giao'], kind: 'process' },
        b: { name: 'Báo khách hết hàng', label: ['bao khach', 'het hang'], kind: ['process', 'document'] },
        e: { name: 'Kết thúc', label: ['ket thuc'], kind: 'start' },
      },
      edges: [['s', 'k'], ['k', 'd'], { from: 'd', to: 'g', label: ['co', 'yes'] }, { from: 'd', to: 'b', label: ['khong', 'no'] }, ['g', 'e'], ['b', 'e']],
    },
    reject: [`flowchart TB
    s([Nhận đơn]) --> k[Kiểm tra tồn kho] --> d{Còn hàng?}
    d --> g[Đóng gói và giao]
    d --> b[Báo khách hết hàng]
    g --> e([Kết thúc])
    b --> e`, `flowchart TB
    s[Nhận đơn] --> k[Kiểm tra tồn kho] --> d[Còn hàng?]
    d -->|Có| g[Đóng gói và giao]
    d -->|Không| b[Báo khách hết hàng]
    g --> e[Kết thúc]
    b --> e`],
    hints: ['Hình thoi nằm ở mục **Lưu đồ** (Quyết định); hình viên thuốc là Bắt đầu / kết thúc.', 'Nhấp đúp vào mũi tên để gõ nhãn *Có* hoặc *Không*.'],
    explain: 'Mỗi khối quyết định có ít nhất hai lối ra và lối nào cũng có nhãn. Thiếu nhãn là người đọc phải đoán nhánh nào là "có".',
  },
  {
    slug: 'mm-refund-flow',
    type: 'mermaid',
    title: 'Lưu đồ hoàn tiền bằng Mermaid',
    level: 'medium',
    skills: ['flowchart TB', 'quyết định', 'nhãn nhánh'],
    prompt: 'Viết flowchart **từ trên xuống** (`TB`): **Khách yêu cầu hoàn tiền** (hình bắt đầu, cú pháp `([ ])`) → **Trong 7 ngày?** (quyết định, cú pháp `{ }`). Nhánh **Có** → **Hoàn tiền**; nhánh **Không** → **Từ chối và giải thích**.',
    starter: `flowchart TB
    s([Khách yêu cầu hoàn tiền])
`,
    solution: `flowchart TB
    s([Khách yêu cầu hoàn tiền]) --> d{Trong 7 ngày?}
    d -->|Có| r[Hoàn tiền]
    d -->|Không| x[Từ chối và giải thích]`,
    check: {
      nodes: {
        s: { name: 'Khách yêu cầu hoàn tiền', label: ['yeu cau'], kind: 'start' },
        d: { name: 'Trong 7 ngày?', label: ['7 ngay'], kind: 'decision' },
        r: { name: 'Hoàn tiền', label: ['hoan tien'], kind: 'process' },
        x: { name: 'Từ chối', label: ['tu choi'], kind: 'process' },
      },
      edges: [['s', 'd'], { from: 'd', to: 'r', label: ['co', 'yes'] }, { from: 'd', to: 'x', label: ['khong', 'no'] }],
      direction: 'TB',
    },
    accept: [`flowchart TD
    s([Khách yêu cầu hoàn tiền]) --> d{Trong 7 ngày?}
    d -- Có --> r[Hoàn tiền]
    d -- Không --> x[Từ chối và giải thích]`],
    reject: [`flowchart TB
    s([Khách yêu cầu hoàn tiền]) --> d[Trong 7 ngày?]
    d -->|Có| r[Hoàn tiền]
    d -->|Không| x[Từ chối và giải thích]`],
    hints: ['Nhãn trên mũi tên: `d -->|Có| r` hoặc `d -- Có --> r`.', 'Chú ý khối "Hoàn tiền" không chứa chữ "hoàn tiền" ở khối đầu tiên? Có chứa, nên mỗi khối cần mã riêng và nối đúng mã.'],
    explain: '`TD` và `TB` là một: từ trên xuống. Lưu đồ quy trình hay dùng chiều dọc; luồng dữ liệu hay dùng chiều ngang.',
  },
  {
    slug: 'dg-decision-labels',
    type: 'draw',
    title: 'Thêm nhãn cho nhánh quyết định',
    level: 'easy',
    skills: ['nhãn mũi tên', 'quyết định'],
    prompt: 'Lưu đồ kiểm tra tệp dữ liệu có khối quyết định **Dữ liệu hợp lệ?** nhưng hai mũi tên ra chưa có nhãn. Thêm nhãn **Có** cho nhánh tới *Nạp vào kho*, nhãn **Không** cho nhánh tới *Ghi log lỗi*.',
    starter: `flowchart LR
    r([Nhận tệp hằng ngày]) --> v[Kiểm tra cột và kiểu]
    v --> d{Dữ liệu hợp lệ?}
    d --> l[Nạp vào kho]
    d --> e[Ghi log lỗi và báo nhóm]`,
    solution: `flowchart LR
    r([Nhận tệp hằng ngày]) --> v[Kiểm tra cột và kiểu]
    v --> d{Dữ liệu hợp lệ?}
    d -->|Có| l[Nạp vào kho]
    d -->|Không| e[Ghi log lỗi và báo nhóm]`,
    check: {
      nodes: {
        d: { name: 'Dữ liệu hợp lệ?', label: ['hop le'], kind: 'decision' },
        l: { name: 'Nạp vào kho', label: ['nap vao kho'] },
        e: { name: 'Ghi log lỗi', label: ['log loi', 'ghi log'] },
      },
      edges: [{ from: 'd', to: 'l', label: ['co', 'yes'] }, { from: 'd', to: 'e', label: ['khong', 'no'] }],
    },
    reject: [`flowchart LR
    r([Nhận tệp hằng ngày]) --> v[Kiểm tra cột và kiểu]
    v --> d{Dữ liệu hợp lệ?}
    d -->|Không| l[Nạp vào kho]
    d -->|Có| e[Ghi log lỗi và báo nhóm]`],
    hints: ['Nhấp đúp vào mũi tên, gõ nhãn rồi Enter.'],
    explain: 'Nhãn nhánh là câu trả lời cho câu hỏi trong khối thoi, nên câu hỏi nên viết dạng có/không.',
  },
  // ---------------------------------------------------------------- ERD
  {
    slug: 'dg-star-schema',
    type: 'draw',
    title: 'Nối quan hệ cho star schema',
    level: 'medium',
    skills: ['ERD', 'star schema', '1 - nhiều'],
    prompt: 'Bốn bảng của mô hình bán hàng đã có sẵn. Nối **Product**, **Customer**, **Date** tới **Sales** bằng quan hệ ERD **1 - nhiều**: phía bảng chiều là *1*, phía Sales là *nhiều*.',
    starter: STAR_TABLES,
    solution: `erDiagram
    Product ||--o{ Sales : ""
    Customer ||--o{ Sales : ""
    Date ||--o{ Sales : ""
    Product {
        int ProductKey PK
    }
    Customer {
        int CustomerKey PK
    }
    Date {
        date Date PK
    }
    Sales {
        int ProductKey FK
    }`,
    check: STAR_CHECK,
    reject: [`erDiagram
    Product ||--o{ Sales : ""
    Customer ||--o{ Sales : ""
    Sales ||--o{ Date : ""`],
    hints: ['Kéo từ chấm tròn của bảng chiều sang bảng Sales: trang tự đặt phía đầu là 1, phía cuối là nhiều.', 'Nối nhầm chiều thì chọn đường nối, bấm **Đảo chiều**.'],
    explain: 'Star schema: bảng fact ở giữa, các bảng chiều quanh nó, mỗi quan hệ là 1 (chiều) - nhiều (fact). Power BI lọc theo chiều từ phía 1 sang phía nhiều.',
  },
  {
    slug: 'mm-er-orders',
    type: 'mermaid',
    title: 'erDiagram cho đơn hàng nhiều dòng',
    level: 'hard',
    skills: ['erDiagram', 'quan hệ', 'PK FK'],
    prompt: 'Viết `erDiagram` cho 4 bảng: **Customer**, **Orders**, **OrderLine**, **Product**. Một khách có nhiều đơn; một đơn có nhiều dòng; một sản phẩm nằm trong nhiều dòng. Mỗi quan hệ là 1 - nhiều (ký hiệu `||--o{`).',
    starter: `erDiagram
    Customer ||--o{ Orders : "đặt"
`,
    solution: `erDiagram
    Customer ||--o{ Orders : "đặt"
    Orders ||--o{ OrderLine : "gồm"
    Product ||--o{ OrderLine : "nằm trong"
    Customer {
        int CustomerKey PK
        string CustomerName
    }
    Orders {
        int OrderID PK
        int CustomerKey FK
        date OrderDate
    }
    OrderLine {
        int OrderID FK
        int ProductKey FK
        int Quantity
    }
    Product {
        int ProductKey PK
        string ProductName
    }`,
    check: {
      nodes: {
        cust: { name: 'Customer', label: ['customer', 'khach'], kind: 'entity' },
        ord: { name: 'Orders', label: ['orders', 'don hang'], kind: 'entity' },
        line: { name: 'OrderLine', label: ['orderline', 'order line', 'dong don'], kind: 'entity' },
        prod: { name: 'Product', label: ['product', 'san pham'], kind: 'entity' },
      },
      edges: [
        { from: 'cust', to: 'ord', card: ['one', 'many'] },
        { from: 'ord', to: 'line', card: ['one', 'many'] },
        { from: 'prod', to: 'line', card: ['one', 'many'] },
      ],
      exact: true,
    },
    accept: [`erDiagram
    Customer ||--o{ Orders : places
    OrderLine }o--|| Orders : "thuộc"
    OrderLine }o--|| Product : "là"`],
    reject: [`erDiagram
    Customer ||--o{ Orders : "đặt"
    Orders ||--o{ OrderLine : "gồm"
    Product ||--o{ Orders : "nằm trong"`, `erDiagram
    Customer ||--o{ Orders : "đặt"
    Orders ||--|| OrderLine : "gồm"
    Product ||--o{ OrderLine : "nằm trong"`],
    hints: ['Dạng quan hệ: `A ||--o{ B : "nhãn"`; bên `||` là 1, bên `o{` là nhiều.', 'Product nối với OrderLine, không nối thẳng với Orders: một đơn có nhiều sản phẩm qua các dòng.'],
    explain: 'OrderLine là bảng nối giữa Orders và Product: quan hệ nhiều - nhiều được tách thành hai quan hệ 1 - nhiều. Đây cũng là cách bảng fact Sales nối nhiều chiều.',
  },
  {
    slug: 'dg-fix-cardinality',
    type: 'draw',
    title: 'Sửa quan hệ sai phía',
    level: 'medium',
    skills: ['ERD', 'phía 1 phía nhiều', 'sửa sơ đồ'],
    prompt: 'Star schema này có hai quan hệ sai: một quan hệ đặt Sales ở phía *1*, một quan hệ là *nhiều - nhiều*. Sửa để cả ba quan hệ đều là **1 (bảng chiều) - nhiều (Sales)**.',
    starter: `erDiagram
    Product ||--o{ Sales : ""
    Sales ||--o{ Customer : ""
    Date }o--o{ Sales : ""
    Product {
        int ProductKey PK
    }
    Customer {
        int CustomerKey PK
    }
    Sales {
        int ProductKey FK
        int CustomerKey FK
        date OrderDate FK
    }
    Date {
        date Date PK
    }
    %% @pos Product 40 40
    %% @pos Customer 40 240
    %% @pos Sales 340 130
    %% @pos Date 640 140`,
    solution: `erDiagram
    Product ||--o{ Sales : ""
    Customer ||--o{ Sales : ""
    Date ||--o{ Sales : ""
    Sales {
        int ProductKey FK
    }`,
    check: STAR_CHECK,
    hints: ['Chọn đường nối, ở bảng thuộc tính đặt **Phía** của từng bảng: bảng chiều là 1, Sales là Nhiều.', 'Mỗi giá trị khóa (ProductKey, CustomerKey, Date) chỉ có một dòng ở bảng chiều, nên bảng chiều là phía 1.'],
    explain: 'Quan hệ nhiều - nhiều giữa Date và Sales thường là dấu hiệu bảng Date có ngày bị trùng. Sửa dữ liệu cho cột khóa duy nhất trước, rồi mới sửa sơ đồ.',
  },
  // ---------------------------------------------------------------- luồng dữ liệu
  {
    slug: 'dg-lineage',
    type: 'draw',
    title: 'Lineage của chỉ số doanh thu thuần',
    level: 'medium',
    skills: ['lineage', 'luồng dữ liệu'],
    prompt: 'Vẽ đường đi của chỉ số **Doanh thu thuần** từ nguồn tới báo cáo, chiều **trái sang phải**:\n\n- Hai tệp nguồn **sales.csv** và **returns.csv** cùng vào **Staging**\n- Staging → bảng **fact_sales** trong kho → **Semantic model** → **Báo cáo doanh thu**',
    starter: '',
    solution: `flowchart LR
    s1[sales.csv]:::file --> stg[Staging]:::etl
    s2[returns.csv]:::file --> stg
    stg --> f[fact_sales]:::warehouse
    f --> m[Semantic model]:::model
    m --> r[Báo cáo doanh thu]:::report`,
    check: {
      nodes: {
        s1: { name: 'sales.csv', label: ['sales.csv', 'sales csv'], kind: ['file', 'database'] },
        s2: { name: 'returns.csv', label: ['returns', 'tra hang'], kind: ['file', 'database'] },
        stg: { name: 'Staging', label: ['staging', 'stg'] },
        f: { name: 'fact_sales', label: ['fact'], kind: ['warehouse', 'database', 'entity'] },
        m: { name: 'Semantic model', label: ['model', 'mo hinh'], kind: 'model' },
        r: { name: 'Báo cáo doanh thu', label: K.report, kind: 'report' },
      },
      edges: [['s1', 'stg'], ['s2', 'stg'], ['stg', 'f'], ['f', 'm'], ['m', 'r']],
      flow: 'LR',
    },
    reject: [`flowchart LR
    s1[sales.csv]:::file --> stg[Staging]:::etl
    s2[returns.csv]:::file --> f[fact_sales]:::warehouse
    stg --> f
    f --> m[Semantic model]:::model
    m --> r[Báo cáo doanh thu]:::report`],
    hints: ['Tên khối "fact_sales" dùng hình Kho dữ liệu; "Semantic model" có hình riêng ở mục Dữ liệu.', 'Kéo khung chọn cả hàng rồi dùng nút căn hàng cho thẳng.'],
    explain: 'Lineage trả lời câu hỏi "số này từ đâu ra": khi báo cáo sai, đi ngược theo mũi tên là tìm được chỗ cần kiểm tra.',
  },
  {
    slug: 'mm-airflow-dag',
    type: 'mermaid',
    title: 'DAG Airflow bằng Mermaid',
    level: 'medium',
    skills: ['DAG', 'chạy song song', 'gộp nhánh'],
    prompt: 'Vẽ DAG chiều **LR** với các task (dùng đúng tên task làm chữ trong khối):\n\n- `extract_orders` và `extract_customers` chạy song song\n- cả hai xong thì chạy `build_fact_sales`\n- sau đó `quality_check`, rồi `refresh_dataset`',
    starter: `flowchart LR
    eo[extract_orders]
`,
    solution: `flowchart LR
    eo[extract_orders] --> b[build_fact_sales]
    ec[extract_customers] --> b
    b --> q[quality_check] --> r[refresh_dataset]`,
    check: {
      nodes: {
        eo: { name: 'extract_orders', label: ['extract orders'] },
        ec: { name: 'extract_customers', label: ['extract customers'] },
        b: { name: 'build_fact_sales', label: ['build fact sales', 'build'] },
        q: { name: 'quality_check', label: ['quality check'] },
        r: { name: 'refresh_dataset', label: ['refresh dataset', 'refresh'] },
      },
      edges: [['eo', 'b'], ['ec', 'b'], ['b', 'q'], ['q', 'r']],
      exact: true,
      direction: 'LR',
    },
    accept: [`flowchart LR
    eo[extract_orders] & ec[extract_customers] --> b[build_fact_sales] --> q[quality_check] --> r[refresh_dataset]`],
    reject: [`flowchart LR
    eo[extract_orders] --> ec[extract_customers] --> b[build_fact_sales] --> q[quality_check] --> r[refresh_dataset]`],
    hints: ['Hai task song song là hai mũi tên cùng đi vào `build_fact_sales`.', 'Cú pháp gọn: `eo & ec --> b`.'],
    explain: 'Trong Airflow, đoạn này là `[extract_orders, extract_customers] >> build_fact_sales >> quality_check >> refresh_dataset`. Sơ đồ và code nói cùng một điều.',
  },
  {
    slug: 'dg-missing-staging',
    type: 'draw',
    title: 'Chen staging và kho vào giữa',
    level: 'medium',
    skills: ['luồng dữ liệu', 'tầng dữ liệu', 'sửa sơ đồ'],
    prompt: 'Báo cáo đang đọc thẳng CSDL bán hàng, làm hệ thống bán hàng chậm mỗi lần làm mới. Sửa sơ đồ thành **CSDL bán hàng → Staging → Kho dữ liệu → Báo cáo doanh thu** và **bỏ mũi tên đi thẳng** từ CSDL tới báo cáo.',
    starter: `flowchart LR
    db[(CSDL bán hàng)] --> rpt[Báo cáo doanh thu]:::report
    stg[Staging]:::etl
    dwh[Kho dữ liệu]:::warehouse
    %% @pos db 40 60
    %% @pos rpt 760 60
    %% @pos stg 280 200
    %% @pos dwh 520 200`,
    solution: `flowchart LR
    db[(CSDL bán hàng)] --> stg[Staging]:::etl --> dwh[Kho dữ liệu]:::warehouse --> rpt[Báo cáo doanh thu]:::report`,
    check: {
      nodes: {
        db: { name: 'CSDL bán hàng', label: ['csdl'], kind: 'database' },
        stg: { name: 'Staging', label: ['staging'] },
        dwh: { name: 'Kho dữ liệu', label: K.dwh },
        rpt: { name: 'Báo cáo doanh thu', label: K.report, kind: 'report' },
      },
      edges: [['db', 'stg'], ['stg', 'dwh'], ['dwh', 'rpt']],
      exact: true,
    },
    reject: [`flowchart LR
    db[(CSDL bán hàng)] --> stg[Staging]:::etl --> dwh[Kho dữ liệu]:::warehouse --> rpt[Báo cáo doanh thu]:::report
    db --> rpt`],
    hints: ['Chọn mũi tên CSDL → Báo cáo rồi bấm Delete.'],
    explain: 'Tách tầng staging và kho giúp hệ thống nguồn chỉ bị đọc một lần mỗi ngày, còn báo cáo đọc từ kho bao nhiêu lần cũng được.',
  },
  // ---------------------------------------------------------------- kiến trúc pipeline
  {
    slug: 'dg-medallion',
    type: 'draw',
    title: 'Kiến trúc medallion: Bronze, Silver, Gold',
    level: 'hard',
    skills: ['medallion', 'khung nhóm', 'lakehouse'],
    prompt: 'Các khối của pipeline đã có. Thêm ba **khung**: **Bronze** chứa *Dữ liệu thô*, **Silver** chứa *Dữ liệu đã làm sạch*, **Gold** chứa *Bảng tổng hợp doanh thu*. Ứng dụng bán hàng và Dashboard nằm ngoài các khung. Luồng đi từ trái sang phải.',
    starter: `flowchart LR
    app[Ứng dụng bán hàng]:::app --> raw[Dữ liệu thô]:::lake
    raw --> clean[Dữ liệu đã làm sạch]:::lake
    clean --> agg[Bảng tổng hợp doanh thu]:::warehouse
    agg --> rpt[Dashboard]:::report`,
    solution: `flowchart LR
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
    app --> raw --> clean --> agg --> rpt`,
    check: {
      nodes: {
        fb: { name: 'Bronze', label: ['bronze'], kind: 'group' },
        fs: { name: 'Silver', label: ['silver'], kind: 'group' },
        fg: { name: 'Gold', label: ['gold'], kind: 'group' },
        app: { name: 'Ứng dụng bán hàng', label: ['ung dung'] },
        raw: { name: 'Dữ liệu thô', label: ['tho'], in: 'fb' },
        clean: { name: 'Dữ liệu đã làm sạch', label: ['lam sach'], in: 'fs' },
        agg: { name: 'Bảng tổng hợp doanh thu', label: ['tong hop'], in: 'fg' },
        rpt: { name: 'Dashboard', label: K.report },
      },
      edges: [['app', 'raw'], ['raw', 'clean'], ['clean', 'agg'], ['agg', 'rpt']],
      flow: 'LR',
    },
    reject: [`flowchart LR
    app[Ứng dụng bán hàng]:::app
    subgraph b[Bronze]
        raw[Dữ liệu thô]:::lake
        clean[Dữ liệu đã làm sạch]:::lake
    end
    subgraph g[Gold]
        agg[Bảng tổng hợp doanh thu]:::warehouse
    end
    rpt[Dashboard]:::report
    app --> raw --> clean --> agg --> rpt`],
    hints: ['Thêm một khung, đổi tên thành Bronze, kéo góc để vừa một khối, rồi bấm Ctrl+D hai lần để có thêm hai khung cùng cỡ.', 'Cần chỗ trống thì kéo Dashboard sang phải trước.'],
    explain: 'Medallion chia dữ liệu theo độ tin cậy: Bronze giữ nguyên bản gốc (để chạy lại khi cần), Silver đã làm sạch và chuẩn hóa, Gold là bảng phục vụ báo cáo.',
  },
  {
    slug: 'dg-elt-order',
    type: 'draw',
    title: 'Đổi ETL thành ELT',
    level: 'medium',
    skills: ['ETL', 'ELT', 'sửa sơ đồ'],
    prompt: 'Sơ đồ đang là **ETL**: biến đổi xong mới nạp vào kho. Đổi thành **ELT**: **Ứng dụng bán hàng → Vùng thô → Biến đổi bằng SQL → Kho dữ liệu → Báo cáo**. Không giữ mũi tên cũ đi thẳng từ ứng dụng tới bước biến đổi.',
    starter: `flowchart LR
    app[Ứng dụng bán hàng]:::app --> tf[Biến đổi bằng SQL]:::etl
    tf --> dwh[Kho dữ liệu]:::warehouse
    dwh --> rpt[Báo cáo]:::report
    raw[Vùng thô]:::lake
    %% @pos app 40 60
    %% @pos tf 280 60
    %% @pos dwh 520 60
    %% @pos rpt 760 60
    %% @pos raw 160 200`,
    solution: `flowchart LR
    app[Ứng dụng bán hàng]:::app --> raw[Vùng thô]:::lake --> tf[Biến đổi bằng SQL]:::etl --> dwh[Kho dữ liệu]:::warehouse --> rpt[Báo cáo]:::report`,
    check: {
      nodes: {
        app: { name: 'Ứng dụng bán hàng', label: ['ung dung'] },
        raw: { name: 'Vùng thô', label: ['vung tho', 'raw'] },
        tf: { name: 'Biến đổi bằng SQL', label: ['bien doi', 'transform'] },
        dwh: { name: 'Kho dữ liệu', label: K.dwh },
        rpt: { name: 'Báo cáo', label: K.report },
      },
      edges: [['app', 'raw'], ['raw', 'tf'], ['tf', 'dwh'], ['dwh', 'rpt']],
      exact: true,
    },
    reject: [`flowchart LR
    app[Ứng dụng bán hàng]:::app --> raw[Vùng thô]:::lake --> tf[Biến đổi bằng SQL]:::etl --> dwh[Kho dữ liệu]:::warehouse --> rpt[Báo cáo]:::report
    app --> tf`],
    hints: ['Xóa mũi tên Ứng dụng → Biến đổi, rồi nối Ứng dụng → Vùng thô → Biến đổi.'],
    explain: 'ELT nạp nguyên dữ liệu trước rồi biến đổi bên trong nền tảng (SQL, dbt). Lợi: bản gốc luôn còn, đổi logic thì chạy lại từ vùng thô mà không phải kéo lại từ nguồn.',
  },
  {
    slug: 'mm-streaming',
    type: 'mermaid',
    title: 'Hai đường: luồng thời gian thực và theo lô',
    level: 'hard',
    skills: ['streaming', 'batch', 'hàng đợi'],
    prompt: 'Viết flowchart **LR**. Sự kiện từ **Ứng dụng bán hàng** (`:::app`) vào **Hàng đợi sự kiện** (`:::queue`). Từ hàng đợi chia hai đường:\n\n- **Xử lý luồng** (`:::etl`) → **Dashboard thời gian thực** (`:::report`)\n- **Data lake** (`:::lake`) → **Xử lý theo lô** (`:::etl`) → **Kho dữ liệu** (`:::warehouse`) → **Báo cáo hằng ngày** (`:::report`)',
    starter: `flowchart LR
    app[Ứng dụng bán hàng]:::app --> q[Hàng đợi sự kiện]:::queue
`,
    solution: `flowchart LR
    app[Ứng dụng bán hàng]:::app --> q[Hàng đợi sự kiện]:::queue
    q --> sp[Xử lý luồng]:::etl --> rt[Dashboard thời gian thực]:::report
    q --> lake[Data lake]:::lake --> bp[Xử lý theo lô]:::etl --> dwh[Kho dữ liệu]:::warehouse --> daily[Báo cáo hằng ngày]:::report`,
    check: {
      nodes: {
        app: { name: 'Ứng dụng bán hàng', label: ['ung dung'], kind: 'app' },
        q: { name: 'Hàng đợi sự kiện', label: ['hang doi'], kind: 'queue' },
        sp: { name: 'Xử lý luồng', label: ['xu ly luong', 'stream'], kind: 'etl' },
        rt: { name: 'Dashboard thời gian thực', label: ['thoi gian thuc', 'real'], kind: 'report' },
        lake: { name: 'Data lake', label: ['lake'], kind: 'lake' },
        bp: { name: 'Xử lý theo lô', label: ['theo lo', 'batch'], kind: 'etl' },
        dwh: { name: 'Kho dữ liệu', label: K.dwh, kind: ['warehouse', 'database'] },
        daily: { name: 'Báo cáo hằng ngày', label: ['hang ngay', 'daily'], kind: 'report' },
      },
      edges: [['app', 'q'], ['q', 'sp'], ['sp', 'rt'], ['q', 'lake'], ['lake', 'bp'], ['bp', 'dwh'], ['dwh', 'daily']],
      direction: 'LR',
    },
    reject: [`flowchart LR
    app[Ứng dụng bán hàng]:::app --> q[Hàng đợi sự kiện]:::queue
    q --> sp[Xử lý luồng]:::etl --> rt[Dashboard thời gian thực]:::report
    sp --> lake[Data lake]:::lake --> bp[Xử lý theo lô]:::etl --> dwh[Kho dữ liệu]:::warehouse --> daily[Báo cáo hằng ngày]:::report`],
    hints: ['Hai mũi tên cùng đi ra từ `q`: một tới xử lý luồng, một tới data lake.', 'Có thể viết mỗi đường trên một dòng, nối liền bằng `-->`.'],
    explain: 'Đường luồng cho con số "ngay bây giờ" (đơn trong 5 phút qua), đường lô cho con số chuẩn đã đối soát. Hai đường cùng đọc một hàng đợi nên không phải lấy dữ liệu hai lần.',
  },
  // ---------------------------------------------------------------- giải pháp Power BI
  {
    slug: 'dg-gateway',
    type: 'draw',
    title: 'Đặt gateway đúng chỗ',
    level: 'medium',
    skills: ['gateway', 'ranh giới', 'Power BI Service'],
    prompt: 'Power BI Service trên đám mây cần **gateway cài trong mạng công ty** để đọc SQL Server nội bộ. Sơ đồ đang đặt gateway trên đám mây và vẽ SQL Server nối thẳng tới semantic model. Sửa: **gateway nằm trong khung "Tại công ty"**, luồng là **SQL Server → Gateway → Semantic model → Báo cáo → Người dùng**, bỏ mũi tên đi thẳng.',
    starter: `flowchart LR
    subgraph co[Tại công ty]
        db[(SQL Server)]
    end
    subgraph cloud[Đám mây Power BI Service]
        gw[Gateway]:::gateway
        m[Semantic model]:::model
        r[Báo cáo]:::report
    end
    u[Người dùng]:::user
    db --> m
    m --> r
    r --> u`,
    solution: `flowchart LR
    subgraph co[Tại công ty]
        db[(SQL Server)]
        gw[Gateway]:::gateway
    end
    subgraph cloud[Đám mây Power BI Service]
        m[Semantic model]:::model
        r[Báo cáo]:::report
    end
    u[Người dùng]:::user
    db --> gw --> m --> r --> u`,
    check: {
      nodes: {
        fco: { name: 'Tại công ty', label: ['cong ty', 'on prem', 'noi bo'], kind: 'group' },
        fcl: { name: 'Đám mây', label: ['dam may', 'cloud', 'service'], kind: 'group' },
        db: { name: 'SQL Server', label: ['sql server'], kind: 'database', in: 'fco' },
        gw: { name: 'Gateway', label: ['gateway'], kind: 'gateway', in: 'fco' },
        m: { name: 'Semantic model', label: ['model'], kind: 'model', in: 'fcl' },
        r: { name: 'Báo cáo', label: K.report, kind: 'report', in: 'fcl' },
        u: { name: 'Người dùng', label: ['nguoi dung', 'user'], kind: 'user' },
      },
      edges: [['db', 'gw'], ['gw', 'm'], ['m', 'r'], ['r', 'u']],
      exact: true,
    },
    reject: [`flowchart LR
    subgraph co[Tại công ty]
        db[(SQL Server)]
    end
    subgraph cloud[Đám mây Power BI Service]
        gw[Gateway]:::gateway
        m[Semantic model]:::model
        r[Báo cáo]:::report
    end
    u[Người dùng]:::user
    db --> gw --> m --> r --> u`],
    hints: ['Kéo khung "Tại công ty" to ra (góc dưới phải) rồi kéo Gateway vào.', 'Xóa mũi tên SQL Server → Semantic model, nối lại qua Gateway.'],
    explain: 'Gateway là phần mềm chạy trên máy trong mạng công ty, tự gọi ra ngoài tới Service; nhờ vậy không phải mở cổng cho SQL Server ra Internet.',
  },
  {
    slug: 'dg-ops',
    type: 'draw',
    title: 'Thêm phần vận hành: lịch chạy và cảnh báo',
    level: 'medium',
    skills: ['vận hành', 'nét đứt', 'giám sát'],
    prompt: 'Pipeline dữ liệu đã vẽ xong. Thêm phần vận hành:\n\n- **Airflow** (hình *điều phối*) với mũi tên **nét đứt** tới **Python ETL** (chạy job) và tới **Semantic model** (làm mới)\n- **Cảnh báo qua email** (hình *giám sát / cảnh báo*) với mũi tên **nét đứt** từ Airflow tới nó\n\nCác mũi tên dữ liệu có sẵn giữ **nét liền**.',
    starter: `flowchart LR
    src[(CSDL bán hàng)] --> py[Python ETL]:::notebook --> dwh[Kho dữ liệu]:::warehouse --> m[Semantic model]:::model --> r[Báo cáo]:::report`,
    solution: `flowchart LR
    src[(CSDL bán hàng)] --> py[Python ETL]:::notebook --> dwh[Kho dữ liệu]:::warehouse --> m[Semantic model]:::model --> r[Báo cáo]:::report
    af[Airflow]:::orchestrator -.-> py
    af -.->|làm mới| m
    af -.-> al[Cảnh báo qua email]:::monitor`,
    check: {
      nodes: {
        src: { name: 'CSDL bán hàng', label: ['csdl'] },
        py: { name: 'Python ETL', label: ['python', 'etl'] },
        dwh: { name: 'Kho dữ liệu', label: K.dwh },
        m: { name: 'Semantic model', label: ['model'] },
        r: { name: 'Báo cáo', label: K.report },
        af: { name: 'Airflow', label: ['airflow'], kind: 'orchestrator' },
        al: { name: 'Cảnh báo qua email', label: ['canh bao', 'email', 'alert'], kind: 'monitor' },
      },
      edges: [
        { from: 'src', to: 'py', dashed: false },
        { from: 'py', to: 'dwh', dashed: false },
        { from: 'dwh', to: 'm', dashed: false },
        { from: 'm', to: 'r', dashed: false },
        { from: 'af', to: 'py', dashed: true },
        { from: 'af', to: 'm', dashed: true },
        { from: 'af', to: 'al', dashed: true },
      ],
    },
    reject: [`flowchart LR
    src[(CSDL bán hàng)] --> py[Python ETL]:::notebook --> dwh[Kho dữ liệu]:::warehouse --> m[Semantic model]:::model --> r[Báo cáo]:::report
    af[Airflow]:::orchestrator --> py
    af --> m
    af --> al[Cảnh báo qua email]:::monitor`],
    hints: ['Hình điều phối và giám sát nằm ở mục **Hệ thống**.', 'Sau khi nối, chọn mũi tên và đặt **Nét: Đứt**. Chọn nhiều mũi tên bằng Shift + bấm rồi đổi từng cái.'],
    explain: 'Đặt phần vận hành cạnh luồng dữ liệu nhưng bằng nét đứt: người xem vẫn thấy dữ liệu đi đường nào, và biết ai ra lệnh, ai báo khi hỏng.',
  },
  {
    slug: 'dg-capstone',
    type: 'draw',
    title: 'Dự án: kiến trúc từ đầu tới cuối',
    level: 'hard',
    skills: ['kiến trúc', 'khung nhóm', 'bố cục', 'vận hành'],
    prompt: 'Vẽ kiến trúc cho portfolio, giống chuỗi các khóa đã học:\n\n- Khung **Nguồn**: **CSDL bán hàng** (cơ sở dữ liệu) và **Tệp Excel mục tiêu** (tệp)\n- Khung **Nền tảng dữ liệu**: **Python ETL** (Python / notebook) và **Kho dữ liệu**\n- Khung **Báo cáo**: **Semantic model** và **Dashboard Power BI**\n- Dữ liệu: cả hai nguồn → Python ETL → Kho → Semantic model → Dashboard\n- **Airflow** (điều phối, nằm ngoài các khung) nối **nét đứt** tới Python ETL\n\nLuồng dữ liệu đi **trái sang phải**, **không có mũi tên cắt nhau**.',
    starter: '',
    solution: `flowchart LR
    subgraph fs[Nguồn]
        db[(CSDL bán hàng)]
        xls[Tệp Excel mục tiêu]:::file
    end
    subgraph fp[Nền tảng dữ liệu]
        py[Python ETL]:::notebook
        dwh[Kho dữ liệu]:::warehouse
    end
    subgraph fr[Báo cáo]
        m[Semantic model]:::model
        r[Dashboard Power BI]:::report
    end
    af[Airflow]:::orchestrator
    db --> py
    xls --> py
    py --> dwh --> m --> r
    af -.-> py`,
    check: {
      nodes: {
        fs: { name: 'Nguồn', label: ['nguon'], kind: 'group' },
        fp: { name: 'Nền tảng dữ liệu', label: ['nen tang', 'platform'], kind: 'group' },
        fr: { name: 'Báo cáo', label: ['bao cao', 'report', 'phuc vu'], kind: 'group' },
        db: { name: 'CSDL bán hàng', label: ['csdl'], kind: 'database', in: 'fs' },
        xls: { name: 'Tệp Excel mục tiêu', label: ['excel', 'muc tieu'], kind: 'file', in: 'fs' },
        py: { name: 'Python ETL', label: ['python'], kind: ['notebook', 'etl'], in: 'fp' },
        dwh: { name: 'Kho dữ liệu', label: K.dwh, kind: ['warehouse', 'database'], in: 'fp' },
        m: { name: 'Semantic model', label: ['model'], kind: 'model', in: 'fr' },
        r: { name: 'Dashboard Power BI', label: ['dashboard', 'power bi'], kind: 'report', in: 'fr' },
        af: { name: 'Airflow', label: ['airflow'], kind: 'orchestrator' },
      },
      edges: [
        ['db', 'py'],
        ['xls', 'py'],
        ['py', 'dwh'],
        ['dwh', 'm'],
        ['m', 'r'],
        { from: 'af', to: 'py', dashed: true, back: true },
      ],
      flow: 'LR',
      noCrossing: true,
    },
    reject: [`flowchart LR
    subgraph fs[Nguồn]
        db[(CSDL bán hàng)]
        xls[Tệp Excel mục tiêu]:::file
    end
    subgraph fp[Nền tảng dữ liệu]
        py[Python ETL]:::notebook
        dwh[Kho dữ liệu]:::warehouse
    end
    subgraph fr[Báo cáo]
        m[Semantic model]:::model
        r[Dashboard Power BI]:::report
    end
    af[Airflow]:::orchestrator
    db --> py
    xls --> py
    py --> dwh --> m --> r
    af --> py`],
    hints: ['Làm từ trái sang phải: hai nguồn, rồi các khối xử lý, rồi báo cáo; cuối cùng mới vẽ khung bao quanh.', 'Airflow đặt phía trên hoặc dưới khung Nền tảng dữ liệu, mũi tên nét đứt chỉ xuống Python ETL.', 'Xong thì thử Xuất PNG: đây là hình bạn dùng được ngay cho README của portfolio.'],
    explain: 'Một sơ đồ kiến trúc tốt trả lời ba câu trong vài giây: dữ liệu từ đâu, đi qua đâu, ai xem. Khung trả lời "ở tầng nào", nét đứt trả lời "ai điều khiển".',
  },
];

export default exercises;
