import CourseLessonPage from '../parts/CourseLessonPage';
import * as store from '../../lib/diagram/practiceStore';
import { DgTabs } from './shared';

export default function DgLessonPage({ track, slug }) {
  return (
    <CourseLessonPage
      track={track}
      slug={slug}
      store={store}
      Tabs={DgTabs}
      note={<>Hình trong bài là sơ đồ thật: bấm <b className="text-text-primary">Mở trong bảng vẽ</b> để sửa thử bản sao, hoặc <b className="text-text-primary">Code Mermaid</b> để xem nó được viết thế nào. Ô Mermaid sửa được và vẽ lại ngay khi gõ.</>}
      footer={<p>Nội dung do mình tự soạn, tham khảo tài liệu của Mermaid, draw.io và Microsoft Learn. Bảng vẽ chạy trên trình duyệt; tiến độ chỉ lưu trên máy này.</p>}
    />
  );
}
