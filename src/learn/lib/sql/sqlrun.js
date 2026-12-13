// Runnable example inside lesson markdown:
//   ```sqlrun
//   SELECT ...
//   ```
// A block can hold one query per dialect, separated by marker lines:
//   -- @sqlite
//   SELECT strftime(...)
//   -- @postgres
//   SELECT to_char(...)

export function parseSqlRun(body) {
  if (!/^--\s*@(sqlite|postgres)\s*$/m.test(body)) return { sqlite: body.trim(), postgres: body.trim(), split: false };
  const out = { split: true };
  let cur = null;
  for (const line of body.split('\n')) {
    const m = line.match(/^--\s*@(sqlite|postgres)\s*$/);
    if (m) {
      cur = m[1];
      out[cur] = '';
    } else if (cur) {
      out[cur] += line + '\n';
    }
  }
  out.sqlite = (out.sqlite || '').trim();
  out.postgres = (out.postgres || '').trim();
  return out;
}
