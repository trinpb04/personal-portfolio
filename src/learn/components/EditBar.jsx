import { useState } from 'react';
import { Download, Upload, Trash2, LogOut, PencilLine, MonitorDown } from 'lucide-react';
import { useTrackLog } from '../lib/logStore';
import { exitEditMode } from '../lib/router';
import { readJSON } from '../lib/storage';
import { useProgress } from '../lib/progressStore';

const btn = 'inline-flex items-center gap-1.5 rounded-full px-3.5 min-h-10 text-sm font-semibold border transition-colors';

export default function EditBar({ track }) {
  const { pending, addedLessons, store } = useTrackLog(track);
  const [showImport, setShowImport] = useState(false);
  const [text, setText] = useState('');
  const [msg, setMsg] = useState('');
  const progress = useProgress(track.id);
  const folder = `src/learn/tracks/${track.id}/`;

  const syncFromMachine = () => {
    const n = store.syncFromProgress(progress);
    setMsg(n ? `Đã đưa ${n} bài từ tiến độ trên máy này vào bản nháp.` : 'Tiến độ trên máy này không có gì mới hơn log.');
  };

  const runImport = () => {
    try {
      const n = store.importLegacy(JSON.parse(text));
      setMsg(`Đã nhập ${n} mục vào bản nháp.`);
      setText('');
    } catch {
      setMsg('Không đọc được bản sao lưu. Dán nguyên chuỗi JSON từ nút "Copy bản sao lưu" của hub cũ.');
    }
  };

  // Same-origin copy of the old hub (if it was ever opened here).
  const legacy = readJSON('airflow-hub-v1', null);

  return (
    <div className="sticky top-16 z-20 border-b border-[var(--secondary)]/40 bg-[var(--warn-bg)] backdrop-blur-md">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center gap-2">
        <p className="flex items-center gap-2 text-sm font-semibold text-[var(--warn)] mr-auto">
          <PencilLine size={16} />
          Đang sửa (chỉ trên máy này)
          {pending > 0 && <span className="rounded-full bg-[var(--secondary)] text-[var(--background)] px-2 py-0.5 text-xs">{pending} thay đổi chưa export</span>}
        </p>
        <button type="button" onClick={() => store.exportLog()} className={`${btn} bg-accent text-[var(--on-accent)] border-accent hover:bg-[var(--accent-hover)]`}>
          <Download size={15} /> Tải log.json
        </button>
        {addedLessons.length > 0 && (
          <button type="button" onClick={() => store.exportLessons()} className={`${btn} border-accent text-accent hover:bg-[var(--tag-bg)]`}>
            <Download size={15} /> Tải lessons.json
          </button>
        )}
        <button type="button" onClick={syncFromMachine} className={`${btn} border-accent text-accent hover:bg-[var(--tag-bg)]`} title="Copy trạng thái đã học/đang học tự ghi nhận trên máy này vào log">
          <MonitorDown size={15} /> Lấy tiến độ trên máy
        </button>
        <button type="button" onClick={() => setShowImport((v) => !v)} className={`${btn} border-card-border text-text-primary hover:border-accent`} aria-expanded={showImport}>
          <Upload size={15} /> Nhập từ hub cũ
        </button>
        <button
          type="button"
          onClick={() => {
            if (window.confirm('Xóa toàn bộ bản nháp trên máy này? Dữ liệu đã commit không bị ảnh hưởng.')) store.discard();
          }}
          className={`${btn} border-card-border text-text-primary hover:border-[var(--bad)] hover:text-[var(--bad)]`}
        >
          <Trash2 size={15} /> Bỏ nháp
        </button>
        <button type="button" onClick={exitEditMode} className={`${btn} border-card-border text-text-secondary hover:text-text-primary`}>
          <LogOut size={15} /> Thoát
        </button>
      </div>
      {msg && !showImport && (
        <p className="max-w-[1400px] mx-auto px-4 sm:px-6 pb-1 text-sm text-[var(--warn)]" aria-live="polite">{msg}</p>
      )}
      {pending > 0 && (
        <p className="max-w-[1400px] mx-auto px-4 sm:px-6 pb-2 text-xs text-text-secondary">
          Sau khi tải, chép đè file vào <code className="font-mono">{folder}</code> rồi commit để bản public được cập nhật.
        </p>
      )}
      {showImport && (
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 pb-4 grid gap-2">
          <p className="text-sm text-text-secondary">
            Mở hub cũ, bấm "Copy bản sao lưu", dán vào đây. Bài đã học, ghi chú (thành takeaway) và bài tự thêm sẽ được gộp vào bản nháp; không ghi đè takeaway đã có.
          </p>
          <textarea className="learn-input font-mono text-sm min-h-28" value={text} onChange={(e) => setText(e.target.value)} placeholder='{"done":{...},"notes":{...},"extra":[...]}' />
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={runImport} disabled={!text.trim()} className={`${btn} bg-accent text-[var(--on-accent)] border-accent disabled:opacity-50`}>
              Nhập vào bản nháp
            </button>
            {legacy && track.id === 'airflow' && (
              <button
                type="button"
                onClick={() => {
                  const n = store.importLegacy(legacy);
                  setMsg(`Đã nhập ${n} mục từ dữ liệu hub cũ trên trình duyệt này.`);
                }}
                className={`${btn} border-accent text-accent`}
              >
                Dùng dữ liệu hub cũ có sẵn trên máy
              </button>
            )}
            <span className="text-sm text-text-secondary" aria-live="polite">{msg}</span>
          </div>
        </div>
      )}
    </div>
  );
}
