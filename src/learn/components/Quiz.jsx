import { useContext } from 'react';
import { CheckCircle2, XCircle, RotateCcw } from 'lucide-react';
import { LessonContext } from './LessonContext';
import { quizId } from '../lib/text';
import { useQuizAnswers } from '../lib/quizStore';
import Markdown from './Markdown';

const LETTERS = 'ABCDEFGH';

// One multiple-choice question. Source format in lesson markdown:
// ```quiz
// {"q": "...", "options": ["...", "..."], "answer": 1, "explain": "..."}
// ```
export default function Quiz({ raw }) {
  const { trackId, n } = useContext(LessonContext);
  const { answers, choose, reset } = useQuizAnswers(trackId, n);

  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return <p className="text-sm text-[var(--bad)]">Quiz bị lỗi định dạng JSON.</p>;
  }

  const id = quizId(data.q);
  const picked = answers[id];
  const answered = picked !== undefined;
  const correct = answered && picked === data.answer;

  return (
    <div className="rounded-2xl border border-card-border bg-[var(--surface-low)]/50 p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3 mb-3">
        <p className="text-xs font-mono font-bold uppercase tracking-widest text-text-secondary">Câu hỏi</p>
        {answered && (
          <button type="button" onClick={() => reset(id)} className="inline-flex items-center gap-1 text-xs text-text-secondary hover:text-accent min-h-8">
            <RotateCcw size={12} /> Làm lại
          </button>
        )}
      </div>
      <div className="font-semibold mb-4 [&_p]:m-0">
        <Markdown source={data.q} compact />
      </div>
      <div className="grid gap-2" role="group" aria-label="Các lựa chọn">
        {data.options.map((opt, i) => {
          const state = !answered ? '' : i === data.answer ? 'is-correct' : i === picked ? 'is-wrong' : '';
          return (
            <button key={i} type="button" disabled={answered} onClick={() => choose(id, i)} className={`quiz-option ${state}`}>
              <span className="quiz-letter">{LETTERS[i]}</span>
              <span className="pt-0.5 [&_p]:m-0">
                <Markdown source={opt} compact />
              </span>
            </button>
          );
        })}
      </div>
      {answered && (
        <div className={`mt-4 rounded-xl p-3.5 text-[0.95rem] ${correct ? 'bg-[var(--ok-bg)]' : 'bg-[var(--bad-bg)]'}`} aria-live="polite">
          <p className={`flex items-center gap-2 font-bold mb-1 ${correct ? 'text-[var(--ok)]' : 'text-[var(--bad)]'}`}>
            {correct ? <CheckCircle2 size={17} /> : <XCircle size={17} />}
            {correct ? 'Chính xác' : `Chưa đúng. Đáp án: ${LETTERS[data.answer]}`}
          </p>
          {data.explain && <Markdown source={data.explain} compact />}
        </div>
      )}
    </div>
  );
}
