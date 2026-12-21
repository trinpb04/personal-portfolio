// Diagram lessons (original content). Bodies live in lessons/<slug>.md and use two widgets:
//   ```diagram caption="..."   a figure written in Mermaid (with :::kind and %% @pos)
//   ```mermaid                 editable Mermaid with a live drawing
// Verify with tools/verify-dg.mjs.

export const PARTS = [
  { id: 'basics', label: 'Nền tảng', ready: true, goal: 'Sơ đồ để làm gì, ký hiệu, bố cục dễ đọc và vẽ sơ đồ bằng code Mermaid.' },
  { id: 'data', label: 'Sơ đồ dữ liệu', ready: true, goal: 'Lưu đồ quy trình, ERD và star schema, lineage và DAG.' },
  { id: 'arch', label: 'Kiến trúc giải pháp', ready: true, goal: 'Kiến trúc pipeline (ETL, ELT, medallion, streaming) và giải pháp Power BI từ đầu tới cuối.' },
];

export const LESSONS = [
  { slug: 'purpose-symbols', part: 'basics', title: 'Sơ đồ để làm gì và các ký hiệu', summary: 'Mỗi sơ đồ trả lời một câu hỏi cho một người đọc; khối, mũi tên, nét liền và nét đứt, khung nhóm.', practice: ['dg-first-flow', 'dg-fix-arrow', 'dg-right-shapes'] },
  { slug: 'layout', part: 'basics', title: 'Bố cục dễ đọc', summary: 'Một hướng chảy, căn hàng, ít đường cắt, nhóm bằng khung, màu có chủ ý.', practice: ['dg-layout-lr', 'dg-no-crossing', 'dg-frames'] },
  { slug: 'mermaid', part: 'basics', title: 'Vẽ bằng code với Mermaid', summary: 'flowchart, hình khối, mũi tên có nhãn, subgraph; dán vào README và wiki.', practice: ['mm-first', 'mm-subgraph', 'mm-kinds'] },
  { slug: 'flowchart', part: 'data', title: 'Lưu đồ quy trình', summary: 'Bắt đầu, xử lý, quyết định có/không, vòng lặp; vẽ quy trình nghiệp vụ trước khi viết code.', practice: ['dg-order-flow', 'mm-refund-flow', 'dg-decision-labels'] },
  { slug: 'erd-star', part: 'data', title: 'ERD và star schema', summary: 'Bảng, khóa chính, khóa ngoại, quan hệ 1 - nhiều; fact và dimension của mô hình bán hàng.', practice: ['dg-star-schema', 'mm-er-orders', 'dg-fix-cardinality'] },
  { slug: 'data-flow', part: 'data', title: 'Luồng dữ liệu, lineage và DAG', summary: 'Dữ liệu đi từ đâu tới đâu, số trên báo cáo lấy từ bảng nào; DAG của Airflow.', practice: ['dg-lineage', 'mm-airflow-dag', 'dg-missing-staging'] },
  { slug: 'pipeline-architecture', part: 'arch', title: 'Kiến trúc pipeline', summary: 'ETL và ELT, data lake, warehouse, lakehouse medallion, batch và streaming.', practice: ['dg-medallion', 'dg-elt-order', 'mm-streaming'] },
  { slug: 'bi-solution', part: 'arch', title: 'Giải pháp Power BI từ đầu tới cuối', summary: 'Tại công ty và trên đám mây, gateway, semantic model, phân quyền, lịch làm mới và cảnh báo; dự án cuối khóa.', practice: ['dg-gateway', 'dg-ops', 'dg-capstone'] },
];

const readyParts = new Set(PARTS.filter((p) => p.ready).map((p) => p.id));
export const isReady = (lesson) => readyParts.has(lesson.part);
export const READY_LESSONS = LESSONS.filter(isReady);
