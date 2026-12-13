# Learning Log (`/learn/`)

Trang học riêng trong portfolio, build như một entry thứ hai của Vite (`learn/index.html` → `src/learn/main.jsx`), không nằm trên Navbar. Card dự án `xom-ecommerce` có nút dẫn vào (`learningUrl` trong `src/data/projects.json`).

Routes (hash): `#/` hub · `#/airflow` track · `#/airflow/7` bài 7 · `#/airflow/glossary` thuật ngữ.

## Tiến độ tự ghi nhận theo máy

Mỗi người đọc có tiến độ riêng, lưu trong localStorage (`learn:<track>:progress`), không cần đăng nhập:

- Mở một bài → "Đang học".
- Đọc tới cuối bài (qua mốc cuối nội dung) và ở trên trang đủ lâu (25% thời gian đọc ước tính, từ 30 giây đến tối đa 2 phút, chỉ tính lúc tab đang hiển thị) → "Đã học".
- Nút "Đánh dấu đã học / chưa học" để sửa tay; đánh dấu "chưa học" sẽ khóa tự ghi nhận cho bài đó.
- Trang track dùng tiến độ này cho nút "Tiếp tục" và bộ lọc. Đây là tiến độ cá nhân, khác với log public "Tiến độ của Edward".

## Cập nhật log public (edit mode)

1. Mở `/learn/?edit` (local hoặc trên site thật). Thanh "Đang sửa" hiện ra.
2. Bấm **Lấy tiến độ trên máy** để đưa các bài máy này đã tự ghi nhận vào bản nháp (chỉ nâng trạng thái, không hạ). Sau đó chỉnh thêm trạng thái, takeaway (markdown), ngày học, link code. Mọi thứ lưu nháp trong localStorage của máy đó.
3. Bấm **Tải log.json**, chép file vào `src/learn/tracks/airflow/log.json`, commit và push.
4. `?edit=0` hoặc nút **Thoát** để tắt.

Edit mode không phải bảo mật: nó chỉ bật giao diện sửa; dữ liệu công khai là những gì đã commit.

## Viết hoặc sửa bài

Nội dung bài: `src/learn/tracks/<track>/content/NN.md`. Metadata (tiêu đề, ngày, link bài gốc, keyPoints, selfCheck, docs): `lessons.json`.

Khối đặc biệt trong markdown:

`````md
```tip
title: Tiêu đề tùy chọn
Nội dung. Các loại: tip, note, info, warning, mistake, key.
```

```quiz
{"q": "Câu hỏi?", "options": ["A", "B"], "answer": 1, "explain": "Giải thích."}
```

```python title=dags/ten_file.py
# code block có tên file
```

````solution
Lời giải (dùng 4 dấu backtick để bên trong chứa được code block).
````
`````

Quy ước: không dùng dấu gạch dài (em dash) trong chữ hiển thị; không chép nguyên văn bài gốc, chỉ viết lại bằng lời mình và dẫn link.

## Thêm track mới (ví dụ SQL)

1. Tạo `src/learn/tracks/sql/` với `track.json`, `lessons.json`, `log.json`, `glossary.json`, `content/01.md...` (theo mẫu của `airflow/`).
2. Trong `src/learn/tracks/index.js`: import các file, thêm `import.meta.glob('./sql/content/*.md', ...)`, thay mục placeholder `sql` bằng track thật với `status: 'active'`.
3. `npx eslint src/learn` và `npm run build`.

## SQL track (`#/sql`)

Three sections share one tab bar: Kiến thức (`#/sql/learn`, theory), Luyện tập (`#/sql`, graded exercises) and Sân chơi (`#/sql/playground`).

### Theory lessons (`#/sql/learn/<slug>`)

- `tracks/sql/lessons.js` lists the 26 lessons in three levels (Cơ bản, Trung cấp, Nâng cao, which map to the Dễ, Trung bình, Khó/Ác mộng exercises) and the exercise slugs each lesson links to. Bodies are `tracks/sql/lessons/<slug>.md`, loaded on demand.
- Lesson markdown supports the usual widgets plus ` ```sqlrun `: an editable example that runs on the reader's chosen engine. Put `-- @sqlite` and `-- @postgres` marker lines in a block to give each dialect its own query. A block starting with `-- expect-error` must fail on both engines; one containing `-- engines-differ` may differ by design.
- After editing, run `node src/learn/tracks/sql/tools/verify-lessons.mjs`: every example must run on both engines and agree, quizzes must parse, practice slugs must exist and the text must not contain an em dash.
- Reading progress (`learn:sql:lessons`) and quiz answers (`learn:sql:quiz`) are stored per browser; reaching the end of a lesson marks it done.

### Practice exercises

- `tracks/sql/exercises.js` and `exercises-more.js`: the exercises (prompt, hints, solution, explanation), merged and grouped by level. A solution is one string, or `{ sqlite, postgres }` when the dialects differ.
- `tracks/sql/dataset.*.sql` and `schema.json` are generated: edit `tools/gen-dataset.mjs`, then run `node src/learn/tracks/sql/tools/gen-dataset.mjs`.
- After any change run `node src/learn/tracks/sql/tools/verify-exercises.mjs`: every solution must run on SQLite and PostgreSQL, return rows, and both engines must agree.
- Queries run in a Web Worker (`lib/sql/worker.js`): SQLite via sql.js, PostgreSQL via PGlite (loaded only when chosen). The data is read-only and a query is stopped after 10 seconds.
- Grading (`lib/sql/grade.js`) compares values by column position, numbers with a tiny tolerance, and row order only when `ordered: true`.
- Progress, drafts and the chosen dialect live in localStorage (`learn:sql:*`), per browser.
