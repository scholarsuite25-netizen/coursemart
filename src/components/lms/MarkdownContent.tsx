import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface MarkdownContentProps {
  content: string;
  className?: string;
  variant?: 'dark' | 'light';
  hideQuizSpoiler?: boolean;
}

export function slugifyMarkdownHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

function extractNodeText(node: React.ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractNodeText).join('');
  if (React.isValidElement(node)) {
    const props = node.props as { children?: React.ReactNode };
    return extractNodeText(props.children);
  }
  return '';
}

function CodeBlockWithCopy({
  children,
  isLight,
}: {
  children: React.ReactNode;
  isLight: boolean;
}) {
  const [copied, setCopied] = useState(false);

  let languageLabel = 'CODE';
  let rawCode = '';
  if (React.isValidElement(children)) {
    const props = children.props as { className?: string; children?: React.ReactNode };
    const match = /language-([a-z0-9_-]+)/i.exec(props.className || '');
    if (match?.[1]) languageLabel = match[1].toUpperCase();
    rawCode = extractNodeText(props.children).replace(/\n$/, '');
  } else {
    rawCode = extractNodeText(children).replace(/\n$/, '');
  }

  const handleCopy = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard && rawCode) {
      navigator.clipboard.writeText(rawCode).catch(() => {});
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div
      className={`my-4 rounded-xl overflow-hidden border ${
        isLight ? 'bg-slate-900 border-slate-300' : 'bg-[#060e1a] border-[#233554]'
      }`}
    >
      <div className="flex items-center justify-between px-3.5 py-1.5 bg-[#0f1c33] border-b border-[#233554] text-[11px] font-mono">
        <span className="font-bold text-[#f5c451] tracking-wider">{languageLabel}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="px-2 py-0.5 rounded border border-slate-600 text-slate-200 hover:bg-slate-800 hover:text-white cursor-pointer"
        >
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 text-xs sm:text-sm font-mono text-emerald-300 leading-relaxed m-0">
        {children}
      </pre>
    </div>
  );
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

