// Statistical DAX exercises (lesson "statistics"; see exercises.js for the format).
// SQLite has no median / percentile / standard deviation, so most have no SQL cross-check:
// verify-dax.mjs still runs every solution, self-grades it and rejects the `wrong` answers.

export default [
  {
    slug: 'stats-median-price',
    level: 'easy',
    kind: 'measure',
    title: 'Giá niêm yết trung vị',
    skills: ['MEDIAN', 'thống kê'],
    docs: ['median'],
    measure: 'Giá trung vị',
    visual: { rows: ['Product[Category]'], extras: [] },
    prompt: `Tạo measure **Giá trung vị**: trung vị của \`Product[ListPrice]\`, theo ngành hàng.

Trung vị là giá ở giữa khi xếp các sản phẩm từ rẻ tới đắt: một nửa sản phẩm rẻ hơn, một nửa đắt hơn.`,
    hints: ['Có hàm tổng hợp trung vị cho một cột, cách viết giống SUM và AVERAGE.'],
    solution: `Giá trung vị =
MEDIAN ( Product[ListPrice] )`,
    explain: 'MEDIAN không bị kéo lệch bởi vài sản phẩm rất đắt như AVERAGE. So hai số với nhau là cách nhanh nhất để biết phân phối có lệch hay không: trung bình lớn hơn hẳn trung vị nghĩa là có một nhóm nhỏ giá rất cao.',
    check: null,
    wrong: ['X = AVERAGE(Product[ListPrice])'],
  },
  {
    slug: 'stats-order-stdev',
    level: 'medium',
    kind: 'measure',
    title: 'Độ lệch chuẩn giá trị đơn',
    skills: ['STDEVX.S', 'VALUES', 'thống kê'],
    docs: ['stdevx-s', 'values'],
    measure: 'Độ lệch chuẩn đơn',
    visual: { rows: ['Sales[Channel]'], extras: ['[Order Count]'] },
    prompt: `Tạo measure **Độ lệch chuẩn đơn**: độ lệch chuẩn **mẫu** của doanh thu mỗi đơn hàng, theo kênh bán.

Lưu ý: một đơn có nhiều dòng hàng, nên phải tính doanh thu từng đơn trước.`,
    hints: [
      '`STDEV.S(Sales[SalesAmount])` là độ lệch chuẩn của dòng hàng, chưa phải của đơn.',
      'Lặp qua mã đơn như bài trung vị đơn: `STDEVX.S(VALUES(Sales[OrderID]), [Total Sales])`.',
    ],
    solution: `Độ lệch chuẩn đơn =
STDEVX.S ( VALUES ( Sales[OrderID] ), [Total Sales] )`,
    explain: 'Độ lệch chuẩn đo các đơn hàng phân tán quanh giá trị trung bình xa tới đâu. Bản .S (sample) chia cho n trừ 1, dùng khi dữ liệu là một mẫu của quá trình lớn hơn; bản .P (population) chia cho n, dùng khi bạn có toàn bộ tổng thể. Với hàng trăm đơn, hai số gần như bằng nhau.',
    check: null,
    wrong: ['X = STDEV.S(Sales[SalesAmount])', 'X = STDEVX.P(VALUES(Sales[OrderID]), [Total Sales])'],
  },
  {
    slug: 'stats-cv',
    level: 'medium',
    kind: 'measure',
    title: 'Hệ số biến thiên theo phân khúc',
    skills: ['STDEVX.S', 'AVERAGEX', 'VAR', 'thống kê'],
    docs: ['stdevx-s', 'averagex'],
    measure: 'Hệ số biến thiên',
    visual: { rows: ['Customer[Segment]'] },
    prompt: `Độ lệch chuẩn khó so sánh giữa hai nhóm có quy mô khác nhau. **Hệ số biến thiên** (coefficient of variation) chia độ lệch chuẩn cho trung bình để đưa về tỉ lệ.

Tạo measure **Hệ số biến thiên** của doanh thu mỗi đơn, theo phân khúc khách:

\`\`\`text
Hệ số biến thiên = độ lệch chuẩn mẫu của giá trị đơn / trung bình giá trị đơn
\`\`\``,
    hints: ['Tính hai đại lượng trong hai biến VAR, cùng lặp qua `VALUES(Sales[OrderID])`.', 'Dùng DIVIDE cho phép chia.'],
    solution: `Hệ số biến thiên =
VAR Sd = STDEVX.S ( VALUES ( Sales[OrderID] ), [Total Sales] )
VAR Mean = AVERAGEX ( VALUES ( Sales[OrderID] ), [Total Sales] )
RETURN
    DIVIDE ( Sd, Mean )`,
    explain: 'Hệ số 0.5 nghĩa là các đơn thường lệch khỏi trung bình khoảng 50%. Nhóm có hệ số cao thì giá trị đơn khó đoán hơn, dùng trung bình để dự báo sẽ kém tin cậy.',
    check: null,
    wrong: ['X = STDEVX.S(VALUES(Sales[OrderID]), [Total Sales])', 'X = DIVIDE(STDEV.S(Sales[SalesAmount]), AVERAGE(Sales[SalesAmount]))'],
  },
  {
    slug: 'stats-p90',
    level: 'medium',
    kind: 'measure',
    title: 'Ngưỡng 10% đơn lớn nhất',
    skills: ['PERCENTILEX.INC', 'thống kê'],
    docs: ['percentilex-inc'],
    measure: 'P90 giá trị đơn',
    visual: { rows: ["'Date'[Year]", "'Date'[Quarter]"], subtotals: true },
    prompt: `Tạo measure **P90 giá trị đơn**: bách phân vị thứ 90 (phân vị 0.9, kiểu INC) của doanh thu mỗi đơn. 10% số đơn có giá trị lớn hơn ngưỡng này.

Ma trận có hai cấp năm và quý, mọi ô kể cả tổng năm và dòng Tổng đều được chấm.`,
    hints: ['Bản lặp của phân vị: `PERCENTILEX.INC(bảng, biểu thức, k)` với k từ 0 tới 1.'],
    solution: `P90 giá trị đơn =
PERCENTILEX.INC ( VALUES ( Sales[OrderID] ), [Total Sales], 0.9 )`,
    explain: 'Phân vị không cộng được: P90 của cả năm không phải trung bình hay tổng các P90 của bốn quý, mà được tính lại trên toàn bộ đơn của năm. Measure tự làm đúng việc đó vì được tính lại trong ngữ cảnh lọc của từng ô. INC dùng cả hai đầu (k = 0 là min, k = 1 là max); EXC không cho k quá sát hai đầu.',
    check: null,
    wrong: ['X = PERCENTILE.INC(Sales[SalesAmount], 0.9)', 'X = PERCENTILEX.INC(VALUES(Sales[OrderID]), [Total Sales], 0.1)'],
  },
  {
    slug: 'stats-iqr-outliers',
    level: 'hard',
    kind: 'measure',
    title: 'Đếm đơn ngoại lai theo IQR',
    skills: ['PERCENTILEX.INC', 'ADDCOLUMNS', 'FILTER', 'ngoại lai'],
    docs: ['percentilex-inc', 'addcolumns', 'filter'],
    measure: 'Đơn ngoại lai',
    visual: { rows: ['Sales[Channel]'], extras: ['[Order Count]'] },
    prompt: `Quy tắc **IQR** (dùng trong box plot) coi một giá trị là ngoại lai phía trên nếu nó lớn hơn:

\`\`\`text
Q3 + 1.5 × (Q3 − Q1)
\`\`\`

với Q1, Q3 là phân vị 0.25 và 0.75 (kiểu INC). Tạo measure **Đơn ngoại lai**: số đơn hàng có doanh thu vượt ngưỡng trên, với Q1 và Q3 tính trên các đơn **trong cùng ô**.`,
    hints: [
      'Dựng bảng ảo các đơn kèm giá trị: `ADDCOLUMNS(VALUES(Sales[OrderID]), "@v", [Total Sales])`, lưu vào một VAR.',
      'Q1, Q3 dùng `PERCENTILEX.INC(bảng ảo, [@v], k)`.',
      'Đếm bằng `COUNTROWS(FILTER(bảng ảo, [@v] > ngưỡng))`.',
    ],
    solution: `Đơn ngoại lai =
VAR Orders = ADDCOLUMNS ( VALUES ( Sales[OrderID] ), "@v", [Total Sales] )
VAR Q1 = PERCENTILEX.INC ( Orders, [@v], 0.25 )
VAR Q3 = PERCENTILEX.INC ( Orders, [@v], 0.75 )
VAR Upper = Q3 + 1.5 * ( Q3 - Q1 )
RETURN
    COUNTROWS ( FILTER ( Orders, [@v] > Upper ) )`,
    explain: 'Lưu bảng ảo vào VAR giúp chỉ tính doanh thu mỗi đơn một lần rồi dùng lại ba chỗ. IQR bền hơn quy tắc trung bình cộng trừ 2 độ lệch chuẩn khi dữ liệu lệch, vì chính các ngoại lai không kéo Q1, Q3 đi xa. Ô không có ngoại lai trả về BLANK (COUNTROWS của bảng rỗng), có thể cộng 0 nếu muốn hiện số 0.',
    check: null,
    wrong: [
      'X = VAR Orders = ADDCOLUMNS ( VALUES ( Sales[OrderID] ), "@v", [Total Sales] ) VAR Q3 = PERCENTILEX.INC ( Orders, [@v], 0.75 ) RETURN COUNTROWS ( FILTER ( Orders, [@v] > Q3 ) )',
    ],
  },
  {
    slug: 'stats-zscore-month',
    level: 'hard',
    kind: 'measure',
    title: 'Z-score doanh thu tháng',
    skills: ['STDEVX.P', 'AVERAGEX', 'ALL', 'HASONEVALUE'],
    docs: ['stdevx-p', 'averagex', 'hasonevalue'],
    measure: 'Z-score tháng',
    visual: { rows: ["'Date'[YearMonth]"], extras: ['[Total Sales]'] },
    prompt: `**Z-score** cho biết một tháng cao hay thấp bất thường bao nhiêu độ lệch chuẩn so với mức thường thấy:

\`\`\`text
z = (doanh thu tháng − trung bình doanh thu các tháng) / độ lệch chuẩn tổng thể doanh thu các tháng
\`\`\`

Trung bình và độ lệch chuẩn tính trên **mọi tháng** của bảng Date (24 tháng), không phụ thuộc ô đang xét. Dòng Tổng để trống (BLANK).`,
    hints: [
      'Bảng các tháng bỏ qua bộ lọc của ô: `ALL(\'Date\'[YearMonth])`. Gắn doanh thu bằng ADDCOLUMNS.',
      'Độ lệch chuẩn tổng thể là bản .P.',
      'Dòng Tổng không có đúng một tháng: dùng `IF(HASONEVALUE(\'Date\'[YearMonth]), ...)`.',
    ],
    solution: `Z-score tháng =
VAR Months = ADDCOLUMNS ( ALL ( 'Date'[YearMonth] ), "@s", [Total Sales] )
VAR Mu = AVERAGEX ( Months, [@s] )
VAR Sd = STDEVX.P ( Months, [@s] )
RETURN
    IF ( HASONEVALUE ( 'Date'[YearMonth] ), DIVIDE ( [Total Sales] - Mu, Sd ) )`,
    explain: 'Z-score lớn hơn 2 hoặc nhỏ hơn -2 thường được coi là bất thường. Trong báo cáo, dùng measure này cho định dạng có điều kiện (tô đỏ tháng có |z| > 2) hoặc làm đường tham chiếu. Lưu ý z-score giả định phân phối gần chuẩn; doanh thu có mùa vụ rõ thì nên so với cùng kỳ hoặc dùng Anomaly detection của line chart.',
    check: null,
    wrong: ['X = DIVIDE([Total Sales] - AVERAGEX(VALUES(\'Date\'[YearMonth]), [Total Sales]), STDEVX.P(VALUES(\'Date\'[YearMonth]), [Total Sales]))'],
  },
  {
    slug: 'stats-summary-query',
    level: 'medium',
    kind: 'query',
    title: 'Bảng thống kê mô tả',
    skills: ['SUMMARIZECOLUMNS', 'MEDIAN', 'STDEV.S', 'PERCENTILE.INC'],
    docs: ['summarizecolumns', 'median', 'stdev-s'],
    prompt: `Viết truy vấn trả về bảng thống kê mô tả giá niêm yết theo ngành hàng, mỗi ngành một dòng, đúng các cột:

| Cột | Nội dung |
|---|---|
| \`Product[Category]\` | ngành hàng |
| \`Số SP\` | số sản phẩm |
| \`Trung bình\` | trung bình ListPrice |
| \`Trung vị\` | trung vị ListPrice |
| \`Độ lệch chuẩn\` | độ lệch chuẩn mẫu ListPrice |
| \`Q1\`, \`Q3\` | phân vị 0.25 và 0.75 (kiểu INC) |

Sắp theo ngành hàng tăng dần.`,
    hints: ['Một SUMMARIZECOLUMNS với cột nhóm `Product[Category]` và 6 cặp "tên", biểu thức.', 'Số sản phẩm: `COUNTROWS(Product)`.'],
    solution: `EVALUATE
SUMMARIZECOLUMNS (
    Product[Category],
    "Số SP", COUNTROWS ( Product ),
    "Trung bình", AVERAGE ( Product[ListPrice] ),
    "Trung vị", MEDIAN ( Product[ListPrice] ),
    "Độ lệch chuẩn", STDEV.S ( Product[ListPrice] ),
    "Q1", PERCENTILE.INC ( Product[ListPrice], 0.25 ),
    "Q3", PERCENTILE.INC ( Product[ListPrice], 0.75 )
)
ORDER BY Product[Category]`,
    ordered: true,
    explain: 'Đây chính là các con số của một box plot: Q1, trung vị, Q3, cộng thêm trung bình và độ lệch chuẩn. Trong Power BI Desktop có thể chạy truy vấn này ở DAX query view để soi phân phối trước khi dựng visual.',
    check: null,
  },
];
