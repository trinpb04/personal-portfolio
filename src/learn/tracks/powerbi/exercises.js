// Power Query exercises (Power BI track). Each one starts from queries imported like
// Home > New Source does, and is graded by comparing the result of `target` with the
// solution's (see lib/pq/grade.js and lib/pbi/exercise.js for the spec format).
// Verify with tools/verify-pq.mjs.
//
// Fields: slug, title, level (easy|medium|hard|nightmare), lesson, skills, prompt (markdown),
// start, solution, target, ordered, checkTypes, ignoreColumnOrder, hints, explain.

import modelExercises from './exercises-model.js';
import reportExercises from './exercises-report.js';

export const LEVELS = [
  { id: 'easy', label: 'Dễ' },
  { id: 'medium', label: 'Trung bình' },
  { id: 'hard', label: 'Khó' },
  { id: 'nightmare', label: 'Ác mộng' },
];

const TYPED_FEB = [
  ['Changed Type with Locale', 'Table.TransformColumnTypes(#"Changed Type", {{"OrderDate", type date}, {"UnitPrice", Int64.Type}, {"Discount", Percentage.Type}}, "vi-VN")'],
];

const CLEAN_CITY = [
  ['Cleaned City', 'Table.TransformColumns(#"Changed Type",{{"City", each Text.Proper(Text.Trim(_)), type text}})'],
  ['Replaced Value', 'Table.ReplaceValue(#"Cleaned City","Tp.Hcm","TP.HCM",Replacer.ReplaceValue,{"City"})'],
];

