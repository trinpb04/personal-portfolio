// Web Worker that owns the DAX simulator and the model, so a heavy formula never
// freezes the page and can be stopped by terminating the worker.
import { createModel, runQuery, runMeasure, DaxError } from './index.js';
import { runExercise, judge, nameNote } from './exercise.js';

let modelPromise = null;
function load() {
  if (!modelPromise) {
    modelPromise = import('../../tracks/dax/model.json').then((m) => createModel(m.default));
  }
  return modelPromise;
}

const expected = new Map();

self.onmessage = async (e) => {
  const { id, type, payload } = e.data;
  try {
    const model = await load();
    self.postMessage({ type: 'started', id });
    let result;
    if (type === 'load') result = { ok: true };
    else if (type === 'query') result = runQuery(model, payload.code);
    else if (type === 'measure') result = runMeasure(model, payload.code, payload.visual);
    else if (type === 'run') result = runExercise(model, payload.ex, payload.code);
    else if (type === 'expected') {
      if (!expected.has(payload.ex.slug)) expected.set(payload.ex.slug, runExercise(model, payload.ex, payload.ex.solution));
      result = expected.get(payload.ex.slug);
    } else if (type === 'submit') {
      const { ex, code } = payload;
      if (!expected.has(ex.slug)) expected.set(ex.slug, runExercise(model, ex, ex.solution));
      const want = expected.get(ex.slug);
      let user;
      try {
        user = runExercise(model, ex, code);
      } catch (err) {
        result = { error: String(err?.message || err), want };
        self.postMessage({ id, ok: true, result });
        return;
      }
      result = { user, want, verdict: { ...judge(ex, user, want), nameWarning: nameNote(ex, user) } };
    } else throw new Error(`Unknown request ${type}`);
    self.postMessage({ id, ok: true, result });
  } catch (err) {
    const msg = err instanceof DaxError || err instanceof Error ? err.message : String(err);
    self.postMessage({ id, ok: false, error: msg });
  }
};
