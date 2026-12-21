// Registry of learning tracks.
// Lesson tracks (kind 'lessons', default): create tracks/<id>/ with track.json, lessons.json,
// log.json, glossary.json and content/NN.md, then register it below with status 'active'.
// Practice tracks (kind 'practice'): exercises + schema + lessons, see tracks/sql and tracks/dax.

import airflowTrack from './airflow/track.json';
import airflowLessons from './airflow/lessons.json';
import airflowLog from './airflow/log.json';
import airflowGlossary from './airflow/glossary.json';
import sqlExercises from './sql/exercises.js';
import sqlSchema from './sql/schema.json';
import { LESSONS as sqlLessons, COURSE_LEVELS as sqlLevels } from './sql/lessons.js';
import daxExercises from './dax/exercises.js';
import daxSchema from './dax/schema.json';
import { LESSONS as daxLessons, COURSE_LEVELS as daxLevels } from './dax/lessons.js';
import pbiExercises from './powerbi/exercises.js';
import { PARTS as pbiParts, LESSONS as pbiAllLessons, READY_LESSONS as pbiLessons } from './powerbi/lessons.js';
import pyExercises from './python/exercises.js';
import { PARTS as pyParts, LESSONS as pyAllLessons, READY_LESSONS as pyLessons } from './python/lessons.js';
import dgExercises from './diagram/exercises.js';
import { PARTS as dgParts, LESSONS as dgAllLessons, READY_LESSONS as dgLessons } from './diagram/lessons.js';

// Lesson bodies are loaded on demand, one chunk per lesson.
const airflowContent = import.meta.glob('./airflow/content/*.md', { query: '?raw', import: 'default' });
const sqlLessonContent = import.meta.glob('./sql/lessons/*.md', { query: '?raw', import: 'default' });
const daxLessonContent = import.meta.glob('./dax/lessons/*.md', { query: '?raw', import: 'default' });
const pbiLessonContent = import.meta.glob('./powerbi/lessons/*.md', { query: '?raw', import: 'default' });
const pyLessonContent = import.meta.glob('./python/lessons/*.md', { query: '?raw', import: 'default' });
const dgLessonContent = import.meta.glob('./diagram/lessons/*.md', { query: '?raw', import: 'default' });

function lessonLoader(globbed, dir) {
  return (slug) => {
    const load = globbed[`./${dir}/lessons/${slug}.md`];
    return load ? load().then((md) => md.replace(/\r\n?/g, '\n')) : Promise.resolve(null);
  };
}

function contentLoader(globbed) {
  const byNumber = {};
  for (const [path, load] of Object.entries(globbed)) {
    const m = path.match(/(\d+)\.md$/);
    if (m) byNumber[Number(m[1])] = load;
  }
  // Normalize Windows line endings so fenced widgets (quiz, solution) always parse.
  return (n) =>
    byNumber[n] ? byNumber[n]().then((md) => md.replace(/\r\n?/g, '\n')) : Promise.resolve(null);
}

