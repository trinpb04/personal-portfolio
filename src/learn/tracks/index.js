// Registry of learning tracks.
// To add a track (e.g. SQL): create tracks/<id>/ with track.json, lessons.json,
// log.json, glossary.json and content/NN.md, then register it below with status 'active'.

import airflowTrack from './airflow/track.json';
import airflowLessons from './airflow/lessons.json';
import airflowLog from './airflow/log.json';
import airflowGlossary from './airflow/glossary.json';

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
    status: 'soon',
    title: 'SQL',
    seriesTitle: 'SQL cho Data Analyst và Data Engineer',
    taglineEn: 'Coming next: SQL from fundamentals to window functions, query tuning and warehouse modeling.',
    description: 'Track tiếp theo: từ SELECT cơ bản tới window function, CTE, tối ưu truy vấn và mô hình hóa trên warehouse.',
    sections: [],
    lessons: [],
    log: { updatedAt: '', entries: {} },
    glossary: [],
    loadContent: () => Promise.resolve(null),
  },
];

export function getTrack(id) {
  return TRACKS.find((t) => t.id === id && t.status === 'active') || null;
}
