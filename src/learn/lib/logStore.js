import { useSyncExternalStore } from 'react';
import { readJSON, writeJSON, removeKey, todayLocal, downloadJSON } from './storage';

// The public learning log = log.json committed in the repo.
// Edit mode keeps a local draft on top of it:
//   learn:<track>:log-draft      { entries: { "<n>": entry } }   only lessons that differ from log.json
//   learn:<track>:lessons-draft  [ lesson, ... ]                 lessons added in edit mode
// Exporting writes merged files that you copy back into the repo and commit.

export const STATUSES = ['todo', 'learning', 'done'];
const EMPTY_ENTRY = { status: 'todo', doneAt: '', takeaway: '', codeUrl: '' };

const stores = new Map();

function normEntry(e) {
  return { ...EMPTY_ENTRY, ...(e || {}) };
}

function sameEntry(a, b) {
  const x = normEntry(a);
  const y = normEntry(b);
  return x.status === y.status && x.doneAt === y.doneAt && x.takeaway === y.takeaway && x.codeUrl === y.codeUrl;
}

function createStore(track) {
  const logKey = `learn:${track.id}:log-draft`;
  const lessonsKey = `learn:${track.id}:lessons-draft`;
  const listeners = new Set();
  let snapshot = null;

  const baseEntries = track.log?.entries || {};

  function compute() {
    const draft = readJSON(logKey, { entries: {} });
    const added = readJSON(lessonsKey, []);
    const draftEntries = draft.entries || {};
    const entries = {};
    for (const [n, e] of Object.entries(baseEntries)) entries[n] = normEntry(e);
    for (const [n, e] of Object.entries(draftEntries)) entries[n] = normEntry(e);
    const baseNums = new Set(track.lessons.map((l) => l.n));
    const addedLessons = (Array.isArray(added) ? added : []).filter((l) => l && !baseNums.has(l.n));
    const lessons = [...track.lessons, ...addedLessons].sort((a, b) => a.n - b.n);
    const pending = Object.keys(draftEntries).length + addedLessons.length;
    return { entries, lessons, addedLessons, pending, updatedAt: track.log?.updatedAt || '' };
  }

  function emit() {
    snapshot = compute();
    listeners.forEach((l) => l());
  }

  function writeDraftEntry(n, entry) {
    const draft = readJSON(logKey, { entries: {} });
    draft.entries = draft.entries || {};
    if (sameEntry(entry, baseEntries[n])) delete draft.entries[n];
    else draft.entries[n] = normEntry(entry);
    writeJSON(logKey, draft);
  }

  return {
    subscribe(cb) {
      listeners.add(cb);
      const onStorage = (e) => {
        if (e.key === logKey || e.key === lessonsKey) emit();
      };
      window.addEventListener('storage', onStorage);
      return () => {
        listeners.delete(cb);
        window.removeEventListener('storage', onStorage);
      };
    },
    getSnapshot() {
      if (!snapshot) snapshot = compute();
      return snapshot;
    },
    entry(n) {
      return normEntry(this.getSnapshot().entries[n]);
    },
    update(n, patch) {
      const next = { ...this.entry(n), ...patch };
      if (patch.status === 'done' && !next.doneAt) next.doneAt = todayLocal();
      if (patch.status && patch.status !== 'done') next.doneAt = '';
      writeDraftEntry(String(n), next);
      emit();
    },
    addLesson(lesson) {
      const added = readJSON(lessonsKey, []);
      writeJSON(lessonsKey, [...(Array.isArray(added) ? added : []).filter((l) => l.n !== lesson.n), lesson]);
      emit();
    },
    removeLesson(n) {
      const added = readJSON(lessonsKey, []);
      writeJSON(lessonsKey, (Array.isArray(added) ? added : []).filter((l) => l.n !== n));
      const draft = readJSON(logKey, { entries: {} });
      if (draft.entries) delete draft.entries[n];
      writeJSON(logKey, draft);
      emit();
    },
    discard() {
      removeKey(logKey);
      removeKey(lessonsKey);
      emit();
    },
    exportLog() {
      const { entries, lessons } = this.getSnapshot();
      const out = {};
      for (const l of lessons) out[l.n] = normEntry(entries[l.n]);
      downloadJSON('log.json', { updatedAt: todayLocal(), entries: out });
    },
    exportLessons() {
      downloadJSON('lessons.json', this.getSnapshot().lessons);
    },
    // Backup from the old single-file study hub: { done: {n: timestamp}, notes: {n: text}, extra: [...] }
    importLegacy(data) {
      if (!data || typeof data !== 'object') throw new Error('invalid');
      let count = 0;
      for (const [n, ts] of Object.entries(data.done || {})) {
        const cur = this.getSnapshotEntryFresh(n);
        if (cur.status !== 'done') {
          writeDraftEntry(String(n), { ...cur, status: 'done', doneAt: todayLocal(new Date(Number(ts) || Date.now())) });
          count++;
        }
      }
      for (const [n, text] of Object.entries(data.notes || {})) {
        const cur = this.getSnapshotEntryFresh(n);
        if (text && !cur.takeaway) {
          writeDraftEntry(String(n), { ...cur, takeaway: String(text) });
          count++;
        }
      }
      const baseNums = new Set(track.lessons.map((l) => l.n));
      const added = readJSON(lessonsKey, []);
      for (const x of Array.isArray(data.extra) ? data.extra : []) {
        if (!x || baseNums.has(x.n) || added.some((l) => l.n === x.n)) continue;
        added.push({
          n: x.n,
          section: track.sections[track.sections.length - 1].id,
          title: x.t || `Bài ${x.n}`,
          date: x.d || todayLocal(),
          url: x.u || '',
          tags: [],
          keyPoints: Array.isArray(x.k) ? x.k : [],
          selfCheck: '',
          docs: [],
        });
        count++;
      }
      writeJSON(lessonsKey, added);
      emit();
      return count;
    },
    // Copy this browser's auto-recorded progress into the log draft.
    // Only moves a lesson forward (todo -> learning -> done); never downgrades.
    syncFromProgress(progress) {
      const rank = { todo: 0, learning: 1, done: 2 };
      let count = 0;
      for (const [n, p] of Object.entries(progress?.lessons || {})) {
        const cur = this.getSnapshotEntryFresh(n);
        if ((rank[p.status] ?? 0) > rank[cur.status]) {
          writeDraftEntry(String(n), {
            ...cur,
            status: p.status,
            doneAt: p.status === 'done' ? p.doneAt || todayLocal() : '',
          });
          count++;
        }
      }
      emit();
      return count;
    },
    // Entry read straight from storage (used mid-import, before emit refreshes the snapshot).
    getSnapshotEntryFresh(n) {
      const draft = readJSON(logKey, { entries: {} });
      return normEntry(draft.entries?.[n] || baseEntries[n]);
    },
  };
}

export function getLogStore(track) {
  if (!stores.has(track.id)) stores.set(track.id, createStore(track));
  return stores.get(track.id);
}

export function useTrackLog(track) {
  const store = getLogStore(track);
  const snap = useSyncExternalStore(
    (cb) => store.subscribe(cb),
    () => store.getSnapshot(),
  );
  return { ...snap, store };
}

export function progressOf(lessons, entries) {
  const total = lessons.length;
  const count = { todo: 0, learning: 0, done: 0 };
  for (const l of lessons) count[normEntry(entries[l.n]).status] += 1;
  return { total, ...count, pct: total ? Math.round((count.done * 100) / total) : 0 };
}
