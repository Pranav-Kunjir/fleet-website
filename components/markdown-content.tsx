import ReactMarkdown, { type Components } from "react-markdown";

/**
 * Dark-theme Markdown renderer shared by the dashboard Live Preview and the
 * public event pages. Raw HTML is not enabled, so stored Markdown cannot inject
 * markup, and images are rendered as plain links (never fetched).
 */
export const markdownComponents: Components = {
  h1: ({ children }) => (
    <h1 className="mb-2 mt-4 text-2xl font-bold text-white first:mt-0">
      {children}
    </h1>
  ),
  h2: ({ children }) => (
    <h2 className="mb-2 mt-4 text-xl font-semibold text-white first:mt-0">
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3 className="mb-1.5 mt-3 text-base font-semibold text-white first:mt-0">
      {children}
    </h3>
  ),
  h4: ({ children }) => (
    <h4 className="mb-1 mt-3 text-sm font-semibold uppercase tracking-wide text-white first:mt-0">
      {children}
    </h4>
  ),
  p: ({ children }) => (
    <p className="mb-3 leading-relaxed text-white/80 last:mb-0">{children}</p>
  ),
  ul: ({ children }) => (
    <ul className="mb-3 list-disc space-y-1 pl-5 text-white/80 last:mb-0">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="mb-3 list-decimal space-y-1 pl-5 text-white/80 last:mb-0">
      {children}
    </ol>
  ),
  li: ({ children }) => <li className="leading-relaxed">{children}</li>,
  strong: ({ children }) => (
    <strong className="font-semibold text-white">{children}</strong>
  ),
  em: ({ children }) => <em className="italic">{children}</em>,
  del: ({ children }) => <del className="text-white/50">{children}</del>,
  a: ({ href, children }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-[color:var(--md-accent,#FF4438)] underline underline-offset-2 hover:text-white"
    >
      {children}
    </a>
  ),
  blockquote: ({ children }) => (
    <blockquote className="mb-3 border-l-2 border-[color:var(--md-accent,#FF4438)] pl-3 italic text-white/70 last:mb-0 [&>p]:mb-0">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="my-4 border-white/10" />,
  pre: ({ children }) => (
    <pre className="mb-3 overflow-x-auto rounded-lg bg-white/5 p-3 text-[13px] leading-relaxed text-white/85 ring-1 ring-white/10 last:mb-0">
      {children}
    </pre>
  ),
  code: ({ children }) => (
    <code className="font-mono text-[0.9em] text-[color:var(--md-accent,#FF4438)]">{children}</code>
  ),
  table: ({ children }) => (
    <div className="mb-3 overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">
        {children}
      </table>
    </div>
  ),
  th: ({ children }) => (
    <th className="border border-white/10 bg-white/5 px-2 py-1 text-xs font-semibold uppercase tracking-wide text-white/70">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="border border-white/10 px-2 py-1 text-white/80">
      {children}
    </td>
  ),
  // Never load remote images inside rendered Markdown — render them as links.
  img: ({ src, alt }) =>
    typeof src === "string" ? (
      <a
        href={src}
        target="_blank"
        rel="noopener noreferrer"
        className="text-[color:var(--md-accent,#FF4438)] underline underline-offset-2 hover:text-white"
      >
        {alt || src}
      </a>
    ) : null,
};

export function MarkdownContent({
  children,
  className = "text-sm",
}: {
  children: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <ReactMarkdown components={markdownComponents}>{children}</ReactMarkdown>
    </div>
  );
}

