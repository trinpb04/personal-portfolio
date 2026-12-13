import { useSyncExternalStore } from 'react';
import { readJSON, writeJSON, removeKey } from '../storage';

// Per-browser SQL practice state (nothing leaves the browser):
//   learn:sql:practice         { [slug]: { status: 'solved'|'attempted', attempts, solvedAt, dialects: { sqlite?: true, postgres?: true } } }
//   learn:sql:dialect          'sqlite' | 'postgres'
//   learn:sql:code:<slug>:<d>  the learner's last query for that exercise and dialect

const KEY = 'learn:sql:practice';
const DIALECT_KEY = 'learn:sql:dialect';
const codeKey = (slug, dialect) => `learn:sql:code:${slug}:${dialect}`;

const listeners = new Set();
let cache = null;
let dialectCache = null;

function emit() {
  listeners.forEach((l) => l());
}

function subscribe(cb) {
  listeners.add(cb);
  const onStorage = (e) => {
    if (e.key === KEY || e.key === DIALECT_KEY) {
      cache = null;
      dialectCache = null;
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

export function usePractice() {
  return useSyncExternalStore(subscribe, getState, () => ({}));
}

export const practiceActions = {
  attempt(slug, dialect, ok) {
    const state = getState();
    const prev = state[slug] || { status: 'attempted', attempts: 0, dialects: {} };
    const entry = { ...prev, attempts: (prev.attempts || 0) + 1, dialects: { ...prev.dialects } };
    if (ok) {
      entry.status = 'solved';
      entry.solvedAt = entry.solvedAt || new Date().toISOString();
      entry.dialects[dialect] = true;
    }
    save({ ...state, [slug]: entry });
  },
  reset() {
    save({});
  },
};

export function statusOf(state, slug) {
  return state[slug]?.status || 'todo';
}

export function solvedCount(state, exercises) {
  return exercises.filter((e) => state[e.slug]?.status === 'solved').length;
}

// ---- dialect preference
function getDialect() {
  if (!dialectCache) {
    const d = readJSON(DIALECT_KEY, 'sqlite');
    dialectCache = d === 'postgres' ? 'postgres' : 'sqlite';
  }
  return dialectCache;
}

export function useDialect() {
  const d = useSyncExternalStore(subscribe, getDialect, () => 'sqlite');
  const set = (next) => {
    dialectCache = next;
    writeJSON(DIALECT_KEY, next);
    emit();
  };
  return [d, set];
}

// ---- code drafts
export function loadCode(slug, dialect) {
  return readJSON(codeKey(slug, dialect), null);
}

export function saveCode(slug, dialect, code) {
  if (code === null) removeKey(codeKey(slug, dialect));
  else writeJSON(codeKey(slug, dialect), code);
}
