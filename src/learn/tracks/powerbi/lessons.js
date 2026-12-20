// Power BI lessons beyond DAX (original content, structured after the PL-300 study guide
// and the Power BI / Power Query docs on Microsoft Learn). Bodies live in lessons/<slug>.md.
// Widgets: everything from components/Markdown.jsx plus ```pqrun (runnable Power Query M),
// ```pbimodel (Model view) and ```pbireport (report page).
// Parts marked ready: false are announced in the outline but not written yet.
// Verify with tools/verify-pq.mjs.

export const PARTS = [
  { id: 'intro', label: 'Mở đầu', ready: true, goal: 'Power BI gồm những gì, một dự án đi qua những bước nào và vai trò của Power Query.' },
  { id: 'pq', label: 'Power Query', ready: true, goal: 'Lấy dữ liệu và làm sạch bằng trình mô phỏng Power Query: kiểu dữ liệu, lọc, tách cột, unpivot, merge, group by và ngôn ngữ M.' },
  { id: 'model', label: 'Mô hình dữ liệu', ready: true, goal: 'Star schema, quan hệ, bảng Date và tối ưu mô hình, luyện trên Model view kéo thả.' },
  { id: 'security', label: 'Bảo mật', ready: true, goal: 'Row-level security tĩnh và động, kiểm tra bằng View as role.' },
  { id: 'report', label: 'Báo cáo', ready: true, goal: 'Chọn visual, bố cục, tương tác, định dạng có điều kiện và phân tích thống kê ngay trên báo cáo.' },
  { id: 'service', label: 'Power BI Service', ready: true, goal: 'Publish, workspace, app, chia sẻ, refresh, gateway và incremental refresh (lý thuyết và câu hỏi).' },
];

