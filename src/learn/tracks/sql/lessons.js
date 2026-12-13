// SQL theory lessons (original content). Bodies live in lessons/<slug>.md and use the
// lesson markdown widgets (see components/Markdown.jsx), plus ```sqlrun for runnable examples.
// `practice` lists exercise slugs that train the lesson; verify with tools/verify-lessons.mjs.

export const COURSE_LEVELS = [
  {
    id: 'beginner',
    label: 'Cơ bản',
    practice: ['easy'],
    goal: 'Đọc dữ liệu từ một bảng: chọn cột, lọc dòng, sắp xếp, tổng hợp và gom nhóm.',
  },
  {
    id: 'intermediate',
    label: 'Trung cấp',
    practice: ['medium'],
    goal: 'Kết nối nhiều bảng, truy vấn lồng, phép tập hợp, CASE WHEN và hàm ngày giờ, chuỗi.',
  },
  {
    id: 'advanced',
    label: 'Nâng cao',
    practice: ['hard', 'nightmare'],
    goal: 'Window function, CTE, đệ quy và các mẫu phân tích thực tế; viết SQL đúng và nhanh.',
  },
];

export const LESSONS = [
  // ---------------------------------------------------------------- Cơ bản
  {
    slug: 'database-tables',
    level: 'beginner',
    title: 'Cơ sở dữ liệu, bảng và bộ dữ liệu của khóa',
    summary: 'Bảng, dòng, cột, kiểu dữ liệu, khóa chính và khóa ngoại. Làm quen 8 bảng của cửa hàng.',
    practice: ['customer-list'],
  },
  {
    slug: 'select',
    level: 'beginner',
    title: 'Lấy dữ liệu với SELECT',
    summary: 'Chọn cột, đặt tên bí danh, tính toán trên cột và cái bẫy chia số nguyên.',
    practice: ['customer-list', 'price-with-vat', 'margin-percent'],
  },
  {
    slug: 'where',
    level: 'beginner',
    title: 'Lọc dòng với WHERE',
    summary: 'Phép so sánh, AND, OR, NOT, thứ tự ưu tiên và so sánh ngày tháng.',
    practice: ['hanoi-customers', 'vip-customers', 'out-of-stock', 'recent-hires'],
  },
  {
    slug: 'filter-operators',
    level: 'beginner',
    title: 'IN, BETWEEN, LIKE và giá trị NULL',
    summary: 'Các toán tử lọc tiện dụng và vì sao NULL không bằng bất cứ thứ gì.',
    practice: ['mid-range-products', 'shirts', 'nguyen-customers', 'missing-email', 'march-problem-orders', 'other-cities'],
  },
  {
    slug: 'order-limit-distinct',
    level: 'beginner',
    title: 'Sắp xếp, giới hạn và loại trùng',
    summary: 'ORDER BY nhiều cột, LIMIT và OFFSET để phân trang, DISTINCT.',
    practice: ['top-5-expensive', 'products-page-2', 'distinct-cities'],
  },
  {
    slug: 'aggregates',
    level: 'beginner',
    title: 'Hàm tổng hợp: COUNT, SUM, AVG, MIN, MAX',
    summary: 'Gộp nhiều dòng thành một con số, COUNT(*) khác COUNT(cột) thế nào.',
    practice: ['count-cancelled', 'price-stats', 'inventory-value'],
  },
  {
    slug: 'group-by-having',
    level: 'beginner',
    title: 'Gom nhóm với GROUP BY và HAVING',
    summary: 'Tổng hợp theo từng nhóm, lọc nhóm bằng HAVING và thứ tự thực thi của một câu SELECT.',
    practice: ['orders-by-status', 'customers-by-city', 'frequent-customers'],
  },
  {
    slug: 'expressions-case',
    level: 'beginner',
    title: 'Hàm cơ bản, COALESCE và CASE WHEN',
    summary: 'ROUND, LENGTH, UPPER, nối chuỗi, thay NULL bằng COALESCE và phân loại bằng CASE.',
    practice: ['price-tier', 'unknown-city', 'short-names'],
  },

  // ---------------------------------------------------------------- Trung cấp
  {
    slug: 'inner-join',
    level: 'intermediate',
    title: 'Quan hệ giữa các bảng và INNER JOIN',
    summary: 'Quan hệ một nhiều, nhiều nhiều, cách JOIN ghép dòng và hiện tượng nhân bản dòng.',
    practice: ['january-orders', 'category-revenue', 'employee-store-sales', 'best-sellers-units'],
  },
  {
    slug: 'left-join',
    level: 'intermediate',
    title: 'LEFT JOIN và tìm thứ còn thiếu',
    summary: 'Giữ mọi dòng bảng trái, anti join, và vì sao điều kiện phải nằm trong ON.',
    practice: ['never-sold', 'customers-without-orders', 'category-active-products', 'delivered-unpaid'],
  },
  {
    slug: 'multi-self-join',
    level: 'intermediate',
    title: 'JOIN nhiều bảng và self join',
    summary: 'Đi theo chuỗi khóa ngoại qua nhiều bảng, ghép một bảng với chính nó.',
    practice: ['employee-manager', 'referrers', 'monthly-revenue'],
  },
  {
    slug: 'subquery',
    level: 'intermediate',
    title: 'Subquery: truy vấn lồng',
    summary: 'Subquery trả một giá trị, một danh sách, hoặc một bảng tạm trong FROM.',
    practice: ['aov-by-channel', 'lines-per-order', 'payment-method-share', 'first-order'],
  },
  {
    slug: 'exists',
    level: 'intermediate',
    title: 'EXISTS, NOT EXISTS và subquery tương quan',
    summary: 'Hỏi "có hay không" mà không nhân bản dòng, và cái bẫy NOT IN với NULL.',
    practice: ['store-buyers', 'customers-without-orders', 'never-sold'],
  },
  {
    slug: 'set-operations',
    level: 'intermediate',
    title: 'UNION, INTERSECT và EXCEPT',
    summary: 'Ghép, giao và trừ kết quả của hai truy vấn theo chiều dọc.',
    practice: ['december-active', 'browsed-never-bought'],
  },
  {
    slug: 'case-reporting',
    level: 'intermediate',
    title: 'CASE WHEN trong báo cáo',
    summary: 'Đếm có điều kiện, tỷ lệ phần trăm và xoay dòng thành cột (pivot).',
    practice: ['return-rate-by-channel', 'payment-method-share', 'channel-by-quarter'],
  },
  {
    slug: 'dates-strings',
    level: 'intermediate',
    title: 'Hàm ngày giờ và chuỗi',
    summary: 'Cắt tháng, tính khoảng cách thời gian, nối và cắt chuỗi; khác biệt SQLite và PostgreSQL.',
    practice: ['monthly-revenue', 'orders-by-weekday', 'monthly-active-buyers', 'payment-delay'],
  },
  {
    slug: 'query-thinking',
    level: 'intermediate',
    title: 'Tổng hợp: cách viết một truy vấn khó',
    summary: 'Quy trình từ câu hỏi kinh doanh tới SQL, và cách tự kiểm tra kết quả.',
    practice: ['frequent-customers', 'delivered-unpaid', 'monthly-active-buyers'],
  },

  // ---------------------------------------------------------------- Nâng cao
  {
    slug: 'window-basics',
    level: 'advanced',
    title: 'Window function: OVER và PARTITION BY',
    summary: 'Tính trên một nhóm dòng mà vẫn giữ từng dòng. Khác GROUP BY ở đâu.',
    practice: ['above-category-average', 'share-in-category', 'price-rank-in-category'],
  },
  {
    slug: 'ranking',
    level: 'advanced',
    title: 'Xếp hạng: ROW_NUMBER, RANK, DENSE_RANK, NTILE',
    summary: 'Top N mỗi nhóm, lấy dòng mới nhất, chia nhóm đều nhau.',
    practice: ['top-3-per-category', 'top-spenders', 'latest-order', 'second-order', 'spend-quartiles'],
  },
  {
    slug: 'lag-lead',
    level: 'advanced',
    title: 'So sánh với dòng trước và sau: LAG, LEAD',
    summary: 'Tăng trưởng so với kỳ trước, khoảng cách giữa hai sự kiện.',
    practice: ['month-over-month', 'days-between-orders'],
  },
  {
    slug: 'window-frames',
    level: 'advanced',
    title: 'Lũy kế và trung bình trượt: khung cửa sổ',
    summary: 'ROWS BETWEEN, tổng lũy kế, trung bình trượt và cái bẫy khung mặc định.',
    practice: ['cumulative-revenue', 'moving-average-3m', 'pareto-products'],
  },
  {
    slug: 'cte',
    level: 'advanced',
    title: 'CTE: chia nhỏ truy vấn với WITH',
    summary: 'Viết truy vấn nhiều bước dễ đọc, dễ kiểm tra từng bước.',
    practice: ['repeat-purchase-rate', 'payment-reconciliation', 'new-vs-returning'],
  },
  {
    slug: 'recursive-cte',
    level: 'advanced',
    title: 'CTE đệ quy: cây và chuỗi ngày',
    summary: 'Duyệt sơ đồ tổ chức, cây danh mục và sinh bảng lịch đủ ngày.',
    practice: ['org-chart-levels', 'category-path', 'team-size', 'rolling-7-day-revenue'],
  },
  {
    slug: 'gaps-islands',
    level: 'advanced',
    title: 'Gaps and islands và sessionization',
    summary: 'Tìm chuỗi liên tiếp và chia sự kiện thành phiên truy cập.',
    practice: ['longest-order-streak', 'growth-streaks', 'sessionize-events', 'session-funnel'],
  },
  {
    slug: 'analytics-patterns',
    level: 'advanced',
    title: 'Mẫu phân tích thực tế: cohort, RFM, phễu, phân vị',
    summary: 'Những câu hỏi phân tích hay gặp nhất và khung SQL để trả lời chúng.',
    practice: ['cohort-retention', 'rfm-segments', 'median-order-value', 'order-value-percentiles', 'frequently-bought-together', 'cart-abandonment'],
  },
  {
    slug: 'correctness-performance',
    level: 'advanced',
    title: 'Viết SQL đúng và nhanh',
    summary: 'Các bẫy làm sai số liệu một cách im lặng, index và cách đọc EXPLAIN.',
    practice: ['payment-reconciliation', 'other-cities', 'employee-store-sales'],
  },
];
