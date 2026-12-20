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

// sessionStorage key used by a lesson's ```pbimodel block to open its model in the playground.
export const MODEL_HANDOFF = 'learn:pbi:model-handoff';

// ```pbimodel body: JSON { start: makeState spec, visuals: [...], roles: bool, height, tables: [names shown] }
export function parsePbiModel(body) {
  const cfg = JSON.parse(body);
  return { start: cfg.start || {}, visuals: cfg.visuals || [], roles: !!cfg.roles, height: cfg.height || 560, tables: cfg.tables || undefined };
}

// sessionStorage key used by a lesson's ```pbireport block to open its report in the playground.
export const REPORT_HANDOFF = 'learn:pbi:report-handoff';

// ```pbireport body: JSON { start: makeReport spec, readOnly }
export function parsePbiReport(body) {
  const cfg = JSON.parse(body);
  return { start: cfg.start || {}, readOnly: !!cfg.readOnly };
}
