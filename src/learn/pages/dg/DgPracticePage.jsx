import { PencilRuler, MousePointer2, FileCode2, CheckCheck } from 'lucide-react';
import CoursePracticePage from '../parts/CoursePracticePage';
import * as store from '../../lib/diagram/practiceStore';
import { LEVELS } from '../../tracks/diagram/exercises';
import { DgTabs } from './shared';

export default function DgPracticePage({ track }) {
  return (
    <CoursePracticePage
      track={track}
      store={store}
      levels={LEVELS}
      Tabs={DgTabs}
      eyebrow="Vẽ sơ đồ"
      intro="Mỗi bài cho một yêu cầu: vẽ mới, sửa một sơ đồ sai hoặc viết bằng Mermaid. Bấm Nộp bài là trang đọc sơ đồ của bạn và chỉ ra chỗ thiếu khối, sai chiều mũi tên, khối nằm sai khung hay bố cục rối."
      bullets={
        <>
          <li className="flex gap-2"><MousePointer2 size={16} className="text-accent shrink-0 mt-0.5" /> Bảng vẽ kéo thả có lớp, căn hàng, hoàn tác; xuất PNG, SVG, draw.io.</li>
          <li className="flex gap-2"><FileCode2 size={16} className="text-accent shrink-0 mt-0.5" /> Bài Mermaid vẽ lại ngay khi gõ, chấm cùng một cách với bài vẽ tay.</li>
          <li className="flex gap-2 sm:col-span-2"><CheckCheck size={16} className="text-accent shrink-0 mt-0.5" /> Chấm theo ý: tên khối nhận theo từ khóa, không phân biệt hoa thường hay dấu; vị trí tùy bạn trừ khi đề yêu cầu bố cục.</li>
        </>
      }
      searchPlaceholder="Tìm theo tên bài hoặc kỹ năng (ERD, Mermaid...)"
      playground={{ label: 'Bảng vẽ trống', Icon: PencilRuler }}
      footer={<p>Bài luyện do mình tự soạn. Bảng vẽ chạy trên trình duyệt; tiến độ chỉ lưu trên máy này.</p>}
    />
  );
}
