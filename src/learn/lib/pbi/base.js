// Lazily loads the model data shared with the DAX track (plus the Staff table).
import { augmentBase } from './model.js';

let promise = null;
export function loadModelBase() {
  if (!promise) promise = import('../../tracks/dax/model.json').then((m) => augmentBase(m.default));
  return promise;
}
