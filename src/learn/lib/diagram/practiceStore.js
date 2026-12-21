import { makePracticeStore } from '../makePracticeStore';

// Diagram practice and lesson progress, stored under learn:dg:* in this browser only.
export const { usePractice, practiceActions, statusOf, solvedCount, loadCode, saveCode, useLessonProgress, lessonActions, lessonStatusOf } = makePracticeStore('dg');
