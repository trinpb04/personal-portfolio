import { lazy, Suspense } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Lightbulb, AlertTriangle, Info, Bug, KeyRound } from 'lucide-react';
import CodeBlock from './CodeBlock';
import Quiz from './Quiz';
import { slugify, hastText } from '../lib/text';

// Runnable SQL examples load the editor and engine client only when a lesson uses them.
const SqlRunner = lazy(() => import('./sql/SqlRunner'));
const DaxRunner = lazy(() => import('./dax/DaxRunner'));
const MRunner = lazy(() => import('./pq/MRunner'));
const ModelRunner = lazy(() => import('./pbi/ModelRunner'));
const ReportRunner = lazy(() => import('./pbi/ReportRunner'));
const PyRunner = lazy(() => import('./py/PyRunner'));
const DiagramRunner = lazy(() => import('./diagram/DiagramRunner'));

// Lesson markdown = GitHub-flavored markdown plus a few fenced "widgets":
//   ```python / ```sql / ...      highlighted code with a copy button
//   ```tip / ```note / ```warning / ```mistake / ```key   callout boxes (markdown inside)
//   ```quiz                        one multiple-choice question (JSON)
//   ```sqlrun                      editable SQL example that runs in the browser (SQL track)
//   ```daxrun                      editable DAX query or measure, runs in the DAX simulator
//   ```pqrun                       editable Power Query M query, runs in the Power Query simulator
//   ```pbimodel                    interactive Power BI Model view (JSON config, see lib/pbi/handoff.js)
//   ```pbireport                   interactive Power BI report page (JSON config, see lib/pbi/handoff.js)
//   ```pyrun                       Python notebook cell; cells of one lesson share variables (Pyodide);
//                                  ```pyrun error marks a cell that fails on purpose (Run all goes on)
//   ```diagram caption="..."     read-only figure written in Mermaid (:::kind, %% @pos), opens in the editor
//   ```mermaid                     editable Mermaid with a live drawing (diagram track)
//   ````solution                   collapsible worked solution (markdown inside;
//                                  use 4 backticks so it can contain code fences)

const CALLOUTS = {
  tip: { title: 'Mẹo', Icon: Lightbulb },
  note: { title: 'Ghi chú', Icon: Info },
  info: { title: 'Bối cảnh', Icon: Info },
  warning: { title: 'Cẩn thận', Icon: AlertTriangle },
  mistake: { title: 'Lỗi thường gặp', Icon: Bug },
  key: { title: 'Ý chính cần nhớ', Icon: KeyRound },
};

function Callout({ kind, body }) {
  const { title, Icon } = CALLOUTS[kind];
  // Optional custom title on the first line: "title: ..."
  let heading = title;
  let content = body;
  const m = body.match(/^title:\s*(.+)\n/);
  if (m) {
    heading = m[1];
    content = body.slice(m[0].length);
  }
  return (
    <aside className={`callout callout-${kind} not-prose`}>
      <p className="callout-title">
        <Icon size={17} /> {heading}
      </p>
      <Markdown source={content} compact />
    </aside>
  );
}

function Solution({ body }) {
  return (
    <details className="group rounded-2xl border border-card-border bg-card">
      <summary className="cursor-pointer list-none select-none px-4 py-3 min-h-12 flex items-center justify-between gap-3 font-semibold text-accent">
        <span>Xem lời giải</span>
        <span className="text-xs font-mono text-text-secondary group-open:hidden">mở</span>
        <span className="text-xs font-mono text-text-secondary hidden group-open:inline">đóng</span>
      </summary>
      <div className="px-4 pb-4 border-t border-card-border pt-4">
        <Markdown source={body} compact />
      </div>
    </details>
  );
}

function Heading({ level, node, children }) {
  const Tag = `h${level}`;
  const id = slugify(hastText(node));
  return <Tag id={id}>{children}</Tag>;
}

const components = {
  h2: (props) => <Heading level={2} {...props} />,
  h3: (props) => <Heading level={3} {...props} />,
  pre({ node }) {
    const codeEl = node.children.find((c) => c.tagName === 'code');
    const cls = (codeEl?.properties?.className || []).find((c) => String(c).startsWith('language-'));
    const lang = cls ? String(cls).slice('language-'.length) : '';
    const text = hastText(codeEl).replace(/\n$/, '');
    if (lang === 'quiz') return <Quiz raw={text} />;
    if (lang === 'solution') return <Solution body={text} />;
    if (lang === 'sqlrun') {
      return (
        <Suspense fallback={<CodeBlock code={text} lang="sql" />}>
          <SqlRunner body={text} />
        </Suspense>
      );
    }
    if (lang === 'daxrun') {
      return (
        <Suspense fallback={<CodeBlock code={text} lang="dax" />}>
          <DaxRunner body={text} />
        </Suspense>
      );
    }
    if (lang === 'pqrun') {
      return (
        <Suspense fallback={<CodeBlock code={text} lang="m" />}>
          <MRunner body={text} />
        </Suspense>
      );
    }
    if (lang === 'pbimodel') {
      return (
        <Suspense fallback={<p className="text-sm text-text-secondary my-5">Đang tải mô hình...</p>}>
          <ModelRunner body={text} />
        </Suspense>
      );
    }
    if (lang === 'pbireport') {
      return (
        <Suspense fallback={<p className="text-sm text-text-secondary my-5">Đang tải báo cáo...</p>}>
          <ReportRunner body={text} />
        </Suspense>
      );
    }
    if (lang === 'pyrun') {
      return (
        <Suspense fallback={<CodeBlock code={text} lang="python" />}>
          <PyRunner body={text} meta={codeEl?.data?.meta || ''} />
        </Suspense>
      );
    }
    if (lang === 'diagram' || lang === 'mermaid') {
      return (
        <Suspense fallback={<CodeBlock code={text} lang="mermaid" />}>
          <DiagramRunner lang={lang} body={text} meta={codeEl?.data?.meta || ''} />
        </Suspense>
      );
    }
    if (CALLOUTS[lang]) return <Callout kind={lang} body={text} />;
    // ```python title=dags/xom_orders.py
    const title = codeEl?.data?.meta?.match(/title=(\S+)/)?.[1];
    return <CodeBlock code={text} lang={lang} title={title} />;
  },
  a({ href, children }) {
    const external = /^https?:\/\//.test(href || '');
    return (
      <a href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
        {children}
      </a>
    );
  },
  table({ children }) {
    return (
      <div className="table-wrap">
        <table>{children}</table>
      </div>
    );
  },
};

export default function Markdown({ source, compact = false }) {
  return (
    <div className={compact ? 'prose-lesson prose-compact' : 'prose-lesson'}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {source}
      </ReactMarkdown>
    </div>
  );
}
