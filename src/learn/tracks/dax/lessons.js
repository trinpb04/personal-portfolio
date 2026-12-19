// DAX lessons (original content, structured after the Microsoft Learn DAX reference and the
// "Model the data" part of the PL-300 study guide). Bodies live in lessons/<slug>.md.
// Widgets: everything from components/Markdown.jsx plus ```daxrun (runnable DAX):
//   a DAX query (EVALUATE ...), or a measure whose first line is
//   // visual: {"rows": ["'Date'[Year]"], "filters": [...], "extras": ["[Total Sales]"]}
// Short on theory on purpose: every lesson points at the exercises that train it.
// Verify with tools/verify-dax.mjs.

export const COURSE_LEVELS = [
  {
    id: 'beginner',
    label: 'Cơ bản',
    practice: ['easy'],
    goal: 'Hiểu mô hình sao, viết measure tổng hợp, cột tính toán, hàm lặp X, CALCULATE đầu tiên và truy vấn DAX.',
  },
  {
    id: 'intermediate',
    label: 'Trung cấp',
    practice: ['medium'],
    goal: 'Làm chủ ngữ cảnh lọc và ngữ cảnh dòng: họ hàm ALL, context transition, time intelligence và quan hệ.',
  },
  {
    id: 'advanced',
    label: 'Nâng cao',
    practice: ['hard', 'nightmare'],
    goal: 'Xếp hạng, tổng phụ, cửa sổ thời gian, semi-additive, bảng ảo cho phân tích khách hàng và viết DAX tối ưu.',
  },
];

