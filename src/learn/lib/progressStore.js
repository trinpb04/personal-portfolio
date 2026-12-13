import { useSyncExternalStore } from 'react';
import { readJSON, writeJSON, removeKey, todayLocal } from './storage';

// Reader's own progress, recorded automatically in this browser only:
// learn:<track>:progress = {
//   last: 7, lastAt: "2026-12-13",
//   lessons: { "7": { status: "learning" | "done" | "todo", openedAt, doneAt, auto, locked } }
// }
// - Opening a lesson marks it "learning".
// - Reading to the end (with enough time on the page) marks it "done" (auto: true).
// - A manual "not learned" sets locked: true so auto-marking leaves that lesson alone
//   until the reader marks it done again by hand.

const EMPTY = { last: null, lastAt: '', lessons: {} };
const listeners = new Set();
const cache = new Map();

const keyOf = (trackId) => `learn:${trackId}:progress`;

function read(trackId) {
  if (!cache.has(trackId)) {
    const raw = readJSON(keyOf(trackId), EMPTY);
    cache.set(trackId, raw && typeof raw === 'object' && raw.lessons ? raw : EMPTY);
  }
  return cache.get(trackId);
}

function write(trackId, data) {
  cache.set(trackId, data);
  writeJSON(keyOf(trackId), data);
  listeners.forEach((l) => l());
}

function subscribe(cb) {
  listeners.add(cb);
  const onStorage = (e) => {
    if (e.key && e.key.endsWith(':progress')) {
      cache.clear();
      cb();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener('storage', onStorage);
  };
}

function patchLesson(trackId, n, fn, extra = {}) {
  const cur = read(trackId);
  const prev = cur.lessons[n] || { status: 'todo' };
  const nextLesson = fn(prev);
  if (nextLesson === prev && !Object.keys(extra).length) return;
  write(trackId, { ...cur, ...extra, lessons: { ...cur.lessons, [n]: nextLesson } });
}

export const progressActions = {
  // Called when a lesson page opens.
  open(trackId, n) {
    patchLesson(
      trackId,
      n,
      (p) => (p.status === 'todo' && !p.locked ? { ...p, status: 'learning', openedAt: p.openedAt || todayLocal() } : p),
      { last: n, lastAt: todayLocal() },
    );
  },
  // Called when the reader reaches the end of the lesson after enough reading time.
  autoComplete(trackId, n) {
    patchLesson(trackId, n, (p) => (p.status === 'done' || p.locked ? p : { ...p, status: 'done', doneAt: todayLocal(), auto: true }));
  },
  markDone(trackId, n) {
    patchLesson(trackId, n, (p) => ({ ...p, status: 'done', doneAt: todayLocal(), auto: false, locked: false }));
  },
  markNotDone(trackId, n) {
    patchLesson(trackId, n, (p) => ({ ...p, status: 'todo', doneAt: '', auto: false, locked: true }));
  },
  reset(trackId) {
    cache.delete(trackId);
    removeKey(keyOf(trackId));
    listeners.forEach((l) => l());
  },
};

export function useProgress(trackId) {
  return useSyncExternalStore(subscribe, () => read(trackId));
}

export function statusOf(progress, n) {
  return progress.lessons[n]?.status || 'todo';
}

export function personalProgressOf(lessons, progress) {
  const total = lessons.length;
  const count = { todo: 0, learning: 0, done: 0 };
  for (const l of lessons) count[statusOf(progress, l.n)] += 1;
  return { total, ...count, pct: total ? Math.round((count.done * 100) / total) : 0 };
}

// Where "Continue" should lead: the last opened lesson if unfinished,
// otherwise the first lesson not yet done.
export function nextLessonOf(lessons, progress) {
  const last = lessons.find((l) => l.n === progress.last);
  if (last && statusOf(progress, last.n) !== 'done') return last;
  return lessons.find((l) => statusOf(progress, l.n) !== 'done') || lessons[lessons.length - 1];
}
