// Python for Data Analyst lessons (original content). Bodies live in lessons/<slug>.md.
// Every lesson is a notebook: ```pyrun blocks are code cells that share variables and run in the
// browser with Pyodide; the same file becomes a .ipynb for Colab (tools/build-notebooks.mjs).
// Parts marked ready: false are announced in the outline but not written yet.
// Verify with tools/verify-py.mjs (runs every lesson and exercise with local Python).

export const PARTS = [
  { id: 'basics', label: 'Nền tảng Python', ready: true, goal: 'Notebook và cell, kiểu dữ liệu, chuỗi, list, dict, vòng lặp, hàm và cách đọc lỗi: đủ Python để làm việc với dữ liệu.' },
  { id: 'pandas', label: 'pandas cơ bản', ready: true, goal: 'Đọc CSV thành DataFrame, chọn cột, lọc dòng, sắp xếp và tạo cột mới.' },
  { id: 'clean', label: 'Làm sạch dữ liệu', ready: true, goal: 'Kiểu dữ liệu, ngày giờ, giá trị thiếu, dòng trùng và chuỗi nhập tay.' },
  { id: 'transform', label: 'Gộp và biến đổi', ready: true, goal: 'groupby, merge, pivot, melt và phân tích theo thời gian.' },
  { id: 'stats', label: 'Thống kê', ready: true, goal: 'Phân bố, ngoại lai, tương quan và kiểm định giả thuyết nhập môn.' },
  { id: 'viz', label: 'Trực quan', ready: true, goal: 'matplotlib, seaborn và biểu đồ để kể chuyện.' },
  { id: 'project', label: 'Dự án', ready: true, goal: 'Phân tích RFM và cohort từ đầu tới cuối; Python với SQL và môi trường làm việc thật.' },
];

