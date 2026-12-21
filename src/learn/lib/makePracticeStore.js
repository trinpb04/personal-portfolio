import { useSyncExternalStore } from 'react';
import { readJSON, writeJSON, removeKey } from './storage';

// Per-browser practice state of a track (nothing leaves the browser), keyed by prefix:
//   learn:<prefix>:practice      { [slug]: { status: 'solved'|'attempted', attempts, solvedAt } }
//   learn:<prefix>:code:<slug>   the learner's work for that exercise
//   learn:<prefix>:lessons       { [lessonSlug]: { status: 'learning'|'done', openedAt, doneAt? } }
export function makePracticeStore(prefix) {
  const KEY = `learn:${prefix}:practice`;
  const LESSONS_KEY = `learn:${prefix}:lessons`;
  const codeKey = (slug) => `learn:${prefix}:code:${slug}`;

  const listeners = new Set();
  let cache = null;
  let lessonsCache = null;

  const emit = () => listeners.forEach((l) => l());

  function subscribe(cb) {
    listeners.add(cb);
    const onStorage = (e) => {
      if (e.key === KEY || e.key === LESSONS_KEY) {
        cache = null;
        lessonsCache = null;
        cb();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => {
      listeners.delete(cb);
      window.removeEventListener('storage', onStorage);
    };
  }

  function getState() {
    if (!cache) cache = readJSON(KEY, {});
    return cache;
  }

  function save(next) {
    cache = next;
    writeJSON(KEY, next);
    emit();
  }

  function usePractice() {
    return useSyncExternalStore(subscribe, getState, () => ({}));
  }

  const practiceActions = {
    attempt(slug, ok) {
      const state = getState();
      const prev = state[slug] || { status: 'attempted', attempts: 0 };
      const entry = { ...prev, attempts: (prev.attempts || 0) + 1 };
      if (ok) {
        entry.status = 'solved';
        entry.solvedAt = entry.solvedAt || new Date().toISOString();
      }
      save({ ...state, [slug]: entry });
    },
    reset() {
      save({});
    },
  };

  const statusOf = (state, slug) => state[slug]?.status || 'todo';
  const solvedCount = (state, exercises) => exercises.filter((e) => state[e.slug]?.status === 'solved').length;

  const loadCode = (slug) => readJSON(codeKey(slug), null);
  function saveCode(slug, code) {
    if (code === null) removeKey(codeKey(slug));
    else writeJSON(codeKey(slug), code);
  }

  // ---- lesson progress
  function getLessons() {
    if (!lessonsCache) lessonsCache = readJSON(LESSONS_KEY, {});
    return lessonsCache;
  }

  function saveLessons(next) {
    lessonsCache = next;
    writeJSON(LESSONS_KEY, next);
    emit();
  }

  function useLessonProgress() {
    return useSyncExternalStore(subscribe, getLessons, () => ({}));
  }

  const lessonActions = {
    open(slug) {
      const state = getLessons();
      if (state[slug]) return;
      saveLessons({ ...state, [slug]: { status: 'learning', openedAt: new Date().toISOString() } });
    },
    setDone(slug, done) {
      const state = getLessons();
      const prev = state[slug] || { openedAt: new Date().toISOString() };
      const entry = done ? { ...prev, status: 'done', doneAt: prev.doneAt || new Date().toISOString() } : { ...prev, status: 'learning', doneAt: undefined };
      saveLessons({ ...state, [slug]: entry });
    },
    autoComplete(slug) {
      if (getLessons()[slug]?.status === 'done') return;
      lessonActions.setDone(slug, true);
    },
    reset() {
      saveLessons({});
    },
  };

  const lessonStatusOf = (state, slug) => state[slug]?.status || 'todo';

  return { usePractice, practiceActions, statusOf, solvedCount, loadCode, saveCode, useLessonProgress, lessonActions, lessonStatusOf };
}
