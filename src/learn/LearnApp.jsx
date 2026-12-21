import { lazy, Suspense, useEffect } from 'react';
import { useRoute, useScrollTopOnChange, initEditMode } from './lib/router';
import { getTrack } from './tracks';
import Hub from './pages/Hub';
import TrackPage from './pages/TrackPage';
import LessonPage from './pages/LessonPage';
import GlossaryPage from './pages/GlossaryPage';
import PracticePage from './pages/sql/PracticePage';
import ExercisePage from './pages/sql/ExercisePage';
import PlaygroundPage from './pages/sql/PlaygroundPage';
import LearnHomePage from './pages/sql/LearnHomePage';
import SqlLessonPage from './pages/sql/SqlLessonPage';
import DaxPracticePage from './pages/dax/DaxPracticePage';
import DaxExercisePage from './pages/dax/DaxExercisePage';
import DaxPlaygroundPage from './pages/dax/DaxPlaygroundPage';
import DaxLearnHomePage from './pages/dax/DaxLearnHomePage';
import DaxLessonPage from './pages/dax/DaxLessonPage';

// Power BI pages carry the Power Query simulator and the course files: load them on demand.
const PbiPracticePage = lazy(() => import('./pages/pbi/PbiPracticePage'));
const PbiExercisePage = lazy(() => import('./pages/pbi/PbiExercisePage'));
const PbiPlaygroundPage = lazy(() => import('./pages/pbi/PbiPlaygroundPage'));
const PbiLearnHomePage = lazy(() => import('./pages/pbi/PbiLearnHomePage'));
const PbiLessonPage = lazy(() => import('./pages/pbi/PbiLessonPage'));
// Python pages: the notebook UI and the Pyodide client are loaded only here.
const PyPracticePage = lazy(() => import('./pages/py/PyPracticePage'));
const PyExercisePage = lazy(() => import('./pages/py/PyExercisePage'));
const PyPlaygroundPage = lazy(() => import('./pages/py/PyPlaygroundPage'));
const PyLearnHomePage = lazy(() => import('./pages/py/PyLearnHomePage'));
const PyLessonPage = lazy(() => import('./pages/py/PyLessonPage'));
// Diagram pages: the editor, the Mermaid reader and the grader are loaded only here.
const DgPracticePage = lazy(() => import('./pages/dg/DgPracticePage'));
const DgExercisePage = lazy(() => import('./pages/dg/DgExercisePage'));
const DgPlaygroundPage = lazy(() => import('./pages/dg/DgPlaygroundPage'));
const DgLearnHomePage = lazy(() => import('./pages/dg/DgLearnHomePage'));
const DgLessonPage = lazy(() => import('./pages/dg/DgLessonPage'));

// Page set of each practice track.
const PRACTICE_PAGES = {
  sql: { Practice: PracticePage, Exercise: ExercisePage, Playground: PlaygroundPage, LearnHome: LearnHomePage, Lesson: SqlLessonPage },
  dax: { Practice: DaxPracticePage, Exercise: DaxExercisePage, Playground: DaxPlaygroundPage, LearnHome: DaxLearnHomePage, Lesson: DaxLessonPage },
  powerbi: { Practice: PbiPracticePage, Exercise: PbiExercisePage, Playground: PbiPlaygroundPage, LearnHome: PbiLearnHomePage, Lesson: PbiLessonPage },
  python: { Practice: PyPracticePage, Exercise: PyExercisePage, Playground: PyPlaygroundPage, LearnHome: PyLearnHomePage, Lesson: PyLessonPage },
  diagram: { Practice: DgPracticePage, Exercise: DgExercisePage, Playground: DgPlaygroundPage, LearnHome: DgLearnHomePage, Lesson: DgLessonPage },
};
const PLAYGROUND_NAME = { powerbi: 'Trình mô phỏng', python: 'Notebook', diagram: 'Bảng vẽ' };

const EDIT = initEditMode();

export default function LearnApp() {
  const { track: trackId, page, sub, key } = useRoute();
  useScrollTopOnChange(key);
  const track = trackId ? getTrack(trackId) : null;

  let view;
  let title = 'Learning Log | Edward Nguyen';
  if (!track) {
    view = <Hub edit={EDIT} />;
  } else if (track.kind === 'practice') {
    const P = PRACTICE_PAGES[track.id];
    const name = track.title;
    if (!page) {
      view = <P.Practice track={track} />;
      title = `Luyện tập ${name} | Edward Nguyen`;
    } else if (page === 'learn' && !sub) {
      view = <P.LearnHome track={track} />;
      title = `Kiến thức ${name} | Edward Nguyen`;
    } else if (page === 'learn') {
      view = <P.Lesson track={track} slug={sub} />;
      const l = track.lessons.find((x) => x.slug === sub);
      title = l ? `${l.title} | Kiến thức ${name}` : `Kiến thức ${name} | Edward Nguyen`;
    } else if (page === 'playground') {
      view = <P.Playground track={track} />;
      title = `${PLAYGROUND_NAME[track.id] || 'Sân chơi'} ${name} | Edward Nguyen`;
    } else {
      view = <P.Exercise track={track} slug={page} />;
      const ex = track.exercises.find((e) => e.slug === page);
      title = ex ? `${ex.title} | Luyện tập ${name}` : `Luyện tập ${name} | Edward Nguyen`;
    }
  } else if (page === 'glossary') {
    view = <GlossaryPage track={track} edit={EDIT} />;
    title = `Thuật ngữ ${track.title} | Edward Nguyen`;
  } else if (page && /^\d+$/.test(page)) {
    view = <LessonPage track={track} n={Number(page)} edit={EDIT} />;
    const l = track.lessons.find((x) => x.n === Number(page));
    title = l ? `Bài ${l.n}: ${l.title} | ${track.title}` : `${track.title} Learning Log | Edward Nguyen`;
  } else {
    view = <TrackPage track={track} edit={EDIT} />;
    title = `${track.title} Learning Log | Edward Nguyen`;
  }

  useEffect(() => {
    document.title = title;
  }, [title]);

  return (
    <div className="min-h-screen flex flex-col">
      <Suspense fallback={<p className="flex-1 grid place-items-center text-text-secondary">Đang tải...</p>}>{view}</Suspense>
    </div>
  );
}
