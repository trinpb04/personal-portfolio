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

// Lesson bodies are loaded on demand, one chunk per lesson.
const airflowContent = import.meta.glob('./airflow/content/*.md', { query: '?raw', import: 'default' });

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
    seriesTitle: 'Luyện tập SQL chấm tự động',
    taglineEn: 'Auto-graded SQL practice that runs real SQLite and PostgreSQL in the browser.',
    description: 'Từ SELECT cơ bản tới JOIN, GROUP BY, window function, CTE đệ quy, cohort và sessionization. Viết truy vấn, bấm Nộp bài và biết ngay đúng sai.',
    exercises: sqlExercises,
    schema: sqlSchema,
  },
];

export function getTrack(id) {
  return TRACKS.find((t) => t.id === id && t.status === 'active') || null;
}
