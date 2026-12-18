// Medium, hard and nightmare DAX exercises (see exercises.js for the format).
const MONTH_SQL = `'Tháng ' || CAST(substr(OrderDate,6,2) AS INT)`;

export default [
  // =====================================================================================
  // MEDIUM
  // =====================================================================================
  {
    slug: 'avg-order-value',
    level: 'medium',
    kind: 'measure',
    title: 'Giá trị đơn hàng bình quân',
    skills: ['AVERAGEX', 'VALUES', 'context transition'],
    docs: ['averagex', 'values'],
    measure: 'Giá trị đơn TB',
    visual: { rows: ['Sales[Channel]'], extras: ['[Total Sales]', '[Order Count]'] },
    prompt: `Tạo measure **Giá trị đơn TB**: trung bình doanh thu của **một đơn hàng** (không phải của một dòng hàng), theo kênh bán.`,
    hints: [
      '`AVERAGE(Sales[SalesAmount])` là trung bình theo dòng, chưa đúng.',
      'Lặp qua danh sách mã đơn: `VALUES(Sales[OrderID])`, mỗi đơn tính `[Total Sales]`.',
    ],
    solution: `Giá trị đơn TB =
AVERAGEX ( VALUES ( Sales[OrderID] ), [Total Sales] )`,
    explain: `\`VALUES(Sales[OrderID])\` trả về các mã đơn đang thấy. AVERAGEX lặp qua từng mã đơn; khi gọi measure \`[Total Sales]\` trong ngữ cảnh dòng, DAX tự bọc CALCULATE và **chuyển ngữ cảnh dòng thành ngữ cảnh lọc** (context transition), nên mỗi lần tính ra doanh thu của đúng một đơn.

Cách khác cho cùng kết quả: \`DIVIDE([Total Sales], [Order Count])\`.`,
    check: `WITH o AS (SELECT Channel, OrderID, SUM(SalesAmount) v FROM Sales GROUP BY 1,2) SELECT Channel, AVG(v) FROM o GROUP BY 1`,
    wrong: ['X = AVERAGE(Sales[SalesAmount])'],
  },
  {
    slug: 'median-order-value',
    level: 'medium',
    kind: 'measure',
    title: 'Trung vị giá trị đơn',
    skills: ['MEDIANX', 'thống kê'],
    docs: ['medianx'],
    measure: 'Trung vị đơn',
    visual: { rows: ['Customer[Segment]'] },
    prompt: `Trung bình dễ bị kéo lệch bởi vài đơn rất lớn. Tạo measure **Trung vị đơn**: trung vị (median) của doanh thu mỗi đơn hàng, theo phân khúc khách.`,
    hints: ['Họ hàm thống kê có bản lặp: MEDIANX, PERCENTILEX.INC, STDEVX.P.', 'Cấu trúc giống bài giá trị đơn bình quân.'],
    solution: `Trung vị đơn =
MEDIANX ( VALUES ( Sales[OrderID] ), [Total Sales] )`,
    explain: 'Một nửa số đơn có giá trị nhỏ hơn trung vị. Khi trung vị thấp hơn nhiều so với trung bình, phân phối bị lệch phải: vài đơn lớn kéo trung bình lên.',
    check: null,
  },
  {
    slug: 'pct-of-total',
    level: 'medium',
    kind: 'measure',
    title: 'Tỉ trọng trên tổng với ALL',
    skills: ['ALL', 'CALCULATE', 'DIVIDE'],
    docs: ['all', 'removefilters'],
    measure: '% tổng doanh thu',
    visual: { rows: ['Product[Category]'], extras: ['[Total Sales]'] },
    prompt: `Tạo measure **% tổng doanh thu**: doanh thu của ô chia cho doanh thu của **mọi** sản phẩm. Dòng Tổng phải ra 1 (100%).`,
    hints: ['Mẫu số cần bỏ bộ lọc trên bảng Product: `CALCULATE([Total Sales], ALL(Product))`.'],
    solution: `% tổng doanh thu =
DIVIDE ( [Total Sales], CALCULATE ( [Total Sales], ALL ( Product ) ) )`,
    explain: '`ALL(Product)` dùng làm tham số của CALCULATE thì xóa mọi bộ lọc đang có trên bảng Product (giống `REMOVEFILTERS(Product)`). Tử số vẫn tính theo ngành hàng của ô, mẫu số luôn là tổng.',
    check: `SELECT p.Category, SUM(SalesAmount) * 1.0 / (SELECT SUM(SalesAmount) FROM Sales) FROM Sales s JOIN Product p USING(ProductKey) GROUP BY 1`,
    wrong: ['X = DIVIDE([Total Sales], [Total Sales])'],
  },
  {
    slug: 'pct-in-category',
    level: 'medium',
    kind: 'measure',
    title: 'Tỉ trọng trong ngành hàng',
    skills: ['ALL(cột)', 'ALLEXCEPT'],
    docs: ['all', 'allexcept'],
    measure: '% trong ngành',
    visual: { rows: ['Product[Category]', 'Product[Subcategory]'], subtotals: true, extras: ['[Total Sales]'] },
    prompt: `Ma trận có hai cấp: ngành hàng rồi nhóm hàng. Tạo measure **% trong ngành**: doanh thu của nhóm hàng chia cho doanh thu của ngành chứa nó.

Ở dòng ngành hàng và dòng Tổng, kết quả là 1.`,
    hints: ['Mẫu số chỉ bỏ bộ lọc trên cột Subcategory, giữ bộ lọc Category.', '`ALL(Product[Subcategory])` hoặc `ALLEXCEPT(Product, Product[Category])`.'],
    solution: `% trong ngành =
DIVIDE (
    [Total Sales],
    CALCULATE ( [Total Sales], ALL ( Product[Subcategory] ) )
)`,
    explain: '`ALL(Product[Subcategory])` chỉ gỡ bộ lọc của một cột. Bộ lọc Category vẫn còn, nên mẫu số là doanh thu cả ngành. Với `ALL(Product)` bạn sẽ nhận được tỉ trọng trên tổng chung.',
    check: `WITH x AS (SELECT p.Category c, p.Subcategory sc, SUM(SalesAmount) v FROM Sales s JOIN Product p USING(ProductKey) GROUP BY 1,2) SELECT c, sc, v * 1.0 / SUM(v) OVER (PARTITION BY c) FROM x`,
    wrong: ['X = DIVIDE([Total Sales], CALCULATE([Total Sales], ALL(Product)))'],
  },
  {
    slug: 'month-share-of-year',
    level: 'medium',
    kind: 'measure',
    title: 'Tháng chiếm bao nhiêu phần của năm',
    skills: ['ALLEXCEPT', 'bảng Date'],
    docs: ['allexcept'],
    measure: '% của năm',
    visual: { rows: ["'Date'[Year]", "'Date'[Month]"], extras: ['[Total Sales]'] },
    prompt: `Tạo measure **% của năm**: doanh thu tháng chia cho doanh thu cả năm chứa tháng đó.

Dòng Tổng (không có năm) cũng ra 1.`,
    hints: ['Cần bỏ mọi bộ lọc trên bảng Date **trừ** cột Year.', '`ALLEXCEPT(\'Date\', \'Date\'[Year])` làm đúng điều đó.'],
    solution: `% của năm =
DIVIDE (
    [Total Sales],
    CALCULATE ( [Total Sales], ALLEXCEPT ( 'Date', 'Date'[Year] ) )
)`,
    explain: 'Chỉ gỡ `ALL(\'Date\'[Month])` là chưa đủ nếu báo cáo còn lọc theo MonthNumber, YearMonth hay ngày. ALLEXCEPT gỡ hết các cột của bảng Date, chỉ giữ lại cột được liệt kê.',
    check: `WITH m AS (SELECT CAST(substr(OrderDate,1,4) AS INT) y, ${MONTH_SQL} mo, SUM(SalesAmount) v FROM Sales GROUP BY 1,2) SELECT y, mo, v * 1.0 / SUM(v) OVER (PARTITION BY y) FROM m`,
  },
  {
    slug: 'sales-ytd',
    level: 'medium',
    kind: 'measure',
    title: 'Lũy kế từ đầu năm (YTD)',
    skills: ['TOTALYTD', 'time intelligence'],
    docs: ['totalytd', 'datesytd'],
    measure: 'Doanh thu YTD',
    visual: { rows: ["'Date'[Year]", "'Date'[Month]"], extras: ['[Total Sales]'] },
    prompt: `Tạo measure **Doanh thu YTD**: doanh thu cộng dồn từ ngày 1/1 của năm tới hết kỳ đang xét. Sang năm mới thì tính lại từ đầu.`,
    hints: ['Hàm time intelligence cần cột ngày của bảng Date: `\'Date\'[Date]`.', '`TOTALYTD([Total Sales], \'Date\'[Date])`.'],
    solution: `Doanh thu YTD =
TOTALYTD ( [Total Sales], 'Date'[Date] )`,
    explain: `TOTALYTD là cách viết gọn của \`CALCULATE([Total Sales], DATESYTD('Date'[Date]))\`. DATESYTD lấy ngày cuối cùng đang thấy (ví dụ 31/3) và trả về mọi ngày từ 1/1 tới đó.

Vì bộ lọc mới nằm trên cột ngày của bảng đã đánh dấu Date table, CALCULATE tự bỏ bộ lọc Month của ô; nhờ vậy tháng 3 nhìn thấy cả tháng 1 và 2.`,
    check: `WITH m AS (SELECT CAST(substr(OrderDate,1,4) AS INT) y, CAST(substr(OrderDate,6,2) AS INT) mn, SUM(SalesAmount) v FROM Sales GROUP BY 1,2) SELECT y, 'Tháng ' || mn, SUM(v) OVER (PARTITION BY y ORDER BY mn) FROM m`,
    wrong: ['X = [Total Sales]'],
  },
  {
    slug: 'sales-last-year',
    level: 'medium',
    kind: 'measure',
    title: 'Cùng kỳ năm trước',
    skills: ['SAMEPERIODLASTYEAR'],
    docs: ['sameperiodlastyear'],
    measure: 'Doanh thu năm trước',
    visual: { rows: ["'Date'[Month]"], filters: ["'Date'[Year] = 2025"], extras: ['[Total Sales]'] },
    prompt: `Báo cáo đang lọc năm 2025. Tạo measure **Doanh thu năm trước**: doanh thu của cùng tháng năm 2024 để đặt cạnh doanh thu 2025.`,
    hints: ['`SAMEPERIODLASTYEAR(\'Date\'[Date])` dời các ngày đang thấy lùi một năm.'],
    solution: `Doanh thu năm trước =
CALCULATE ( [Total Sales], SAMEPERIODLASTYEAR ( 'Date'[Date] ) )`,
    explain: 'Bộ lọc năm 2025 của trang bị thay bằng các ngày năm 2024 (CALCULATE tự bỏ bộ lọc Year vì bộ lọc mới nằm trên cột ngày). `DATEADD(\'Date\'[Date], -1, YEAR)` cho cùng kết quả.',
    check: `SELECT ${MONTH_SQL}, SUM(SalesAmount) FROM Sales WHERE OrderDate LIKE '2024%' GROUP BY 1`,
    checkTotal: `SELECT SUM(SalesAmount) FROM Sales WHERE OrderDate LIKE '2024%'`,
  },
  {
    slug: 'yoy-growth',
    level: 'medium',
    kind: 'measure',
    title: 'Tăng trưởng so với cùng kỳ (YoY %)',
    skills: ['VAR', 'SAMEPERIODLASTYEAR', 'DIVIDE'],
    docs: ['var', 'sameperiodlastyear'],
    measure: 'YoY %',
    visual: { rows: ["'Date'[Quarter]"], filters: ["'Date'[Year] = 2025"], extras: ['[Total Sales]'] },
    prompt: `Tạo measure **YoY %** = (doanh thu kỳ này - doanh thu cùng kỳ năm trước) / doanh thu cùng kỳ năm trước, theo quý của năm 2025.

Dùng biến (VAR) để công thức dễ đọc.`,
    hints: ['`VAR hientai = [Total Sales]` và `VAR namtruoc = CALCULATE(...)`, rồi `RETURN DIVIDE(...)`.'],
    solution: `YoY % =
VAR HienTai = [Total Sales]
VAR NamTruoc = CALCULATE ( [Total Sales], SAMEPERIODLASTYEAR ( 'Date'[Date] ) )
RETURN
    DIVIDE ( HienTai - NamTruoc, NamTruoc )`,
    explain: 'Biến được tính một lần ngay tại chỗ khai báo, trong ngữ cảnh lọc của ô. Ngoài việc dễ đọc, biến tránh tính lại cùng một biểu thức nhiều lần.',
    check: `WITH q AS (SELECT substr(OrderDate,1,4) y, 'Q' || ((CAST(substr(OrderDate,6,2) AS INT) + 2) / 3) q, SUM(SalesAmount) v FROM Sales GROUP BY 1,2)
      SELECT a.q, (a.v - b.v) * 1.0 / b.v FROM q a JOIN q b ON a.q = b.q AND a.y = '2025' AND b.y = '2024'`,
  },
  {
    slug: 'previous-month',
    level: 'medium',
    kind: 'measure',
    title: 'Doanh thu tháng trước',
    skills: ['PREVIOUSMONTH', 'DATEADD'],
    docs: ['previousmonth', 'dateadd'],
    measure: 'Tháng trước',
    visual: { rows: ["'Date'[YearMonth]"], filters: ["'Date'[Year] = 2025"], extras: ['[Total Sales]'], total: false },
    prompt: `Tạo measure **Tháng trước**: doanh thu của tháng liền trước tháng đang xét. Tháng 1/2025 phải lấy được doanh thu tháng 12/2024 dù báo cáo đang lọc năm 2025.`,
    hints: ['`PREVIOUSMONTH(\'Date\'[Date])` hoặc `DATEADD(\'Date\'[Date], -1, MONTH)`.'],
    solution: `Tháng trước =
CALCULATE ( [Total Sales], PREVIOUSMONTH ( 'Date'[Date] ) )`,
    explain: 'PREVIOUSMONTH trả về mọi ngày của tháng trước ngày đầu tiên đang thấy. Vì bộ lọc mới nằm trên cột ngày nên bộ lọc năm 2025 của trang bị bỏ qua trong phép tính này.',
    check: `WITH m AS (SELECT substr(OrderDate,1,7) ym, SUM(SalesAmount) v FROM Sales GROUP BY 1) SELECT ym, p FROM (SELECT ym, LAG(v) OVER (ORDER BY ym) p FROM m) WHERE ym LIKE '2025%'`,
  },
  {
    slug: 'ship-date-sales',
    level: 'medium',
    kind: 'measure',
    title: 'Doanh thu theo ngày giao (USERELATIONSHIP)',
    skills: ['USERELATIONSHIP', 'role-playing'],
    docs: ['userelationship'],
    measure: 'Doanh thu theo ngày giao',
    visual: { rows: ["'Date'[YearMonth]"], filters: ["'Date'[Year] = 2025"], extras: ['[Total Sales]'] },
    prompt: `Bảng Date nối với Sales qua **hai** quan hệ: \`OrderDate\` (đang bật) và \`ShipDate\` (đang tắt, vẽ nét đứt).

Tạo measure **Doanh thu theo ngày giao**: doanh thu xếp theo tháng **giao hàng** thay vì tháng đặt hàng.`,
    hints: ['Không cần sửa mô hình: bật quan hệ phụ ngay trong CALCULATE.', '`USERELATIONSHIP(Sales[ShipDate], \'Date\'[Date])`.'],
    solution: `Doanh thu theo ngày giao =
CALCULATE (
    [Total Sales],
    USERELATIONSHIP ( Sales[ShipDate], 'Date'[Date] )
)`,
    explain: 'Đây là kỹ thuật role-playing dimension trong PL-300: một bảng Date đóng nhiều vai (ngày đặt, ngày giao). USERELATIONSHIP bật quan hệ phụ và tạm tắt quan hệ chính giữa hai bảng chỉ trong phép tính này.',
    check: `SELECT substr(ShipDate,1,7), SUM(SalesAmount) FROM Sales WHERE ShipDate LIKE '2025%' GROUP BY 1`,
    wrong: ['X = [Total Sales]'],
  },
  {
    slug: 'buyers-bidirectional',
    level: 'medium',
    kind: 'measure',
    title: 'Lọc ngược chiều với CROSSFILTER',
    skills: ['CROSSFILTER', 'hướng lọc'],
    docs: ['crossfilter'],
    measure: 'Khách đã mua',
    visual: { rows: ['Product[Category]'] },
    prompt: `\`COUNTROWS(Customer)\` theo ngành hàng ra 140 ở mọi dòng: bộ lọc từ Product đi tới Sales nhưng không đi ngược từ Sales sang Customer (hướng lọc một chiều).

Tạo measure **Khách đã mua** vẫn dùng \`COUNTROWS(Customer)\` nhưng chỉ đếm khách đã mua ngành hàng đó, bằng cách cho quan hệ Sales-Customer lọc hai chiều **chỉ trong measure này**.`,
    hints: ['`CROSSFILTER(Sales[CustomerKey], Customer[CustomerKey], BOTH)` là một tham số của CALCULATE.'],
    solution: `Khách đã mua =
CALCULATE (
    COUNTROWS ( Customer ),
    CROSSFILTER ( Sales[CustomerKey], Customer[CustomerKey], BOTH )
)`,
    explain: 'Đặt quan hệ hai chiều cho cả mô hình dễ gây mơ hồ và chậm; bật hai chiều cục bộ bằng CROSSFILTER an toàn hơn. Trong thực tế, `DISTINCTCOUNT(Sales[CustomerKey])` cho cùng kết quả và đơn giản hơn.',
    check: `SELECT p.Category, COUNT(DISTINCT s.CustomerKey) FROM Sales s JOIN Product p USING(ProductKey) GROUP BY 1`,
    wrong: ['X = COUNTROWS(Customer)'],
  },
  {
    slug: 'big-orders',
    level: 'medium',
    kind: 'measure',
    title: 'Đếm đơn trên 1 triệu với FILTER',
    skills: ['FILTER', 'context transition'],
    docs: ['filter', 'countrows'],
    measure: 'Đơn lớn',
    visual: { rows: ["'Date'[Year]", "'Date'[Quarter]"], extras: ['[Order Count]'] },
    prompt: `Tạo measure **Đơn lớn**: số đơn hàng có tổng giá trị (cộng mọi dòng của đơn) **lớn hơn 1.000.000**.`,
    hints: ['Điều kiện nằm trên tổng của cả đơn, không phải trên từng dòng: `Sales[SalesAmount] > 1000000` là sai.', 'Lọc bảng mã đơn: `FILTER(VALUES(Sales[OrderID]), [Total Sales] > 1000000)` rồi đếm dòng.'],
    solution: `Đơn lớn =
COUNTROWS (
    FILTER ( VALUES ( Sales[OrderID] ), [Total Sales] > 1000000 )
)`,
    explain: 'Trong FILTER, `[Total Sales]` được tính cho từng mã đơn nhờ context transition. Một measure không thể đặt trực tiếp trong điều kiện True/False của CALCULATE; muốn lọc theo measure phải dùng FILTER trên một bảng.',
    check: `WITH o AS (SELECT OrderID, MIN(OrderDate) d, SUM(SalesAmount) v FROM Sales GROUP BY 1) SELECT CAST(substr(d,1,4) AS INT), 'Q' || ((CAST(substr(d,6,2) AS INT) + 2) / 3), COUNT(*) FROM o WHERE v > 1000000 GROUP BY 1, 2`,
    wrong: ['X = CALCULATE([Order Count], Sales[SalesAmount] > 1000000)'],
  },
  {
    slug: 'vip-sales',
    level: 'medium',
    kind: 'measure',
    title: 'Doanh thu khách VIP và tỉ trọng',
    skills: ['CALCULATE', 'DIVIDE'],
    docs: ['calculate'],
    measure: '% từ VIP',
    visual: { rows: ['Customer[Region]'], extras: ['[Total Sales]'] },
    prompt: `Tạo measure **% từ VIP**: phần doanh thu đến từ khách phân khúc "VIP" trên doanh thu của miền.`,
    hints: ['Tử số: CALCULATE với `Customer[Segment] = "VIP"`.'],
    solution: `% từ VIP =
DIVIDE (
    CALCULATE ( [Total Sales], Customer[Segment] = "VIP" ),
    [Total Sales]
)`,
    explain: 'Bộ lọc Segment nằm ở bảng Customer và truyền sang Sales qua quan hệ, giống như bộ lọc Region của dòng ma trận.',
    check: `SELECT c.Region, SUM(CASE WHEN c.Segment = 'VIP' THEN SalesAmount END) * 1.0 / SUM(SalesAmount) FROM Sales s JOIN Customer c USING(CustomerKey) GROUP BY 1`,
  },
  {
    slug: 'weekend-share',
    level: 'medium',
    kind: 'measure',
    title: 'Doanh thu cuối tuần',
    skills: ['CALCULATE', 'bảng Date'],
    docs: ['calculate'],
    measure: '% cuối tuần',
    visual: { rows: ['Sales[Channel]'], extras: ['[Total Sales]'] },
    prompt: `Bảng Date có cột \`IsWeekend\` (TRUE vào Thứ Bảy, Chủ Nhật). Tạo measure **% cuối tuần**: tỉ trọng doanh thu phát sinh vào cuối tuần, theo kênh bán.`,
    hints: ['Lọc `\'Date\'[IsWeekend] = TRUE()`.'],
    solution: `% cuối tuần =
DIVIDE (
    CALCULATE ( [Total Sales], 'Date'[IsWeekend] = TRUE () ),
    [Total Sales]
)`,
    explain: 'Các thuộc tính về thời gian (cuối tuần, quý, ngày lễ) nên nằm trong bảng Date thay vì tính lại ở mỗi measure. PL-300 gọi đây là tạo một common date table.',
    check: `SELECT Channel, SUM(CASE WHEN strftime('%w', OrderDate) IN ('0','6') THEN SalesAmount END) * 1.0 / SUM(SalesAmount) FROM Sales GROUP BY 1`,
  },
  {
    slug: 'return-rate',
    level: 'medium',
    kind: 'measure',
    title: 'Tỉ lệ trả hàng theo kênh',
    skills: ['CALCULATE', 'DIVIDE'],
    docs: ['calculate', 'divide'],
    measure: 'Tỉ lệ trả hàng',
    visual: { rows: ['Sales[Channel]'], extras: ['[Total Sales]'] },
    prompt: `Tạo measure **Tỉ lệ trả hàng** = doanh thu của các dòng "Trả hàng" chia cho tổng doanh thu, theo kênh bán.`,
    hints: ['Tử số là CALCULATE với điều kiện trên `Sales[Status]`.'],
    solution: `Tỉ lệ trả hàng =
DIVIDE (
    CALCULATE ( [Total Sales], Sales[Status] = "Trả hàng" ),
    [Total Sales]
)`,
    explain: 'Nếu ma trận đặt `Sales[Status]` ở dòng, tử số luôn ra doanh thu trả hàng ở cả dòng "Hoàn tất" vì bộ lọc của CALCULATE thay thế bộ lọc của ô. Muốn giữ bộ lọc của ô, bọc điều kiện bằng KEEPFILTERS.',
    check: `SELECT Channel, SUM(CASE WHEN Status = 'Trả hàng' THEN SalesAmount END) * 1.0 / SUM(SalesAmount) FROM Sales GROUP BY 1`,
  },
  {
    slug: 'dynamic-title',
    level: 'medium',
    kind: 'measure',
    title: 'Tiêu đề động với SELECTEDVALUE',
    skills: ['SELECTEDVALUE', 'FORMAT', 'measure dạng chữ'],
    docs: ['selectedvalue', 'format'],
    measure: 'Tiêu đề',
    visual: { rows: ['Product[Category]'] },
    prompt: `Tạo measure dạng chữ **Tiêu đề** để làm tiêu đề visual, ví dụ:

- ở dòng một ngành: \`Doanh thu Điện tử: 187,412,800\`
- ở dòng Tổng: \`Doanh thu tất cả ngành hàng: 594,141,100\`

Số định dạng \`#,##0\`.`,
    hints: ['`SELECTEDVALUE(Product[Category], "tất cả ngành hàng")` trả về ngành đang chọn, hoặc giá trị thay thế khi có nhiều ngành.', 'Nối chuỗi bằng `&`, định dạng số bằng `FORMAT([Total Sales], "#,##0")`.'],
    solution: `Tiêu đề =
"Doanh thu "
    & SELECTEDVALUE ( Product[Category], "tất cả ngành hàng" )
    & ": "
    & FORMAT ( [Total Sales], "#,##0" )`,
    explain: '`SELECTEDVALUE(cột, thay thế)` tương đương `IF(HASONEVALUE(cột), VALUES(cột), thay thế)`. Measure dạng chữ dùng nhiều cho tiêu đề động (conditional formatting của tiêu đề visual).',
  },
  {
    slug: 'avg-daily-sales',
    level: 'medium',
    kind: 'measure',
    title: 'Doanh thu trung bình mỗi ngày có bán',
    skills: ['AVERAGEX', 'BLANK'],
    docs: ['averagex'],
    measure: 'TB mỗi ngày có bán',
    visual: { rows: ["'Date'[Month]"], filters: ["'Date'[Year] = 2025"] },
    prompt: `Tạo measure **TB mỗi ngày có bán**: trung bình doanh thu theo ngày, chỉ tính những ngày **có phát sinh** doanh thu (ngày không có đơn không kéo trung bình xuống).`,
    hints: ['Lặp qua các ngày: `VALUES(\'Date\'[Date])`, mỗi ngày tính `[Total Sales]`.', 'AVERAGEX bỏ qua các giá trị BLANK.'],
    solution: `TB mỗi ngày có bán =
AVERAGEX ( VALUES ( 'Date'[Date] ), [Total Sales] )`,
    explain: 'Ngày không có đơn cho `[Total Sales]` là BLANK chứ không phải 0, và AVERAGEX bỏ qua BLANK. Nếu muốn chia cho mọi ngày trong tháng, viết `DIVIDE([Total Sales], COUNTROWS(\'Date\'))`.',
    check: `WITH d AS (SELECT OrderDate d, SUM(SalesAmount) v FROM Sales WHERE OrderDate LIKE '2025%' GROUP BY 1) SELECT 'Tháng ' || CAST(substr(d,6,2) AS INT), AVG(v) FROM d GROUP BY 1`,
    wrong: ["X = DIVIDE([Total Sales], COUNTROWS('Date'))"],
  },
  {
    slug: 'lifetime-spend-column',
    level: 'medium',
    kind: 'column',
    title: 'Cột tổng chi tiêu của khách',
    skills: ['context transition', 'calculated column'],
    docs: ['calculate'],
    column: { table: 'Customer', name: 'LifetimeSales', show: ['CustomerName', 'Segment'] },
    prompt: `Thêm cột **LifetimeSales** vào \`Customer\`: tổng \`Sales[SalesAmount]\` của chính khách hàng đó. Khách chưa mua để trống.`,
    hints: ['Thử `SUM(Sales[SalesAmount])` trước: mọi dòng ra cùng một số. Vì sao?', 'Bọc trong `CALCULATE(...)` để biến dòng khách hiện tại thành bộ lọc.'],
    solution: `Customer[LifetimeSales] =
CALCULATE ( SUM ( Sales[SalesAmount] ) )`,
    explain: 'Calculated column có ngữ cảnh dòng nhưng **không có ngữ cảnh lọc**, nên SUM cộng cả bảng Sales. CALCULATE thực hiện context transition: dòng khách đang tính trở thành bộ lọc, bộ lọc đó truyền sang Sales. Viết `[Total Sales]` cũng được vì measure luôn có CALCULATE ngầm.',
    wrong: ['Customer[LifetimeSales] = SUM(Sales[SalesAmount])'],
  },
  {
    slug: 'first-order-column',
    level: 'medium',
    kind: 'column',
    title: 'Cột ngày mua đầu tiên',
    skills: ['context transition', 'MIN'],
    docs: ['calculate', 'min'],
    column: { table: 'Customer', name: 'FirstOrderDate', show: ['CustomerName', 'SignupDate'] },
    prompt: `Thêm cột **FirstOrderDate** vào \`Customer\`: ngày đặt đơn sớm nhất của khách. Khách chưa mua để trống.`,
    hints: ['Giống bài trước, thay SUM bằng MIN trên cột ngày.'],
    solution: `Customer[FirstOrderDate] =
CALCULATE ( MIN ( Sales[OrderDate] ) )`,
    explain: 'Cột này rất hữu ích cho phân tích khách mới: có thể dùng làm cột nhóm (cohort) ngay trên báo cáo.',
  },
  {
    slug: 'query-top-products',
    level: 'medium',
    kind: 'query',
    title: 'Top 5 sản phẩm với TOPN',
    skills: ['TOPN', 'ADDCOLUMNS'],
    docs: ['topn', 'addcolumns'],
    ordered: true,
    prompt: `Trả về 5 sản phẩm có doanh thu cao nhất (cả hai năm):

| Cột | Nội dung |
|---|---|
| Product[ProductName] | tên sản phẩm |
| Doanh thu | \`[Total Sales]\` |

Sắp xếp doanh thu giảm dần.`,
    hints: ['Tạo bảng tên sản phẩm kèm doanh thu: `ADDCOLUMNS(VALUES(Product[ProductName]), "Doanh thu", [Total Sales])`.', '`TOPN(5, bảng, [Doanh thu])` lấy 5 dòng lớn nhất. TOPN không tự sắp xếp kết quả, cần ORDER BY.'],
    solution: `EVALUATE
TOPN (
    5,
    ADDCOLUMNS ( VALUES ( Product[ProductName] ), "Doanh thu", [Total Sales] ),
    [Doanh thu], DESC
)
ORDER BY [Doanh thu] DESC`,
    explain: 'TOPN trả về **tập** dòng đứng đầu (nếu đồng hạng ở vị trí cuối, có thể nhiều hơn N dòng) nhưng không đảm bảo thứ tự; luôn thêm ORDER BY khi cần thứ tự.',
    check: `SELECT p.ProductName, SUM(SalesAmount) v FROM Sales s JOIN Product p USING(ProductKey) GROUP BY 1 ORDER BY v DESC LIMIT 5`,
  },
  {
    slug: 'query-never-bought',
    level: 'medium',
    kind: 'query',
    title: 'Khách chưa từng mua',
    skills: ['RELATEDTABLE', 'ISEMPTY'],
    docs: ['relatedtable', 'isempty'],
    ordered: true,
    prompt: `Liệt kê khách hàng chưa có dòng nào trong \`Sales\`:

| Cột | Nội dung |
|---|---|
| CustomerName | họ tên |
| City | thành phố |
| SignupDate | ngày đăng ký |

Sắp xếp theo SignupDate tăng dần, rồi CustomerName.`,
    hints: ['Từ một dòng Customer, `RELATEDTABLE(Sales)` trả về các dòng Sales của khách đó.', '`ISEMPTY(bảng)` cho TRUE khi bảng không có dòng.'],
    solution: `EVALUATE
SELECTCOLUMNS (
    FILTER ( Customer, ISEMPTY ( RELATEDTABLE ( Sales ) ) ),
    "CustomerName", Customer[CustomerName],
    "City", Customer[City],
    "SignupDate", Customer[SignupDate]
)
ORDER BY [SignupDate], [CustomerName]`,
    explain: 'RELATEDTABLE là CALCULATETABLE có context transition: dòng Customer hiện tại thành bộ lọc và truyền sang Sales. Cách khác: `FILTER(Customer, [Total Sales] = BLANK())` hoặc `EXCEPT(VALUES(Customer[CustomerKey]), VALUES(Sales[CustomerKey]))`.',
    check: `SELECT CustomerName, City, SignupDate FROM Customer WHERE CustomerKey NOT IN (SELECT CustomerKey FROM Sales) ORDER BY SignupDate, CustomerName`,
  },
  {
    slug: 'query-calendar',
    level: 'medium',
    kind: 'query',
    title: 'Tự tạo bảng lịch với CALENDAR',
    skills: ['CALENDAR', 'ADDCOLUMNS', 'bảng Date'],
    docs: ['calendar', 'addcolumns'],
    ordered: true,
    prompt: `Một yêu cầu của PL-300 là tạo bảng lịch chung (common date table). Viết truy vấn tạo bảng lịch cho **14 ngày đầu năm 2025**:

| Cột | Nội dung |
|---|---|
| Date | ngày |
| Year | năm |
| MonthNumber | tháng (số) |
| Weekday | tên thứ tiếng Anh, ví dụ Wednesday (FORMAT "dddd") |
| IsWeekend | TRUE nếu Thứ Bảy hoặc Chủ Nhật |

Sắp xếp theo Date.`,
    hints: ['`CALENDAR(DATE(2025, 1, 1), DATE(2025, 1, 14))` trả về bảng một cột tên `[Date]`.', 'Thêm cột bằng ADDCOLUMNS, ví dụ `"Year", YEAR([Date])`.', '`WEEKDAY([Date], 2)` cho Thứ Hai = 1 ... Chủ Nhật = 7.'],
    solution: `EVALUATE
ADDCOLUMNS (
    CALENDAR ( DATE ( 2025, 1, 1 ), DATE ( 2025, 1, 14 ) ),
    "Year", YEAR ( [Date] ),
    "MonthNumber", MONTH ( [Date] ),
    "Weekday", FORMAT ( [Date], "dddd" ),
    "IsWeekend", WEEKDAY ( [Date], 2 ) > 5
)
ORDER BY [Date]`,
    explain: 'Trong Power BI, biểu thức này đặt vào New table thành một calculated table. Bảng lịch phải liền mạch (không thiếu ngày), phủ trọn các năm có dữ liệu và được Mark as date table để time intelligence hoạt động đúng.',
  },

  // =====================================================================================
  // HARD
  // =====================================================================================
  {
    slug: 'rank-products',
    level: 'hard',
    kind: 'measure',
    title: 'Xếp hạng sản phẩm với RANKX',
    skills: ['RANKX', 'ALL', 'ISINSCOPE'],
    docs: ['rankx', 'isinscope'],
    measure: 'Hạng',
    visual: { rows: ['Product[ProductName]'], extras: ['[Total Sales]'] },
    prompt: `Tạo measure **Hạng**: thứ hạng doanh thu của sản phẩm trong **tất cả** sản phẩm (1 = cao nhất). Dòng Tổng để trống.`,
    hints: [
      '`RANKX(ALL(Product[ProductName]), [Total Sales])`: lặp qua mọi tên sản phẩm, so doanh thu của ô với từng sản phẩm.',
      'Không có ALL, bảng để xếp hạng chỉ còn đúng 1 sản phẩm của ô, mọi hạng đều là 1.',
      'Dòng Tổng: chỉ tính khi `ISINSCOPE(Product[ProductName])`.',
    ],
    solution: `Hạng =
IF (
    ISINSCOPE ( Product[ProductName] ),
    RANKX ( ALL ( Product[ProductName] ), [Total Sales] )
)`,
    explain: 'RANKX tính `[Total Sales]` cho từng dòng của bảng thứ nhất (có context transition), rồi đếm có bao nhiêu giá trị lớn hơn giá trị của ô hiện tại. ISINSCOPE cho biết ô đang ở cấp sản phẩm hay ở dòng Tổng.',
    check: `WITH x AS (SELECT p.ProductName n, SUM(SalesAmount) v FROM Sales s JOIN Product p USING(ProductKey) GROUP BY 1) SELECT n, RANK() OVER (ORDER BY v DESC) FROM x`,
    wrong: ['X = RANKX(VALUES(Product[ProductName]), [Total Sales])', 'X = RANKX(ALL(Product[ProductName]), [Total Sales])'],
  },
  {
    slug: 'rank-in-category',
    level: 'hard',
    kind: 'measure',
    title: 'Bẫy RANKX trong ma trận hai cấp',
    skills: ['RANKX', 'ALL', 'ngữ cảnh lọc'],
    docs: ['rankx', 'all'],
    measure: 'Hạng toàn bộ',
    visual: { rows: ['Product[Category]', 'Product[ProductName]'], extras: ['[Total Sales]'] },
    prompt: `Ma trận có **ngành hàng** rồi **tên sản phẩm** ở dòng. Nếu dùng công thức của bài trước, \`RANKX(ALL(Product[ProductName]), [Total Sales])\`, bạn sẽ thấy mỗi ngành đều có hạng 1, 2, 3... Hãy chạy thử để thấy.

Tạo measure **Hạng toàn bộ**: thứ hạng của sản phẩm trong **cả 32 sản phẩm**, không phân biệt ngành. Dòng Tổng để trống.`,
    hints: [
      'ALL(Product[ProductName]) chỉ gỡ bộ lọc trên cột tên. Bộ lọc Category của dòng vẫn còn khi RANKX tính [Total Sales] cho từng tên, nên sản phẩm ngành khác ra BLANK.',
      'Cần gỡ cả bộ lọc Category: `ALL(Product)` hoặc `ALL(Product[Category], Product[ProductName])`.',
    ],
    solution: `Hạng toàn bộ =
IF (
    ISINSCOPE ( Product[ProductName] ),
    RANKX ( ALL ( Product[Category], Product[ProductName] ), [Total Sales] )
)`,
    explain: 'RANKX tính biểu thức cho từng dòng của bảng thứ nhất **trong ngữ cảnh lọc của ô** (cộng thêm context transition). Bộ lọc nào không bị gỡ thì vẫn áp dụng. Với ALL(Product[ProductName]), bộ lọc Category còn nguyên nên chỉ các sản phẩm cùng ngành có doanh thu, kết quả thành hạng trong ngành. Đây là hiện tượng rất hay gặp khi thêm một cột mới vào ma trận làm hạng "tự nhiên" thay đổi.',
    check: `WITH x AS (SELECT p.Category c, p.ProductName n, SUM(SalesAmount) v FROM Sales s JOIN Product p USING(ProductKey) GROUP BY 1,2) SELECT c, n, RANK() OVER (ORDER BY v DESC) FROM x`,
    wrong: ['X = IF(ISINSCOPE(Product[ProductName]), RANKX(ALL(Product[ProductName]), [Total Sales]))'],
  },
  {
    slug: 'top3-share',
    level: 'hard',
    kind: 'measure',
    title: 'Top 3 sản phẩm chiếm bao nhiêu doanh thu',
    skills: ['TOPN', 'CALCULATE với bảng'],
    docs: ['topn', 'calculate'],
    measure: '% từ top 3',
    visual: { rows: ["'Date'[Year]"], extras: ['[Total Sales]'] },
    prompt: `Tạo measure **% từ top 3**: doanh thu của 3 sản phẩm bán chạy nhất **trong kỳ đang xét** chia cho doanh thu của kỳ đó.`,
    hints: ['`TOPN(3, ALL(Product[ProductName]), [Total Sales])` trả về bảng 3 tên sản phẩm.', 'Bảng đó dùng làm bộ lọc trong CALCULATE.'],
    solution: `% từ top 3 =
VAR Top3 = TOPN ( 3, ALL ( Product[ProductName] ), [Total Sales] )
RETURN
    DIVIDE ( CALCULATE ( [Total Sales], Top3 ), [Total Sales] )`,
    explain: 'TOPN được tính trong ngữ cảnh của ô, nên top 3 của năm 2024 có thể khác top 3 của năm 2025. Một bảng đặt làm tham số CALCULATE trở thành bộ lọc trên các cột của nó (ở đây là Product[ProductName]).',
    check: `WITH x AS (SELECT CAST(substr(OrderDate,1,4) AS INT) y, p.ProductName n, SUM(SalesAmount) v FROM Sales s JOIN Product p USING(ProductKey) GROUP BY 1,2),
      r AS (SELECT y, v, ROW_NUMBER() OVER (PARTITION BY y ORDER BY v DESC) rn FROM x) SELECT y, SUM(CASE WHEN rn <= 3 THEN v END) * 1.0 / SUM(v) FROM r GROUP BY 1`,
  },
  {
    slug: 'running-total',
    level: 'hard',
    kind: 'measure',
    title: 'Lũy kế từ đầu không reset theo năm',
    skills: ['FILTER(ALL)', 'MAX'],
    docs: ['filter', 'all'],
    measure: 'Lũy kế',
    visual: { rows: ["'Date'[YearMonth]"], extras: ['[Total Sales]'] },
    prompt: `Tạo measure **Lũy kế**: doanh thu cộng dồn từ ngày đầu tiên có dữ liệu tới hết tháng đang xét (không quay về 0 khi sang năm mới).`,
    hints: ['Lấy ngày cuối của kỳ: `MAX(\'Date\'[Date])`. Nên lưu vào biến trước khi dùng trong FILTER.', 'Bộ lọc: mọi ngày trong `ALL(\'Date\'[Date])` nhỏ hơn hoặc bằng ngày đó.'],
    solution: `Lũy kế =
VAR NgayCuoi = MAX ( 'Date'[Date] )
RETURN
    CALCULATE (
        [Total Sales],
        FILTER ( ALL ( 'Date'[Date] ), 'Date'[Date] <= NgayCuoi )
    )`,
    explain: 'Biến NgayCuoi được tính trong ngữ cảnh của ô (tháng đang xét) trước khi vào FILTER. Bên trong FILTER, `\'Date\'[Date]` là ngày của dòng đang lặp. Vì bộ lọc mới nằm trên cột ngày của Date table, bộ lọc YearMonth của ô bị gỡ tự động.',
    check: `WITH m AS (SELECT substr(OrderDate,1,7) ym, SUM(SalesAmount) v FROM Sales GROUP BY 1) SELECT ym, SUM(v) OVER (ORDER BY ym) FROM m`,
    checkTotal: `SELECT SUM(SalesAmount) FROM Sales`,
    wrong: ["X = TOTALYTD([Total Sales], 'Date'[Date])"],
  },
  {
    slug: 'rolling-3m-average',
    level: 'hard',
    kind: 'measure',
    title: 'Trung bình trượt 3 tháng',
    skills: ['DATESINPERIOD', 'AVERAGEX'],
    docs: ['datesinperiod', 'averagex'],
    measure: 'TB 3 tháng',
    visual: { rows: ["'Date'[YearMonth]"], extras: ['[Total Sales]'] },
    prompt: `Tạo measure **TB 3 tháng**: trung bình doanh thu **mỗi tháng** của 3 tháng gần nhất tính tới tháng đang xét (gồm cả tháng đó). Hai tháng đầu tiên trung bình trên số tháng hiện có.

Dòng Tổng: trung bình của 3 tháng cuối cùng (10-12/2025).`,
    hints: ['`DATESINPERIOD(\'Date\'[Date], MAX(\'Date\'[Date]), -3, MONTH)` trả về các ngày của 3 tháng gần nhất.', 'Trong bộ lọc đó, lặp qua từng tháng: `AVERAGEX(VALUES(\'Date\'[YearMonth]), [Total Sales])`.'],
    solution: `TB 3 tháng =
CALCULATE (
    AVERAGEX ( VALUES ( 'Date'[YearMonth] ), [Total Sales] ),
    DATESINPERIOD ( 'Date'[Date], MAX ( 'Date'[Date] ), -3, MONTH )
)`,
    explain: 'Chia tổng 3 tháng cho 3 sẽ sai ở hai tháng đầu (chỉ có 1 hoặc 2 tháng dữ liệu). AVERAGEX trên các tháng đang thấy chỉ chia cho số tháng thực có.',
    check: `WITH m AS (SELECT substr(OrderDate,1,7) ym, SUM(SalesAmount) v FROM Sales GROUP BY 1) SELECT ym, AVG(v) OVER (ORDER BY ym ROWS BETWEEN 2 PRECEDING AND CURRENT ROW) FROM m`,
    checkTotal: `SELECT AVG(v) FROM (SELECT substr(OrderDate,1,7) ym, SUM(SalesAmount) v FROM Sales WHERE OrderDate >= '2025-10' GROUP BY 1)`,
  },
  {
    slug: 'moving-annual-total',
    level: 'hard',
    kind: 'measure',
    title: '12 tháng gần nhất (MAT)',
    skills: ['DATESINPERIOD'],
    docs: ['datesinperiod'],
    measure: 'Doanh thu 12 tháng',
    visual: { rows: ["'Date'[YearMonth]"], filters: ["'Date'[Year] = 2025"], extras: ['[Total Sales]'] },
    prompt: `Tạo measure **Doanh thu 12 tháng**: tổng doanh thu của 12 tháng gần nhất tính tới hết tháng đang xét (Moving Annual Total). Báo cáo đang lọc năm 2025 nhưng tháng 1/2025 vẫn phải cộng cả 11 tháng của năm 2024.`,
    hints: ['DATESINPERIOD với -12 và MONTH.'],
    solution: `Doanh thu 12 tháng =
CALCULATE (
    [Total Sales],
    DATESINPERIOD ( 'Date'[Date], MAX ( 'Date'[Date] ), -12, MONTH )
)`,
    explain: 'MAT làm mượt mùa vụ: mỗi điểm luôn chứa đủ 12 tháng. Đường MAT đi lên nghĩa là năm gần nhất tốt hơn năm trước đó.',
    check: `WITH m AS (SELECT substr(OrderDate,1,7) ym, SUM(SalesAmount) v FROM Sales GROUP BY 1) SELECT ym, t FROM (SELECT ym, SUM(v) OVER (ORDER BY ym ROWS BETWEEN 11 PRECEDING AND CURRENT ROW) t FROM m) WHERE ym LIKE '2025%'`,
  },
  {
    slug: 'new-customers',
    level: 'hard',
    kind: 'measure',
    title: 'Khách mới trong kỳ',
    skills: ['FILTER', 'ALL', 'context transition'],
    docs: ['filter', 'calculate'],
    measure: 'Khách mới',
    visual: { rows: ["'Date'[YearMonth]"] },
    prompt: `Khách mới của một kỳ là khách có đơn trong kỳ và **lần mua đầu tiên** (trên toàn bộ lịch sử) rơi vào kỳ đó.

Tạo measure **Khách mới** theo tháng. Dòng Tổng là số khách đã từng mua.`,
    hints: [
      'Lặp qua khách có mua trong kỳ: `VALUES(Sales[CustomerKey])`.',
      'Ngày mua đầu tiên của khách, bỏ mọi bộ lọc thời gian: `CALCULATE(MIN(Sales[OrderDate]), ALL(\'Date\'))`.',
      'So với ngày đầu kỳ `MIN(\'Date\'[Date])`.',
    ],
    solution: `Khách mới =
VAR DauKy = MIN ( 'Date'[Date] )
RETURN
    COUNTROWS (
        FILTER (
            VALUES ( Sales[CustomerKey] ),
            CALCULATE ( MIN ( Sales[OrderDate] ), ALL ( 'Date' ) ) >= DauKy
        )
    )`,
    explain: 'Với mỗi khách, CALCULATE chuyển khách đó thành bộ lọc (context transition) và ALL(\'Date\') bỏ bộ lọc tháng, nên MIN trả về ngày mua đầu tiên trong toàn bộ lịch sử. Khách đã mua trong kỳ mà mua lần đầu không sớm hơn đầu kỳ thì là khách mới.',
    check: `WITH f AS (SELECT CustomerKey, MIN(OrderDate) d FROM Sales GROUP BY 1) SELECT substr(d,1,7), COUNT(*) FROM f GROUP BY 1`,
    checkTotal: `SELECT COUNT(DISTINCT CustomerKey) FROM Sales`,
  },
  {
    slug: 'returning-customers',
    level: 'hard',
    kind: 'measure',
    title: 'Khách quay lại',
    skills: ['FILTER', 'context transition'],
    docs: ['filter', 'calculate'],
    measure: 'Khách quay lại',
    visual: { rows: ["'Date'[YearMonth]"], filters: ["'Date'[Year] = 2025"] },
    prompt: `Khách quay lại của một kỳ: có đơn trong kỳ **và** đã từng có đơn **trước** ngày đầu kỳ.

Tạo measure **Khách quay lại** theo tháng của năm 2025. Dòng Tổng là số khách mua trong 2025 đã từng mua từ trước 2025.`,
    hints: ['Cấu trúc giống bài Khách mới.', 'Điều kiện: số dòng Sales của khách trong mọi ngày **trước** đầu kỳ lớn hơn 0.'],
    solution: `Khách quay lại =
VAR DauKy = MIN ( 'Date'[Date] )
RETURN
    COUNTROWS (
        FILTER (
            VALUES ( Sales[CustomerKey] ),
            CALCULATE ( COUNTROWS ( Sales ), 'Date'[Date] < DauKy ) > 0
        )
    )`,
    explain: '`\'Date\'[Date] < DauKy` là bộ lọc True/False, DAX hiểu là `FILTER(ALL(\'Date\'[Date]), \'Date\'[Date] < DauKy)`. Nó thay bộ lọc tháng của ô và (vì là cột ngày của Date table) gỡ luôn bộ lọc năm.',
    check: `SELECT substr(s.OrderDate,1,7), COUNT(DISTINCT s.CustomerKey) FROM Sales s WHERE s.OrderDate LIKE '2025%' AND EXISTS (SELECT 1 FROM Sales p WHERE p.CustomerKey = s.CustomerKey AND p.OrderDate < substr(s.OrderDate,1,7) || '-01') GROUP BY 1`,
  },
  {
    slug: 'closing-stock',
    level: 'hard',
    kind: 'measure',
    title: 'Tồn kho cuối kỳ (semi-additive)',
    skills: ['LASTDATE', 'semi-additive'],
    docs: ['lastdate', 'closingbalancemonth'],
    measure: 'Tồn cuối kỳ',
    visual: { rows: ["'Date'[Year]", "'Date'[Quarter]"], subtotals: true },
    prompt: `Bảng \`Stock\` là ảnh chụp tồn kho cuối mỗi tháng. Cộng \`Stock[OnHand]\` qua nhiều tháng là vô nghĩa (đếm một món hàng nhiều lần).

Tạo measure **Tồn cuối kỳ**: tổng tồn kho tại **ngày cuối cùng** của kỳ đang xét (quý, năm, hoặc toàn bộ).`,
    hints: ['Cộng theo sản phẩm thì đúng, nhưng theo thời gian chỉ lấy một thời điểm: đây gọi là measure semi-additive.', '`CALCULATE(SUM(Stock[OnHand]), LASTDATE(\'Date\'[Date]))`.'],
    solution: `Tồn cuối kỳ =
CALCULATE ( SUM ( Stock[OnHand] ), LASTDATE ( 'Date'[Date] ) )`,
    explain: 'LASTDATE trả về ngày cuối cùng đang thấy (31/3 cho Q1, 31/12 cho cả năm). Nếu ảnh chụp không rơi đúng ngày cuối kỳ, dùng `LASTNONBLANK(\'Date\'[Date], CALCULATE(SUM(Stock[OnHand])))` để lấy ngày gần nhất có dữ liệu.',
    check: `SELECT CAST(substr(Date,1,4) AS INT), 'Q' || ((CAST(substr(Date,6,2) AS INT) + 2) / 3), SUM(OnHand) FROM Stock WHERE substr(Date,6,5) IN ('03-31','06-30','09-30','12-31') GROUP BY 1, 2`,
    checkTotal: `SELECT SUM(OnHand) FROM Stock WHERE Date = '2025-12-31'`,
    wrong: ['X = SUM(Stock[OnHand])'],
  },
  {
    slug: 'target-attainment',
    level: 'hard',
    kind: 'measure',
    title: 'Đạt chỉ tiêu: bảng khác độ chi tiết (TREATAS)',
    skills: ['TREATAS', 'granularity'],
    docs: ['treatas'],
    measure: '% đạt chỉ tiêu',
    visual: { rows: ['Product[Category]'], filters: ["'Date'[Year] = 2025"], extras: ['[Total Sales]'] },
    prompt: `Bảng \`Target\` có chỉ tiêu theo **tháng và ngành hàng**. Nó nối với Date (qua MonthStart) nhưng **không** có quan hệ với Product.

Tạo measure **% đạt chỉ tiêu** = doanh thu / chỉ tiêu, theo ngành hàng năm 2025.`,
    hints: ['`SUM(Target[TargetAmount])` theo ngành hàng ra cùng một số ở mọi dòng: bộ lọc Product không tới được Target.', '`TREATAS(VALUES(Product[Category]), Target[Category])` áp các ngành đang thấy lên cột Target[Category].'],
    solution: `% đạt chỉ tiêu =
VAR ChiTieu =
    CALCULATE (
        SUM ( Target[TargetAmount] ),
        TREATAS ( VALUES ( Product[Category] ), Target[Category] )
    )
RETURN
    DIVIDE ( [Total Sales], ChiTieu )`,
    explain: 'TREATAS tạo một "quan hệ ảo" trong phạm vi phép tính: giá trị của Product[Category] được dùng làm bộ lọc trên Target[Category]. Cách khác là tạo bảng dimension Category dùng chung cho cả Product và Target.',
    check: `WITH a AS (SELECT p.Category c, SUM(SalesAmount) v FROM Sales s JOIN Product p USING(ProductKey) WHERE OrderDate LIKE '2025%' GROUP BY 1), t AS (SELECT Category c, SUM(TargetAmount) v FROM Target WHERE MonthStart LIKE '2025%' GROUP BY 1) SELECT a.c, a.v * 1.0 / t.v FROM a JOIN t USING(c)`,
    wrong: ['X = DIVIDE([Total Sales], SUM(Target[TargetAmount]))'],
  },
  {
    slug: 'pct-of-parent',
    level: 'hard',
    kind: 'measure',
    title: '% so với cấp cha trong ma trận',
    skills: ['ISINSCOPE', 'SWITCH'],
    docs: ['isinscope', 'switch'],
    measure: '% cấp cha',
    visual: { rows: ['Product[Category]', 'Product[Subcategory]'], subtotals: true, extras: ['[Total Sales]'] },
    prompt: `Ma trận hai cấp ngành hàng, nhóm hàng có dòng tổng phụ. Tạo measure **% cấp cha**:

- dòng nhóm hàng: chia cho doanh thu ngành của nó
- dòng ngành hàng: chia cho tổng chung
- dòng Tổng: 1`,
    hints: ['Hỏi cấp hiện tại bằng ISINSCOPE, kiểm tra cấp sâu nhất trước.', '`SWITCH(TRUE(), ISINSCOPE(Product[Subcategory]), ..., ISINSCOPE(Product[Category]), ..., 1)`.'],
    solution: `% cấp cha =
SWITCH (
    TRUE (),
    ISINSCOPE ( Product[Subcategory] ),
        DIVIDE ( [Total Sales], CALCULATE ( [Total Sales], ALL ( Product[Subcategory] ) ) ),
    ISINSCOPE ( Product[Category] ),
        DIVIDE ( [Total Sales], CALCULATE ( [Total Sales], ALL ( Product[Category] ) ) ),
    1
)`,
    explain: 'ISINSCOPE đúng khi cột đang là cột nhóm của dòng hiện tại. Ở dòng nhóm hàng cả hai cột đều "in scope", nên phải kiểm tra Subcategory trước.',
    check: `WITH x AS (SELECT p.Category c, p.Subcategory sc, SUM(SalesAmount) v FROM Sales s JOIN Product p USING(ProductKey) GROUP BY 1,2) SELECT c, sc, v * 1.0 / SUM(v) OVER (PARTITION BY c) FROM x`,
  },
  {
    slug: 'allselected-share',
    level: 'hard',
    kind: 'measure',
    title: 'Tỉ trọng trong phần đang chọn (ALLSELECTED)',
    skills: ['ALLSELECTED'],
    docs: ['allselected'],
    measure: '% trong lựa chọn',
    visual: { rows: ['Product[Subcategory]'], filters: ['Product[Category] IN { "Điện tử", "Nhà cửa" }'], extras: ['[Total Sales]'] },
    prompt: `Slicer của trang đang chọn hai ngành "Điện tử" và "Nhà cửa". Tạo measure **% trong lựa chọn**: tỉ trọng của nhóm hàng trên tổng **các nhóm đang hiển thị**, sao cho cộng lại đúng 100%.`,
    hints: ['ALL(Product) sẽ chia cho tổng của cả 3 ngành, kể cả ngành không được chọn.', '`ALLSELECTED(Product)` giữ bộ lọc từ slicer, chỉ bỏ bộ lọc do dòng của visual tạo ra.'],
    solution: `% trong lựa chọn =
DIVIDE ( [Total Sales], CALCULATE ( [Total Sales], ALLSELECTED ( Product ) ) )`,
    explain: 'ALLSELECTED khôi phục bộ lọc "bên ngoài visual" (slicer, bộ lọc trang). Đây là cách các tỉ lệ phần trăm trong Power BI tự cộng thành 100% theo lựa chọn của người xem.',
    check: `WITH x AS (SELECT p.Subcategory sc, SUM(SalesAmount) v FROM Sales s JOIN Product p USING(ProductKey) WHERE p.Category IN ('Điện tử','Nhà cửa') GROUP BY 1) SELECT sc, v * 1.0 / SUM(v) OVER () FROM x`,
    wrong: ['X = DIVIDE([Total Sales], CALCULATE([Total Sales], ALL(Product)))'],
  },
  {
    slug: 'best-month',
    level: 'hard',
    kind: 'measure',
    title: 'Tháng bán tốt nhất của năm',
    skills: ['TOPN', 'MAXX', 'measure dạng chữ'],
    docs: ['topn', 'maxx'],
    measure: 'Tháng tốt nhất',
    visual: { rows: ["'Date'[Year]"] },
    prompt: `Tạo measure dạng chữ **Tháng tốt nhất**: tên tháng (cột \`'Date'[Month]\`) có doanh thu cao nhất trong kỳ đang xét.`,
    hints: ['`TOPN(1, VALUES(\'Date\'[Month]), [Total Sales])` trả về bảng 1 dòng chứa tháng tốt nhất.', 'Lấy giá trị ra bằng một hàm lặp như `MAXX(bảng, \'Date\'[Month])`.'],
    solution: `Tháng tốt nhất =
MAXX (
    TOPN ( 1, VALUES ( 'Date'[Month] ), [Total Sales] ),
    'Date'[Month]
)`,
    explain: 'TOPN trả về bảng, muốn lấy giá trị đơn cần một hàm "rút" giá trị như MAXX, CONCATENATEX hoặc SELECTCOLUMNS kết hợp hàm tổng hợp. Ở dòng Tổng, tháng 12 của hai năm được gộp chung.',
    check: `WITH m AS (SELECT CAST(substr(OrderDate,1,4) AS INT) y, ${MONTH_SQL} mo, SUM(SalesAmount) v FROM Sales GROUP BY 1,2) SELECT y, mo FROM (SELECT y, mo, ROW_NUMBER() OVER (PARTITION BY y ORDER BY v DESC) rn FROM m) WHERE rn = 1`,
  },
  {
    slug: 'customers-above-average',
    level: 'hard',
    kind: 'measure',
    title: 'Khách chi tiêu trên mức trung bình',
    skills: ['VAR', 'AVERAGEX', 'FILTER'],
    docs: ['averagex', 'filter'],
    measure: 'Khách trên TB',
    visual: { rows: ['Customer[Region]'] },
    prompt: `Tạo measure **Khách trên TB**: trong nhóm khách của ô (đã mua hàng), đếm số khách có tổng chi tiêu **lớn hơn** mức chi tiêu trung bình của chính nhóm đó.`,
    hints: ['Tính mức trung bình trước, lưu vào biến: `AVERAGEX(VALUES(Sales[CustomerKey]), [Total Sales])`.', 'Rồi đếm `FILTER(VALUES(Sales[CustomerKey]), [Total Sales] > TrungBinh)`.'],
    solution: `Khách trên TB =
VAR TrungBinh = AVERAGEX ( VALUES ( Sales[CustomerKey] ), [Total Sales] )
RETURN
    COUNTROWS (
        FILTER ( VALUES ( Sales[CustomerKey] ), [Total Sales] > TrungBinh )
    )`,
    explain: 'Biến là bắt buộc ở đây: nếu viết AVERAGEX ngay trong điều kiện FILTER, nó sẽ được tính lại trong ngữ cảnh của từng khách (chỉ một khách), và trung bình khi đó chính là chi tiêu của khách đó.',
    check: `WITH c AS (SELECT cu.Region r, s.CustomerKey k, SUM(SalesAmount) v FROM Sales s JOIN Customer cu USING(CustomerKey) GROUP BY 1,2) SELECT r, SUM(v > a) FROM (SELECT r, v, AVG(v) OVER (PARTITION BY r) a FROM c) GROUP BY 1`,
  },
  {
    slug: 'new-product-sales',
    level: 'hard',
    kind: 'measure',
    title: 'Doanh thu từ sản phẩm mới ra mắt',
    skills: ['SUMX', 'RELATED', 'ngày'],
    docs: ['sumx', 'related'],
    measure: 'Doanh thu hàng mới',
    visual: { rows: ["'Date'[Quarter]"], filters: ["'Date'[Year] = 2025"], extras: ['[Total Sales]'] },
    prompt: `Tạo measure **Doanh thu hàng mới**: doanh thu của các dòng bán xảy ra **trong vòng 90 ngày** kể từ ngày ra mắt của sản phẩm (OrderDate - LaunchDate <= 90).`,
    hints: ['Điều kiện phụ thuộc từng dòng bán, nên cần hàm lặp trên Sales.', 'Trong SUMX, lấy ngày ra mắt bằng `RELATED(Product[LaunchDate])`. Hiệu hai ngày là số ngày.'],
    solution: `Doanh thu hàng mới =
SUMX (
    Sales,
    IF ( Sales[OrderDate] - RELATED ( Product[LaunchDate] ) <= 90, Sales[SalesAmount] )
)`,
    explain: 'IF không có nhánh sai trả về BLANK và SUMX bỏ qua BLANK. Cũng có thể viết `CALCULATE([Total Sales], FILTER(Sales, Sales[OrderDate] - RELATED(Product[LaunchDate]) <= 90))`.',
    check: `SELECT 'Q' || ((CAST(substr(OrderDate,6,2) AS INT) + 2) / 3), SUM(SalesAmount) FROM Sales s JOIN Product p USING(ProductKey) WHERE OrderDate LIKE '2025%' AND julianday(OrderDate) - julianday(LaunchDate) <= 90 GROUP BY 1`,
  },
  {
    slug: 'days-since-last-order',
    level: 'hard',
    kind: 'column',
    title: 'Số ngày từ lần mua cuối (recency)',
    skills: ['DATEDIFF', 'context transition'],
    docs: ['datediff'],
    column: { table: 'Customer', name: 'DaysSinceLastOrder', show: ['CustomerName', 'Segment'] },
    prompt: `Thêm cột **DaysSinceLastOrder** vào \`Customer\`: số ngày từ đơn gần nhất của khách tới ngày 31/12/2025. Khách chưa mua để trống.`,
    hints: ['Ngày đơn gần nhất: `CALCULATE(MAX(Sales[OrderDate]))`.', '`DATEDIFF(ngày đầu, ngày cuối, DAY)`.'],
    solution: `Customer[DaysSinceLastOrder] =
VAR LanCuoi = CALCULATE ( MAX ( Sales[OrderDate] ) )
RETURN
    IF ( NOT ISBLANK ( LanCuoi ), DATEDIFF ( LanCuoi, DATE ( 2025, 12, 31 ), DAY ) )`,
    explain: 'Đây là chữ R (Recency) của phân tích RFM. Kiểm tra ISBLANK trước giúp khách chưa mua không nhận một con số vô nghĩa.',
  },
  {
    slug: 'query-monthly-2025',
    level: 'hard',
    kind: 'query',
    title: 'Bảng tổng hợp tháng của năm 2025',
    skills: ['SUMMARIZECOLUMNS', 'bộ lọc trong truy vấn'],
    docs: ['summarizecolumns', 'treatas'],
    ordered: true,
    prompt: `Viết truy vấn trả về mỗi tháng của **năm 2025** một dòng:

| Cột | Nội dung |
|---|---|
| Date[YearMonth] | năm-tháng |
| Doanh thu | \`[Total Sales]\` |
| Số đơn | \`[Order Count]\` |
| Lũy kế năm | doanh thu YTD |

Sắp xếp theo YearMonth.`,
    hints: ['SUMMARIZECOLUMNS nhận bộ lọc dạng bảng làm tham số, ví dụ `TREATAS({2025}, \'Date\'[Year])`.', 'Hoặc bọc cả SUMMARIZECOLUMNS trong `CALCULATETABLE(..., \'Date\'[Year] = 2025)`.'],
    solution: `EVALUATE
SUMMARIZECOLUMNS (
    'Date'[YearMonth],
    TREATAS ( { 2025 }, 'Date'[Year] ),
    "Doanh thu", [Total Sales],
    "Số đơn", [Order Count],
    "Lũy kế năm", TOTALYTD ( [Total Sales], 'Date'[Date] )
)
ORDER BY 'Date'[YearMonth]`,
    explain: 'Đây gần như đúng truy vấn mà một visual bảng có slicer Year = 2025 gửi đi. Bạn có thể xem truy vấn thật của visual bằng Performance Analyzer > Copy query, rồi dán vào DAX query view.',
    check: `WITH m AS (SELECT substr(OrderDate,1,7) ym, SUM(SalesAmount) v, COUNT(DISTINCT OrderID) n FROM Sales WHERE OrderDate LIKE '2025%' GROUP BY 1) SELECT ym, v, n, SUM(v) OVER (ORDER BY ym) FROM m ORDER BY ym`,
  },
  {
    slug: 'query-best-product-per-category',
    level: 'hard',
    kind: 'query',
    title: 'Sản phẩm bán chạy nhất mỗi ngành (GENERATE)',
    skills: ['GENERATE', 'TOPN', 'context transition'],
    docs: ['generate', 'topn'],
    ordered: true,
    prompt: `Với mỗi ngành hàng, trả về sản phẩm có doanh thu cao nhất:

| Cột | Nội dung |
|---|---|
| Product[Category] | ngành hàng |
| Product[ProductName] | sản phẩm |
| Doanh thu | \`[Total Sales]\` |

Sắp xếp theo ngành hàng.`,
    hints: ['`GENERATE(bảng 1, bảng 2)` tính bảng 2 cho từng dòng của bảng 1 rồi ghép lại.', 'Bảng 2: TOPN 1 trên các sản phẩm **của ngành đang xét**: `CALCULATETABLE(VALUES(Product[ProductName]))` có context transition.'],
    solution: `EVALUATE
GENERATE (
    VALUES ( Product[Category] ),
    TOPN (
        1,
        ADDCOLUMNS (
            CALCULATETABLE ( VALUES ( Product[ProductName] ) ),
            "Doanh thu", [Total Sales]
        ),
        [Doanh thu]
    )
)
ORDER BY Product[Category]`,
    explain: 'Không có CALCULATETABLE, `VALUES(Product[ProductName])` sẽ không thấy ngành đang lặp (ngữ cảnh dòng không tự lọc), và mọi ngành đều ra cùng một sản phẩm.',
    check: `WITH x AS (SELECT p.Category c, p.ProductName n, SUM(SalesAmount) v FROM Sales s JOIN Product p USING(ProductKey) GROUP BY 1,2) SELECT c, n, v FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY c ORDER BY v DESC) rn FROM x) WHERE rn = 1`,
    checkUnordered: true, // SQLite sorts Đ after N; the DAX side uses Vietnamese collation
  },

  // =====================================================================================
  // NIGHTMARE
  // =====================================================================================
  {
    slug: 'abc-classification',
    level: 'nightmare',
    kind: 'measure',
    title: 'Phân loại ABC (Pareto)',
    skills: ['ADDCOLUMNS', 'lũy kế', 'bảng ảo'],
    docs: ['addcolumns', 'sumx'],
    measure: 'Nhóm ABC',
    visual: { rows: ['Product[ProductName]'], extras: ['[Total Sales]'] },
    prompt: `Xếp sản phẩm theo doanh thu giảm dần, tính tỉ trọng **lũy kế** (gồm cả chính nó). Tạo measure **Nhóm ABC**:

- "A" nếu lũy kế <= 70%
- "B" nếu lũy kế <= 90%
- "C" cho phần còn lại

Dòng Tổng để trống. Các sản phẩm cùng doanh thu có cùng lũy kế.`,
    hints: [
      'Tạo bảng ảo mọi sản phẩm kèm doanh thu: `ADDCOLUMNS(ALL(Product[ProductName]), "S", [Total Sales])`.',
      'Lũy kế của sản phẩm hiện tại = tổng [S] của các dòng có [S] >= doanh thu hiện tại.',
      'Chia cho tổng [S] của cả bảng rồi dùng SWITCH(TRUE()).',
    ],
    solution: `Nhóm ABC =
VAR DoanhThu = [Total Sales]
VAR Bang = ADDCOLUMNS ( ALL ( Product[ProductName] ), "S", [Total Sales] )
VAR LuyKe = SUMX ( FILTER ( Bang, [S] >= DoanhThu ), [S] )
VAR TiLe = DIVIDE ( LuyKe, SUMX ( Bang, [S] ) )
RETURN
    IF (
        ISINSCOPE ( Product[ProductName] ),
        SWITCH ( TRUE (), TiLe <= 0.7, "A", TiLe <= 0.9, "B", "C" )
    )`,
    explain: 'Bảng ảo trong biến chỉ được tính một lần cho mỗi ô. Tên cột [S] của bảng ảo dùng được trong FILTER và SUMX. Phân tích ABC giúp tập trung quản lý tồn kho vào nhóm A, thường là số ít sản phẩm mang lại phần lớn doanh thu.',
    check: `WITH x AS (SELECT p.ProductName n, SUM(SalesAmount) v FROM Sales s JOIN Product p USING(ProductKey) GROUP BY 1),
      c AS (SELECT n, SUM(v) OVER (ORDER BY v DESC RANGE UNBOUNDED PRECEDING) * 1.0 / SUM(v) OVER () r FROM x)
      SELECT n, CASE WHEN r <= 0.7 THEN 'A' WHEN r <= 0.9 THEN 'B' ELSE 'C' END FROM c`,
  },
  {
    slug: 'customer-retention',
    level: 'nightmare',
    kind: 'measure',
    title: 'Tỉ lệ giữ chân khách theo năm',
    skills: ['bảng ảo', 'INTERSECT', 'PREVIOUSYEAR'],
    docs: ['intersect', 'previousyear', 'calculatetable'],
    measure: 'Giữ chân %',
    visual: { rows: ['Customer[Region]'], filters: ["'Date'[Year] = 2025"] },
    prompt: `Tạo measure **Giữ chân %**: trong số khách mua hàng ở **năm trước**, bao nhiêu phần trăm cũng mua ở năm đang xét.

Trang báo cáo đang lọc năm 2025, ma trận chia theo miền.`,
    hints: [
      'Danh sách khách năm nay: `VALUES(Sales[CustomerKey])`.',
      'Danh sách khách năm trước: `CALCULATETABLE(VALUES(Sales[CustomerKey]), PREVIOUSYEAR(\'Date\'[Date]))`.',
      'Giao hai danh sách bằng INTERSECT rồi đếm dòng.',
    ],
    solution: `Giữ chân % =
VAR KhachNamNay = VALUES ( Sales[CustomerKey] )
VAR KhachNamTruoc =
    CALCULATETABLE ( VALUES ( Sales[CustomerKey] ), PREVIOUSYEAR ( 'Date'[Date] ) )
RETURN
    DIVIDE (
        COUNTROWS ( INTERSECT ( KhachNamNay, KhachNamTruoc ) ),
        COUNTROWS ( KhachNamTruoc )
    )`,
    explain: 'Biến dạng bảng giữ lại "dòng dõi" (lineage) của cột Sales[CustomerKey], nên INTERSECT so được hai danh sách. Nếu đặt năm 2024 lên ma trận, PREVIOUSYEAR trỏ tới năm 2023 không có trong bảng Date, mẫu số trống nên kết quả trống.',
    check: `WITH a AS (SELECT DISTINCT c.Region r, s.CustomerKey k FROM Sales s JOIN Customer c USING(CustomerKey) WHERE OrderDate LIKE '2025%'),
      b AS (SELECT DISTINCT c.Region r, s.CustomerKey k FROM Sales s JOIN Customer c USING(CustomerKey) WHERE OrderDate LIKE '2024%')
      SELECT b.r, COUNT(a.k) * 1.0 / COUNT(*) FROM b LEFT JOIN a ON a.r = b.r AND a.k = b.k GROUP BY 1`,
    wrong: ['X = DIVIDE(DISTINCTCOUNT(Sales[CustomerKey]), CALCULATE(DISTINCTCOUNT(Sales[CustomerKey]), PREVIOUSYEAR(\'Date\'[Date])))'],
  },
  {
    slug: 'avg-days-between-orders',
    level: 'nightmare',
    kind: 'measure',
    title: 'Chu kỳ mua lại trung bình',
    skills: ['AVERAGEX', 'context transition', 'ngày'],
    docs: ['averagex', 'calculate'],
    measure: 'Chu kỳ mua (ngày)',
    visual: { rows: ['Customer[Region]'] },
    prompt: `Với mỗi khách có **ít nhất 2 đơn**, chu kỳ mua = (ngày đơn cuối - ngày đơn đầu) / (số đơn - 1).

Tạo measure **Chu kỳ mua (ngày)**: trung bình chu kỳ mua của các khách đó, theo miền.`,
    hints: [
      'Lọc khách có hơn 1 đơn: `FILTER(VALUES(Sales[CustomerKey]), [Order Count] > 1)`.',
      'Trong AVERAGEX, mỗi khách: `CALCULATE(MAX(Sales[OrderDate])) - CALCULATE(MIN(Sales[OrderDate]))` là số ngày.',
    ],
    solution: `Chu kỳ mua (ngày) =
AVERAGEX (
    FILTER ( VALUES ( Sales[CustomerKey] ), [Order Count] > 1 ),
    VAR SoDon = [Order Count]
    VAR SoNgay = CALCULATE ( MAX ( Sales[OrderDate] ) ) - CALCULATE ( MIN ( Sales[OrderDate] ) )
    RETURN DIVIDE ( SoNgay, SoDon - 1 )
)`,
    explain: 'Biến có thể khai báo ngay trong biểu thức của hàm lặp; khi đó nó được tính lại cho từng dòng (từng khách). Mỗi CALCULATE trong đó đều thực hiện context transition trên khách đang lặp.',
    check: `WITH c AS (SELECT cu.Region r, s.CustomerKey k, COUNT(DISTINCT OrderID) n, julianday(MAX(OrderDate)) - julianday(MIN(OrderDate)) d FROM Sales s JOIN Customer cu USING(CustomerKey) GROUP BY 1,2) SELECT r, AVG(d / (n - 1)) FROM c WHERE n > 1 GROUP BY 1`,
  },
  {
    slug: 'days-of-cover',
    level: 'nightmare',
    kind: 'measure',
    title: 'Tồn kho đủ bán bao nhiêu ngày',
    skills: ['semi-additive', 'DATESINPERIOD', 'VAR'],
    docs: ['datesinperiod', 'lastdate'],
    measure: 'Số ngày tồn',
    visual: { rows: ['Product[Category]'], filters: ["'Date'[YearMonth] = \"2025-12\""] },
    prompt: `Tại cuối tháng 12/2025, tồn kho đủ bán trong bao nhiêu ngày nếu tốc độ bán giữ như **90 ngày gần nhất**?

Số ngày tồn = tồn cuối kỳ / (số lượng bán trong 90 ngày gần nhất / 90). Dùng \`[Total Quantity]\` cho số lượng bán.`,
    hints: [
      'Tồn cuối kỳ như bài semi-additive: `CALCULATE(SUM(Stock[OnHand]), LASTDATE(\'Date\'[Date]))`.',
      '90 ngày gần nhất: `DATESINPERIOD(\'Date\'[Date], MAX(\'Date\'[Date]), -90, DAY)`.',
    ],
    solution: `Số ngày tồn =
VAR TonCuoi = CALCULATE ( SUM ( Stock[OnHand] ), LASTDATE ( 'Date'[Date] ) )
VAR Ban90 =
    CALCULATE ( [Total Quantity], DATESINPERIOD ( 'Date'[Date], MAX ( 'Date'[Date] ), -90, DAY ) )
RETURN
    DIVIDE ( TonCuoi, DIVIDE ( Ban90, 90 ) )`,
    explain: 'Chỉ số "days of cover" ghép một measure semi-additive (tồn kho tại một thời điểm) với một measure cộng dồn theo cửa sổ thời gian. Ngành có số ngày quá cao đang tồn đọng vốn, quá thấp thì có nguy cơ hết hàng.',
    check: `WITH st AS (SELECT p.Category c, SUM(OnHand) v FROM Stock s JOIN Product p USING(ProductKey) WHERE Date = '2025-12-31' GROUP BY 1),
      q AS (SELECT p.Category c, SUM(Quantity) v FROM Sales s JOIN Product p USING(ProductKey) WHERE OrderDate > '2025-10-02' GROUP BY 1)
      SELECT st.c, st.v / (q.v / 90.0) FROM st JOIN q USING(c)`,
  },
  {
    slug: 'query-spend-bands',
    level: 'nightmare',
    kind: 'query',
    title: 'Phân nhóm khách theo mức chi tiêu',
    skills: ['bảng ảo', 'VAR', 'ADDCOLUMNS'],
    docs: ['addcolumns', 'filter'],
    ordered: true,
    prompt: `Chia khách **đã mua hàng** theo tổng chi tiêu cả hai năm:

- "1. Dưới 5 triệu"
- "2. 5 đến dưới 15 triệu"
- "3. Từ 15 triệu"

Trả về mỗi nhóm một dòng:

| Cột | Nội dung |
|---|---|
| Nhóm | tên nhóm như trên |
| Số khách | số khách trong nhóm |
| Doanh thu | tổng chi tiêu của nhóm |

Sắp xếp theo Nhóm.`,
    hints: [
      'Bước 1: biến bảng khách kèm chi tiêu và nhóm: `ADDCOLUMNS(VALUES(Sales[CustomerKey]), "Chi", [Total Sales], "Nhom", SWITCH(TRUE(), ...))`.',
      'Bước 2: lặp qua danh sách tên nhóm `{ "1. ...", "2. ...", "3. ..." }` (cột tên [Value]) và đếm, cộng trên bảng ở bước 1.',
    ],
    solution: `EVALUATE
VAR Khach =
    ADDCOLUMNS (
        VALUES ( Sales[CustomerKey] ),
        "Chi", [Total Sales],
        "Nhom", SWITCH (
            TRUE (),
            [Total Sales] < 5000000, "1. Dưới 5 triệu",
            [Total Sales] < 15000000, "2. 5 đến dưới 15 triệu",
            "3. Từ 15 triệu"
        )
    )
RETURN
    SELECTCOLUMNS (
        { "1. Dưới 5 triệu", "2. 5 đến dưới 15 triệu", "3. Từ 15 triệu" },
        "Nhóm", [Value],
        "Số khách", VAR n = [Value] RETURN COUNTROWS ( FILTER ( Khach, [Nhom] = n ) ),
        "Doanh thu", VAR n = [Value] RETURN SUMX ( FILTER ( Khach, [Nhom] = n ), [Chi] )
    )
ORDER BY [Nhóm]`,
    explain: 'Nhóm dựa trên measure (chi tiêu) không thể làm bằng calculated column nếu muốn phản ứng theo slicer; bảng ảo trong truy vấn hoặc một bảng phân nhóm rời (disconnected table) là hai cách phổ biến. Biến n giữ tên nhóm của dòng ngoài để so trong FILTER.',
    check: `WITH c AS (SELECT CustomerKey, SUM(SalesAmount) v FROM Sales GROUP BY 1) SELECT CASE WHEN v < 5000000 THEN '1. Dưới 5 triệu' WHEN v < 15000000 THEN '2. 5 đến dưới 15 triệu' ELSE '3. Từ 15 triệu' END g, COUNT(*), SUM(v) FROM c GROUP BY 1 ORDER BY 1`,
  },
  {
    slug: 'query-cohort',
    level: 'nightmare',
    kind: 'query',
    title: 'Cohort theo quý mua đầu tiên',
    skills: ['cohort', 'bảng ảo', 'IN'],
    docs: ['calculatetable', 'addcolumns'],
    ordered: true,
    prompt: `Nhóm khách theo **quý của lần mua đầu tiên** (cohort, dạng \`2024-Q1\`). Với mỗi cohort trả về:

| Cột | Nội dung |
|---|---|
| Cohort | ví dụ 2024-Q1 |
| Số khách | số khách của cohort |
| Còn mua Q4/2025 | số khách của cohort có đơn trong quý 4/2025 |

Sắp xếp theo Cohort.`,
    hints: [
      'Bảng khách kèm cohort: `ADDCOLUMNS(VALUES(Sales[CustomerKey]), "Cohort", VAR d = CALCULATE(MIN(Sales[OrderDate])) RETURN YEAR(d) & "-Q" & QUARTER(d))`.',
      'Danh sách khách mua trong Q4/2025: `CALCULATETABLE(VALUES(Sales[CustomerKey]), \'Date\'[Year] = 2025, \'Date\'[Quarter] = "Q4")`.',
      'Kiểm tra khách có trong danh sách: `Sales[CustomerKey] IN DanhSach`.',
    ],
    solution: `EVALUATE
VAR Khach =
    ADDCOLUMNS (
        VALUES ( Sales[CustomerKey] ),
        "Cohort",
            VAR d = CALCULATE ( MIN ( Sales[OrderDate] ) )
            RETURN YEAR ( d ) & "-Q" & QUARTER ( d )
    )
VAR MuaQ4 =
    CALCULATETABLE ( VALUES ( Sales[CustomerKey] ), 'Date'[Year] = 2025, 'Date'[Quarter] = "Q4" )
RETURN
    ADDCOLUMNS (
        DISTINCT ( SELECTCOLUMNS ( Khach, "Cohort", [Cohort] ) ),
        "Số khách", VAR c = [Cohort] RETURN COUNTROWS ( FILTER ( Khach, [Cohort] = c ) ),
        "Còn mua Q4/2025",
            VAR c = [Cohort]
            RETURN COUNTROWS ( FILTER ( Khach, [Cohort] = c && Sales[CustomerKey] IN MuaQ4 ) )
    )
ORDER BY [Cohort]`,
    explain: 'Phân tích cohort trả lời: khách đến từ đợt nào còn ở lại lâu nhất? Cột Sales[CustomerKey] của bảng Khach vẫn giữ lineage nên so được với danh sách MuaQ4 bằng IN. Nếu kết quả "Còn mua" là trống, COUNTROWS của bảng rỗng trả về BLANK.',
    check: `WITH f AS (SELECT CustomerKey k, MIN(OrderDate) d FROM Sales GROUP BY 1), q4 AS (SELECT DISTINCT CustomerKey k FROM Sales WHERE OrderDate >= '2025-10-01') SELECT substr(d,1,4) || '-Q' || ((CAST(substr(d,6,2) AS INT) + 2) / 3) c, COUNT(*), COUNT(q4.k) FROM f LEFT JOIN q4 USING(k) GROUP BY 1 ORDER BY 1`,
  },
];
