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

// Small DAX grammar: keywords, functions (any NAME followed by "("), 'tables', [columns/measures].
hljs.registerLanguage('dax', () => ({
  name: 'DAX',
  case_insensitive: true,
  keywords: {
    keyword: 'VAR RETURN DEFINE EVALUATE MEASURE COLUMN TABLE ORDER BY ASC DESC IN NOT && ||',
    literal: 'TRUE FALSE BLANK',
  },
  contains: [
    hljs.COMMENT('//', '$'),
    hljs.COMMENT('--', '$'),
    hljs.C_BLOCK_COMMENT_MODE,
    { scope: 'string', begin: '"', end: '"', contains: [{ begin: '""' }] },
    { scope: 'title', begin: "'", end: "'" },
    { scope: 'variable', begin: /\[/, end: /\]/, contains: [{ begin: /\]\]/ }] },
    { scope: 'built_in', begin: /\b[A-Za-z_][A-Za-z0-9_.]*(?=\s*\()/ },
    hljs.C_NUMBER_MODE,
  ],
}));

// Power Query M: keywords, #"quoted names", Table.SelectRows-style library calls, [Field] access.
hljs.registerLanguage('m', () => ({
  name: 'Power Query M',
  case_insensitive: false,
  keywords: {
    keyword: 'let in if then else each try otherwise error and or not as is type meta section shared',
    literal: 'true false null',
    type: 'text number date logical any table list record function nullable',
  },
  contains: [
    hljs.COMMENT('//', '$'),
    hljs.C_BLOCK_COMMENT_MODE,
    { scope: 'title', begin: /#"/, end: '"', contains: [{ begin: '""' }] },
    { scope: 'string', begin: '"', end: '"', contains: [{ begin: '""' }] },
    { scope: 'built_in', begin: /#(?:date|datetime|table|duration)\b/ },
    { scope: 'built_in', begin: /\b[A-Z][A-Za-z0-9]*\.[A-Z][A-Za-z0-9.]*/ },
    { scope: 'variable', begin: /\[(?!\[)/, end: /\]/ },
    hljs.C_NUMBER_MODE,
  ],
}));

// Mermaid (flowchart and erDiagram as used in the diagram track).
hljs.registerLanguage('mermaid', () => ({
  name: 'Mermaid',
  keywords: {
    keyword: 'flowchart graph subgraph end direction erDiagram classDef class style linkStyle click',
    literal: 'TB TD LR RL BT',
    built_in: 'PK FK UK',
  },
  contains: [
    hljs.COMMENT('%%', '$'),
    { scope: 'type', begin: /:::[\w-]+/ },
    { scope: 'operator', begin: /[|}][|o](--|\.\.)[|o][|{]/ },
    { scope: 'string', begin: '"', end: '"' },
    { scope: 'operator', begin: /<?(-{2,}|={2,}|-\.+-)[>xo]?/ },
    { scope: 'string', begin: /\|/, end: /\|/ },
  ],
}));

const ALIASES = { py: 'python', sh: 'bash', shell: 'bash', console: 'bash', yml: 'yaml', toml: 'ini', cfg: 'ini', docker: 'dockerfile', powerquery: 'm', pq: 'm', mcode: 'm', mmd: 'mermaid' };

export const LANG_LABELS = { python: 'Python', bash: 'Terminal', sql: 'SQL', yaml: 'YAML', json: 'JSON', ini: 'Config', dockerfile: 'Dockerfile', dax: 'DAX', m: 'Power Query M', mermaid: 'Mermaid', text: 'Text' };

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
