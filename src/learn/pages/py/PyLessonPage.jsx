import CourseLessonPage from '../parts/CourseLessonPage';
import KernelBar from '../../components/py/KernelBar';
import * as store from '../../lib/py/practiceStore';
import { lessonNs } from '../../lib/py/notebook';
import { PyTabs, NotebookLinks } from './shared';

// A Python lesson is a notebook: all its cells share variables and run once when the page opens.
function Toolbar({ lesson, md }) {
  return (
    <KernelBar ns={lessonNs(lesson.slug)} autoRun={!!md}>
      <NotebookLinks lesson={lesson} md={md} />
    </KernelBar>
  );
}

export default function PyLessonPage({ track, slug }) {
  return (
    <CourseLessonPage
      track={track}
      slug={slug}
      store={store}
      Tabs={PyTabs}
      toolbar={(p) => <Toolbar key={p.lesson.slug} {...p} />}
      note={<>Các cell code là một notebook chạy thật bằng Python trên trình duyệt (Pyodide): lần đầu mở mất khoảng 10 giây để tải Python và pandas, sau đó các cell tự chạy từ trên xuống. Sửa code rồi bấm <b className="text-text-primary">▶</b> hoặc <b className="text-text-primary">Shift+Enter</b> để chạy lại; các cell dùng chung biến như trong Jupyter. Muốn làm trên máy hay Colab thì dùng nút <b className="text-text-primary">Tải .ipynb</b> hoặc <b className="text-text-primary">Mở trong Colab</b>.</>}
      footer={<p>Nội dung và dữ liệu do mình tự soạn, tham khảo tài liệu chính thức của Python và pandas. Code chạy bằng Pyodide (Python 3.14, pandas 3) ngay trên trình duyệt; tiến độ chỉ lưu trên máy này.</p>}
    />
  );
}
