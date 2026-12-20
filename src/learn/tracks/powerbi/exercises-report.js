// Power BI exercises for part E (report), built in the report builder on the DAX track's model.
// kind 'report':
//   start, solution: report specs for makeReport() in lib/pbi/report.js (shorthand fields:
//     '[Total Sales]' measure, 'sum(Sales[Quantity])' summarized column, 'Product[Category]' column)
//   expect: { visuals: [{ visual: solution visual id, types, ordered, analytics, cf, axis, tooltips,
//     title, altText, labels }], theme, measures }  (see gradeReport)
// The learner's visuals are matched to the solution's by type and by the data they show.

const Z_SCORE = `VAR s = [Total Sales]
VAR m = AVERAGEX ( ALL ( Customer[CustomerName] ), [Total Sales] )
VAR sd = STDEVX.P ( ALL ( Customer[CustomerName] ), [Total Sales] )
RETURN IF ( ISBLANK ( s ), BLANK (), DIVIDE ( s - m, sd ) )`;

export default [
  // =====================================================================================
  // E1. Choosing a visual
  // =====================================================================================
  {
    slug: 'rpt-trend-line',
    level: 'easy',
    kind: 'report',
    title: 'Doanh thu đi lên hay đi xuống',
    skills: ['Line chart', 'xu hướng theo thời gian'],
    prompt: `Giám đốc muốn nhìn **xu hướng** doanh thu theo từng tháng trong hai năm 2024 và 2025.

Tạo một visual phù hợp với câu hỏi xu hướng: trục là \`Date[YearMonth]\`, giá trị là measure \`[Total Sales]\`, các tháng xếp theo thời gian.`,
    hints: [
      'Câu hỏi "theo thời gian, tăng hay giảm" hợp với Line chart.',
      'Bấm biểu tượng Line chart trong khung Visualizations, rồi kéo YearMonth (bảng Date) vào X-axis và Total Sales vào Y-axis.',
      'Line chart mặc định xếp theo trục, nên các tháng tự theo thứ tự thời gian.',
    ],
    start: {},
    solution: { visuals: [{ type: 'line', fields: { axis: ['Date[YearMonth]'], values: ['[Total Sales]'] } }] },
    expect: { visuals: [{ visual: 'v1', types: ['line'], ordered: true, name: 'xu hướng doanh thu theo tháng' }] },
    explain: `Line chart nối các điểm theo thứ tự trục nên mắt đọc được ngay chiều đi lên hay đi xuống. Column chart cũng vẽ được, nhưng với 24 cột thì khó thấy xu hướng hơn, và các thanh cột gợi ý so sánh từng tháng riêng lẻ.

Năm 2025 tăng mạnh vào quý 4: tháng 12/2025 gấp đôi tháng 12/2024.`,
  },
  {
    slug: 'rpt-compare-bar',
    level: 'easy',
    kind: 'report',
    title: 'Nhóm hàng nào bán chạy nhất',
    skills: ['Bar chart', 'so sánh', 'sắp xếp'],
    prompt: `So sánh doanh thu giữa các nhóm hàng con \`Product[Subcategory]\`. Nhóm bán nhiều nhất nằm đầu tiên, giảm dần về cuối.

Dùng Clustered bar chart hoặc Clustered column chart với \`[Total Sales]\`.`,
    hints: [
      'So sánh giữa các mục rời rạc: bar chart (thanh ngang) dễ đọc tên dài hơn column chart.',
      'Trong Power BI, bar và column chart mặc định đã sắp theo giá trị giảm dần. Nếu đã đổi, vào nút ⋯ của visual > Sort axis.',
    ],
    start: {},
    solution: { visuals: [{ type: 'bar', fields: { axis: ['Product[Subcategory]'], values: ['[Total Sales]'] } }] },
    expect: { visuals: [{ visual: 'v1', types: ['bar', 'column'], ordered: true, name: 'doanh thu theo nhóm hàng con' }] },
    explain: `Với câu hỏi "cái nào lớn nhất", sắp giảm dần giúp người đọc trả lời trong một giây. Thanh ngang để tên nhóm nằm ngang, không bị cắt hay xoay chữ như trục của column chart.`,
  },
  {
    slug: 'rpt-share-donut',
    level: 'easy',
    kind: 'report',
    title: 'Mỗi kênh chiếm bao nhiêu phần',
    skills: ['Donut chart', 'cơ cấu'],
    prompt: `Kênh bán \`Sales[Channel]\` có ba giá trị: App, Web, Cửa hàng. Vẽ một **Donut chart** cho thấy mỗi kênh chiếm bao nhiêu phần trăm \`[Total Sales]\`.`,
    hints: ['Trong Donut chart, cột phân loại nằm ở ô Legend, giá trị nằm ở ô Values.'],
    start: {},
    solution: { visuals: [{ type: 'pie', fields: { axis: ['Sales[Channel]'], values: ['[Total Sales]'] } }] },
    expect: { visuals: [{ visual: 'v1', types: ['pie'], name: 'cơ cấu doanh thu theo kênh' }] },
    explain: `Donut và pie chỉ hợp khi có ít phần (2 tới 5) và câu hỏi là "chiếm bao nhiêu phần của tổng". Có nhiều phần hoặc cần so sánh chính xác thì bar chart vẫn tốt hơn, vì mắt so độ dài chính xác hơn so góc.`,
  },
  {
    slug: 'rpt-kpi-cards',
    level: 'easy',
    kind: 'report',
    title: 'Hai con số đầu trang',
    skills: ['Card', 'KPI'],
    prompt: `Đầu trang báo cáo thường có vài con số lớn (KPI). Tạo **hai Card**: một card cho \`[Total Sales]\`, một card cho \`[Order Count]\`.`,
    hints: ['Bấm vào khoảng trống trên trang để bỏ chọn, rồi bấm một measure trong khung Data: trình mô phỏng tạo ngay một Card.'],
    start: {},
    solution: {
      visuals: [
        { type: 'card', fields: { values: ['[Total Sales]'] } },
        { type: 'card', fields: { values: ['[Order Count]'] } },
      ],
    },
    expect: { visuals: [{ visual: 'v1', types: ['card'], name: 'Total Sales' }, { visual: 'v2', types: ['card'], name: 'Order Count' }] },
    explain: `Card hiển thị số theo đơn vị rút gọn (594,1 Tr). Đặt các card KPI ở góc trên bên trái, nơi mắt người đọc nhìn đầu tiên.`,
  },
  {
    slug: 'rpt-stacked-channel',
    level: 'medium',
    kind: 'report',
    title: 'Doanh thu từng năm, tách theo kênh',
    skills: ['Stacked column chart', 'Legend'],
    prompt: `Mỗi năm một cột, chiều cao là \`[Total Sales]\` của năm đó, và cột được **chia thành các đoạn theo kênh** \`Sales[Channel]\` để thấy cả tổng lẫn phần của từng kênh.`,
    hints: ['Stacked column chart với Year ở X-axis, Channel ở Legend, Total Sales ở Y-axis.'],
    start: {},
    solution: { visuals: [{ type: 'stacked', fields: { axis: ['Date[Year]'], legend: ['Sales[Channel]'], values: ['[Total Sales]'] } }] },
    expect: { visuals: [{ visual: 'v1', types: ['stacked'], name: 'doanh thu theo năm và kênh' }] },
    explain: `Stacked column cho thấy tổng (chiều cao cột) và cơ cấu (các đoạn) cùng lúc. Nhược điểm: chỉ đoạn dưới cùng có chung đường đáy, các đoạn phía trên khó so giữa các năm. Muốn so từng kênh qua các năm thì Clustered column hoặc Line chart với Legend dễ đọc hơn.`,
  },
  {
    slug: 'rpt-scatter-products',
    level: 'medium',
    kind: 'report',
    title: 'Bán nhiều có phải là thu nhiều',
    skills: ['Scatter chart', 'quan hệ hai biến'],
    prompt: `Mỗi sản phẩm là một điểm: trục ngang là số lượng bán \`[Total Quantity]\`, trục dọc là doanh thu \`[Total Sales]\`. Tạo **Scatter chart** với \`Product[ProductName]\` ở ô Values (mỗi tên sản phẩm một điểm).`,
    hints: ['Scatter chart: Values = ProductName, X Axis = Total Quantity, Y Axis = Total Sales.', 'Thiếu cột ở ô Values thì cả biểu đồ chỉ có một điểm (tổng).'],
    start: {},
    solution: { visuals: [{ type: 'scatter', fields: { details: ['Product[ProductName]'], x: ['[Total Quantity]'], y: ['[Total Sales]'] } }] },
    expect: { visuals: [{ visual: 'v1', types: ['scatter'], name: 'sản phẩm: số lượng và doanh thu' }] },
    explain: `Scatter chart trả lời câu hỏi về **quan hệ** giữa hai số đo. Điểm nằm cao so với số lượng là sản phẩm giá cao: nồi chiên không dầu chỉ bán 9 chiếc mà thu hơn 14 triệu. Điểm nằm xa bên phải nhưng thấp là hàng giá rẻ: ốp lưng silicon bán 180 cái mà chỉ thu khoảng 15 triệu. Tai nghe chụp tai vừa bán khá vừa giá cao nên nằm trên cùng.`,
  },

  // =====================================================================================
  // E2. Design, formatting and accessibility
  // =====================================================================================
  {
    slug: 'rpt-accessible',
    level: 'medium',
    kind: 'report',
    title: 'Báo cáo cho mọi người đọc',
    skills: ['Theme', 'alt text', 'data labels'],
    prompt: `Trang báo cáo dưới đây sắp được chia sẻ cho cả công ty, trong đó có đồng nghiệp mù màu và người dùng trình đọc màn hình. Sửa lại:

1. Đổi theme của báo cáo sang **Dễ phân biệt màu**.
2. Đặt tiêu đề visual: **Doanh thu theo ngành hàng**.
3. Viết **alt text** mô tả visual (ví dụ: ngành nào cao nhất, thấp nhất).
4. Bật **Data labels** để không phải dò trục mới biết con số.`,
    hints: ['Theme nằm trên thanh công cụ của báo cáo.', 'Chọn visual > khung Visualizations > tab Format: Title, Alt text và Data labels.'],
    start: { visuals: [{ type: 'column', x: 10, y: 10, w: 460, h: 300, fields: { axis: ['Product[Category]'], values: ['[Total Sales]'] } }] },
    solution: {
      theme: 'accessible',
      visuals: [{ type: 'column', x: 10, y: 10, w: 460, h: 300, fields: { axis: ['Product[Category]'], values: ['[Total Sales]'] }, title: 'Doanh thu theo ngành hàng', altText: 'Doanh thu theo ngành hàng: Thời trang cao nhất (227 triệu), Nhà cửa thấp nhất (179 triệu).', labels: true }],
    },
    expect: { visuals: [{ visual: 'v1', types: ['column', 'bar'], title: true, altText: true, labels: true, name: 'doanh thu theo ngành hàng' }], theme: 'accessible' },
    explain: `Theme dễ phân biệt màu dùng bảng màu Okabe-Ito, các màu vẫn khác nhau với người mù màu đỏ - lục. Alt text được trình đọc màn hình đọc khi người dùng di chuyển tới visual, nên hãy viết **điều visual muốn nói**, không chỉ "biểu đồ cột". Data labels giúp đọc số chính xác mà không cần trục.`,
  },
  {
    slug: 'rpt-top5-table',
    level: 'medium',
    kind: 'report',
    title: 'Năm sản phẩm dẫn đầu, có thanh dữ liệu',
    skills: ['Table', 'Top N', 'Data bars'],
    prompt: `Tạo một **Table** gồm \`Product[ProductName]\` và \`[Total Sales]\`, chỉ giữ **5 sản phẩm có doanh thu cao nhất** (bộ lọc Top N trên visual), và thêm **Data bars** cho cột Total Sales.`,
    hints: ['Top N nằm ở cuối tab Build: "Bộ lọc trên visual này".', 'Data bars: tab Format > Conditional formatting, chọn kiểu Data bars và cột Total Sales.'],
    start: {},
    solution: { visuals: [{ type: 'table', fields: { columns: ['Product[ProductName]', '[Total Sales]'] }, topN: { n: 5 }, cf: [{ mode: 'dataBars', col: 1 }] }] },
    expect: { visuals: [{ visual: 'v1', types: ['table'], cf: { mode: 'dataBars', col: 'Total Sales' }, name: 'top 5 sản phẩm' }] },
    explain: `Bộ lọc Top N trong Filters pane của Power BI xếp hạng theo một giá trị rồi chỉ giữ N mục đầu cho visual đó, các visual khác không bị ảnh hưởng. Data bars biến bảng số thành một biểu đồ thanh nhỏ ngay trong ô, giữ được con số chính xác.`,
  },
  {
    slug: 'rpt-cf-rule',
    level: 'medium',
    kind: 'report',
    title: 'Tô đỏ thành phố dưới chỉ tiêu',
    skills: ['Conditional formatting', 'quy tắc'],
    prompt: `Tạo Table \`Customer[City]\` và \`[Total Sales]\`. Thành phố nào có doanh thu **dưới 20.000.000** thì số doanh thu hiện màu đỏ (định dạng có điều kiện theo quy tắc).`,
    hints: ['Tab Format > Conditional formatting > Màu theo quy tắc: cột Total Sales, Nếu giá trị < 20000000.'],
    start: {},
    solution: { visuals: [{ type: 'table', fields: { columns: ['Customer[City]', '[Total Sales]'] }, cf: [{ mode: 'rule', col: 1, op: '<', value: 20000000, color: '#dc2626' }] }] },
    expect: { visuals: [{ visual: 'v1', types: ['table'], cf: { mode: 'rule', col: 'Total Sales', op: '<', value: 20000000 }, name: 'doanh thu theo thành phố' }] },
    explain: `Quy tắc màu giúp người đọc thấy ngay ngoại lệ (Đà Nẵng). Dùng màu tiết chế: tô cả bảng nhiều màu thì không còn gì nổi bật. Với người mù màu, nên kèm thêm tín hiệu khác màu như icon hoặc chữ đậm.`,
  },

  // =====================================================================================
  // E3. Interactions
  // =====================================================================================
  {
    slug: 'rpt-slicer-region',
    level: 'easy',
    kind: 'report',
    title: 'Slicer cho miền Nam',
    skills: ['Slicer', 'lọc'],
    prompt: `Thêm một **Slicer** theo \`Customer[Region]\` vào trang, rồi chọn **Miền Nam**. Biểu đồ doanh thu theo ngành hàng phải chỉ còn số liệu của khách miền Nam.`,
    hints: ['Bấm biểu tượng Slicer (cái phễu có gạch) trong khung Visualizations, kéo Region vào ô Field.', 'Tích Miền Nam trong slicer.'],
    start: { visuals: [{ type: 'column', x: 220, y: 10, w: 460, h: 300, fields: { axis: ['Product[Category]'], values: ['[Total Sales]'] } }] },
    solution: {
      visuals: [
        { type: 'column', x: 220, y: 10, w: 460, h: 300, fields: { axis: ['Product[Category]'], values: ['[Total Sales]'] } },
        { type: 'slicer', x: 10, y: 10, w: 200, h: 180, fields: { field: ['Customer[Region]'] }, selection: ['Miền Nam'] },
      ],
    },
    expect: { visuals: [{ visual: 'v1', types: ['column', 'bar'], name: 'doanh thu theo ngành hàng (miền Nam)' }] },
    explain: `Slicer là visual dùng để lọc: mọi visual khác trên trang bị lọc theo lựa chọn của nó (trừ khi Edit interactions tắt đi). Lựa chọn trong slicer được lưu cùng báo cáo.`,
  },
  {
    slug: 'rpt-edit-interactions',
    level: 'medium',
    kind: 'report',
    title: 'Card tổng công ty không bị slicer lọc',
    skills: ['Edit interactions'],
    prompt: `Trang có slicer Region (đang chọn Miền Bắc), một Card \`[Total Sales]\` và một biểu đồ theo ngành hàng.

Giám đốc muốn Card **luôn hiện doanh thu toàn công ty** để so, còn biểu đồ vẫn lọc theo slicer. Dùng **Edit interactions** để slicer không lọc Card nữa.`,
    hints: ['Bật Edit interactions trên thanh công cụ, chọn slicer (visual nguồn).', 'Trên Card xuất hiện hai nút Filter và None: chọn None.'],
    start: {
      visuals: [
        { type: 'slicer', x: 10, y: 10, w: 200, h: 180, fields: { field: ['Customer[Region]'] }, selection: ['Miền Bắc'] },
        { type: 'card', x: 10, y: 200, w: 200, h: 120, fields: { values: ['[Total Sales]'] } },
        { type: 'column', x: 220, y: 10, w: 460, h: 310, fields: { axis: ['Product[Category]'], values: ['[Total Sales]'] } },
      ],
    },
    solution: {
      visuals: [
        { type: 'slicer', x: 10, y: 10, w: 200, h: 180, fields: { field: ['Customer[Region]'] }, selection: ['Miền Bắc'] },
        { type: 'card', x: 10, y: 200, w: 200, h: 120, fields: { values: ['[Total Sales]'] } },
        { type: 'column', x: 220, y: 10, w: 460, h: 310, fields: { axis: ['Product[Category]'], values: ['[Total Sales]'] } },
      ],
      interactions: { v1: { v2: 'none' } },
    },
    expect: { visuals: [{ visual: 'v2', types: ['card'], name: 'Card tổng công ty' }, { visual: 'v3', types: ['column', 'bar'], name: 'biểu đồ lọc theo miền' }] },
    explain: `Edit interactions đặt cho từng cặp visual nguồn → visual đích: Filter (lọc), Highlight (làm nổi bật phần liên quan, với các biểu đồ hỗ trợ) hoặc None (không tác động). Cách khác cho cùng yêu cầu là một measure dùng ALL hay REMOVEFILTERS, nhưng Edit interactions không cần sửa mô hình.`,
  },
  {
    slug: 'rpt-drill-hierarchy',
    level: 'easy',
    kind: 'report',
    title: 'Năm, quý, tháng trên một trục',
    skills: ['Hierarchy', 'drill down'],
    prompt: `Tạo Clustered column chart \`[Total Sales]\` với trục là **hierarchy** \`Date[Year]\` > \`Date[Quarter]\` > \`Date[Month]\` (kéo cả ba cột vào X-axis, đúng thứ tự).

Sau đó thử các nút drill trên đầu visual: đi xuống quý, xuống tháng, rồi quay lên.`,
    hints: ['Kéo lần lượt Year, Quarter, Month vào cùng ô X-axis.', 'Nút mũi tên xuống bật drill mode: bấm vào một cột để đi sâu vào nó. Nút mũi tên đôi đi xuống cấp tiếp theo cho mọi giá trị.'],
    start: {},
    solution: { visuals: [{ type: 'column', fields: { axis: ['Date[Year]', 'Date[Quarter]', 'Date[Month]'], values: ['[Total Sales]'] } }] },
    expect: { visuals: [{ visual: 'v1', types: ['column', 'bar', 'line', 'stacked'], axis: ['Date[Year]', 'Date[Quarter]', 'Date[Month]'], name: 'doanh thu theo năm > quý > tháng' }] },
    explain: `Nhiều cột trong một ô trục tạo thành hierarchy. Visual mở ở cấp đầu (Year); **Drill down** đi vào một giá trị, **Go to the next level** xuống cấp dưới cho mọi giá trị (cộng dồn qua các năm), **Expand all down one level** xuống cấp dưới mà vẫn giữ cấp trên (2024 Q1, 2024 Q2...).`,
  },
  {
    slug: 'rpt-tooltip-fields',
    level: 'easy',
    kind: 'report',
    title: 'Thêm số đơn vào tooltip',
    skills: ['Tooltips'],
    prompt: `Tạo column chart \`[Total Sales]\` theo \`Product[Category]\`. Khi rê chuột lên một cột, tooltip phải hiện thêm \`[Order Count]\` (số đơn), nhưng biểu đồ vẫn chỉ vẽ doanh thu.`,
    hints: ['Kéo Order Count vào ô Tooltips, không phải ô Y-axis.'],
    start: {},
    solution: { visuals: [{ type: 'column', fields: { axis: ['Product[Category]'], values: ['[Total Sales]'], tooltips: ['[Order Count]'] } }] },
    expect: { visuals: [{ visual: 'v1', types: ['column', 'bar'], tooltips: ['Order Count'], name: 'doanh thu theo ngành hàng' }] },
    explain: `Ô Tooltips cho thêm ngữ cảnh mà không làm rối biểu đồ. Power BI còn có **report page tooltip**: một trang nhỏ hiện ra khi rê chuột, chứa cả visual.`,
  },

  // =====================================================================================
  // E4. Statistics on the report
  // =====================================================================================
  {
    slug: 'rpt-histogram-bins',
    level: 'medium',
    kind: 'report',
    title: 'Histogram đơn giá bằng bin',
    skills: ['Groups (bins)', 'histogram', 'phân bố'],
    prompt: `Xem **phân bố đơn giá** của các dòng bán hàng:

1. Trong khung Data, tạo nhóm **bin** cho \`Sales[UnitPrice]\` với kích thước **200000**, tên \`UnitPrice (bins)\`.
2. Tạo Clustered column chart: trục là cột bin vừa tạo, giá trị là **Count of SalesKey** (số dòng bán).
3. Sắp trục **tăng dần theo bin** để đọc như một histogram.`,
    hints: [
      'Nút ⋯ bên cạnh UnitPrice trong khung Data > New group (bins).',
      'Kéo SalesKey vào Y-axis rồi đổi cách tổng hợp thành Count.',
      'Nút ⋯ của visual > Sort axis > UnitPrice (bins), rồi Sort ascending.',
    ],
    start: {},
    solution: {
      bins: [{ name: 'UnitPrice (bins)', ref: 'Sales[UnitPrice]', size: 200000 }],
      visuals: [{ type: 'column', fields: { axis: ['Sales[UnitPrice (bins)]'], values: ['count(Sales[SalesKey])'] }, sort: { by: 'axis', desc: false } }],
    },
    expect: { visuals: [{ visual: 'v1', types: ['column'], ordered: true, name: 'histogram đơn giá' }] },
    explain: `Bin làm tròn mỗi giá trị xuống bội số của kích thước bin, tạo cột mới để làm trục. Histogram cho thấy phân bố **lệch phải**: phần lớn dòng hàng có giá dưới 400 nghìn, một ít hàng rất đắt kéo đuôi dài sang phải. Với phân bố như vậy, trung vị đại diện tốt hơn trung bình.`,
  },
  {
    slug: 'rpt-percentile-lines',
    level: 'medium',
    kind: 'report',
    title: 'Trung vị và P90 trên biểu đồ sản phẩm',
    skills: ['Analytics pane', 'median', 'percentile'],
    prompt: `Tạo column (hoặc bar) chart \`[Total Sales]\` theo \`Product[ProductName]\`. Trong **Analytics pane**, thêm:

- **Median line** (trung vị doanh thu các sản phẩm),
- **Percentile line** ở mức **90**.

Sản phẩm vượt đường P90 là nhóm 10% bán chạy nhất.`,
    hints: ['Chọn visual > tab Analytics, thêm Median line và Percentile line rồi sửa phần trăm thành 90.'],
    start: {},
    solution: { visuals: [{ type: 'column', fields: { axis: ['Product[ProductName]'], values: ['[Total Sales]'] }, analytics: [{ type: 'median' }, { type: 'percentile', value: 90 }] }] },
    expect: { visuals: [{ visual: 'v1', types: ['column', 'bar'], analytics: ['median', { type: 'percentile', value: 90 }], name: 'doanh thu theo sản phẩm' }] },
    explain: `Các đường trong Analytics pane tính trên **các điểm đang vẽ** (doanh thu của từng sản phẩm), không phải trên từng dòng bán. Vì vậy Median line ở đây là trung vị của 32 con số doanh thu sản phẩm, khác với MEDIAN(Sales[SalesAmount]).`,
  },
  {
    slug: 'rpt-boxplot-orders',
    level: 'hard',
    kind: 'report',
    title: 'Giá trị đơn hàng theo ngành: box plot',
    skills: ['Box and whisker', 'tứ phân vị', 'ngoại lai'],
    prompt: `So sánh **phân bố giá trị đơn hàng** giữa ba ngành hàng bằng visual **Box and whisker** (visual lấy từ AppSource):

- Category: \`Product[Category]\`
- Sampling: \`Sales[OrderID]\` (mỗi đơn là một điểm dữ liệu)
- Values: \`[Total Sales]\``,
    hints: ['Sampling quyết định mỗi điểm dữ liệu là gì. Ở đây mỗi đơn hàng là một điểm, giá trị là doanh thu của đơn đó trong ngành.'],
    start: {},
    solution: { visuals: [{ type: 'boxplot', fields: { axis: ['Product[Category]'], sample: ['Sales[OrderID]'], values: ['[Total Sales]'] } }] },
    expect: { visuals: [{ visual: 'v1', types: ['boxplot'], name: 'phân bố giá trị đơn theo ngành' }] },
    explain: `Hộp là khoảng từ Q1 tới Q3 (50% đơn ở giữa), vạch trong hộp là trung vị, dấu × là trung bình. Râu kéo tới giá trị xa nhất còn nằm trong 1,5 lần IQR; các chấm ngoài râu là ngoại lai. Trung bình nằm trên trung vị ở cả ba ngành: phân bố lệch phải, vài đơn rất lớn kéo trung bình lên.`,
  },
  {
    slug: 'rpt-scatter-trend',
    level: 'medium',
    kind: 'report',
    title: 'Khách mua nhiều đơn có chi nhiều hơn',
    skills: ['Scatter chart', 'trend line', 'tương quan'],
    prompt: `Mỗi khách hàng là một điểm: trục ngang \`[Order Count]\`, trục dọc \`[Total Sales]\`, ô Values là \`Customer[CustomerName]\`. Thêm **Trend line** trong Analytics pane để thấy xu hướng chung.`,
    hints: ['Scatter chart > tab Analytics > Trend line.'],
    start: {},
    solution: { visuals: [{ type: 'scatter', fields: { details: ['Customer[CustomerName]'], x: ['[Order Count]'], y: ['[Total Sales]'] }, analytics: [{ type: 'trend' }] }] },
    expect: { visuals: [{ visual: 'v1', types: ['scatter'], analytics: ['trend'], name: 'khách hàng: số đơn và doanh thu' }] },
    explain: `Trend line là đường hồi quy tuyến tính (bình phương tối thiểu) qua các điểm. Đường đi lên rõ: khách đặt nhiều đơn thì tổng chi nhiều hơn. Tương quan không phải nhân quả, và vài điểm nằm xa đường là những khách đáng xem riêng.`,
  },
  {
    slug: 'rpt-zscore-outliers',
    level: 'hard',
    kind: 'report',
    title: 'Tìm khách hàng ngoại lai bằng z-score',
    skills: ['New measure', 'z-score', 'Conditional formatting'],
    prompt: `Tìm khách có doanh thu **bất thường cao** so với các khách khác.

1. Tạo measure **Z-score** (New measure):

\`\`\`dax
${Z_SCORE}
\`\`\`

2. Tạo Table \`Customer[CustomerName]\`, \`[Total Sales]\`, \`[Z-score]\`.
3. Định dạng có điều kiện theo quy tắc: cột Z-score **lớn hơn 2** thì tô màu.`,
    hints: [
      'New measure nằm trên thanh công cụ. Tên measure phải đúng là Z-score.',
      'Measure mới xuất hiện trong bảng Sales ở khung Data.',
      'Tab Format > Conditional formatting > Màu theo quy tắc, cột Z-score, Nếu giá trị > 2.',
    ],
    start: {},
    solution: {
      measures: [{ name: 'Z-score', expr: Z_SCORE }],
      visuals: [{ type: 'table', fields: { columns: ['Customer[CustomerName]', '[Total Sales]', '[Z-score]'] }, cf: [{ mode: 'rule', col: 2, op: '>', value: 2, color: '#dc2626' }] }],
    },
    expect: { visuals: [{ visual: 'v1', types: ['table'], cf: { mode: 'rule', col: 'Z-score', op: '>', value: 2 }, name: 'z-score theo khách hàng' }], measures: ['Z-score'] },
    explain: `Z-score đo một giá trị cách trung bình bao nhiêu độ lệch chuẩn. Ngưỡng 2 (hoặc 3) là quy ước thường dùng để đánh dấu ngoại lai. AVERAGEX và STDEVX.P chạy trên ALL ( Customer[CustomerName] ) để trung bình và độ lệch chuẩn tính trên mọi khách, không phải chỉ khách của dòng hiện tại.

Z-score giả định phân bố gần chuẩn. Doanh thu khách hàng lệch phải mạnh, nên cách IQR (như box plot) thường ổn định hơn; z-score vẫn là điểm bắt đầu nhanh.`,
  },
];
