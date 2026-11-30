import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface MarkdownContentProps {
  content: string;
  className?: string;
}

function sanitizeMarkdownUrl(url: string): string {
  const trimmed = (url || '').trim();
  if (!trimmed) return '#';
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('http://') ||
    lower.startsWith('https://') ||
    lower.startsWith('mailto:') ||
    lower.startsWith('#') ||
    lower.startsWith('/')
  ) {
    return trimmed;
  }
  return '#';
}

function sanitizeMarkdownInput(raw: string): string {
  // Strip raw <script> blocks and inline HTML tags containing event handlers (e.g. onerror=, onclick=)
  // while preserving fenced code blocks intact.
  const segments = raw.split(/(```[\s\S]*?```)/g);
  return segments
    .map((seg, idx) => {
      if (idx % 2 === 1) return seg;
      return seg
        .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
        .replace(/<[^>]*\bon\w+\s*=[^>]*>/gi, '')
        .replace(/<\/?(?:script|iframe|object|embed|style)\b[^>]*>/gi, '');
    })
    .join('');
}

export const MarkdownContent: React.FC<MarkdownContentProps> = ({
  content,
  className = '',
}) => {
  const safeContent = sanitizeMarkdownInput(content || '');
  return (
    <div className={`dwc-markdown space-y-4 text-slate-200 text-sm sm:text-base leading-relaxed ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        urlTransform={sanitizeMarkdownUrl}
        components={{
          h1: ({ children }) => (
            <h1 className="font-display text-xl sm:text-2xl font-black text-white tracking-tight mt-2 mb-3">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#f5c451] border-b border-[#233554] pb-1.5 mt-6 mb-3">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="font-display text-base sm:text-lg font-bold text-white mt-5 mb-2">
              {children}
            </h3>
          ),
          h4: ({ children }) => (
            <h4 className="font-display text-sm sm:text-base font-bold text-slate-100 mt-4 mb-1.5">
              {children}
            </h4>
          ),
          p: ({ children }) => (
            <p className="text-slate-200 leading-relaxed">{children}</p>
          ),
          ul: ({ children }) => (
            <ul className="list-disc pl-5 space-y-1.5 text-slate-200">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal pl-5 space-y-1.5 text-slate-200">{children}</ol>
          ),
          li: ({ children }) => <li className="leading-relaxed">{children}</li>,
          blockquote: ({ children }) => (
            <blockquote className="border-l-4 border-[#d4af37] bg-[#112240]/80 px-4 py-2.5 rounded-r-lg text-slate-200 italic my-4">
              {children}
            </blockquote>
          ),
          hr: () => <hr />,
          a: ({ href, children }) => {
            const safeHref = sanitizeMarkdownUrl(href || '');
            return (
              <a
                href={safeHref}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#f5c451] underline underline-offset-2 hover:text-amber-300 break-words"
              >
                {children}
              </a>
            );
          },
          table: ({ children }) => (
            <div className="overflow-x-auto my-4 rounded-lg border border-[#263d66]">
              <table className="min-w-full divide-y divide-[#263d66] text-xs sm:text-sm text-left">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-[#112240] text-[#f5c451] font-bold uppercase tracking-wider text-[11px]">
              {children}
            </thead>
          ),
          tbody: ({ children }) => (
            <tbody className="divide-y divide-[#1d3154] bg-[#0a1629]">{children}</tbody>
          ),
          tr: ({ children }) => <tr className="hover:bg-[#112240]/50">{children}</tr>,
          th: ({ children }) => <th className="px-3.5 py-2.5 whitespace-nowrap">{children}</th>,
          td: ({ children }) => <td className="px-3.5 py-2.5 text-slate-200 align-top">{children}</td>,
          pre: ({ children }) => (
            <pre className="overflow-x-auto rounded-xl bg-[#060e1a] border border-[#233554] p-4 text-xs sm:text-sm font-mono text-emerald-300 my-4 leading-relaxed">
              {children}
            </pre>
          ),
          code: ({ className: codeClassName, children }) => {
            const text = String(children ?? '');
            const isBlock = Boolean(
              (codeClassName && codeClassName.startsWith('language-')) || text.includes('\n')
            );
            if (isBlock) {
              return <code className={codeClassName}>{children}</code>;
            }
            return (
              <code className="bg-[#112240] text-[#f5c451] px-1.5 py-0.5 rounded font-mono text-[0.85em]">
                {children}
              </code>
            );
          },
        }}
      >
        {safeContent}
      </ReactMarkdown>
    </div>
  );
};