export const LESSONS = [
  // ---------------------------------------------------------------- Cơ bản
  {
    slug: 'model',
    level: 'beginner',
    title: 'Mô hình sao, quan hệ và bảng Date',
    summary: 'Bảng fact và dimension, quan hệ một nhiều, hướng lọc và vì sao cần bảng lịch riêng.',
    practice: ['first-measure', 'buyer-count'],
  },
  {
    slug: 'measures',
    level: 'beginner',
    title: 'Measure và các hàm tổng hợp',
    summary: 'SUM, COUNTROWS, DISTINCTCOUNT, MIN, MAX, DIVIDE và cách measure được tính lại cho từng ô.',
    practice: ['first-measure', 'order-count', 'gross-profit', 'margin-percent', 'weighted-price', 'buyer-count', 'last-sale-date'],
  },
  {
    slug: 'iterators',
    level: 'beginner',
    title: 'Cột tính toán, hàm lặp X và RELATED',
    summary: 'Ngữ cảnh dòng, khi nào dùng cột, khi nào dùng measure, SUMX và RELATED.',
    practice: ['gross-before-discount', 'discount-given', 'product-margin-column', 'related-category-column'],
  },
  {
    slug: 'logic',
    level: 'beginner',
    title: 'IF, SWITCH, biến VAR và BLANK',
    summary: 'Rẽ nhánh, phân nhóm, biến để công thức dễ đọc và cách BLANK lan truyền.',
    practice: ['price-band-column', 'dynamic-title'],
  },
  {
    slug: 'calculate',
    level: 'beginner',
    title: 'CALCULATE: sửa ngữ cảnh lọc',
    summary: 'Hàm quan trọng nhất của DAX: thêm, thay thế bộ lọc và bộ lọc True/False.',
    practice: ['calculate-category', 'web-orders', 'returns-amount'],
  },
  {
    slug: 'queries',
    level: 'beginner',
    title: 'Truy vấn DAX: EVALUATE, SUMMARIZECOLUMNS, FILTER',
    summary: 'Viết truy vấn như DAX query view: trả về bảng, gom nhóm, lọc và sắp xếp.',
    practice: ['query-category-sales', 'query-filter-products'],
  },
  // ---------------------------------------------------------------- Trung cấp
  {
    slug: 'filter-context',
    level: 'intermediate',
    title: 'Ngữ cảnh lọc, ghi đè và KEEPFILTERS',
    summary: 'Bộ lọc đến từ đâu, CALCULATE ghi đè ra sao và khi nào cần KEEPFILTERS.',
    practice: ['vip-sales', 'weekend-share', 'return-rate'],
  },
  {
    slug: 'all-family',
    level: 'intermediate',
    title: 'ALL, REMOVEFILTERS, ALLEXCEPT và tỉ trọng',
    summary: 'Gỡ bộ lọc để tính mẫu số: % trên tổng, % trong nhóm, % của năm.',
    practice: ['pct-of-total', 'pct-in-category', 'month-share-of-year'],
  },
  {
    slug: 'context-transition',
    level: 'intermediate',
    title: 'Context transition và FILTER',
    summary: 'Khi hàm lặp gọi measure: ngữ cảnh dòng biến thành ngữ cảnh lọc. Lọc theo measure.',
    practice: ['avg-order-value', 'median-order-value', 'big-orders', 'avg-daily-sales', 'lifetime-spend-column', 'first-order-column'],
  },
  {
    slug: 'statistics',
    level: 'intermediate',
    title: 'Hàm thống kê: trung vị, phân vị, độ lệch chuẩn, ngoại lai',
    summary: 'MEDIAN, PERCENTILE, STDEV, VAR và bản X; phân phối lệch, IQR, z-score, NORM.DIST.',
    practice: ['stats-median-price', 'median-order-value', 'stats-order-stdev', 'stats-cv', 'stats-p90', 'stats-summary-query', 'stats-iqr-outliers', 'stats-zscore-month'],
  },
  {
    slug: 'time-intelligence',
    level: 'intermediate',
    title: 'Time intelligence: YTD, cùng kỳ, tháng trước',
    summary: 'TOTALYTD, SAMEPERIODLASTYEAR, DATEADD, PREVIOUSMONTH và yêu cầu về bảng Date.',
    practice: ['sales-ytd', 'sales-last-year', 'yoy-growth', 'previous-month', 'query-calendar'],
  },
  {
    slug: 'relationships',
    level: 'intermediate',
    title: 'Quan hệ phụ, hướng lọc và bảng không quan hệ',
    summary: 'USERELATIONSHIP cho role-playing dimension, CROSSFILTER, RELATEDTABLE.',
    practice: ['ship-date-sales', 'buyers-bidirectional', 'query-never-bought', 'query-top-products'],
  },
  // ---------------------------------------------------------------- Nâng cao
  {
    slug: 'ranking',
    level: 'advanced',
    title: 'Xếp hạng và top N',
    summary: 'RANKX, TOPN, bẫy ngữ cảnh lọc khi xếp hạng và GENERATE.',
    practice: ['rank-products', 'rank-in-category', 'top3-share', 'best-month', 'query-best-product-per-category'],
  },
  {
    slug: 'scope',
    level: 'advanced',
    title: 'ISINSCOPE, ALLSELECTED và dòng tổng',
    summary: 'Biết ô đang ở cấp nào của ma trận, tỉ trọng theo lựa chọn của người xem.',
    practice: ['pct-of-parent', 'allselected-share'],
  },
  {
    slug: 'time-windows',
    level: 'advanced',
    title: 'Lũy kế, cửa sổ trượt, semi-additive và TREATAS',
    summary: 'Running total, trung bình trượt, MAT, tồn kho cuối kỳ và chỉ tiêu khác độ chi tiết.',
    practice: ['running-total', 'rolling-3m-average', 'moving-annual-total', 'closing-stock', 'target-attainment', 'days-of-cover', 'new-product-sales'],
  },
  {
    slug: 'virtual-tables',
    level: 'advanced',
    title: 'Bảng ảo: khách mới, quay lại, cohort',
    summary: 'Biến dạng bảng, ADDCOLUMNS, INTERSECT và các mẫu phân tích khách hàng.',
    practice: ['new-customers', 'returning-customers', 'customers-above-average', 'customer-retention', 'avg-days-between-orders', 'days-since-last-order', 'abc-classification', 'query-spend-bands', 'query-cohort'],
  },
  {
    slug: 'good-dax',
    level: 'advanced',
    title: 'Viết DAX tốt và tối ưu mô hình',
    summary: 'Biến, tránh lọc cả bảng, Performance Analyzer, DAX query view, calculation group, visual calculation.',
    practice: ['query-monthly-2025', 'customers-above-average'],
  },
];
