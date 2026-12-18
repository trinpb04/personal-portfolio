// Main-thread client for the DAX worker. Every call returns a promise; a request that runs
// longer than TIMEOUT_MS is stopped by restarting the worker.

const TIMEOUT_MS = 10000;

let worker = null;
let nextId = 1;
const pending = new Map();

function getWorker() {
  if (worker) return worker;
  worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = (e) => {
    const msg = e.data;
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
  worker.onerror = (e) => restart(new Error(e.message || 'Không khởi động được trình giả lập DAX.'));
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
}

function send(type, payload) {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject, timer: null });
    getWorker().postMessage({ id, type, payload });
  });
}

// exercises carry only plain data, safe to post to the worker
const plainEx = (ex) => ({ slug: ex.slug, kind: ex.kind, visual: ex.visual, column: ex.column, ordered: ex.ordered, measure: ex.measure, solution: ex.solution });

export const preloadDax = () => send('load').catch(() => {});
export const daxQuery = (code) => send('query', { code });
export const daxMeasure = (code, visual) => send('measure', { code, visual });
export const daxRunExercise = (ex, code) => send('run', { ex: plainEx(ex), code });
export const daxExpected = (ex) => send('expected', { ex: plainEx(ex) });
export const daxSubmit = (ex, code) => send('submit', { ex: plainEx(ex), code });

export const TIMEOUT_SECONDS = TIMEOUT_MS / 1000;

export function daxErrorText(err) {
  if (err?.message === 'timeout') return `Công thức chạy quá ${TIMEOUT_SECONDS} giây nên đã bị dừng. Thường do lặp lồng nhau trên bảng lớn, ví dụ FILTER(Sales, ...) bên trong SUMX(Sales, ...).`;
  return err?.message || String(err);
}

// Parse a ```daxrun block: a DAX query, or a measure whose first line is "// visual: {json}".
export function parseDaxRun(body) {
  const text = body.replace(/\r\n?/g, '\n').trim();
  const m = /^\/\/\s*visual:\s*(\{.*\})\s*\n/.exec(text);
  if (!m) return { kind: 'query', code: text };
  let visual = {};
  try {
    visual = JSON.parse(m[1]);
  } catch {
    /* keep default */
  }
  return { kind: 'measure', code: text.slice(m[0].length), visual };
}
