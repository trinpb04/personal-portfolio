import { PencilRuler } from 'lucide-react';
import CourseLearnHome from '../parts/CourseLearnHome';
import * as store from '../../lib/diagram/practiceStore';
import { DgTabs } from './shared';

export default function DgLearnHomePage({ track }) {
  return (
    <CourseLearnHome
      track={track}
      store={store}
      Tabs={DgTabs}
      eyebrow="Vẽ sơ đồ"
      title="Vẽ sơ đồ dữ liệu và giải pháp"
      intro="Vẽ để người khác hiểu nhanh: ký hiệu và bố cục, lưu đồ quy trình, ERD và star schema, luồng dữ liệu và DAG, kiến trúc pipeline và giải pháp Power BI, cùng Mermaid để viết sơ đồ bằng chữ."
      detail="Mọi hình trong bài mở được trong bảng vẽ ngay trên trang: kéo thả, nối mũi tên, chia lớp, rồi xuất PNG, SVG, tệp draw.io hoặc code Mermaid. Không cần cài gì."
      playground={{ label: 'Mở bảng vẽ', Icon: PencilRuler }}
      footer={<p>Nội dung do mình tự soạn, tham khảo tài liệu chính thức của <a className="underline" href="https://mermaid.js.org/intro/" target="_blank" rel="noopener noreferrer">Mermaid</a> và <a className="underline" href="https://www.drawio.com/doc/" target="_blank" rel="noopener noreferrer">draw.io</a>. Bảng vẽ chạy hoàn toàn trên trình duyệt.</p>}
    />
  );
}