function prepareLessonMarkdown(raw: string, hideQuizSpoiler: boolean): string {
  let out = sanitizeMarkdownInput(raw || '');
  if (hideQuizSpoiler) {
    out = out.replace(
      /^\s*[-*]?\s*\*{0,2}Correct answer:\*{0,2}[^\n]*$/gim,
      '_Complete the 5-question module quiz to check your answer and unlock the next section._'
    );
  }
  // Convert inline "Copy-ready implementation/diagnostic prompt:" paragraphs into fenced prompt blocks with 1-click Copy
  out = out.replace(
    /^(Copy-ready (?:implementation|diagnostic) prompt:\s*)([^\n`][^\n]+)$/gim,
    (_m, label: string, body: string) => `**${label.trim()}**\n\n\`\`\`prompt\n${body.trim()}\n\`\`\``
  );
  return out;
}

export const MarkdownContent: React.FC<MarkdownContentProps> = ({
  content,
  className = '',
  variant = 'dark',
  hideQuizSpoiler = false,
}) => {
  const safeContent = prepareLessonMarkdown(content, hideQuizSpoiler);
  const isLight = variant === 'light';
  return (
    <div
      className={`dwc-markdown space-y-4 ${
        isLight ? 'text-slate-800' : 'text-slate-200'
      } text-sm sm:text-base leading-relaxed ${className}`}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        urlTransform={sanitizeMarkdownUrl}
        components={{
          h1: ({ children }) => (
            <h1
              className={`font-display text-xl sm:text-2xl font-black tracking-tight mt-2 mb-3 ${
                isLight ? 'text-slate-900' : 'text-white'
              }`}
            >
              {children}
            </h1>
          ),
          h2: ({ children }) => {
            const id = slugifyMarkdownHeading(extractNodeText(children));
            return (
              <h2
                id={id || undefined}
                className={`font-display text-lg sm:text-xl font-bold border-b pb-1.5 mt-6 mb-3 scroll-mt-20 ${
                  isLight
                    ? 'text-[#0a192f] border-slate-200'
                    : 'text-[#f5c451] border-[#233554]'
                }`}
              >
                {children}
              </h2>
            );
          },
          h3: ({ children }) => {
            const id = slugifyMarkdownHeading(extractNodeText(children));
            return (
              <h3
                id={id || undefined}
                className={`font-display text-base sm:text-lg font-bold mt-5 mb-2 scroll-mt-20 ${
                  isLight ? 'text-slate-900' : 'text-white'
                }`}
              >
                {children}
              </h3>
            );
          },
          h4: ({ children }) => (
            <h4
              className={`font-display text-sm sm:text-base font-bold mt-4 mb-1.5 ${
                isLight ? 'text-slate-800' : 'text-slate-100'
              }`}
            >
              {children}
            </h4>
          ),
          p: ({ children }) => (
            <p className={`${isLight ? 'text-slate-700' : 'text-slate-200'} leading-relaxed`}>
              {children}
            </p>
          ),
          ul: ({ children }) => (
            <ul
              className={`list-disc pl-5 space-y-1.5 ${
                isLight ? 'text-slate-700' : 'text-slate-200'
              }`}
            >
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol
              className={`list-decimal pl-5 space-y-1.5 ${
                isLight ? 'text-slate-700' : 'text-slate-200'
              }`}
            >
              {children}
            </ol>
          ),
          li: ({ children }) => <li className="leading-relaxed">{children}</li>,
          blockquote: ({ children }) => (
            <blockquote
              className={`border-l-4 border-[#d4af37] px-4 py-2.5 rounded-r-lg italic my-4 ${
                isLight
                  ? 'bg-amber-50/70 text-slate-800'
                  : 'bg-[#112240]/80 text-slate-200'
              }`}
            >
              {children}
            </blockquote>
          ),
          hr: () => (
            <hr
              className={`my-6 border-0 border-t ${
                isLight ? 'border-slate-200' : 'border-[#233554]'
              }`}
            />
          ),
          a: ({ href, children }) => {
            const safeHref = sanitizeMarkdownUrl(href || '');
            return (
              <a
                href={safeHref}
                target="_blank"
                rel="noopener noreferrer"
                className={`underline underline-offset-2 break-words ${
                  isLight
                    ? 'text-[#0a192f] hover:text-indigo-700 font-medium'
                    : 'text-[#f5c451] hover:text-amber-300'
                }`}
              >
                {children}
              </a>
            );
          },
          table: ({ children }) => (
            <div
              className={`overflow-x-auto my-4 rounded-lg border ${
                isLight ? 'border-slate-200' : 'border-[#263d66]'
              }`}
            >
              <table
                className={`min-w-full divide-y text-xs sm:text-sm text-left ${
                  isLight ? 'divide-slate-200' : 'divide-[#263d66]'
                }`}
              >
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead
              className={`font-bold uppercase tracking-wider text-[11px] ${
                isLight
                  ? 'bg-slate-100 text-slate-900'
                  : 'bg-[#112240] text-[#f5c451]'
              }`}
            >
              {children}
            </thead>
          ),
          tbody: ({ children }) => (
            <tbody
              className={`divide-y ${
                isLight ? 'divide-slate-200 bg-white' : 'divide-[#1d3154] bg-[#0a1629]'
              }`}
            >
              {children}
            </tbody>
          ),
          tr: ({ children }) => (
            <tr className={isLight ? 'hover:bg-slate-50' : 'hover:bg-[#112240]/50'}>
              {children}
            </tr>
          ),
          th: ({ children }) => <th className="px-3.5 py-2.5 whitespace-nowrap">{children}</th>,
          td: ({ children }) => (
            <td
              className={`px-3.5 py-2.5 align-top ${
                isLight ? 'text-slate-700' : 'text-slate-200'
              }`}
            >
              {children}
            </td>
          ),
          pre: ({ children }) => <CodeBlockWithCopy isLight={isLight}>{children}</CodeBlockWithCopy>,
          code: ({ className: codeClassName, children }) => {
            const text = String(children ?? '');
            const isBlock = Boolean(
              (codeClassName && codeClassName.startsWith('language-')) || text.includes('\n')
            );
            if (isBlock) {
              return <code className={codeClassName}>{children}</code>;
            }
            return (
              <code
                className={`px-1.5 py-0.5 rounded font-mono text-[0.85em] ${
                  isLight
                    ? 'bg-slate-100 text-[#0a192f]'
                    : 'bg-[#112240] text-[#f5c451]'
                }`}
              >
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
