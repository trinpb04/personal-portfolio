import hljs from 'highlight.js/lib/core';
import python from 'highlight.js/lib/languages/python';
import bash from 'highlight.js/lib/languages/bash';
import sql from 'highlight.js/lib/languages/sql';
import yaml from 'highlight.js/lib/languages/yaml';
import json from 'highlight.js/lib/languages/json';
import ini from 'highlight.js/lib/languages/ini';
import dockerfile from 'highlight.js/lib/languages/dockerfile';

hljs.registerLanguage('python', python);
hljs.registerLanguage('bash', bash);
hljs.registerLanguage('sql', sql);
hljs.registerLanguage('yaml', yaml);
hljs.registerLanguage('json', json);
hljs.registerLanguage('ini', ini);
hljs.registerLanguage('dockerfile', dockerfile);

const ALIASES = { py: 'python', sh: 'bash', shell: 'bash', console: 'bash', yml: 'yaml', toml: 'ini', cfg: 'ini', docker: 'dockerfile' };

export const LANG_LABELS = { python: 'Python', bash: 'Terminal', sql: 'SQL', yaml: 'YAML', json: 'JSON', ini: 'Config', dockerfile: 'Dockerfile', text: 'Text' };

export function normalizeLang(lang) {
  const l = (lang || '').toLowerCase();
  return ALIASES[l] || l || 'text';
}

// Returns highlighted HTML (escaped by highlight.js) or null for plain text.
export function highlight(code, lang) {
  const l = normalizeLang(lang);
  if (!hljs.getLanguage(l)) return null;
  return hljs.highlight(code, { language: l, ignoreIllegals: true }).value;
}