export const TRACKS = [
  {
    ...airflowTrack,
    status: 'active',
    lessons: airflowLessons,
    log: airflowLog,
    glossary: airflowGlossary,
    loadContent: contentLoader(airflowContent),
  },
  {
    id: 'sql',
    kind: 'practice',
    status: 'active',
    title: 'SQL',
    seriesTitle: 'Học và luyện SQL chấm tự động',
    taglineEn: 'Auto-graded SQL practice that runs real SQLite and PostgreSQL in the browser.',
    description: 'Kiến thức chia ba cấp Cơ bản, Trung cấp, Nâng cao, mỗi bài có ví dụ chạy ngay trên trình duyệt. Kèm kho bài luyện chấm tự động từ SELECT tới window function, CTE đệ quy, cohort và RFM.',
    exercises: sqlExercises,
    schema: sqlSchema,
    lessons: sqlLessons,
    courseLevels: sqlLevels,
    loadLesson: lessonLoader(sqlLessonContent, 'sql'),
    engineNote: 'SQLite và PostgreSQL',
  },
  {
    id: 'dax',
    kind: 'practice',
    status: 'active',
    title: 'DAX',
    seriesTitle: 'Học và luyện DAX cho Power BI (PL-300)',
    taglineEn: 'Auto-graded DAX practice on a star-schema model, run by an in-browser DAX simulator.',
    description: 'Lộ trình ngắn gọn theo phần Model the data của PL-300: measure, CALCULATE, ngữ cảnh lọc, time intelligence, RANKX, semi-additive, bảng ảo. Ít lý thuyết, nhiều bài luyện chấm tự động từng ô của visual.',
    exercises: daxExercises,
    schema: daxSchema,
    lessons: daxLessons,
    courseLevels: daxLevels,
    loadLesson: lessonLoader(daxLessonContent, 'dax'),
    engineNote: 'Trình giả lập DAX trên trình duyệt',
  },
  {
    id: 'powerbi',
    kind: 'practice',
    status: 'active',
    title: 'Power BI',
    seriesTitle: 'Power BI ngoài DAX: Power Query, mô hình, báo cáo, Service',
    taglineEn: 'Power BI beyond DAX, with in-browser Power Query, Model view and report simulators.',
    description: 'Từ tệp thô tới báo cáo được chia sẻ: Power Query trên trình mô phỏng có ribbon, Applied Steps và code M; mô hình trên Model view kéo thả và row-level security; báo cáo với visual, tương tác, định dạng và thống kê; publish, chia sẻ, refresh trên Service. Chấm tự động.',
    exercises: pbiExercises,
    lessons: pbiLessons,
    allLessons: pbiAllLessons,
    parts: pbiParts,
    loadLesson: lessonLoader(pbiLessonContent, 'powerbi'),
    engineNote: 'Trình mô phỏng Power Query, Model view và báo cáo trên trình duyệt',
  },
  {
    id: 'python',
    kind: 'practice',
    status: 'active',
    title: 'Python',
    seriesTitle: 'Python cho Data Analyst: notebook chạy ngay trên trình duyệt',
    taglineEn: 'Python and pandas for data analysts, in notebooks that run in the browser with Pyodide.',
    description: 'Mỗi bài là một notebook như Jupyter: cell code chạy ngay trên trình duyệt (Pyodide), tải được .ipynb hoặc mở trong Colab. Từ nền tảng Python tới pandas, làm sạch, gộp bảng, thống kê và trực quan, luyện với bộ dữ liệu bán lẻ và chấm tự động.',
    exercises: pyExercises,
    lessons: pyLessons,
    allLessons: pyAllLessons,
    parts: pyParts,
    loadLesson: lessonLoader(pyLessonContent, 'python'),
    engineNote: 'Python 3.14 và pandas 3 chạy trên trình duyệt (Pyodide)',
  },
  {
    id: 'diagram',
    kind: 'practice',
    status: 'active',
    title: 'Vẽ sơ đồ',
    seriesTitle: 'Vẽ sơ đồ dữ liệu và kiến trúc giải pháp',
    taglineEn: 'Flowcharts, ERDs, data flows and solution architecture, drawn in a browser editor or written in Mermaid.',
    description: 'Vẽ để người khác hiểu nhanh: ký hiệu và bố cục, lưu đồ, ERD và star schema, lineage và DAG, kiến trúc pipeline và giải pháp Power BI. Bảng vẽ kéo thả ngay trên trang, viết sơ đồ bằng Mermaid, xuất PNG, SVG, draw.io và chấm bài tự động.',
    exercises: dgExercises,
    lessons: dgLessons,
    allLessons: dgAllLessons,
    parts: dgParts,
    loadLesson: lessonLoader(dgLessonContent, 'diagram'),
    engineNote: 'Bảng vẽ và trình đọc Mermaid tự viết, chạy trên trình duyệt',
  },
];

export function getTrack(id) {
  return TRACKS.find((t) => t.id === id && t.status === 'active') || null;
}
