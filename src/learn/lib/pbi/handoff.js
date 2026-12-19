// Lesson ```pqrun blocks: body = M code of one query. Helper queries can come first, each
// after a line "// query: Name"; the last block is the one shown and edited.
export function parsePqRun(body) {
  const parts = body.split(/^\/\/\s*query:\s*(.+)$/m);
  if (parts.length === 1) return { helpers: [], name: 'Ví dụ', code: body.trim() };
  const blocks = [];
  for (let i = 1; i < parts.length; i += 2) blocks.push({ name: parts[i].trim(), code: parts[i + 1].trim() });
  const last = blocks.pop();
  return { helpers: blocks, name: last.name, code: last.code };
}

// sessionStorage key used by "Mở trong trình mô phỏng" to pass queries to the playground.
export const PLAYGROUND_HANDOFF = 'learn:pbi:handoff';