export const LESSONS = [
  // ---------------------------------------------------------------- Nền tảng
  {
    slug: 'notebook',
    part: 'basics',
    title: 'Notebook, cell và biến',
    summary: 'Chạy cell, thứ tự chạy, biến sống giữa các cell, giá trị cuối cell được hiện ra; đọc thông báo lỗi.',
    practice: ['py-first-cell', 'py-order-total'],
  },
  {
    slug: 'types-strings',
    part: 'basics',
    title: 'Số, chuỗi và f-string',
    summary: 'int, float, bool, str; phép tính; chuỗi: strip, lower, title, replace, split, cắt chuỗi; định dạng số tiền bằng f-string.',
    practice: ['py-clean-name', 'py-money-text', 'py-text-to-int', 'py-order-code'],
  },
  {
    slug: 'collections-loops',
    part: 'basics',
    title: 'List, dict, vòng lặp và comprehension',
    summary: 'list, tuple, dict, set; for, if, enumerate, zip; đếm bằng dict; list comprehension.',
    practice: ['py-expensive-names', 'py-city-region', 'py-count-channels', 'py-cart-total'],
  },
  {
    slug: 'functions-errors',
    part: 'basics',
    title: 'Hàm, lambda và xử lý lỗi',
    summary: 'def, tham số mặc định, return; lambda trong sorted; try/except để đọc dữ liệu bẩn mà không dừng chương trình.',
    practice: ['py-net-price', 'py-parse-discount', 'py-safe-number', 'py-sort-lambda'],
  },
  // ---------------------------------------------------------------- pandas
  {
    slug: 'dataframe-read',
    part: 'pandas',
    title: 'DataFrame, Series và đọc CSV',
    summary: 'DataFrame và Series là gì; read_csv với parse_dates, thousands, dtype; xem nhanh bằng head, shape, info, dtypes.',
    practice: ['pd-read-shape', 'pd-read-dates', 'pd-read-raw', 'pd-columns-list'],
  },
  {
    slug: 'select-filter',
    part: 'pandas',
    title: 'Chọn cột và lọc dòng',
    summary: 'Chọn cột; lọc bằng điều kiện, kết hợp & | ~; isin, between; loc, iloc; query; value_counts.',
    practice: ['pd-select-cols', 'pd-filter-category', 'pd-filter-and', 'pd-isin-between', 'pd-loc-returns', 'pd-iloc-corner', 'pd-query-north-vip', 'pd-value-counts'],
  },
  {
    slug: 'sort-new-columns',
    part: 'pandas',
    title: 'Sắp xếp và tạo cột mới',
    summary: 'sort_values nhiều cột, nlargest; cột tính từ cột khác; np.where, np.select; assign và viết theo chuỗi phương thức.',
    practice: ['pd-top-price', 'pd-sort-two', 'pd-margin', 'pd-order-size', 'pd-price-band'],
  },
  // ---------------------------------------------------------------- Làm sạch
  { slug: 'dtypes-dates', part: 'clean', title: 'Kiểu dữ liệu và ngày giờ', summary: 'astype, to_numeric, to_datetime với dayfirst và format, thuộc tính .dt.', practice: ['pd-to-numeric-qty', 'pd-parse-vn-date', 'pd-clean-money', 'pd-ship-days', 'pd-weekend-q4', 'pd-evening-feedback'] },
  { slug: 'missing-duplicates', part: 'clean', title: 'Giá trị thiếu và dòng trùng', summary: 'isna, fillna, dropna, duplicated, drop_duplicates và khi nào nên dùng cách nào.', practice: ['pd-missing-count', 'pd-drop-no-rating', 'pd-fill-answers', 'pd-dedupe-exact', 'pd-latest-feedback', 'pd-fill-by-channel'] },
  { slug: 'text-clean', part: 'clean', title: 'Làm sạch chữ với .str', summary: 'strip, title, replace, split, contains, extract để chuẩn hóa tên, thành phố, mã.', practice: ['pd-clean-names', 'pd-city-normalize', 'pd-phone-prefix', 'pd-slow-comments', 'pd-family-names', 'pd-extract-size'] },
  // ---------------------------------------------------------------- Gộp và biến đổi
  { slug: 'groupby-agg', part: 'transform', title: 'groupby và agg', summary: 'Tổng hợp theo nhóm, nhiều hàm một lúc, đặt tên cột kết quả, transform.', practice: ['pd-rev-by-category', 'pd-orders-by-channel', 'pd-channel-summary', 'pd-completed-by-year', 'pd-category-share', 'pd-loyal-customers', 'pd-top-product-per-category'] },
  { slug: 'merge-concat', part: 'transform', title: 'merge và concat', summary: 'Các kiểu join, validate, indicator; nối bảng theo dòng.', practice: ['pd-merge-product-name', 'pd-rev-by-region', 'pd-inactive-customers', 'pd-returned-lines', 'pd-concat-months'] },
  { slug: 'pivot-melt', part: 'transform', title: 'pivot_table, melt và crosstab', summary: 'Bảng ngang, bảng dọc và đếm chéo.', practice: ['pd-pivot-cat-channel', 'pd-pivot-years', 'pd-crosstab-share', 'pd-melt-targets', 'pd-orders-region-channel'] },
  { slug: 'time-series', part: 'transform', title: 'Phân tích theo thời gian', summary: 'resample, rolling, shift, pct_change; tăng trưởng so tháng trước và cùng kỳ.', practice: ['pd-monthly-revenue', 'pd-mom-growth', 'pd-yoy-2025', 'pd-rolling-ytd', 'pd-daily-average', 'pd-target-hit'] },
  // ---------------------------------------------------------------- Thống kê
  { slug: 'describe-outliers', part: 'stats', title: 'Phân bố và ngoại lai', summary: 'describe, quantile, IQR và z-score.', practice: ['st-median-value', 'st-top-decile', 'st-iqr-outliers', 'st-zscore', 'st-mean-vs-median', 'st-capped-mean'] },
  { slug: 'correlation', part: 'stats', title: 'Tương quan', summary: 'corr, scatter và vì sao tương quan không phải nhân quả.', practice: ['st-corr-pearson', 'st-corr-spearman', 'st-corr-matrix', 'st-corr-online', 'st-corr-by-channel', 'st-corr-changes'] },
  { slug: 'hypothesis-tests', part: 'stats', title: 'Kiểm định giả thuyết nhập môn', summary: 't-test, chi-square với scipy và cách đọc một A/B test.', practice: ['st-ab-rates', 'st-ab-chi2', 'st-ab-ci', 'st-ab-welch', 'st-ab-mobile', 'st-recommend-chi2'] },
  // ---------------------------------------------------------------- Trực quan
  { slug: 'matplotlib', part: 'viz', title: 'matplotlib cơ bản', summary: 'figure, axes và các loại biểu đồ chính.', practice: ['viz-line-monthly', 'viz-barh-sorted', 'viz-hist-bins', 'viz-two-panels', 'viz-lines-legend'] },
  { slug: 'seaborn', part: 'viz', title: 'seaborn', summary: 'histogram, box, scatter, heatmap với vài dòng code.', practice: ['sns-box-channel', 'sns-bar-sum', 'sns-count-hue', 'sns-heatmap-annot', 'sns-line-channels'] },
  { slug: 'storytelling', part: 'viz', title: 'Biểu đồ để kể chuyện', summary: 'Tiêu đề nói ý chính, chú thích, bỏ chi tiết thừa.', practice: ['viz-story-highlight', 'viz-story-labels', 'viz-story-spines', 'viz-story-zero', 'viz-story-annotate'] },
  // ---------------------------------------------------------------- Dự án
  { slug: 'rfm-cohort', part: 'project', title: 'Dự án: RFM và cohort', summary: 'Phân khúc khách hàng và giữ chân khách theo tháng, từ đọc tệp tới kết luận.', practice: ['rfm-table', 'rfm-r-score', 'rfm-champions', 'rfm-segment-share', 'rfm-cohort-size', 'rfm-retention'] },
  { slug: 'sql-and-tools', part: 'project', title: 'Python với SQL và môi trường thật', summary: 'sqlite3 và read_sql, xuất CSV và Excel, Jupyter, VS Code, Colab, venv và pip.', practice: ['sql-revenue-channel', 'sql-join-category', 'sql-params-customer', 'sql-top-customers', 'sql-monthly', 'py-export-csv'] },
];

const readyParts = new Set(PARTS.filter((p) => p.ready).map((p) => p.id));
export const isReady = (lesson) => readyParts.has(lesson.part);
export const READY_LESSONS = LESSONS.filter(isReady);
