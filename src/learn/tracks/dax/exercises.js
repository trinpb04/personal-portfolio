// DAX practice exercises (auto-graded in the browser by the DAX simulator).
// kind 'measure': the learner writes "Name = expression"; it is evaluated in a matrix visual
//   (visual.rows = row fields, visual.filters = report-level filters, visual.extras = reference
//   measures shown next to it) and every cell is compared with the reference solution.
// kind 'column': a calculated column; every row of the table is compared.
// kind 'query':  a DAX query (EVALUATE ...); the result table is compared like the SQL track.
// check / checkTotal: SQLite queries over the same data used by tools/verify-dax.mjs.
// wrong: plausible wrong answers that must NOT pass.
import hard from './exercises-hard.js';
import stats from './exercises-stats.js';

const exercises = [
  // =====================================================================================
  // EASY
  // =====================================================================================
  {
    slug: 'first-measure',
    level: 'easy',
    kind: 'measure',
    title: 'Measure đầu tiên: doanh thu',
    skills: ['SUM', 'measure'],
    docs: ['sum'],
    measure: 'Doanh thu',
    visual: { rows: ["'Date'[Year]"] },
    prompt: `Tạo measure **Doanh thu** bằng tổng cột \`Sales[SalesAmount]\`.

Ma trận bên phải đặt \`'Date'[Year]\` ở dòng, measure của bạn ở cột giá trị. Mỗi ô phải ra doanh thu của năm đó, dòng Tổng là doanh thu cả hai năm.`,
    hints: [
      'Measure viết theo dạng `Tên measure = biểu thức`.',
      'Hàm tổng hợp một cột là `SUM(Bảng[Cột])`.',
    ],
    solution: `Doanh thu =
SUM ( Sales[SalesAmount] )`,
    explain: `Measure không tính trước cho từng dòng mà được tính lại trong **ngữ cảnh lọc** của từng ô: ô năm 2024 chỉ "nhìn thấy" các dòng Sales có OrderDate thuộc 2024 (nhờ quan hệ Sales[OrderDate] tới Date[Date]), dòng Tổng thì không có bộ lọc năm.

Mô hình đã có sẵn measure \`[Total Sales]\` với đúng công thức này; các bài sau sẽ dùng lại nó.`,
    check: `SELECT CAST(substr(OrderDate,1,4) AS INT), SUM(SalesAmount) FROM Sales GROUP BY 1`,
    checkTotal: `SELECT SUM(SalesAmount) FROM Sales`,
    wrong: ['X = SUM(Sales[Quantity])'],
  },
  {
    slug: 'order-count',
    level: 'easy',
    kind: 'measure',
    title: 'Đếm số đơn, không phải số dòng',
    skills: ['DISTINCTCOUNT', 'COUNTROWS'],
    docs: ['distinctcount', 'countrows'],
    measure: 'Số đơn',
    visual: { rows: ['Sales[Channel]'] },
    prompt: `Mỗi dòng của bảng \`Sales\` là **một dòng hàng**, một đơn có thể có 2 đến 3 dòng.

Tạo measure **Số đơn** đếm số đơn hàng (số \`Sales[OrderID]\` khác nhau) theo từng kênh bán.`,
    hints: ['`COUNTROWS(Sales)` đếm dòng hàng, sẽ ra số lớn hơn số đơn.', 'Đếm số giá trị khác nhau của một cột: `DISTINCTCOUNT`.'],
    solution: `Số đơn =
DISTINCTCOUNT ( Sales[OrderID] )`,
    explain: `\`DISTINCTCOUNT(Sales[OrderID])\` đếm số mã đơn khác nhau trong ngữ cảnh lọc hiện tại. \`COUNTROWS(Sales)\` thì đếm dòng hàng nên luôn lớn hơn hoặc bằng.

Đây là lỗi rất hay gặp khi bảng fact có độ chi tiết (grain) là dòng hàng chứ không phải đơn.`,
    check: `SELECT Channel, COUNT(DISTINCT OrderID) FROM Sales GROUP BY 1`,
    wrong: ['X = COUNTROWS(Sales)'],
  },
  {
    slug: 'gross-profit',
    level: 'easy',
    kind: 'measure',
    title: 'Lợi nhuận gộp từ hai measure có sẵn',
    skills: ['measure branching'],
    docs: [],
    measure: 'Lợi nhuận gộp',
    visual: { rows: ['Product[Category]'], extras: ['[Total Sales]', '[Total Cost]'] },
    prompt: `Mô hình có sẵn \`[Total Sales]\` (doanh thu) và \`[Total Cost]\` (giá vốn).

Tạo measure **Lợi nhuận gộp** = doanh thu trừ giá vốn, theo ngành hàng.`,
    hints: ['Measure có thể dùng lại measure khác bằng tên trong ngoặc vuông: `[Total Sales]`.'],
    solution: `Lợi nhuận gộp =
[Total Sales] - [Total Cost]`,
    explain: `Xây measure mới từ measure có sẵn (measure branching) giúp công thức ngắn và nhất quán: nếu định nghĩa doanh thu thay đổi, mọi measure dùng lại nó tự cập nhật.

Viết \`SUM(Sales[SalesAmount]) - SUM(Sales[TotalCost])\` cũng ra cùng kết quả.`,
    check: `SELECT p.Category, SUM(SalesAmount - TotalCost) FROM Sales s JOIN Product p USING(ProductKey) GROUP BY 1`,
  },
  {
    slug: 'margin-percent',
    level: 'easy',
    kind: 'measure',
    title: 'Biên lợi nhuận với DIVIDE',
    skills: ['DIVIDE', 'tỉ lệ'],
    docs: ['divide'],
    measure: 'Biên LN %',
    visual: { rows: ['Product[Subcategory]'], extras: ['[Total Sales]'] },
    prompt: `Tạo measure **Biên LN %** = (doanh thu - giá vốn) / doanh thu, theo nhóm hàng.

Kết quả là số thập phân (0,42 nghĩa là 42%). Dùng phép chia an toàn để không lỗi khi doanh thu bằng 0.`,
    hints: ['`DIVIDE(tử, mẫu)` trả về BLANK khi mẫu bằng 0 hoặc trống, thay vì lỗi.'],
    solution: `Biên LN % =
DIVIDE ( [Total Sales] - [Total Cost], [Total Sales] )`,
    explain: `\`DIVIDE\` là cách chia được khuyến nghị trong DAX: không cần tự viết \`IF(mẫu = 0, ...)\`.

Lưu ý dòng Tổng: biên lợi nhuận tổng **không phải** trung bình cộng biên của các nhóm, vì measure được tính lại trên toàn bộ dữ liệu.`,
    check: `SELECT p.Subcategory, SUM(SalesAmount - TotalCost) * 1.0 / SUM(SalesAmount) FROM Sales s JOIN Product p USING(ProductKey) GROUP BY 1`,
  },
  {
    slug: 'weighted-price',
    level: 'easy',
    kind: 'measure',
    title: 'Giá bán bình quân: AVERAGE hay chia tổng?',
    skills: ['DIVIDE', 'AVERAGE'],
    docs: ['average', 'divide'],
    measure: 'Giá bình quân',
    visual: { rows: ['Product[Category]'] },
    prompt: `Tạo measure **Giá bình quân** = doanh thu chia tổng số lượng bán (giá bình quân gia quyền theo số lượng).

Cẩn thận: \`AVERAGE(Sales[UnitPrice])\` tính trung bình theo **dòng**, không quan tâm mỗi dòng bán 1 hay 3 cái, và bỏ qua giảm giá.`,
    hints: ['Có sẵn `[Total Quantity]` = tổng `Sales[Quantity]`.'],
    solution: `Giá bình quân =
DIVIDE ( [Total Sales], [Total Quantity] )`,
    explain: `Trung bình của tỉ lệ khác với tỉ lệ của tổng. Khi một dòng bán 3 sản phẩm, nó phải nặng gấp ba dòng bán 1 sản phẩm; chia tổng doanh thu cho tổng số lượng làm đúng điều đó và đã tính cả giảm giá.`,
    check: `SELECT p.Category, SUM(SalesAmount) * 1.0 / SUM(Quantity) FROM Sales s JOIN Product p USING(ProductKey) GROUP BY 1`,
    wrong: ['X = AVERAGE(Sales[UnitPrice])'],
  },
  {
    slug: 'buyer-count',
    level: 'easy',
    kind: 'measure',
    title: 'Số khách đã mua hàng',
    skills: ['DISTINCTCOUNT', 'hướng lọc'],
    docs: ['distinctcount'],
    measure: 'Số khách mua',
    visual: { rows: ['Customer[Region]'] },
    prompt: `Tạo measure **Số khách mua**: số khách hàng khác nhau có ít nhất một dòng trong \`Sales\`, theo miền.

Bảng \`Customer\` có 140 khách nhưng không phải ai cũng đã mua.`,
    hints: ['Đếm khách **trong bảng Sales**, không phải trong bảng Customer.'],
    solution: `Số khách mua =
DISTINCTCOUNT ( Sales[CustomerKey] )`,
    explain: `\`COUNTROWS(Customer)\` đếm mọi khách của miền, kể cả khách chưa mua. \`DISTINCTCOUNT(Sales[CustomerKey])\` chỉ đếm khách xuất hiện trong bảng fact sau khi bộ lọc Region truyền từ Customer sang Sales qua quan hệ.`,
    check: `SELECT c.Region, COUNT(DISTINCT s.CustomerKey) FROM Sales s JOIN Customer c USING(CustomerKey) GROUP BY 1`,
    wrong: ['X = COUNTROWS(Customer)'],
  },
  {
    slug: 'last-sale-date',
    level: 'easy',
    kind: 'measure',
    title: 'Ngày bán gần nhất',
    skills: ['MAX', 'ngày'],
    docs: ['max'],
    measure: 'Ngày bán gần nhất',
    visual: { rows: ['Product[ProductName]'], filters: ['Product[Category] = "Điện tử"'] },
    prompt: `Với các sản phẩm ngành Điện tử (bộ lọc của trang báo cáo), tạo measure **Ngày bán gần nhất**: ngày đặt hàng mới nhất của sản phẩm đó.`,
    hints: ['`MAX` dùng được cho cột ngày, không chỉ cột số.'],
    solution: `Ngày bán gần nhất =
MAX ( Sales[OrderDate] )`,
    explain: `MIN và MAX trả về giá trị nhỏ nhất, lớn nhất của cột trong ngữ cảnh lọc; với cột ngày đó là ngày sớm nhất, muộn nhất. Sản phẩm ngừng bán (như Micro thu âm USB) sẽ có ngày cũ hơn hẳn.`,
    check: `SELECT p.ProductName, MAX(OrderDate) FROM Sales s JOIN Product p USING(ProductKey) WHERE p.Category = 'Điện tử' GROUP BY 1`,
  },
  {
    slug: 'gross-before-discount',
    level: 'easy',
    kind: 'measure',
    title: 'Doanh thu trước giảm giá với SUMX',
    skills: ['SUMX', 'row context'],
    docs: ['sumx'],
    measure: 'Doanh thu gốc',
    visual: { rows: ["'Date'[Year]"], extras: ['[Total Sales]'] },
    prompt: `Tạo measure **Doanh thu gốc** = tổng của Quantity * UnitPrice trên từng dòng bán (chưa trừ giảm giá).

Không có cột nào chứa sẵn giá trị này, bạn phải tính theo từng dòng rồi cộng lại.`,
    hints: ['Hàm lặp `SUMX(Bảng, biểu thức)` tính biểu thức cho từng dòng rồi cộng.', 'Bên trong SUMX có ngữ cảnh dòng nên viết được `Sales[Quantity] * Sales[UnitPrice]`.'],
    solution: `Doanh thu gốc =
SUMX ( Sales, Sales[Quantity] * Sales[UnitPrice] )`,
    explain: `\`SUM(Sales[Quantity]) * SUM(Sales[UnitPrice])\` là sai: nhân hai tổng chứ không phải tổng của các tích. \`SUMX\` tạo **ngữ cảnh dòng** trên Sales (chỉ những dòng nằm trong ngữ cảnh lọc của ô), tính tích cho từng dòng rồi cộng.`,
    check: `SELECT CAST(substr(OrderDate,1,4) AS INT), SUM(Quantity * UnitPrice) FROM Sales GROUP BY 1`,
    wrong: ['X = SUM(Sales[Quantity]) * SUM(Sales[UnitPrice])'],
  },
  {
    slug: 'discount-given',
    level: 'easy',
    kind: 'measure',
    title: 'Tiền giảm giá đã cho khách',
    skills: ['SUMX'],
    docs: ['sumx'],
    measure: 'Tiền giảm giá',
    visual: { rows: ['Sales[Channel]'] },
    prompt: `Tạo measure **Tiền giảm giá** = tổng của Quantity * UnitPrice * Discount trên từng dòng, theo kênh bán.`,
    hints: ['Giống bài trước, thêm `Sales[Discount]` vào tích.'],
    solution: `Tiền giảm giá =
SUMX ( Sales, Sales[Quantity] * Sales[UnitPrice] * Sales[Discount] )`,
    explain: 'Cũng có thể viết `[Doanh thu gốc] - [Total Sales]` nếu đã có measure Doanh thu gốc; hai cách cho cùng kết quả vì SalesAmount không bị làm tròn lệch trong dữ liệu này.',
    check: `SELECT Channel, SUM(Quantity * UnitPrice * Discount) FROM Sales GROUP BY 1`,
  },
  {
    slug: 'product-margin-column',
    level: 'easy',
    kind: 'column',
    title: 'Calculated column: lãi trên mỗi sản phẩm',
    skills: ['calculated column'],
    docs: [],
    column: { table: 'Product', name: 'UnitMargin', show: ['ProductName', 'ListPrice', 'UnitCost'] },
    prompt: `Thêm cột tính toán **UnitMargin** vào bảng \`Product\` = giá niêm yết trừ giá vốn của chính sản phẩm đó.`,
    hints: ['Cột tính toán được tính một lần cho mỗi dòng, có sẵn ngữ cảnh dòng.', 'Viết theo dạng `Product[UnitMargin] = ...`.'],
    solution: `Product[UnitMargin] =
Product[ListPrice] - Product[UnitCost]`,
    explain: `Trong calculated column, \`Product[ListPrice]\` nghĩa là "giá của dòng đang tính". Cũng biểu thức này mà đặt trong measure sẽ báo lỗi vì measure không có ngữ cảnh dòng.

Dùng cột khi cần giá trị cố định theo từng dòng để lọc, nhóm, hay làm slicer; dùng measure cho mọi phép tổng hợp.`,
  },
  {
    slug: 'related-category-column',
    level: 'easy',
    kind: 'column',
    title: 'RELATED: kéo ngành hàng về bảng Sales',
    skills: ['RELATED', 'calculated column'],
    docs: ['related'],
    column: { table: 'Sales', name: 'Category', show: ['SalesKey', 'ProductKey'] },
    prompt: `Thêm cột **Category** vào bảng \`Sales\`, lấy ngành hàng của sản phẩm trên từng dòng bán.`,
    hints: ['Sales nằm phía "nhiều" của quan hệ tới Product.', '`RELATED(Product[Category])` đi theo quan hệ từ dòng hiện tại sang bảng phía "một".'],
    solution: `Sales[Category] =
RELATED ( Product[Category] )`,
    explain: `RELATED chỉ chạy trong ngữ cảnh dòng (calculated column hoặc hàm lặp) và theo hướng từ bảng nhiều sang bảng một. Chiều ngược lại (từ Product nhìn sang các dòng Sales) dùng \`RELATEDTABLE\`.

Trên thực tế bạn hiếm khi cần cột này: bộ lọc Product[Category] đã tự truyền sang Sales qua quan hệ.`,
  },
  {
    slug: 'price-band-column',
    level: 'easy',
    kind: 'column',
    title: 'Phân nhóm giá với SWITCH(TRUE())',
    skills: ['SWITCH', 'calculated column'],
    docs: ['switch'],
    column: { table: 'Product', name: 'PriceBand', show: ['ProductName', 'ListPrice'] },
    prompt: `Thêm cột **PriceBand** vào \`Product\`:

- giá niêm yết dưới 200.000: "Rẻ"
- từ 200.000 tới dưới 600.000: "Vừa"
- từ 600.000 trở lên: "Cao"`,
    hints: ['`SWITCH(TRUE(), điều kiện 1, kết quả 1, điều kiện 2, kết quả 2, mặc định)` trả về kết quả của điều kiện đúng đầu tiên.'],
    solution: `Product[PriceBand] =
SWITCH (
    TRUE (),
    Product[ListPrice] < 200000, "Rẻ",
    Product[ListPrice] < 600000, "Vừa",
    "Cao"
)`,
    explain: '`SWITCH(TRUE(), ...)` gọn hơn nhiều IF lồng nhau. Điều kiện được xét theo thứ tự, nên điều kiện thứ hai không cần viết lại `>= 200000`.',
  },
  {
    slug: 'calculate-category',
    level: 'easy',
    kind: 'measure',
    title: 'CALCULATE đầu tiên: doanh thu Điện tử',
    skills: ['CALCULATE'],
    docs: ['calculate'],
    measure: 'Doanh thu Điện tử',
    visual: { rows: ["'Date'[Year]", "'Date'[Quarter]"], extras: ['[Total Sales]'] },
    prompt: `Tạo measure **Doanh thu Điện tử**: doanh thu chỉ của ngành hàng "Điện tử", bất kể ô đang xét là gì.`,
    hints: ['`CALCULATE(biểu thức, điều kiện lọc)` tính biểu thức trong ngữ cảnh lọc đã được sửa.', 'Điều kiện: `Product[Category] = "Điện tử"`.'],
    solution: `Doanh thu Điện tử =
CALCULATE ( [Total Sales], Product[Category] = "Điện tử" )`,
    explain: `CALCULATE giữ các bộ lọc có sẵn của ô (năm, quý) và **thêm** bộ lọc ngành hàng. Nếu ô đã lọc theo một ngành hàng khác, bộ lọc của CALCULATE sẽ **thay thế** bộ lọc đó (bài sau sẽ gặp).`,
    check: `SELECT CAST(substr(OrderDate,1,4) AS INT), 'Q' || ((CAST(substr(OrderDate,6,2) AS INT) + 2) / 3), SUM(SalesAmount) FROM Sales s JOIN Product p USING(ProductKey) WHERE p.Category='Điện tử' GROUP BY 1, 2`,
  },
  {
    slug: 'web-orders',
    level: 'easy',
    kind: 'measure',
    title: 'Số đơn qua Web',
    skills: ['CALCULATE'],
    docs: ['calculate'],
    measure: 'Đơn qua Web',
    visual: { rows: ["'Date'[Month]"], filters: ["'Date'[Year] = 2025"], extras: ['[Order Count]'] },
    prompt: `Tạo measure **Đơn qua Web**: số đơn hàng của kênh "Web", theo từng tháng năm 2025. Dùng lại measure có sẵn \`[Order Count]\`.`,
    hints: ['Bọc `[Order Count]` trong CALCULATE với điều kiện trên `Sales[Channel]`.'],
    solution: `Đơn qua Web =
CALCULATE ( [Order Count], Sales[Channel] = "Web" )`,
    explain: 'Tháng được sắp theo cột MonthNumber nhờ thiết lập "Sort by column" của Date[Month]; nếu không, "Tháng 10" sẽ đứng trước "Tháng 2".',
    check: `SELECT 'Tháng ' || CAST(substr(OrderDate,6,2) AS INT), COUNT(DISTINCT OrderID) FROM Sales WHERE Channel = 'Web' AND OrderDate LIKE '2025%' GROUP BY 1`,
  },
  {
    slug: 'returns-amount',
    level: 'easy',
    kind: 'measure',
    title: 'Giá trị hàng bị trả',
    skills: ['CALCULATE'],
    docs: ['calculate'],
    measure: 'Hàng trả',
    visual: { rows: ['Product[Category]'] },
    prompt: `\`[Total Sales]\` đang tính cả những dòng có \`Sales[Status] = "Trả hàng"\`.

Tạo measure **Hàng trả**: doanh thu của các dòng bị trả hàng, theo ngành hàng.`,
    hints: ['Lọc theo cột Status của Sales.'],
    solution: `Hàng trả =
CALCULATE ( [Total Sales], Sales[Status] = "Trả hàng" )`,
    explain: 'So sánh chuỗi trong DAX không phân biệt hoa thường: "trả hàng" cũng khớp.',
    check: `SELECT p.Category, SUM(SalesAmount) FROM Sales s JOIN Product p USING(ProductKey) WHERE Status = 'Trả hàng' GROUP BY 1`,
  },
  {
    slug: 'query-category-sales',
    level: 'easy',
    kind: 'query',
    title: 'Truy vấn DAX đầu tiên: SUMMARIZECOLUMNS',
    skills: ['EVALUATE', 'SUMMARIZECOLUMNS'],
    docs: ['summarizecolumns'],
    ordered: true,
    prompt: `Viết truy vấn DAX (giống DAX query view trong Power BI) trả về doanh thu theo ngành hàng:

| Cột | Nội dung |
|---|---|
| Product[Category] | ngành hàng |
| Doanh thu | \`[Total Sales]\` |

Sắp xếp theo doanh thu giảm dần.`,
    hints: ['Truy vấn bắt đầu bằng `EVALUATE` và phải trả về một bảng.', '`SUMMARIZECOLUMNS(cột nhóm, "Tên", biểu thức)` gom nhóm và tính measure.', 'Thêm `ORDER BY [Doanh thu] DESC` ở cuối.'],
    solution: `EVALUATE
SUMMARIZECOLUMNS (
    Product[Category],
    "Doanh thu", [Total Sales]
)
ORDER BY [Doanh thu] DESC`,
    explain: '`SUMMARIZECOLUMNS` chính là truy vấn mà mỗi visual của Power BI gửi xuống mô hình. Nó tự bỏ các dòng mà mọi measure đều trống.',
    check: `SELECT p.Category, SUM(SalesAmount) v FROM Sales s JOIN Product p USING(ProductKey) GROUP BY 1 ORDER BY v DESC`,
  },
  {
    slug: 'query-filter-products',
    level: 'easy',
    kind: 'query',
    title: 'Lọc bảng với FILTER và SELECTCOLUMNS',
    skills: ['FILTER', 'SELECTCOLUMNS'],
    docs: ['filter', 'selectcolumns'],
    ordered: true,
    prompt: `Liệt kê các sản phẩm **đang kinh doanh** (\`IsActive\` = TRUE) có giá niêm yết **trên 500.000**:

| Cột | Nội dung |
|---|---|
| ProductName | tên sản phẩm |
| ListPrice | giá niêm yết |

Sắp xếp giá giảm dần.`,
    hints: ['`FILTER(Product, điều kiện)` giữ các dòng thỏa điều kiện.', 'Nối hai điều kiện bằng `&&`.', '`SELECTCOLUMNS(bảng, "Tên", biểu thức, ...)` chọn và đặt tên cột.'],
    solution: `EVALUATE
SELECTCOLUMNS (
    FILTER ( Product, Product[IsActive] && Product[ListPrice] > 500000 ),
    "ProductName", Product[ProductName],
    "ListPrice", Product[ListPrice]
)
ORDER BY [ListPrice] DESC`,
    explain: 'FILTER là một hàm lặp: nó có ngữ cảnh dòng trên Product nên đọc được giá của từng dòng. Hàm AND() chỉ nhận đúng 2 tham số; toán tử `&&` thì nối được bao nhiêu điều kiện cũng được.',
    check: `SELECT ProductName, ListPrice FROM Product WHERE IsActive = 1 AND ListPrice > 500000 ORDER BY ListPrice DESC`,
  },
];

export default [...exercises, ...hard, ...stats];

export const LEVELS = [
  { id: 'easy', label: 'Dễ' },
  { id: 'medium', label: 'Trung bình' },
  { id: 'hard', label: 'Khó' },
  { id: 'nightmare', label: 'Ác mộng' },
];

export function starterFor(ex) {
  if (ex.kind === 'measure') return `${ex.measure} =\n    `;
  if (ex.kind === 'column') return `${ex.column.table}[${ex.column.name}] =\n    `;
  return 'EVALUATE\n    ';
}

export const KIND_LABEL = { measure: 'Measure', column: 'Cột tính toán', query: 'Truy vấn' };
