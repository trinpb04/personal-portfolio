// Registry of learning tracks.
// Lesson tracks (kind 'lessons', default): create tracks/<id>/ with track.json, lessons.json,
// log.json, glossary.json and content/NN.md, then register it below with status 'active'.
// Practice tracks (kind 'practice'): exercises + schema, see tracks/sql.

import airflowTrack from './airflow/track.json';
import airflowLessons from './airflow/lessons.json';
import airflowLog from './airflow/log.json';
import airflowGlossary from './airflow/glossary.json';
import sqlExercises from './sql/exercises.js';
import sqlSchema from './sql/schema.json';
import { LESSONS as sqlLessons, COURSE_LEVELS as sqlLevels } from './sql/lessons.js';

// Lesson bodies are loaded on demand, one chunk per lesson.
const airflowContent = import.meta.glob('./airflow/content/*.md', { query: '?raw', import: 'default' });
const sqlLessonContent = import.meta.glob('./sql/lessons/*.md', { query: '?raw', import: 'default' });

function lessonLoader(globbed) {
  return (slug) => {
    const load = globbed[`./sql/lessons/${slug}.md`];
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
    loadLesson: lessonLoader(sqlLessonContent),
  },
];

export function getTrack(id) {
  return TRACKS.find((t) => t.id === id && t.status === 'active') || null;
}
