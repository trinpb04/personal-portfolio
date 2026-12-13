import { useSyncExternalStore } from 'react';

// Main-thread client for the SQL worker.
// runQuery(dialect, sql) -> Promise<{ columns, rows, truncated, ms }>
// A query that runs longer than TIMEOUT_MS is stopped by restarting the worker.

const TIMEOUT_MS = 10000;

let worker = null;
let nextId = 1;
const pending = new Map();
let status = { sqlite: { state: 'idle' }, postgres: { state: 'idle' } };
const listeners = new Set();

function setStatus(dialect, value) {
  status = { ...status, [dialect]: value };
  listeners.forEach((l) => l());
}

function getWorker() {
  if (worker) return worker;
  worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = (e) => {
    const msg = e.data;
    if (msg.type === 'status') {
      setStatus(msg.dialect, { state: msg.state, version: msg.version, error: msg.error });
      return;
    }
    const p = pending.get(msg.id);
    if (!p) return;
    if (msg.type === 'started') {
      p.timer = setTimeout(() => restart(new Error('timeout')), TIMEOUT_MS);
      return;
    }
    clearTimeout(p.timer);
    pending.delete(msg.id);
    if (msg.ok) p.resolve(msg.result);
    else p.reject(new Error(msg.error));
  };
  worker.onerror = (e) => {
    restart(new Error(e.message || 'Không khởi động được bộ chạy SQL.'));
  };
  return worker;
}

function restart(error) {
  if (worker) worker.terminate();
  worker = null;
  for (const p of pending.values()) {
    clearTimeout(p.timer);
    p.reject(error);
  }
  pending.clear();
  setStatus('sqlite', { state: 'idle' });
  setStatus('postgres', { state: 'idle' });
}

function send(type, dialect, sql) {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject, timer: null });
    getWorker().postMessage({ id, type, dialect, sql });
  });
}

export function runQuery(dialect, sql) {
  return send('run', dialect, sql);
}

export function preload(dialect) {
  return send('load', dialect).catch(() => {});
}

export const TIMEOUT_SECONDS = TIMEOUT_MS / 1000;

export function isTimeout(err) {
  return err?.message === 'timeout';
}

function subscribe(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function useEngineStatus(dialect) {
  return useSyncExternalStore(subscribe, () => status[dialect], () => status[dialect]);
}

export const DIALECTS = [
  { id: 'sqlite', label: 'SQLite', size: '0,6 MB' },
  { id: 'postgres', label: 'PostgreSQL', size: '15 MB' },
];
