import { useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { highlight, normalizeLang, LANG_LABELS } from '../lib/highlight';

export default function CodeBlock({ code, lang, title }) {
  const [copied, setCopied] = useState(false);
  const language = normalizeLang(lang);
  const html = useMemo(() => highlight(code, language), [code, language]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked: user can still select the text */
    }
  };

  return (
    <div className="code-block not-prose">
      <div className="code-block-head">
        <span>{title || LANG_LABELS[language] || language}</span>
        <button type="button" className="code-copy inline-flex items-center gap-1.5" onClick={copy} aria-label="Copy code">
          {copied ? <Check size={13} /> : <Copy size={13} />}
          {copied ? 'Đã copy' : 'Copy'}
        </button>
      </div>
      <pre>
        {html ? (
          <code className={`hljs language-${language}`} dangerouslySetInnerHTML={{ __html: html }} />
        ) : (
          <code>{code}</code>
        )}
      </pre>
    </div>
  );
}
