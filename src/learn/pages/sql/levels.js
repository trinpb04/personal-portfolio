export const LEVEL_META = {
  easy: { label: 'Dễ', color: 'var(--ok)' },
  medium: { label: 'Trung bình', color: 'var(--secondary)' },
  hard: { label: 'Khó', color: 'var(--warn)' },
  nightmare: { label: 'Ác mộng', color: 'var(--bad)' },
};

// Theory course levels and the practice difficulties they map to.
export const COURSE_META = {
  beginner: { label: 'Cơ bản', color: 'var(--ok)', practice: 'Dễ' },
  intermediate: { label: 'Trung cấp', color: 'var(--secondary)', practice: 'Trung bình' },
  advanced: { label: 'Nâng cao', color: 'var(--warn)', practice: 'Khó và Ác mộng' },
};
