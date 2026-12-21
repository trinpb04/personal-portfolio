import { TerminalSquare } from 'lucide-react';
import CourseLearnHome from '../parts/CourseLearnHome';
import * as store from '../../lib/pbi/practiceStore';
import { href } from '../../lib/router';
import { PbiTabs } from './shared';

export default function PbiLearnHomePage({ track }) {
  return (
    <CourseLearnHome
      track={track}
      store={store}
      Tabs={PbiTabs}
      eyebrow="Power BI"
      title="Power BI ngoài DAX"
      intro={<>Từ tệp thô tới báo cáo được chia sẻ: lấy và làm sạch dữ liệu bằng Power Query, dựng mô hình, bảo mật, trình bày và vận hành trên Power BI Service. Phần DAX nằm ở <a className="text-accent hover:underline" href={href('dax', 'learn')}>khóa DAX</a> riêng.</>}
      detail="Mọi thao tác làm trên trình mô phỏng chạy ngay trong trình duyệt, không cần cài gì: Power Query với ribbon, Applied Steps và code M; Model view kéo thả quan hệ, Sort by column, Mark as date table, role và View as; trang báo cáo với visual, slicer, lọc chéo, drill, định dạng có điều kiện và Analytics pane."
      playground={{ label: 'Mở trình mô phỏng', Icon: TerminalSquare }}
      footer={<p>Nội dung, dữ liệu và trình mô phỏng do mình tự soạn. Lộ trình tham khảo <a className="underline" href="https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/pl-300" target="_blank" rel="noopener noreferrer">đề cương PL-300</a> và tài liệu <a className="underline" href="https://learn.microsoft.com/en-us/power-query/" target="_blank" rel="noopener noreferrer">Power Query</a> của Microsoft.</p>}
    />
  );
}