export const LESSONS = [
  // ---------------------------------------------------------------- Mở đầu
  {
    slug: 'overview',
    part: 'intro',
    title: 'Power BI gồm những gì',
    summary: 'Desktop, Service, Mobile; sáu bước của một dự án báo cáo và mỗi bước dùng công cụ nào.',
    practice: [],
  },
  // ---------------------------------------------------------------- Power Query
  {
    slug: 'get-data',
    part: 'pq',
    title: 'Lấy dữ liệu, Applied Steps và kiểu dữ liệu',
    summary: 'New Source, cửa sổ Power Query, Applied Steps, bước Changed Type tự sinh và đổi kiểu theo vùng (locale).',
    practice: ['first-import', 'phone-leading-zero', 'change-types-locale'],
  },
  {
    slug: 'clean-basics',
    part: 'pq',
    title: 'Bỏ cột, lọc dòng, dòng trùng và dòng tiêu đề',
    summary: 'Choose Columns, Filter Rows, Remove Duplicates, Remove Blank Rows, Remove Top Rows, Use First Row as Headers.',
    practice: ['remove-columns', 'filter-rows', 'remove-duplicates', 'report-top-rows'],
  },
  {
    slug: 'text-columns',
    part: 'pq',
    title: 'Làm sạch văn bản: Trim, Split, Replace, Fill Down',
    summary: 'Chuẩn hóa chữ, tách cột theo dấu phân cách, thay giá trị và điền ô trống từ dòng trên.',
    practice: ['clean-city', 'split-category', 'fill-down-region'],
  },
  {
    slug: 'add-columns',
    part: 'pq',
    title: 'Thêm cột: Custom, Conditional và từ ngày',
    summary: 'Custom Column viết bằng M, Conditional Column, cột năm quý tháng, và khi nào nên để việc này cho DAX.',
    practice: ['line-amount', 'price-band', 'date-parts'],
  },
  {
    slug: 'unpivot-pivot',
    part: 'pq',
    title: 'Unpivot và Pivot',
    summary: 'Biến bảng "cho người đọc" có cột tháng thành bảng dài cho mô hình, và chiều ngược lại.',
    practice: ['unpivot-targets', 'pivot-channel'],
  },
  {
    slug: 'append-merge',
    part: 'pq',
    title: 'Append và Merge',
    summary: 'Nối dòng của nhiều bảng, ghép cột từ bảng khác với sáu kiểu join và cách kiểm tra số dòng khớp.',
    practice: ['append-months', 'merge-product', 'orders-without-returns', 'region-lookup'],
  },
  {
    slug: 'group-by',
    part: 'pq',
    title: 'Group By',
    summary: 'Tổng hợp theo nhóm ngay trong Power Query, và vì sao thường nên để việc tổng hợp cho measure.',
    practice: ['group-channel', 'top-customers'],
  },
  {
    slug: 'm-language',
    part: 'pq',
    title: 'Ngôn ngữ M, query folding và tổ chức query',
    summary: 'Đọc Advanced Editor, let ... in, each và _, lỗi bước và lỗi ô, query folding, Reference và Duplicate, Parameters.',
    practice: ['fix-broken-query', 'reference-active', 'sales-pipeline'],
  },
  // ---------------------------------------------------------------- mô hình, bảo mật, báo cáo, Service
  { slug: 'star-schema', part: 'model', title: 'Star schema: bảng fact và dimension', summary: 'Vì sao Power BI hợp với mô hình sao, chia bảng phẳng thành fact và dimension.', practice: ['model-connect-star', 'model-snapshot-facts'] },
  { slug: 'relationships', part: 'model', title: 'Quan hệ: cardinality và hướng lọc', summary: 'Một nhiều, một một, nhiều nhiều; lọc một chiều và hai chiều; quan hệ active và inactive.', practice: ['model-missing-rel', 'model-wrong-key', 'model-role-playing-date', 'model-bidirectional', 'model-ambiguous-path'] },
  { slug: 'date-table', part: 'model', title: 'Bảng Date', summary: 'Tạo bảng lịch, Mark as date table, Sort by column và hierarchy.', practice: ['date-calendar-table', 'date-dynamic-calendar', 'date-sort-by-column', 'date-mark-and-relate'] },
  { slug: 'model-optimize', part: 'model', title: 'Tối ưu mô hình và chế độ lưu trữ', summary: 'Giảm cột, giảm cardinality; Import, DirectQuery và Composite.', practice: ['model-hide-fields'] },
  { slug: 'rls', part: 'security', title: 'Row-level security', summary: 'Role tĩnh, role động với USERPRINCIPALNAME, kiểm tra bằng View as role.', practice: ['rls-static-region', 'rls-online-channel', 'rls-two-tables', 'rls-dynamic', 'rls-manager-sees-all'] },
  { slug: 'choose-visual', part: 'report', title: 'Chọn visual cho câu hỏi', summary: 'So sánh, xu hướng, cơ cấu, phân bố, quan hệ: mỗi loại câu hỏi hợp với visual nào.', practice: ['rpt-trend-line', 'rpt-compare-bar', 'rpt-share-donut', 'rpt-kpi-cards', 'rpt-stacked-channel', 'rpt-scatter-products'] },
  { slug: 'report-design', part: 'report', title: 'Bố cục, theme và accessibility', summary: 'Bố cục trang, theme, màu, định dạng có điều kiện, bộ lọc Top N, alt text và thứ tự tab.', practice: ['rpt-accessible', 'rpt-top5-table', 'rpt-cf-rule'] },
  { slug: 'interactions', part: 'report', title: 'Tương tác: slicer, cross-filter, drill, tooltip, bookmark', summary: 'Cách các visual lọc lẫn nhau và cách điều khiển chuyện đó.', practice: ['rpt-slicer-region', 'rpt-edit-interactions', 'rpt-drill-hierarchy', 'rpt-tooltip-fields'] },
  { slug: 'report-statistics', part: 'report', title: 'Thống kê trên báo cáo', summary: 'Phân bố, trung vị, bách phân vị, độ lệch chuẩn, ngoại lai; Analytics pane, binning, box plot và các visual phân tích.', practice: ['rpt-histogram-bins', 'rpt-percentile-lines', 'rpt-boxplot-orders', 'rpt-scatter-trend', 'rpt-zscore-outliers'] },
  { slug: 'publish-share', part: 'service', title: 'Publish, workspace, app và chia sẻ', summary: 'Đưa báo cáo lên Service, vai trò trong workspace, app và các cách chia sẻ.', practice: [] },
  { slug: 'refresh-gateway', part: 'service', title: 'Refresh, gateway và incremental refresh', summary: 'Scheduled refresh, khi nào cần gateway, incremental refresh với RangeStart và RangeEnd.', practice: [] },
];

export const isReady = (lesson) => PARTS.find((p) => p.id === lesson.part)?.ready === true;
export const READY_LESSONS = LESSONS.filter(isReady);
