import { makePracticeStore } from '../makePracticeStore';

// Power BI practice and lesson progress, stored under learn:pbi:* in this browser only.
export const { usePractice, practiceActions, statusOf, solvedCount, loadCode, saveCode, useLessonProgress, lessonActions, lessonStatusOf } = makePracticeStore('pbi');