const exercises = [
  // ------------------------------------------------------------------ Lấy dữ liệu
  {
    slug: 'first-import',
    title: 'Lấy tệp đầu tiên',
    level: 'easy',
    lesson: 'get-data',
    skills: ['New Source', 'Rename query'],
    prompt: `Cửa hàng gửi thêm tệp **returns.csv** ghi các đơn bị trả lại.

Lấy tệp này vào bằng **Home > New Source** rồi đổi tên query thành **Returns** (bấm đúp vào tên query ở khung Queries bên trái).`,
    start: [],
    solution: [{ name: 'Returns', file: 'returns.csv' }],
    target: 'Returns',
    checkTypes: true,
    hints: [
      'Nút New Source nằm ở tab Home, nhóm New Query. Chọn returns.csv trong danh sách tệp.',
      'Power Query tự thêm hai bước Promoted Headers và Changed Type. Ở bài này cứ để nguyên.',
    ],
    explain: 'Mỗi lần lấy một tệp CSV, Power Query tạo ba bước: Source đọc tệp, Promoted Headers dùng dòng đầu làm tiêu đề, Changed Type đoán kiểu dữ liệu từ 200 dòng đầu.',
  },
  {
    slug: 'phone-leading-zero',
    title: 'Số điện thoại mất số 0',
    level: 'easy',
    lesson: 'get-data',
    skills: ['Changed Type', 'Formula bar'],
    prompt: `Trong tệp gốc, số điện thoại là \`0923630593\`. Nhưng sau khi lấy vào, cột **Phone** thành \`923630593\` vì Power Query đoán nó là số nguyên.

Sửa query **Customers** để Phone là kiểu **Text** và giữ đúng số 0 ở đầu. Các cột khác giữ nguyên kiểu.`,
    start: [{ name: 'Customers', file: 'customers.csv' }],
    solution: [
      {
        name: 'Customers',
        code: `let
    Source = Csv.Document(File.Contents("customers.csv"),[Delimiter=",", Columns=6, Encoding=65001, QuoteStyle=QuoteStyle.None]),
    #"Promoted Headers" = Table.PromoteHeaders(Source, [PromoteAllScalars=true]),
    #"Changed Type" = Table.TransformColumnTypes(#"Promoted Headers",{{"CustomerID", Int64.Type}, {"FullName", type text}, {"City", type text}, {"Phone", type text}, {"Segment", type text}, {"SignupDate", type date}})
in
    #"Changed Type"`,
      },
    ],
    target: 'Customers',
    checkTypes: true,
    hints: [
      'Nếu thêm một bước đổi Phone sang Text ở cuối thì đã muộn: số 0 mất từ bước Changed Type rồi.',
      'Chọn bước Changed Type trong Applied Steps, sửa trên thanh công thức: đổi {"Phone", Int64.Type} thành {"Phone", type text}.',
    ],
    explain: 'Đổi kiểu là một bước có thứ tự. Khi đã ép sang số thì số 0 ở đầu biến mất, đổi ngược lại sang Text chỉ còn "923630593". Phải sửa ngay tại bước Changed Type, hoặc xóa bước đó và tự chọn kiểu.',
  },
  {
    slug: 'change-types-locale',
    title: 'Ngày và tiền kiểu Việt Nam',
    level: 'easy',
    lesson: 'get-data',
    skills: ['Change Type', 'Using Locale'],
    prompt: `Tệp **orders_2025_02.csv** ghi ngày kiểu \`01/02/2025\` (ngày/tháng/năm), giá kiểu \`279.000\` và giảm giá kiểu \`10%\`. Vì vậy Power Query để cả ba cột là Text.

Trong query **Orders**, đổi kiểu theo vùng **Vietnamese (Vietnam)**:

| Cột | Kiểu cần có |
|---|---|
| OrderDate | Date |
| UnitPrice | Whole Number |
| Discount | Percentage |`,
    start: [{ name: 'Orders', file: 'orders_2025_02.csv' }],
    solution: [{ name: 'Orders', steps: TYPED_FEB }],
    target: 'Orders',
    checkTypes: true,
    hints: [
      'Chọn cả ba cột (giữ Ctrl), chuột phải vào tiêu đề > Change Type > Using Locale... Nhưng mỗi cột một kiểu, nên làm từng cột cũng được.',
      'Nếu đổi thẳng sang Date mà không chọn locale, 01/02/2025 bị hiểu là ngày 2 tháng 1 và 13/02/2025 thành Error.',
    ],
    explain: 'Using Locale cho Power Query biết quy ước của dữ liệu nguồn: vi-VN dùng dấu chấm phân cách nghìn và ghi ngày trước tháng. Đây là lỗi rất hay gặp khi dữ liệu Việt Nam được mở trên máy cài vùng en-US.',
  },

  // ------------------------------------------------------------------ Làm sạch cơ bản
  {
    slug: 'remove-columns',
    title: 'Chỉ giữ cột cần dùng',
    level: 'easy',
    lesson: 'clean-basics',
    skills: ['Choose Columns', 'Remove Columns'],
    prompt: `Báo cáo chỉ cần 4 cột của bảng sản phẩm. Sửa query **Products** để còn đúng các cột sau, theo thứ tự này:

\`ProductID\`, \`ProductName\`, \`Category - Subcategory\`, \`ListPrice\``,
    start: [{ name: 'Products', file: 'products.xlsx', sheet: 'Products' }],
    solution: [{ name: 'Products', steps: [['Removed Other Columns', 'Table.SelectColumns(#"Changed Type",{"ProductID", "ProductName", "Category - Subcategory", "ListPrice"})']] }],
    target: 'Products',
    hints: ['Chọn 4 cột cần giữ (Ctrl + bấm tiêu đề), chuột phải > Remove Other Columns.'],
    explain: 'Remove Other Columns (Table.SelectColumns) an toàn hơn Remove Columns khi nguồn có thể thêm cột mới: query vẫn chỉ lấy đúng những cột đã chọn.',
  },
  {
    slug: 'filter-rows',
    title: 'Sản phẩm đang bán, giá từ 200 nghìn',
    level: 'easy',
    lesson: 'clean-basics',
    skills: ['Filter Rows', 'Number Filters'],
    prompt: `Lọc query **Products** để chỉ còn sản phẩm:

- đang bán (**Active** là \`Có\`), và
- **ListPrice** từ 200.000 trở lên.

Giữ nguyên tất cả các cột.`,
    start: [{ name: 'Products', file: 'products.xlsx', sheet: 'Products' }],
    solution: [
      {
        name: 'Products',
        steps: [
          ['Filtered Rows', 'Table.SelectRows(#"Changed Type", each ([Active] = "Có"))'],
          ['Filtered Rows1', 'Table.SelectRows(#"Filtered Rows", each [ListPrice] >= 200000)'],
        ],
      },
    ],
    target: 'Products',
    hints: [
      'Bấm mũi tên ở tiêu đề Active, bỏ tick "Không".',
      'Ở cột ListPrice: mũi tên > Number Filters > is greater than or equal to... rồi gõ 200000 (không có dấu chấm).',
    ],
    explain: 'Mỗi lần lọc là một bước Filtered Rows. Có thể gộp hai điều kiện vào một bước bằng and trên thanh công thức, kết quả như nhau.',
  },
  {
    slug: 'remove-duplicates',
    title: 'Dòng trống và dòng trùng',
    level: 'easy',
    lesson: 'clean-basics',
    skills: ['Remove Blank Rows', 'Remove Duplicates'],
    prompt: `Tệp **orders_2025_01.csv** xuất từ phần mềm bán hàng bị lỗi: có một dòng trống và vài dòng bị ghi hai lần y hệt nhau.

Trong query **Orders**, bỏ dòng trống và các dòng trùng hoàn toàn (giống nhau ở mọi cột). Mỗi đơn có thể có nhiều dòng sản phẩm, nên **không** được bỏ trùng theo riêng OrderID.`,
    start: [{ name: 'Orders', file: 'orders_2025_01.csv' }],
    solution: [
      {
        name: 'Orders',
        steps: [
          ['Removed Blank Rows', 'Table.SelectRows(#"Changed Type", each not List.IsEmpty(List.RemoveMatchingItems(Record.FieldValues(_), {"", null})))'],
          ['Removed Duplicates', 'Table.Distinct(#"Removed Blank Rows")'],
        ],
      },
    ],
    target: 'Orders',
    hints: [
      'Home > Remove Rows > Remove Blank Rows.',
      'Không chọn cột nào (bấm vào một ô trống của bảng hoặc chọn tất cả cột) rồi Remove Rows > Remove Duplicates để xét trùng trên cả dòng.',
    ],
    explain: 'Remove Duplicates xét trên các cột đang chọn. Chọn riêng OrderID sẽ xóa mất các dòng sản phẩm khác của cùng một đơn, đó là lỗi rất khó phát hiện vì tổng doanh thu chỉ hụt một ít.',
  },
  {
    slug: 'report-top-rows',
    title: 'Báo cáo Excel có dòng tiêu đề',
    level: 'medium',
    lesson: 'clean-basics',
    skills: ['Remove Top Rows', 'Use First Row as Headers', 'Filter Rows'],
    prompt: `Sheet **Báo cáo** trong **store_report.xlsx** là báo cáo làm sẵn cho người đọc: dòng 1 là tên báo cáo, dòng 2 trống, tiêu đề cột thật nằm ở dòng 3, xen giữa là các dòng "Tổng ...".

Biến query **Báo cáo** thành một bảng dữ liệu sạch:

- tiêu đề cột là \`Miền\`, \`Cửa hàng\`, \`Doanh thu\`, \`Số đơn\`;
- bỏ các dòng tổng (những dòng không có tên cửa hàng);
- Doanh thu và Số đơn là **Whole Number**.

Chưa cần điền tên miền còn trống, bài sau sẽ làm.`,
    start: [{ name: 'Báo cáo', file: 'store_report.xlsx', sheet: 'Báo cáo' }],
    solution: [
      {
        name: 'Báo cáo',
        code: `let
    Source = Excel.Workbook(File.Contents("store_report.xlsx"), null, true),
    #"Báo_cáo_Sheet" = Source{[Item="Báo cáo",Kind="Sheet"]}[Data],
    #"Removed Top Rows" = Table.Skip(#"Báo_cáo_Sheet",2),
    #"Promoted Headers" = Table.PromoteHeaders(#"Removed Top Rows", [PromoteAllScalars=true]),
    #"Changed Type" = Table.TransformColumnTypes(#"Promoted Headers",{{"Miền", type text}, {"Cửa hàng", type text}, {"Doanh thu", Int64.Type}, {"Số đơn", Int64.Type}}),
    #"Filtered Rows" = Table.SelectRows(#"Changed Type", each [Cửa hàng] <> null and [Cửa hàng] <> "")
in
    #"Filtered Rows"`,
      },
    ],
    target: 'Báo cáo',
    checkTypes: true,
    hints: [
      'Hai bước Promoted Headers và Changed Type tự sinh đang sai vì dòng đầu không phải tiêu đề. Xóa chúng (dấu x cạnh tên bước) để về bước điều hướng sheet.',
      'Home > Remove Rows > Remove Top Rows: 2. Sau đó Use First Row as Headers.',
      'Ở cột Cửa hàng: mũi tên > Remove Empty.',
    ],
    explain: 'Báo cáo Excel làm cho người đọc thường có tiêu đề, dòng trống, dòng tổng. Dữ liệu cho Power BI cần mỗi dòng là một bản ghi cùng mức chi tiết, nên phải bỏ các dòng tổng: để Power BI tự cộng.',
  },

  // ------------------------------------------------------------------ Cột văn bản
  {
    slug: 'fill-down-region',
    title: 'Điền tên miền bị trống',
    level: 'medium',
    lesson: 'text-columns',
    skills: ['Fill Down', 'Remove Top Rows'],
    prompt: `Tiếp tục với sheet **Báo cáo**: trong báo cáo gốc, tên miền chỉ ghi ở dòng đầu của mỗi nhóm, các dòng dưới để trống.

Làm sạch query **Báo cáo** như bài trước (tiêu đề đúng, bỏ dòng tổng, hai cột số là Whole Number) **và** điền tên miền cho mọi cửa hàng.

Kết quả có 7 dòng, không ô Miền nào trống.`,
    start: [{ name: 'Báo cáo', file: 'store_report.xlsx', sheet: 'Báo cáo' }],
    solution: [
      {
        name: 'Báo cáo',
        code: `let
    Source = Excel.Workbook(File.Contents("store_report.xlsx"), null, true),
    #"Báo_cáo_Sheet" = Source{[Item="Báo cáo",Kind="Sheet"]}[Data],
    #"Removed Top Rows" = Table.Skip(#"Báo_cáo_Sheet",2),
    #"Promoted Headers" = Table.PromoteHeaders(#"Removed Top Rows", [PromoteAllScalars=true]),
    #"Changed Type" = Table.TransformColumnTypes(#"Promoted Headers",{{"Miền", type text}, {"Cửa hàng", type text}, {"Doanh thu", Int64.Type}, {"Số đơn", Int64.Type}}),
    #"Filled Down" = Table.FillDown(#"Changed Type",{"Miền"}),
    #"Filtered Rows" = Table.SelectRows(#"Filled Down", each [Cửa hàng] <> null and [Cửa hàng] <> "")
in
    #"Filtered Rows"`,
      },
    ],
    target: 'Báo cáo',
    checkTypes: true,
    hints: [
      'Chọn cột Miền > Transform > Fill > Down.',
      'Thứ tự bước quan trọng: nếu lọc bỏ dòng tổng trước rồi mới Fill Down thì vẫn đúng ở bài này, nhưng hãy nghĩ xem dòng "Tổng Miền Bắc" sẽ bị điền vào đâu nếu Fill Down mà không lọc.',
    ],
    explain: 'Fill Down thay mỗi null bằng giá trị gần nhất phía trên. Chỉ ô null mới được điền, ô chứa chuỗi rỗng "" thì không, nên đôi khi cần Replace Values "" thành null trước.',
  },
  {
    slug: 'clean-city',
    title: 'Chuẩn hóa tên thành phố',
    level: 'medium',
    lesson: 'text-columns',
    skills: ['Trim', 'Capitalize Each Word', 'Replace Values'],
    prompt: `Cột **City** trong query **Customers** được nhân viên gõ tay nên rất lộn xộn: \`hà nội\`, \`HÀ NỘI\`, \` Hà Nội \`, \`tp.hcm\`, \`Tp.HCM \`...

Chuẩn hóa để City chỉ còn đúng 7 giá trị như trong tệp regions.csv:
\`TP.HCM\`, \`Hà Nội\`, \`Hải Phòng\`, \`Đà Nẵng\`, \`Huế\`, \`Nha Trang\`, \`Cần Thơ\`.

Giữ nguyên các cột khác.`,
    start: [{ name: 'Customers', file: 'customers.csv' }],
    solution: [{ name: 'Customers', steps: CLEAN_CITY }],
    target: 'Customers',
    hints: [
      'Bấm mũi tên lọc ở cột City để xem hết các kiểu viết đang có.',
      'Chuột phải tiêu đề City > Transform > Trim, rồi Transform > Capitalize Each Word.',
      'Capitalize Each Word biến TP.HCM thành Tp.Hcm. Thêm một bước Replace Values: Tp.Hcm thành TP.HCM.',
    ],
    explain: 'Trim bỏ khoảng trắng đầu cuối, Capitalize Each Word (Text.Proper) đưa về một kiểu viết hoa. Viết tắt như TP.HCM cần một bước thay thế riêng. Nếu không chuẩn hóa, Merge với bảng Region sẽ trượt rất nhiều dòng.',
  },
  {
    slug: 'split-category',
    title: 'Tách Category và Subcategory',
    level: 'medium',
    lesson: 'text-columns',
    skills: ['Split Column', 'Rename'],
    prompt: `Cột **Category - Subcategory** của query **Products** gộp hai thông tin, ví dụ \`Thời trang - Giày dép\`.

Tách thành hai cột **Category** và **Subcategory**, đứng đúng vị trí của cột cũ. Các cột khác giữ nguyên.`,
    start: [{ name: 'Products', file: 'products.xlsx', sheet: 'Products' }],
    solution: [
      {
        name: 'Products',
        steps: [
          ['Split Column by Delimiter', 'Table.SplitColumn(#"Changed Type", "Category - Subcategory", Splitter.SplitTextByDelimiter(" - ", QuoteStyle.Csv), {"Category - Subcategory.1", "Category - Subcategory.2"})'],
          ['Changed Type1', 'Table.TransformColumnTypes(#"Split Column by Delimiter",{{"Category - Subcategory.1", type text}, {"Category - Subcategory.2", type text}})'],
          ['Renamed Columns', 'Table.RenameColumns(#"Changed Type1",{{"Category - Subcategory.1", "Category"}, {"Category - Subcategory.2", "Subcategory"}})'],
        ],
      },
    ],
    target: 'Products',
    hints: [
      'Dấu phân cách là " - ": khoảng trắng, gạch ngang, khoảng trắng. Chọn --Custom-- và gõ đủ ba ký tự.',
      'Nếu chỉ tách bằng "-" thì phần chữ sẽ còn dính khoảng trắng ở đầu hoặc cuối.',
      'Bấm đúp vào tiêu đề cột để đổi tên.',
    ],
    explain: 'Split Column by Delimiter tạo các cột Tên.1, Tên.2 và Power Query tự thêm một bước Changed Type cho chúng. Đổi tên ngay sau khi tách để các bước sau không phụ thuộc vào tên tạm.',
  },

  // ------------------------------------------------------------------ Thêm cột
  {
    slug: 'line-amount',
    title: 'Thành tiền của từng dòng',
    level: 'easy',
    lesson: 'add-columns',
    skills: ['Custom Column'],
    prompt: `Query **Orders** (tháng 2) đã được đổi kiểu đúng. Thêm cột **LineAmount** là số tiền thực thu của mỗi dòng:

\`\`\`text
LineAmount = Quantity × UnitPrice × (1 − Discount)
\`\`\`

Đặt kiểu của cột mới là **Decimal Number**.`,
    start: [{ name: 'Orders', file: 'orders_2025_02.csv', steps: TYPED_FEB }],
    solution: [{ name: 'Orders', steps: [['Added Custom', 'Table.AddColumn(#"Changed Type with Locale", "LineAmount", each [Quantity] * [UnitPrice] * (1 - [Discount]), type number)']] }],
    target: 'Orders',
    checkTypes: true,
    hints: [
      'Add Column > Custom Column. Bấm tên cột ở danh sách bên phải để chèn [Quantity].',
      'Discount đang là Percentage nên 10% là 0.1. Công thức: [Quantity] * [UnitPrice] * (1 - [Discount]).',
      'Chọn Data type là Decimal Number ngay trong hộp thoại.',
    ],
    explain: 'Custom Column viết bằng M, chạy cho từng dòng (each). Nếu không chọn kiểu, cột mới có kiểu Any (ABC123) và Power BI sẽ coi nó là text, không cộng được.',
  },
  {
    slug: 'price-band',
    title: 'Phân khúc giá',
    level: 'medium',
    lesson: 'add-columns',
    skills: ['Conditional Column'],
    prompt: `Thêm vào query **Products** cột **PriceBand** theo ListPrice:

| ListPrice | PriceBand |
|---|---|
| dưới 200.000 | \`Dưới 200k\` |
| từ 200.000 đến dưới 500.000 | \`200k - 500k\` |
| từ 500.000 trở lên | \`Từ 500k\` |

Cột mới có kiểu **Text**.`,
    start: [{ name: 'Products', file: 'products.xlsx', sheet: 'Products' }],
    solution: [
      {
        name: 'Products',
        steps: [['Added Conditional Column', 'Table.AddColumn(#"Changed Type", "PriceBand", each if [ListPrice] < 200000 then "Dưới 200k" else if [ListPrice] < 500000 then "200k - 500k" else "Từ 500k", type text)']],
      },
    ],
    target: 'Products',
    checkTypes: true,
    hints: [
      'Add Column > Conditional Column. Điều kiện được xét từ trên xuống, gặp điều kiện đúng đầu tiên thì dừng.',
      'Nên chỉ cần hai mệnh đề: ListPrice is less than 200000, Else If ListPrice is less than 500000, còn lại là Else.',
    ],
    explain: 'Conditional Column chỉ là giao diện cho biểu thức if ... then ... else if ... trong M. Xem thanh công thức để thấy code nó sinh ra.',
  },
  {
    slug: 'date-parts',
    title: 'Năm, quý, tháng từ ngày đặt',
    level: 'easy',
    lesson: 'add-columns',
    skills: ['Add Column > Date', 'Remove Other Columns'],
    prompt: `Từ cột **OrderDate** của query **Orders**, thêm ba cột **Year**, **Quarter**, **Month** (các số nguyên). Sau đó chỉ giữ 5 cột theo thứ tự:

\`OrderID\`, \`OrderDate\`, \`Year\`, \`Quarter\`, \`Month\``,
    start: [{ name: 'Orders', file: 'orders_2025_02.csv', steps: TYPED_FEB }],
    solution: [
      {
        name: 'Orders',
        steps: [
          ['Inserted Year', 'Table.AddColumn(#"Changed Type with Locale", "Year", each Date.Year([OrderDate]), Int64.Type)'],
          ['Inserted Quarter', 'Table.AddColumn(#"Inserted Year", "Quarter", each Date.QuarterOfYear([OrderDate]), Int64.Type)'],
          ['Inserted Month', 'Table.AddColumn(#"Inserted Quarter", "Month", each Date.Month([OrderDate]), Int64.Type)'],
          ['Removed Other Columns', 'Table.SelectColumns(#"Inserted Month",{"OrderID", "OrderDate", "Year", "Quarter", "Month"})'],
        ],
      },
    ],
    target: 'Orders',
    checkTypes: true,
    hints: [
      'Chọn cột OrderDate > Add Column > Date > Year. Làm tương tự với Quarter of Year và Month.',
      'Cột tạo từ Add Column > Date tên là Year, Quarter, Month sẵn rồi.',
    ],
    explain: 'Trong thực tế, các cột năm, quý, tháng nên nằm ở bảng Date riêng (phần Mô hình dữ liệu). Thêm vào bảng fact chỉ hợp với phân tích nhanh.',
  },

  // ------------------------------------------------------------------ Unpivot, Pivot
  {
    slug: 'unpivot-targets',
    title: 'Chỉ tiêu: từ 12 cột về 1 cột',
    level: 'medium',
    lesson: 'unpivot-pivot',
    skills: ['Unpivot Other Columns', 'Rename'],
    prompt: `Sheet **Targets** ghi chỉ tiêu doanh thu mỗi ngành hàng theo 12 cột tháng \`2025-01\` ... \`2025-12\`. Dạng này dễ đọc nhưng không lọc hay nối được theo tháng.

Biến query **Targets** thành bảng dài 3 cột: **Category**, **Month** (chứa \`2025-01\`...), **Target** (con số chỉ tiêu). Kết quả có 36 dòng.`,
    start: [{ name: 'Targets', file: 'targets_2025.xlsx', sheet: 'Targets' }],
    solution: [
      {
        name: 'Targets',
        steps: [
          ['Unpivoted Other Columns', 'Table.UnpivotOtherColumns(#"Changed Type", {"Category"}, "Attribute", "Value")'],
          ['Renamed Columns', 'Table.RenameColumns(#"Unpivoted Other Columns",{{"Attribute", "Month"}, {"Value", "Target"}})'],
        ],
      },
    ],
    target: 'Targets',
    hints: [
      'Chọn cột Category, chuột phải > Unpivot Other Columns.',
      'Unpivot Other Columns tốt hơn chọn 12 cột tháng rồi Unpivot Columns: năm sau thêm tháng mới, query vẫn chạy đúng.',
    ],
    explain: 'Unpivot đưa tên cột xuống thành giá trị (Attribute) và giá trị ô thành một cột (Value). Đây là bước quan trọng nhất để biến bảng "cho người đọc" thành bảng "cho mô hình".',
  },
  {
    slug: 'pivot-channel',
    title: 'Số lượng theo kênh bán',
    level: 'hard',
    lesson: 'unpivot-pivot',
    skills: ['Remove Other Columns', 'Pivot Column'],
    prompt: `Từ query **Orders** (tháng 2), làm bảng số lượng bán của mỗi sản phẩm theo từng kênh:

- mỗi dòng là một **ProductID**;
- mỗi kênh (\`App\`, \`Web\`, \`Cửa hàng\`) là một cột, giá trị là **tổng Quantity**;
- sản phẩm không bán ở kênh nào thì ô đó để null.

Thứ tự các cột kênh theo đúng thứ tự Power Query tạo ra.`,
    start: [{ name: 'Orders', file: 'orders_2025_02.csv', steps: TYPED_FEB }],
    solution: [
      {
        name: 'Orders',
        steps: [
          ['Removed Other Columns', 'Table.SelectColumns(#"Changed Type with Locale",{"ProductID", "Channel", "Quantity"})'],
          ['Pivoted Column', 'Table.Pivot(#"Removed Other Columns", List.Distinct(#"Removed Other Columns"[Channel]), "Channel", "Quantity", List.Sum)'],
        ],
      },
    ],
    target: 'Orders',
    hints: [
      'Pivot dùng mọi cột còn lại làm khóa dòng. Phải bỏ các cột khác trước, chỉ giữ ProductID, Channel, Quantity.',
      'Chọn cột Channel > Transform > Pivot Column, Values Column là Quantity, hàm Sum.',
    ],
    explain: 'Pivot là chiều ngược của Unpivot. Trong Power BI ít khi cần Pivot ở Power Query vì visual Matrix đã làm việc này, nhưng nó hữu ích khi nguồn ghi dạng thuộc tính / giá trị.',
  },

  // ------------------------------------------------------------------ Append, Merge
  {
    slug: 'append-months',
    title: 'Gộp đơn hàng hai tháng',
    level: 'medium',
    lesson: 'append-merge',
    skills: ['Append Queries as New', 'Remove Duplicates'],
    prompt: `Có hai query **Jan** và **Feb** lấy từ hai tệp đơn hàng tháng 1 và tháng 2.

Tạo query mới tên **Orders** gồm đơn của cả hai tháng, rồi bỏ dòng trống và dòng trùng. Không sửa hai query Jan và Feb.`,
    start: [
      { name: 'Jan', file: 'orders_2025_01.csv' },
      { name: 'Feb', file: 'orders_2025_02.csv' },
    ],
    solution: [
      {
        name: 'Orders',
        code: `let
    Source = Table.Combine({Jan, Feb}),
    #"Removed Blank Rows" = Table.SelectRows(Source, each not List.IsEmpty(List.RemoveMatchingItems(Record.FieldValues(_), {"", null}))),
    #"Removed Duplicates" = Table.Distinct(#"Removed Blank Rows")
in
    #"Removed Duplicates"`,
      },
    ],
    target: 'Orders',
    hints: [
      'Chọn query Jan > Home > Append Queries > Append Queries as New, bảng thứ hai là Feb. Sau đó đổi tên query mới thành Orders.',
      'Bỏ dòng trống và trùng trên query mới như bài Dòng trống và dòng trùng.',
    ],
    explain: 'Append nối dòng, cột được khớp theo tên. Tháng 1 có Quantity là Text (vì có ô "1 cái"), tháng 2 là Whole Number, nên sau khi nối cột này có kiểu Any. Bài tổng hợp cuối khóa sẽ xử lý chuyện đó.',
  },
  {
    slug: 'merge-product',
    title: 'Thêm tên sản phẩm vào đơn hàng',
    level: 'medium',
    lesson: 'append-merge',
    skills: ['Merge Queries', 'Expand'],
    prompt: `Query **Orders** (tháng 2) chỉ có ProductID. Lấy thêm **ProductName** và **Category - Subcategory** từ query **Products**.

Kết quả: mọi cột của Orders, thêm hai cột trên ở cuối, giữ đúng tên gốc (không có tiền tố Products.).`,
    start: [
      { name: 'Orders', file: 'orders_2025_02.csv', steps: TYPED_FEB },
      { name: 'Products', file: 'products.xlsx', sheet: 'Products' },
    ],
    solution: [
      {
        name: 'Orders',
        steps: [
          ['Merged Queries', 'Table.NestedJoin(#"Changed Type with Locale", {"ProductID"}, Products, {"ProductID"}, "Products", JoinKind.LeftOuter)'],
          ['Expanded Products', 'Table.ExpandTableColumn(#"Merged Queries", "Products", {"ProductName", "Category - Subcategory"}, {"ProductName", "Category - Subcategory"})'],
        ],
      },
    ],
    target: 'Orders',
    hints: [
      'Home > Merge Queries. Bấm tiêu đề ProductID ở bảng trên và ở bảng Products, Join Kind là Left Outer.',
      'Bấm nút mở rộng ở tiêu đề cột Products, chỉ tick hai cột cần lấy và bỏ tick "Use original column name as prefix".',
    ],
    explain: 'Merge giống LEFT JOIN trong SQL: thêm một cột chứa bảng con các dòng khớp, sau đó Expand để lấy cột ra. Trong mô hình Power BI, thường nên để Products là bảng riêng và nối bằng quan hệ thay vì Merge vào bảng fact.',
  },
  {
    slug: 'orders-without-returns',
    title: 'Đơn không bị trả',
    level: 'medium',
    lesson: 'append-merge',
    skills: ['Merge Queries', 'Left Anti'],
    prompt: `Giữ lại trong query **Orders** (tháng 2) những dòng có **OrderID không nằm trong** query **Returns**. Kết quả chỉ có đúng các cột gốc của Orders.`,
    start: [
      { name: 'Orders', file: 'orders_2025_02.csv', steps: TYPED_FEB },
      { name: 'Returns', file: 'returns.csv' },
    ],
    solution: [
      {
        name: 'Orders',
        steps: [
          ['Merged Queries', 'Table.NestedJoin(#"Changed Type with Locale", {"OrderID"}, Returns, {"OrderID"}, "Returns", JoinKind.LeftAnti)'],
          ['Removed Columns', 'Table.RemoveColumns(#"Merged Queries",{"Returns"})'],
        ],
      },
    ],
    target: 'Orders',
    hints: [
      'Merge Queries theo OrderID với Returns, Join Kind là Left Anti (rows only in first).',
      'Cột Returns mới chỉ chứa bảng rỗng, xóa nó đi.',
    ],
    explain: 'Left Anti giữ các dòng của bảng đầu không khớp với bảng thứ hai, giống NOT EXISTS trong SQL. Rất hợp để tìm khách chưa mua, sản phẩm chưa bán, đơn chưa giao.',
  },
  {
    slug: 'region-lookup',
    title: 'Mỗi khách thuộc miền nào',
    level: 'hard',
    lesson: 'append-merge',
    skills: ['Trim', 'Capitalize Each Word', 'Merge Queries', 'Expand'],
    prompt: `Thêm cột **Region** cho query **Customers** bằng cách ghép với query **Regions** theo City.

Yêu cầu: **mọi** khách hàng đều có Region (không ô nào null). Kết quả chỉ gồm 3 cột: \`CustomerID\`, \`City\`, \`Region\`.`,
    start: [
      { name: 'Customers', file: 'customers.csv' },
      { name: 'Regions', file: 'regions.csv' },
    ],
    solution: [
      {
        name: 'Customers',
        steps: [
          ...CLEAN_CITY,
          ['Merged Queries', 'Table.NestedJoin(#"Replaced Value", {"City"}, Regions, {"City"}, "Regions", JoinKind.LeftOuter)'],
          ['Expanded Regions', 'Table.ExpandTableColumn(#"Merged Queries", "Regions", {"Region"}, {"Region"})'],
          ['Removed Other Columns', 'Table.SelectColumns(#"Expanded Regions",{"CustomerID", "City", "Region"})'],
        ],
      },
    ],
    target: 'Customers',
    hints: [
      'Thử Merge ngay: dòng "The selection matches ... rows" cho thấy chỉ một phần khách khớp. Vì sao?',
      'Merge so khớp chính xác từng ký tự. Phải chuẩn hóa City trước (xem bài Chuẩn hóa tên thành phố).',
    ],
    explain: 'Merge trong Power Query phân biệt hoa thường và khoảng trắng. Làm sạch khóa trước khi ghép là quy tắc số một, và con số "matches X of Y rows" là cách kiểm tra nhanh nhất.',
  },

  // ------------------------------------------------------------------ Group By
  {
    slug: 'group-channel',
    title: 'Tổng hợp theo kênh',
    level: 'medium',
    lesson: 'group-by',
    skills: ['Group By'],
    prompt: `Từ query **Orders** (tháng 2), làm bảng tổng hợp mỗi kênh bán một dòng, gồm 3 cột:

| Cột | Ý nghĩa |
|---|---|
| Channel | kênh bán |
| Lines | số dòng đơn hàng |
| Quantity | tổng số lượng |`,
    start: [{ name: 'Orders', file: 'orders_2025_02.csv', steps: TYPED_FEB }],
    solution: [
      {
        name: 'Orders',
        steps: [['Grouped Rows', 'Table.Group(#"Changed Type with Locale", {"Channel"}, {{"Lines", each Table.RowCount(_), Int64.Type}, {"Quantity", each List.Sum([Quantity]), type nullable number}})']],
      },
    ],
    target: 'Orders',
    hints: [
      'Transform > Group By, chọn Advanced để thêm được hai phép tổng hợp.',
      'Lines dùng Count Rows, Quantity dùng Sum trên cột Quantity.',
    ],
    explain: 'Group By giống GROUP BY trong SQL. Kết quả chỉ còn cột nhóm và cột tổng hợp, mọi cột khác biến mất.',
  },
  {
    slug: 'top-customers',
    title: '5 khách chi nhiều nhất',
    level: 'hard',
    lesson: 'group-by',
    skills: ['Custom Column', 'Group By', 'Sort', 'Keep Top Rows'],
    prompt: `Từ query **Orders** (tháng 2), tìm 5 khách hàng có tổng tiền thực thu lớn nhất.

- Tiền thực thu mỗi dòng = Quantity × UnitPrice × (1 − Discount).
- Kết quả có 2 cột **CustomerID** và **Revenue**, sắp **giảm dần** theo Revenue, đúng 5 dòng.`,
    start: [{ name: 'Orders', file: 'orders_2025_02.csv', steps: TYPED_FEB }],
    solution: [
      {
        name: 'Orders',
        steps: [
          ['Added Custom', 'Table.AddColumn(#"Changed Type with Locale", "LineAmount", each [Quantity] * [UnitPrice] * (1 - [Discount]), type number)'],
          ['Grouped Rows', 'Table.Group(#"Added Custom", {"CustomerID"}, {{"Revenue", each List.Sum([LineAmount]), type nullable number}})'],
          ['Sorted Rows', 'Table.Sort(#"Grouped Rows",{{"Revenue", Order.Descending}})'],
          ['Kept First Rows', 'Table.FirstN(#"Sorted Rows",5)'],
        ],
      },
    ],
    target: 'Orders',
    ordered: true,
    hints: [
      'Thêm cột tiền thực thu trước (Custom Column), rồi Group By CustomerID với Sum.',
      'Sort Descending cột Revenue, rồi Home > Keep Rows > Keep Top Rows: 5.',
    ],
    explain: 'Thứ tự bước quyết định kết quả: Keep Top Rows trước Sort sẽ lấy 5 dòng đầu tiên bất kỳ. Trong báo cáo Power BI, top N thường làm bằng bộ lọc Top N của visual hoặc DAX, để còn đổi theo slicer.',
  },

  // ------------------------------------------------------------------ Ngôn ngữ M
  {
    slug: 'fix-broken-query',
    title: 'Sửa query bị lỗi',
    level: 'medium',
    lesson: 'm-language',
    skills: ['Advanced Editor', 'Step errors'],
    prompt: `Một đồng nghiệp viết tay query **Central** để lấy các thành phố miền Trung, nhưng query báo lỗi.

Mở **Advanced Editor**, tìm và sửa các lỗi để query trả về các thành phố có Region là \`Miền Trung\` (2 cột City, Region).`,
    start: [
      {
        name: 'Central',
        code: `let
    Source = Csv.Document(File.Contents("regions.csv"),[Delimiter=",", Columns=2, Encoding=65001, QuoteStyle=QuoteStyle.None]),
    #"Promoted Headers" = Table.PromoteHeaders(Source, [PromoteAllScalars=true]),
    #"Changed Type" = Table.TransformColumnTypes(#"Promoted Headers",{{"City", type text}, {"Region", type text}}),
    #"Filtered Rows" = Table.SelectRows(#"Changed Type", each [region] = "Miền Trung"),
    #"Sorted Rows" = Table.Sort(#"Filtered Row",{{"City", Order.Ascending}})
in
    #"Sorted Rows"`,
      },
    ],
    solution: [
      {
        name: 'Central',
        code: `let
    Source = Csv.Document(File.Contents("regions.csv"),[Delimiter=",", Columns=2, Encoding=65001, QuoteStyle=QuoteStyle.None]),
    #"Promoted Headers" = Table.PromoteHeaders(Source, [PromoteAllScalars=true]),
    #"Changed Type" = Table.TransformColumnTypes(#"Promoted Headers",{{"City", type text}, {"Region", type text}}),
    #"Filtered Rows" = Table.SelectRows(#"Changed Type", each [Region] = "Miền Trung"),
    #"Sorted Rows" = Table.Sort(#"Filtered Rows",{{"City", Order.Ascending}})
in
    #"Sorted Rows"`,
      },
    ],
    target: 'Central',
    hints: [
      'Bấm lần lượt từng bước trong Applied Steps: bước nào có dấu cảnh báo, đọc thông báo lỗi của nó.',
      'M phân biệt chữ hoa chữ thường, cả với tên cột lẫn tên bước.',
    ],
    explain: 'Hai lỗi: tên cột [region] phải là [Region], và bước Sorted Rows tham chiếu #"Filtered Row" thay vì #"Filtered Rows". Lỗi tên bước là Expression.Error ngay khi chạy, còn lỗi tên cột trong each chỉ hiện khi đánh giá từng dòng.',
  },
  {
    slug: 'reference-active',
    title: 'Reference: query con từ query gốc',
    level: 'easy',
    lesson: 'm-language',
    skills: ['Reference', 'Filter Rows'],
    prompt: `Tạo query mới tên **Active Products** chỉ gồm các sản phẩm đang bán (Active là \`Có\`), **dựa trên** query **Products** (dùng Reference), không sửa query Products.`,
    start: [{ name: 'Products', file: 'products.xlsx', sheet: 'Products' }],
    solution: [
      {
        name: 'Active Products',
        code: `let
    Source = Products,
    #"Filtered Rows" = Table.SelectRows(Source, each ([Active] = "Có"))
in
    #"Filtered Rows"`,
      },
    ],
    target: 'Active Products',
    hints: [
      'Chuột phải query Products ở khung Queries > Reference. Đổi tên query mới thành Active Products.',
      'Lọc cột Active trên query mới.',
    ],
    explain: 'Reference tạo query có Source = Products: mọi bước làm sạch ở Products tự áp dụng cho query con. Duplicate thì chép toàn bộ các bước, sau này sửa Products sẽ không ảnh hưởng bản sao.',
  },
  {
    slug: 'sales-pipeline',
    title: 'Tổng hợp: bảng Sales sạch',
    level: 'nightmare',
    lesson: 'm-language',
    skills: ['Append', 'Clean', 'Using Locale', 'Custom Column', 'Filter Rows'],
    prompt: `Bài cuối phần Power Query. Từ hai query **Jan** và **Feb**, tạo query **Sales** sẵn sàng đưa vào mô hình:

1. Gồm đơn của cả hai tháng, không dòng trống, không dòng trùng.
2. **Channel** không còn khoảng trắng thừa.
3. Chỉ giữ dòng có Status là \`Hoàn tất\`, rồi bỏ cột Status.
4. Ô Quantity \`1 cái\` phải thành số 1.
5. Kiểu dữ liệu: OrderID, CustomerID, ProductID, Quantity, UnitPrice là **Whole Number**; OrderDate là **Date**; Discount là **Percentage** (đọc theo vi-VN); Channel là **Text**.
6. Thêm cột **LineAmount** (Decimal Number) = Quantity × UnitPrice × (1 − Discount).

Thứ tự cột: OrderID, OrderDate, CustomerID, ProductID, Channel, Quantity, UnitPrice, Discount, LineAmount.`,
    start: [
      { name: 'Jan', file: 'orders_2025_01.csv' },
      { name: 'Feb', file: 'orders_2025_02.csv' },
    ],
    solution: [
      {
        name: 'Sales',
        code: `let
    Source = Table.Combine({Jan, Feb}),
    #"Removed Blank Rows" = Table.SelectRows(Source, each not List.IsEmpty(List.RemoveMatchingItems(Record.FieldValues(_), {"", null}))),
    #"Removed Duplicates" = Table.Distinct(#"Removed Blank Rows"),
    #"Trimmed Text" = Table.TransformColumns(#"Removed Duplicates",{{"Channel", Text.Trim, type text}}),
    #"Filtered Rows" = Table.SelectRows(#"Trimmed Text", each ([Status] = "Hoàn tất")),
    #"Removed Columns" = Table.RemoveColumns(#"Filtered Rows",{"Status"}),
    #"Replaced Value" = Table.ReplaceValue(#"Removed Columns","1 cái","1",Replacer.ReplaceValue,{"Quantity"}),
    #"Changed Type with Locale" = Table.TransformColumnTypes(#"Replaced Value", {{"OrderID", Int64.Type}, {"OrderDate", type date}, {"CustomerID", Int64.Type}, {"ProductID", Int64.Type}, {"Quantity", Int64.Type}, {"UnitPrice", Int64.Type}, {"Discount", Percentage.Type}}, "vi-VN"),
    #"Added Custom" = Table.AddColumn(#"Changed Type with Locale", "LineAmount", each [Quantity] * [UnitPrice] * (1 - [Discount]), type number)
in
    #"Added Custom"`,
      },
    ],
    target: 'Sales',
    checkTypes: true,
    hints: [
      'Bắt đầu bằng Append Queries as New (Jan và Feb), đổi tên thành Sales. Mọi bước sau làm trên Sales.',
      'Quantity sau khi nối có kiểu Any vì hai tháng khác kiểu. Thay "1 cái" bằng "1" (Match entire cell contents) trước khi đổi kiểu, nếu không ô đó thành Error.',
      'Đổi kiểu một lần ở cuối bằng Using Locale vi-VN cho OrderDate, UnitPrice, Discount. Các cột số nguyên còn lại đổi kiểu thường cũng được.',
      'Lọc Status trước khi bỏ cột Status.',
    ],
    explain: 'Một pipeline gọn thường đi theo thứ tự: gộp nguồn, bỏ dòng rác, chuẩn hóa văn bản, lọc, sửa giá trị lạ, đổi kiểu một lần, rồi mới thêm cột tính toán. Đổi kiểu sau khi đã sửa giá trị lạ giúp không sinh Error giữa chừng.',
  },
];

// Power Query exercises first, then data model and security (kind 'model' | 'rls' | 'table').
export default [...exercises, ...modelExercises, ...reportExercises];
