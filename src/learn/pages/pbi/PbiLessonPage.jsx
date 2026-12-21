import CourseLessonPage from '../parts/CourseLessonPage';
import * as store from '../../lib/pbi/practiceStore';
import { PbiTabs } from './shared';

export default function PbiLessonPage({ track, slug }) {
  return (
    <CourseLessonPage
      track={track}
      slug={slug}
      store={store}
      Tabs={PbiTabs}
      note={<>Ô <b className="text-text-primary">Chạy thử Power Query</b> chạy code M ngay trên trình duyệt với các tệp thô của khóa; sơ đồ <b className="text-text-primary">Model view</b> cho kéo thả tạo quan hệ và thử role; <b className="text-text-primary">trang báo cáo</b> cho bấm lọc chéo, đổi visual, kéo field. Bấm <b className="text-text-primary">Mở trong trình mô phỏng</b> để làm tiếp trên màn hình lớn.</>}
      footer={<p>Nội dung và dữ liệu do mình tự soạn, tham khảo tài liệu Power BI, Power Query trên Microsoft Learn và đề cương PL-300. Ví dụ chạy bằng trình mô phỏng Power Query và DAX trên trình duyệt, không phải engine thật của Power BI.</p>}
    />
  );
}
