import { createContext } from 'react';

// Which lesson a quiz belongs to, so answers are stored per lesson.
export const LessonContext = createContext({ trackId: 'unknown', n: 0 });
