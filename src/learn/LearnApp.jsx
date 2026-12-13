import { useEffect } from 'react';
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
    if (!page) {
      view = <PracticePage track={track} />;
      title = 'Luyện tập SQL | Edward Nguyen';
    } else if (page === 'learn' && !sub) {
      view = <LearnHomePage track={track} />;
      title = 'Kiến thức SQL | Edward Nguyen';
    } else if (page === 'learn') {
      view = <SqlLessonPage track={track} slug={sub} />;
      const l = track.lessons.find((x) => x.slug === sub);
      title = l ? `${l.title} | Kiến thức SQL` : 'Kiến thức SQL | Edward Nguyen';
    } else if (page === 'playground') {
      view = <PlaygroundPage track={track} />;
      title = 'Sân chơi SQL | Edward Nguyen';
    } else {
      view = <ExercisePage track={track} slug={page} />;
      const ex = track.exercises.find((e) => e.slug === page);
      title = ex ? `${ex.title} | Luyện tập SQL` : 'Luyện tập SQL | Edward Nguyen';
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

  return <div className="min-h-screen flex flex-col">{view}</div>;
}
