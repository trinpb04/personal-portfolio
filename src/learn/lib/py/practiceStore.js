import { makePracticeStore } from '../makePracticeStore';

// Python practice and lesson progress, stored under learn:py:* in this browser only.
export const { usePractice, practiceActions, statusOf, solvedCount, loadCode, saveCode, useLessonProgress, lessonActions, lessonStatusOf } = makePracticeStore('py');
