// Power BI exercises for parts C (data model) and D (security), run on the DAX track's data.
// kind 'model': the learner edits relationships / column properties in Model view.
//   start, solution: lab states described for makeState() in lib/pbi/model.js
//   check: what is graded ('rels', 'sortBy', 'hidden', 'dateTable')
//   visuals: report visuals shown as "expected result" (from the solution model)
// kind 'rls': the learner adds a role in Manage roles; graded by the rows every test user sees.
//   role, users, solution: { roles: [...] }
// kind 'table': a DAX calculated table "Name = <table expression>", graded like a query result.

const SALES_DIMS = [
  { from: 'Sales[ProductKey]', to: 'Product[ProductKey]' },
  { from: 'Sales[CustomerKey]', to: 'Customer[CustomerKey]' },
  { from: 'Sales[OrderDate]', to: 'Date[Date]' },
];
const SHIP_MEASURE = "Doanh thu theo ngày giao = CALCULATE ( [Total Sales], USERELATIONSHIP ( Sales[ShipDate], 'Date'[Date] ) )";
const STAFF_USERS = ['lan@vidu.vn', 'minh@vidu.vn', 'hoa@vidu.vn', 'tuan@vidu.vn', 'khach@vidu.vn'];

export default [
  // =====================================================================================
  // C. Star schema and relationships
  // =====================================================================================
  {
    slug: 'model-connect-star',
    level: 'easy',
    kind: 'model',
    title: 'Nối bảng fact với ba dimension',
    skills: ['Model view', 'quan hệ một nhiều'],
    prompt: `Mô hình vừa nạp xong, chưa có quan hệ nào. Visual bên dưới vì thế cho cùng một con số ở mọi dòng.

Trong **Model view**, tạo ba quan hệ từ bảng fact \`Sales\` tới ba bảng dimension:

| Cột ở Sales | Nối tới |
|---|---|
| \`ProductKey\` | \`Product[ProductKey]\` |
| \`CustomerKey\` | \`Customer[CustomerKey]\` |
| \`OrderDate\` | \`Date[Date]\` |

Kéo một cột thả lên cột của bảng kia, hoặc bấm **Tạo quan hệ**.`,
    hints: [
      'Kéo cột ProductKey trong thẻ Sales, thả lên ProductKey của thẻ Product. Hộp thoại tự nhận ra Many to one (*:1).',
      'Giữ hướng lọc Single và để quan hệ active.',
    ],
    start: { rels: 'none' },
    solution: { rels: SALES_DIMS },
    check: ['rels'],
    visuals: [
      { rows: ['Product[Category]'], measure: '[Total Sales]' },
      { rows: ['Customer[Region]'], measure: '[Total Sales]' },
      { rows: ['Date[Year]'], measure: '[Total Sales]' },
    ],
    explain: `Quan hệ một nhiều (one-to-many) là xương sống của mô hình sao: phía **một** là bảng dimension có cột khóa duy nhất, phía **nhiều** là bảng fact có cột khóa ngoại lặp lại.

Bộ lọc đi theo mũi tên từ dimension sang fact: chọn ngành hàng "Điện tử" lọc Product, Product lọc tiếp các dòng Sales của sản phẩm điện tử. Không có quan hệ thì Product không lọc được Sales, nên ô nào cũng ra tổng doanh thu.`,
  },
  {
    slug: 'model-missing-rel',
    level: 'easy',
    kind: 'model',
    title: 'Con số giống nhau ở mọi dòng',
    skills: ['chẩn đoán mô hình', 'quan hệ'],
    prompt: `Một đồng nghiệp gửi bạn báo cáo: doanh thu theo **vùng** ra cùng một số ở cả ba vùng, trong khi doanh thu theo ngành hàng và theo năm thì bình thường.

Tìm nguyên nhân trong Model view và sửa để visual theo vùng ra đúng.`,
    hints: ['Vùng là cột của bảng Customer. Bảng Customer đang nối với bảng nào?', 'Thiếu quan hệ Sales[CustomerKey] → Customer[CustomerKey].'],
    start: { drop: [['Sales[CustomerKey]', 'Customer[CustomerKey]']] },
    solution: {},
    check: ['rels'],
    visuals: [
      { rows: ['Customer[Region]'], measure: '[Total Sales]' },
      { rows: ['Product[Category]'], measure: '[Total Sales]' },
    ],
    explain: 'Triệu chứng "mọi dòng bằng dòng Tổng" gần như luôn nghĩa là cột trên trục và measure nằm ở hai bảng không có đường lọc tới nhau: thiếu quan hệ, quan hệ inactive, hoặc hướng lọc ngược. Đây là thứ đầu tiên nên kiểm tra khi số liệu "đứng yên".',
  },
  {
    slug: 'model-wrong-key',
    level: 'medium',
    kind: 'model',
    title: 'Quan hệ nối nhầm cột',
    skills: ['quan hệ', 'kiểm tra khớp khóa'],
    prompt: `Doanh thu theo ngành hàng trông rất lạ: tổng các ngành nhỏ hơn hẳn dòng Tổng, và số liệu không khớp báo cáo của phòng bán hàng.

Có một quan hệ trong mô hình đang nối **nhầm cột**. Xóa nó và tạo lại cho đúng.`,
    hints: [
      'Bấm vào từng quan hệ (hoặc xem danh sách quan hệ) và đọc kỹ tên cột hai đầu.',
      'Khi tạo quan hệ, dòng "khớp X/Y dòng" là manh mối: nối đúng khóa thì mọi dòng Sales đều khớp.',
      'Product phải nối bằng Sales[ProductKey], không phải Sales[CustomerKey].',
    ],
    start: { drop: [['Sales[ProductKey]', 'Product[ProductKey]']], add: [{ from: 'Sales[CustomerKey]', to: 'Product[ProductKey]' }] },
    solution: {},
    check: ['rels'],
    visuals: [{ rows: ['Product[Category]'], measure: '[Total Sales]' }],
    explain: `Hai cột cùng kiểu số nguyên nên Power BI vẫn cho tạo quan hệ, nhưng mã khách 1 tới 32 bị hiểu thành mã sản phẩm 1 tới 32. Các dòng Sales có mã khách lớn hơn 32 không khớp sản phẩm nào và rơi vào dòng (trống), nên tổng các ngành nhỏ hơn dòng Tổng.

Thói quen tốt: sau khi tạo quan hệ, xem tỉ lệ khớp và thử một visual có dòng (trống). Dòng trống lớn bất thường là dấu hiệu nối sai khóa hoặc dữ liệu thiếu.`,
  },
  {
    slug: 'model-role-playing-date',
    level: 'medium',
    kind: 'model',
    title: 'Ngày đặt và ngày giao: quan hệ inactive',
    skills: ['quan hệ inactive', 'USERELATIONSHIP', 'role-playing dimension'],
    prompt: `Bảng Sales có hai cột ngày: \`OrderDate\` (đã nối với Date) và \`ShipDate\` (ngày giao).

Thêm quan hệ \`Sales[ShipDate]\` → \`Date[Date]\` dưới dạng **inactive**, để measure *Doanh thu theo ngày giao* (đã viết sẵn bằng USERELATIONSHIP) hoạt động mà không làm đổi các báo cáo đang theo ngày đặt.`,
    hints: [
      'Power BI không cho hai quan hệ cùng active giữa Sales và Date: sẽ có hai đường lọc từ Date tới Sales.',
      'Trong hộp thoại quan hệ, bỏ chọn "Kích hoạt quan hệ này".',
    ],
    start: { drop: [['Sales[ShipDate]', 'Date[Date]']] },
    solution: {},
    check: ['rels'],
    visuals: [{ rows: ['Date[Year]', 'Date[Quarter]'], measure: SHIP_MEASURE, extras: ['[Total Sales]'] }],
    explain: `Bảng Date đóng hai vai (role-playing dimension): ngày đặt và ngày giao. Giữa hai bảng chỉ một quan hệ được active; quan hệ còn lại để inactive (nét đứt trong sơ đồ) và được bật riêng trong measure bằng \`USERELATIONSHIP\`.

Cách khác là nhân bản bảng Date thành "Ship Date" với quan hệ active riêng. Cách đó dễ dùng hơn cho người làm báo cáo nhưng mô hình to hơn.`,
  },
  {
    slug: 'model-bidirectional',
    level: 'medium',
    kind: 'model',
    title: 'Đếm khách đã mua theo ngành hàng',
    skills: ['hướng lọc', 'Both'],
    prompt: `Visual cần đếm **số khách đã mua** mỗi ngành hàng bằng measure \`Số khách = COUNTROWS ( Customer )\`. Hiện mọi ngành đều ra 140 (toàn bộ khách).

Sửa **hướng lọc** của một quan hệ để bộ lọc từ Product đi qua Sales tới được Customer.`,
    hints: ['Bộ lọc mặc định chỉ đi từ phía một sang phía nhiều: Product → Sales. Từ Sales sang Customer là đi ngược.', 'Đặt quan hệ Sales → Customer thành hai chiều (Both).'],
    start: {},
    solution: { change: [{ from: 'Sales[CustomerKey]', to: 'Customer[CustomerKey]', cross: 'both' }] },
    check: ['rels'],
    visuals: [{ rows: ['Product[Category]'], measure: 'Số khách = COUNTROWS ( Customer )' }],
    explain: `Với hướng Both, bộ lọc trên Sales (đến từ Product) đi ngược lên Customer, nên Customer chỉ còn những khách có dòng mua hàng phù hợp.

Lọc hai chiều tiện nhưng có giá: dễ gây đường lọc nhập nhằng và chậm hơn. Microsoft khuyên giữ Single trong mô hình và chỉ bật hai chiều trong measure cần nó: \`CALCULATE(COUNTROWS(Customer), CROSSFILTER(Sales[CustomerKey], Customer[CustomerKey], BOTH))\`. Khóa DAX có bài luyện đúng mẫu đó.`,
  },
  {
    slug: 'model-snapshot-facts',
    level: 'medium',
    kind: 'model',
    title: 'Mô hình nhiều bảng fact',
    skills: ['galaxy schema', 'dimension dùng chung'],
    prompt: `Ngoài Sales, mô hình còn hai bảng fact chưa được nối:

- \`Stock\`: tồn kho cuối tháng theo sản phẩm (\`Date\`, \`ProductKey\`, \`OnHand\`).
- \`Target\`: chỉ tiêu doanh thu theo tháng và ngành hàng (\`MonthStart\`, \`Category\`, \`TargetAmount\`).

Nối chúng vào các dimension dùng chung để lọc được theo sản phẩm và theo thời gian: Stock tới Product và Date, Target tới Date.`,
    hints: [
      'Stock[ProductKey] → Product[ProductKey], Stock[Date] → Date[Date].',
      'Target[MonthStart] → Date[Date]. Target[Category] không nối thẳng được tới Product vì Category lặp lại ở cả hai bảng (nhiều-nhiều).',
    ],
    start: { drop: [['Stock[ProductKey]', 'Product[ProductKey]'], ['Stock[Date]', 'Date[Date]'], ['Target[MonthStart]', 'Date[Date]']] },
    solution: {},
    check: ['rels'],
    visuals: [
      { rows: ['Product[Category]'], measure: 'Tồn kho = SUM ( Stock[OnHand] )' },
      { rows: ['Date[Year]'], measure: 'Chỉ tiêu = SUM ( Target[TargetAmount] )', extras: ['[Total Sales]'] },
    ],
    explain: `Nhiều bảng fact dùng chung dimension (galaxy hay fact constellation) cho phép đặt doanh thu, tồn kho và chỉ tiêu trên cùng một visual theo cùng trục Product hay Date.

Target có độ chi tiết là ngành hàng chứ không phải sản phẩm, nên không nối trực tiếp tới Product được. Hai cách xử lý: tạo bảng dimension Category riêng (một dòng mỗi ngành) rồi nối cả Product và Target vào nó, hoặc dùng \`TREATAS\` trong measure.`,
  },
  {
    slug: 'model-ambiguous-path',
    level: 'hard',
    kind: 'model',
    title: 'Đường lọc nhập nhằng',
    skills: ['ambiguity', 'hướng lọc', 'quan hệ'],
    prompt: `Ai đó đã đặt quan hệ Sales → Product thành hai chiều. Bây giờ bạn cần nối thêm \`Stock[Date]\` → \`Date[Date]\` (active) nhưng Power BI báo lỗi.

Thêm quan hệ đó, và sửa mô hình sao cho **mọi quan hệ đều active** mà không còn đường lọc nhập nhằng.`,
    hints: [
      'Thử tạo quan hệ trước để đọc thông báo lỗi: có hai đường từ Date tới Stock.',
      'Đường thứ hai là Date → Sales → Product → Stock, chỉ tồn tại vì Sales → Product lọc hai chiều.',
      'Đổi Sales → Product về Single.',
    ],
    start: { drop: [['Stock[Date]', 'Date[Date]']], change: [{ from: 'Sales[ProductKey]', to: 'Product[ProductKey]', cross: 'both' }] },
    solution: {},
    check: ['rels'],
    visuals: [{ rows: ['Date[Year]'], measure: 'Tồn kho = SUM ( Stock[OnHand] )' }],
    explain: `Khi bộ lọc có hai đường khác nhau để đi từ bảng A tới bảng B, Power BI không biết nên đi đường nào, nên không cho tạo mô hình như vậy. Lọc hai chiều là nguyên nhân phổ biến nhất vì nó mở thêm đường đi ngược.

Quy tắc an toàn: trong mô hình sao, mọi quan hệ đi từ dimension tới fact theo một chiều; cần hai chiều thì bật trong measure bằng CROSSFILTER.`,
  },

  // =====================================================================================
  // C. Date table
  // =====================================================================================
  {
    slug: 'date-calendar-table',
    level: 'easy',
    kind: 'table',
    title: 'Tạo bảng lịch bằng CALENDAR',
    skills: ['CALENDAR', 'ADDCOLUMNS', 'bảng tính toán'],
    prompt: `Tạo bảng tính toán **Lịch** gồm mọi ngày từ 1/1/2024 tới 31/12/2025 với 4 cột theo đúng thứ tự:

| Cột | Nội dung |
|---|---|
| \`Date\` | ngày |
| \`Year\` | năm |
| \`MonthNumber\` | tháng dạng số 1 tới 12 |
| \`Month\` | tên tháng dạng \`Tháng 1\`, \`Tháng 2\`... |

Trong Power BI Desktop, bảng tính toán tạo bằng **Modeling > New table**.`,
    hints: ['`CALENDAR(DATE(2024, 1, 1), DATE(2025, 12, 31))` trả về bảng một cột [Date].', 'Thêm cột bằng `ADDCOLUMNS(bảng, "Year", YEAR([Date]), ...)`.', 'Nối chuỗi bằng `&`: `"Tháng " & MONTH([Date])`.'],
    tableName: 'Lịch',
    solution: `Lịch =
ADDCOLUMNS (
    CALENDAR ( DATE ( 2024, 1, 1 ), DATE ( 2025, 12, 31 ) ),
    "Year", YEAR ( [Date] ),
    "MonthNumber", MONTH ( [Date] ),
    "Month", "Tháng " & MONTH ( [Date] )
)`,
    start: `Lịch =
CALENDAR ( DATE ( 2024, 1, 1 ), DATE ( 2025, 12, 31 ) )`,
    explain: 'Bảng ngày phải liên tục (không thiếu ngày nào) và phủ trọn các năm có dữ liệu, kể cả những ngày không có giao dịch. CALENDAR đảm bảo điều đó. Bảng tự làm cho bạn toàn quyền đặt tên tháng tiếng Việt, năm tài chính, cờ ngày lễ...',
  },
  {
    slug: 'date-dynamic-calendar',
    level: 'medium',
    kind: 'table',
    title: 'Bảng lịch tự co giãn theo dữ liệu',
    skills: ['CALENDAR', 'MIN/MAX', 'FORMAT'],
    prompt: `Viết lại bảng **Lịch** để không phải sửa tay mỗi năm: ngày đầu là **1/1 của năm** có đơn hàng sớm nhất, ngày cuối là **31/12 của năm** có đơn hàng muộn nhất (theo \`Sales[OrderDate]\`).

Bảng có 4 cột theo thứ tự: \`Date\`, \`Year\`, \`Quarter\` (dạng \`Q1\`), \`YearMonth\` (dạng \`2025-01\`).`,
    hints: [
      'Năm sớm nhất: `YEAR ( MIN ( Sales[OrderDate] ) )`. Lưu vào biến bằng VAR cho gọn.',
      '`"Q" & QUARTER([Date])` cho Quarter, `FORMAT([Date], "yyyy-mm")` cho YearMonth.',
    ],
    tableName: 'Lịch',
    solution: `Lịch =
VAR FirstYear = YEAR ( MIN ( Sales[OrderDate] ) )
VAR LastYear = YEAR ( MAX ( Sales[OrderDate] ) )
RETURN
    ADDCOLUMNS (
        CALENDAR ( DATE ( FirstYear, 1, 1 ), DATE ( LastYear, 12, 31 ) ),
        "Year", YEAR ( [Date] ),
        "Quarter", "Q" & QUARTER ( [Date] ),
        "YearMonth", FORMAT ( [Date], "yyyy-mm" )
    )`,
    start: `Lịch =
CALENDAR ( MIN ( Sales[OrderDate] ), MAX ( Sales[OrderDate] ) )`,
    explain: `Code khởi đầu dùng thẳng MIN và MAX nên bảng bắt đầu và kết thúc giữa năm. Time intelligence (YTD, cùng kỳ năm trước) cần **trọn năm**, nên phải đẩy về 1/1 và 31/12.

\`CALENDARAUTO()\` làm việc tương tự nhưng quét **mọi** cột ngày trong mô hình (kể cả ngày sinh, ngày đăng ký...), nên dễ ra khoảng rộng ngoài ý muốn.`,
  },
  {
    slug: 'date-sort-by-column',
    level: 'easy',
    kind: 'model',
    title: 'Tháng 10 đứng trước Tháng 2',
    skills: ['Sort by column'],
    prompt: `Visual theo \`Date[Month]\` đang sắp tháng theo bảng chữ cái: Tháng 1, Tháng 10, Tháng 11, Tháng 12, Tháng 2... Visual theo \`Date[Weekday]\` cũng lộn xộn.

Dùng **Sort by column** để \`Month\` sắp theo \`MonthNumber\` và \`Weekday\` sắp theo \`WeekdayNumber\`.`,
    hints: ['Bấm vào cột Month trong thẻ Date, chọn Sort by column rồi chọn MonthNumber.'],
    start: { sortBy: {} },
    solution: {},
    check: ['sortBy'],
    visuals: [
      { rows: ['Date[Month]'], measure: '[Total Sales]' },
      { rows: ['Date[Weekday]'], measure: '[Order Count]' },
    ],
    explain: 'Cột văn bản luôn sắp theo chữ cái. Sort by column bảo Power BI dùng một cột khác (cùng bảng, một giá trị ứng với một giá trị) làm thứ tự. Cột dùng để sắp xếp thường được ẩn khỏi report view cho gọn.',
  },
  {
    slug: 'date-mark-and-relate',
    level: 'medium',
    kind: 'model',
    title: 'Đánh dấu và nối bảng Date',
    skills: ['Mark as date table', 'quan hệ'],
    prompt: `Bảng Date đã có nhưng chưa được dùng: chưa được **đánh dấu là bảng ngày** và chưa nối với Sales.

1. Đánh dấu bảng \`Date\` là bảng ngày (cột ngày là \`Date[Date]\`).
2. Nối \`Sales[OrderDate]\` → \`Date[Date]\` (active) và \`Sales[ShipDate]\` → \`Date[Date]\` (inactive).`,
    hints: ['Mở menu của thẻ Date (nút ⋯ trên đầu thẻ) để Mark as date table.', 'Quan hệ ngày giao phải inactive, nếu không sẽ có hai đường lọc từ Date tới Sales.'],
    start: { drop: [['Sales[OrderDate]', 'Date[Date]'], ['Sales[ShipDate]', 'Date[Date]']], dateTable: null },
    solution: {},
    check: ['rels', 'dateTable'],
    visuals: [{ rows: ['Date[Year]'], measure: "Doanh thu YTD = TOTALYTD ( [Total Sales], 'Date'[Date] )" }],
    explain: 'Mark as date table cho Power BI biết bảng nào là lịch chuẩn: nó kiểm tra cột ngày duy nhất, liên tục, rồi tắt bảng ngày ẩn tự sinh (Auto date/time) cho các cột liên quan. Hàm time intelligence như TOTALYTD, SAMEPERIODLASTYEAR cần bảng ngày như vậy để cho kết quả đúng.',
  },

  // =====================================================================================
  // C. Model hygiene
  // =====================================================================================
  {
    slug: 'model-hide-fields',
    level: 'easy',
    kind: 'model',
    title: 'Ẩn cột người xem không cần',
    skills: ['Hide in report view', 'mô hình gọn'],
    prompt: `Người làm báo cáo đang bị rối vì danh sách field quá dài. Ẩn khỏi report view đúng 5 cột sau:

- Ba cột **khóa ngoại** ở bảng fact: \`Sales[ProductKey]\`, \`Sales[CustomerKey]\`, \`Stock[ProductKey]\`. Người xem lọc bằng cột của bảng dimension, không lọc bằng khóa ở bảng fact.
- Hai cột **chỉ dùng để sắp xếp**: \`Date[MonthNumber]\`, \`Date[WeekdayNumber]\`.`,
    hints: ['Bấm vào từng cột trong thẻ bảng, chọn "Ẩn trong report view". Cột ẩn hiện mờ kèm biểu tượng con mắt gạch.'],
    start: {},
    solution: { hidden: ['Sales[ProductKey]', 'Sales[CustomerKey]', 'Stock[ProductKey]', 'Date[MonthNumber]', 'Date[WeekdayNumber]'] },
    check: ['hidden'],
    visuals: [],
    explain: `Ẩn cột không xóa dữ liệu: quan hệ, measure và Sort by column vẫn dùng được cột đó. Nó chỉ giúp danh sách field gọn và ngăn người xem kéo nhầm khóa ngoại ở bảng fact vào visual (lọc bằng Sales[ProductKey] sẽ không lọc được Stock, còn Product[ProductKey] thì lọc được cả hai).

Cột hoàn toàn không dùng tới thì nên **xóa** ngay ở Power Query để mô hình nhẹ hơn.`,
  },

  // =====================================================================================
  // D. Row-level security
  // =====================================================================================
  {
    slug: 'rls-static-region',
    level: 'easy',
    kind: 'rls',
    title: 'Role đầu tiên: chỉ xem miền Bắc',
    skills: ['RLS', 'Manage roles'],
    prompt: `Tạo role tên **Miền Bắc**: người trong role chỉ thấy khách hàng ở vùng \`Miền Bắc\` và doanh thu của họ.

Mở **Quản lý role**, thêm role, chọn bảng \`Customer\` và viết biểu thức lọc DAX. Sau đó dùng **Xem dưới quyền** để thử.`,
    hints: ['Biểu thức lọc trả về TRUE/FALSE cho từng dòng của bảng: `Customer[Region] = "Miền Bắc"`.'],
    role: 'Miền Bắc',
    users: ['lan@vidu.vn'],
    solution: { roles: [{ name: 'Miền Bắc', filters: { Customer: 'Customer[Region] = "Miền Bắc"' } }] },
    visuals: [
      { rows: ['Customer[Region]'], measure: '[Total Sales]' },
      { rows: ['Product[Category]'], measure: '[Total Sales]' },
    ],
    explain: `Bộ lọc RLS được tính trên từng dòng của bảng Customer; chỉ dòng trả về TRUE được giữ. Sau đó bộ lọc đi theo quan hệ sang Sales như bộ lọc thường, nên doanh thu theo ngành hàng cũng chỉ còn của khách miền Bắc.

Khác với bộ lọc trên visual, người xem không gỡ được bộ lọc RLS, và ALL hay REMOVEFILTERS trong measure cũng không vượt qua được nó.`,
  },
  {
    slug: 'rls-online-channel',
    level: 'medium',
    kind: 'rls',
    title: 'Role theo kênh bán: lọc bảng fact',
    skills: ['RLS', 'IN'],
    prompt: `Đội kinh doanh online chỉ được xem doanh thu từ kênh \`App\` và \`Web\`. Tạo role **Kênh online** lọc trực tiếp bảng \`Sales\`.`,
    hints: ['Toán tử IN với danh sách giá trị: `Sales[Channel] IN { "App", "Web" }`.'],
    role: 'Kênh online',
    users: ['lan@vidu.vn'],
    solution: { roles: [{ name: 'Kênh online', filters: { Sales: 'Sales[Channel] IN { "App", "Web" }' } }] },
    visuals: [{ rows: ['Sales[Channel]'], measure: '[Total Sales]' }],
    explain: 'Lọc bảng fact thì chỉ bảng đó bị ảnh hưởng: người trong role vẫn thấy đủ danh sách sản phẩm và khách (bộ lọc không đi ngược từ fact lên dimension). Nếu cần giấu cả khách hàng chỉ mua ở cửa hàng, phải lọc thêm ở bảng Customer hoặc bật "Apply security filter in both directions" trên quan hệ.',
  },
  {
    slug: 'rls-two-tables',
    level: 'medium',
    kind: 'rls',
    title: 'Hai bộ lọc trong một role',
    skills: ['RLS', 'lọc nhiều bảng'],
    prompt: `Tạo role **Điện tử miền Nam** cho người quản lý ngành hàng điện tử ở miền Nam: chỉ thấy doanh thu của sản phẩm ngành \`Điện tử\` bán cho khách ở \`Miền Nam\`.

Đặt mỗi điều kiện trên đúng bảng dimension của nó.`,
    hints: ['Role có thể có biểu thức lọc ở nhiều bảng. Các bộ lọc kết hợp theo kiểu VÀ.', 'Bảng Product: `Product[Category] = "Điện tử"`; bảng Customer: `Customer[Region] = "Miền Nam"`.'],
    role: 'Điện tử miền Nam',
    users: ['minh@vidu.vn'],
    solution: { roles: [{ name: 'Điện tử miền Nam', filters: { Product: 'Product[Category] = "Điện tử"', Customer: 'Customer[Region] = "Miền Nam"' } }] },
    visuals: [{ rows: ['Customer[Region]', 'Product[Category]'], measure: '[Total Sales]' }],
    explain: 'Mỗi bộ lọc thu hẹp bảng của nó, rồi cả hai cùng đi xuống Sales: dòng Sales còn lại phải vừa thuộc sản phẩm điện tử vừa thuộc khách miền Nam. Nếu người dùng thuộc hai role khác nhau thì ngược lại: họ thấy **hợp** dữ liệu của hai role.',
  },
  {
    slug: 'rls-dynamic',
    level: 'hard',
    kind: 'rls',
    title: 'RLS động với USERPRINCIPALNAME',
    skills: ['RLS động', 'USERPRINCIPALNAME', 'LOOKUPVALUE'],
    prompt: `Thay vì tạo một role cho mỗi vùng, công ty muốn **một role duy nhất** tên **Nhân viên vùng**: mỗi nhân viên đăng nhập chỉ thấy khách hàng ở vùng mình phụ trách.

Bảng \`Staff\` (không nối với bảng nào) cho biết email và vùng của từng nhân viên. \`USERPRINCIPALNAME()\` trả về email của người đang xem. Người không có trong Staff không được thấy khách nào.

Bài được chấm với 5 người: lan, minh, hoa, tuan và một người ngoài (khach@vidu.vn).`,
    hints: [
      'Tra vùng của người đang xem: `LOOKUPVALUE ( Staff[Region], Staff[Email], USERPRINCIPALNAME () )`.',
      'Đặt biểu thức lọc trên bảng Customer: so sánh Customer[Region] với vùng tra được.',
      'Người ngoài làm LOOKUPVALUE trả về BLANK, không vùng nào bằng BLANK nên họ không thấy gì: đúng ý đề.',
    ],
    role: 'Nhân viên vùng',
    users: STAFF_USERS,
    solution: { roles: [{ name: 'Nhân viên vùng', filters: { Customer: 'Customer[Region] = LOOKUPVALUE ( Staff[Region], Staff[Email], USERPRINCIPALNAME () )' } }] },
    visuals: [{ rows: ['Customer[Region]'], measure: '[Total Sales]' }],
    explain: `RLS động đặt quyền trong **dữ liệu** thay vì trong mô hình: thêm nhân viên mới chỉ cần thêm một dòng vào bảng Staff, không phải tạo role mới rồi publish lại.

Trên Power BI Service, USERPRINCIPALNAME trả về email đăng nhập (UPN) của người xem. Trong Desktop, dùng **View as > Other user** để thử như trình mô phỏng ở đây.`,
  },
  {
    slug: 'rls-manager-sees-all',
    level: 'nightmare',
    kind: 'rls',
    title: 'Quản lý xem được mọi vùng',
    skills: ['RLS động', 'VAR', 'điều kiện OR'],
    prompt: `Mở rộng bài trước: trong bảng Staff, giám đốc \`giamdoc@vidu.vn\` có Region là \`Tất cả\`. Tạo role **Nhân viên vùng** sao cho:

- nhân viên thường chỉ thấy khách ở vùng của mình;
- người có Region \`Tất cả\` thấy **mọi** khách;
- người không có trong Staff không thấy khách nào.

Bài được chấm với cả 6 người: lan, minh, hoa, tuan, giamdoc và khach@vidu.vn.`,
    hints: [
      'Lưu vùng tra được vào biến: `VAR r = LOOKUPVALUE ( ... )`.',
      'Trả về TRUE khi `r = "Tất cả"` hoặc khi vùng của dòng bằng r: nối hai điều kiện bằng `||`.',
    ],
    role: 'Nhân viên vùng',
    users: [...STAFF_USERS.slice(0, 4), 'giamdoc@vidu.vn', 'khach@vidu.vn'],
    solution: {
      roles: [
        {
          name: 'Nhân viên vùng',
          filters: {
            Customer: `VAR r = LOOKUPVALUE ( Staff[Region], Staff[Email], USERPRINCIPALNAME () )
RETURN r = "Tất cả" || Customer[Region] = r`,
          },
        },
      ],
    },
    visuals: [{ rows: ['Customer[Region]'], measure: '[Total Sales]' }],
    explain: 'Biểu thức được tính cho từng dòng Customer, nên biến r (vùng của người xem) giống nhau ở mọi dòng. Với giám đốc, vế đầu luôn TRUE nên mọi dòng được giữ. Với người ngoài, r là BLANK: vế đầu FALSE, vế sau cũng FALSE vì không khách nào có vùng trống.',
  },
];
