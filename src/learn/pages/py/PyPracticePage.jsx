import { NotebookPen, Cpu, FileSpreadsheet, CheckCheck } from 'lucide-react';
import CoursePracticePage from '../parts/CoursePracticePage';
import * as store from '../../lib/py/practiceStore';
import { LEVELS } from '../../tracks/python/exercises';
import { PyTabs } from './shared';

export default function PyPracticePage({ track }) {
  return (
    <CoursePracticePage
      track={track}
      store={store}
      levels={LEVELS}
      Tabs={PyTabs}
      eyebrow="Python · pandas"
      intro="Mỗi bài cho sẵn dữ liệu và một cell để viết code: gán kết quả vào biến result (hoặc viết hàm theo đề) rồi bấm Nộp bài. Trang chạy code của bạn và lời giải mẫu trên cùng dữ liệu, so từng giá trị và nói rõ chỗ khác."
      bullets={
        <>
          <li className="flex gap-2"><Cpu size={16} className="text-accent shrink-0 mt-0.5" /> Python 3.14 và pandas 3 chạy thật trên trình duyệt (Pyodide), có gợi ý code, thông báo lỗi tiếng Việt.</li>
          <li className="flex gap-2"><FileSpreadsheet size={16} className="text-accent shrink-0 mt-0.5" /> Dữ liệu bán lẻ: 4 bảng sạch và 5 tệp thô cố ý bẩn (ngày kiểu Việt Nam, số có dấu chấm, chữ gõ tay).</li>
          <li className="flex gap-2 sm:col-span-2"><CheckCheck size={16} className="text-accent shrink-0 mt-0.5" /> Chấm theo giá trị: thứ tự cột, index hay cách viết khác nhau đều được, trừ khi đề yêu cầu thứ tự dòng.</li>
        </>
      }
      searchPlaceholder="Tìm theo tên bài hoặc kỹ năng (loc, groupby...)"
      playground={{ label: 'Notebook trống', Icon: NotebookPen }}
      footer={<p>Bài luyện và dữ liệu do mình tự soạn. Code chạy bằng Pyodide ngay trên trình duyệt; tiến độ chỉ lưu trên máy này.</p>}
    />
  );
}
