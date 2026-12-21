import { NotebookPen } from 'lucide-react';
import CourseLearnHome from '../parts/CourseLearnHome';
import * as store from '../../lib/py/practiceStore';
import { PyTabs } from './shared';

export default function PyLearnHomePage({ track }) {
  return (
    <CourseLearnHome
      track={track}
      store={store}
      Tabs={PyTabs}
      eyebrow="Python"
      title="Python cho Data Analyst"
      intro="Từ biến, chuỗi, list, hàm tới pandas: đọc tệp, lọc, sắp xếp, tạo cột, làm sạch, gộp bảng, thống kê và vẽ biểu đồ, luôn với bộ dữ liệu bán lẻ dùng chung cho cả các khóa SQL, DAX và Power BI."
      detail="Mỗi bài là một notebook chạy thật ngay trên trình duyệt (Python 3.14 và pandas 3 qua Pyodide), không cần cài gì. Muốn làm trên Jupyter hay Google Colab thì tải .ipynb hoặc bấm Mở trong Colab ở đầu mỗi bài."
      playground={{ label: 'Mở notebook trống', Icon: NotebookPen }}
      footer={<p>Nội dung và dữ liệu do mình tự soạn, tham khảo tài liệu chính thức của <a className="underline" href="https://docs.python.org/3/tutorial/" target="_blank" rel="noopener noreferrer">Python</a> và <a className="underline" href="https://pandas.pydata.org/docs/user_guide/index.html" target="_blank" rel="noopener noreferrer">pandas</a>. Code chạy bằng <a className="underline" href="https://pyodide.org/" target="_blank" rel="noopener noreferrer">Pyodide</a> ngay trên trình duyệt.</p>}
    />
  );
}
