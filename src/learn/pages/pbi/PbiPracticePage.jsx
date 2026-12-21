import { TerminalSquare, Cpu, ShieldAlert, FileSpreadsheet } from 'lucide-react';
import CoursePracticePage from '../parts/CoursePracticePage';
import * as store from '../../lib/pbi/practiceStore';
import { LEVELS } from '../../tracks/powerbi/exercises';
import { PbiTabs } from './shared';

export default function PbiPracticePage({ track }) {
  return (
    <CoursePracticePage
      track={track}
      store={store}
      levels={LEVELS}
      Tabs={PbiTabs}
      eyebrow="Power Query · mô hình · RLS · báo cáo"
      intro="Làm sạch các tệp thô của một cửa hàng bán lẻ bằng trình mô phỏng Power Query, dựng mô hình trong Model view (quan hệ, bảng Date, row-level security) và làm báo cáo trên trang báo cáo mini: chọn visual, định dạng, tương tác, thống kê. Bấm Nộp bài là chấm ngay, bám theo đề cương PL-300."
      bullets={
        <>
          <li className="flex gap-2"><Cpu size={16} className="text-accent shrink-0 mt-0.5" /> Thao tác bằng ribbon, Applied Steps và thanh công thức như Power BI Desktop, mọi bước sinh ra code M thật.</li>
          <li className="flex gap-2"><FileSpreadsheet size={16} className="text-accent shrink-0 mt-0.5" /> 8 tệp CSV và Excel cố ý bẩn: ngày kiểu Việt Nam, dòng trùng, chữ gõ tay, báo cáo có dòng tổng.</li>
          <li className="flex gap-2 sm:col-span-2"><ShieldAlert size={16} className="text-accent shrink-0 mt-0.5" /> Chạy bằng trình mô phỏng M tự viết bằng JavaScript, hỗ trợ các hàm Table, Text, List, Date thường dùng. Không phải engine thật, nên vài trường hợp hiếm có thể khác.</li>
        </>
      }
      searchPlaceholder="Tìm theo tên bài hoặc thao tác (Unpivot, Merge...)"
      playground={{ label: 'Trình mô phỏng', Icon: TerminalSquare }}
      footer={<p>Bài luyện, dữ liệu và trình mô phỏng do mình tự soạn. Chủ đề bám theo tài liệu Power BI, Power Query trên Microsoft Learn và đề cương PL-300.</p>}
    />
  );
}
