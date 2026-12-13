import { useSyncExternalStore } from 'react';
import { readJSON, writeJSON } from './storage';

// Visitor's own quiz answers, kept in this browser only:
// learn:<track>:quiz = { "<lesson n>": { "<question id>": chosenIndex } }

const listeners = new Set();
const cache = new Map();

const keyOf = (trackId) => `learn:${trackId}:quiz`;

function read(trackId) {
  if (!cache.has(trackId)) cache.set(trackId, readJSON(keyOf(trackId), {}));
  return cache.get(trackId);
}

function write(trackId, data) {
  cache.set(trackId, data);
  writeJSON(keyOf(trackId), data);
  listeners.forEach((l) => l());
}

function subscribe(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

const EMPTY = {};

export function useQuizAnswers(trackId, n) {
  const all = useSyncExternalStore(subscribe, () => read(trackId));
  const answers = all[n] || EMPTY;
  return {
    answers,
    choose(id, index) {
      const cur = read(trackId);
      write(trackId, { ...cur, [n]: { ...(cur[n] || {}), [id]: index } });
    },
    reset(id) {
      const cur = read(trackId);
      const lesson = { ...(cur[n] || {}) };
      delete lesson[id];
      write(trackId, { ...cur, [n]: lesson });
    },
    resetAll() {
      const cur = read(trackId);
      const next = { ...cur };
      delete next[n];
      write(trackId, next);
    },
  };
}
