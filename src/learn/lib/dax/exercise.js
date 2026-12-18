// Run and grade one DAX exercise (shared by the browser worker and tools/verify-dax.mjs).
import { runQuery, runMeasure, runColumn, gradeMatrix, gradeColumn } from './index.js';
import { grade } from '../sql/grade.js';

export function runExercise(model, ex, code) {
  if (ex.kind === 'measure') return { kind: 'measure', ...runMeasure(model, code, ex.visual) };
  if (ex.kind === 'column') return { kind: 'column', ...runColumn(model, code, ex.column) };
  const r = runQuery(model, code);
  const last = r.results.at(-1);
  if (!last) throw new Error('Truy vấn cần ít nhất một lệnh EVALUATE.');
  return { kind: 'query', ...last, ms: r.ms };
}

export function judge(ex, user, want) {
  if (ex.kind === 'measure') return gradeMatrix(user, want);
  if (ex.kind === 'column') return gradeColumn(user, want);
  return grade(user, want, { ordered: !!ex.ordered });
}

// Display name check: the learner may name the measure differently; that is only a note.
export function nameNote(ex, user) {
  if (ex.kind === 'measure' && user.name && ex.measure && user.name !== ex.measure) {
    return `Đề đặt tên measure là "${ex.measure}", bạn đặt là "${user.name}". Kết quả vẫn được chấm theo giá trị.`;
  }
  return null;
}
