// Main-thread client of the Python worker. One worker serves the whole app; every notebook
// (a lesson, an exercise, the playground) has its own namespace inside it.
// Stopping a running cell terminates the worker: every notebook loses its variables.
import { useSyncExternalStore } from 'react';
import { DATA_FILES, DATA_PATH } from '../../tracks/python/data.js';

let worker = null;
let nextId = 1;
const pending = new Map();
// status: 'off' (never started) | 'loading' | 'ready' | 'busy' | 'error'
let state = { status: 'off', text: '', generation: 0, error: '' };
const listeners = new Set();
let booted = null;
let busyCount = 0;

function set(patch) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

export function useKernel() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
  );
}

function getWorker() {
  if (worker) return worker;
  worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = (e) => {
    const msg = e.data;
    if (msg.type === 'status') {
      set({ text: msg.text });
      return;
    }
    if (msg.type === 'started') return;
    const p = pending.get(msg.id);
    if (!p) return;
    pending.delete(msg.id);
    if (msg.ok) p.resolve(msg.result);
    else p.reject(new Error(msg.error));
  };
  worker.onerror = (e) => fail(e.message || 'Không khởi động được Python.');
  return worker;
}

function fail(message) {
  if (worker) worker.terminate();
  worker = null;
  booted = null;
  for (const p of pending.values()) p.reject(new Error(message));
  pending.clear();
  busyCount = 0;
  set({ status: 'error', text: '', error: message });
}

function send(type, payload) {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    getWorker().postMessage({ id, type, payload });
  });
}

// Start Python (download on first use). Safe to call many times.
export function bootKernel() {
  if (booted) return booted;
  set({ status: 'loading', error: '' });
  const dataBase = new URL(import.meta.env.BASE_URL + DATA_PATH, window.location.origin).href;
  booted = send('boot', { dataBase, files: DATA_FILES.map((f) => f.name) }).then(
    () => {
      if (busyCount === 0) set({ status: 'ready', text: '' });
    },
    (err) => {
      fail(err.message.includes('fetch') || err.message.includes('import')
        ? 'Không tải được Python. Kiểm tra kết nối mạng rồi thử lại.'
        : err.message);
      throw err;
    },
  );
  return booted;
}

async function job(type, payload) {
  await bootKernel();
  busyCount += 1;
  set({ status: 'busy' });
  try {
    return await send(type, payload);
  } finally {
    busyCount = Math.max(0, busyCount - 1);
    if (busyCount === 0 && state.status === 'busy') set({ status: 'ready' });
  }
}

// Run one cell: { count, outputs, error }.
export const runCell = (ns, code) => job('run', { ns, code });
export const resetNamespace = (ns) => (booted ? job('reset', { ns }) : Promise.resolve(true));
export const namespaceNames = (ns) => (state.status === 'ready' ? send('names', { ns }).catch(() => null) : Promise.resolve(null));
export const checkExercise = (ns, ex, code) =>
  job('check', { ns, slug: ex.slug, setup: ex.setup || '', code, solution: ex.solution, spec: ex.check || {} });
export const writeFile = (path, bytes) => job('writeFile', { path, bytes });
export const readFile = (path) => job('readFile', { path });
// A quick look that does not mark the kernel busy (it would re-trigger whoever waits for 'ready').
export const listFiles = () => send('listFiles', {});

// Stop whatever is running: the worker is replaced, all variables are lost.
export function interruptKernel() {
  fail('Đã dừng. Python khởi động lại, mọi biến đã mất: chạy lại các cell cần thiết.');
  set({ status: 'off', generation: state.generation + 1, error: '' });
}
