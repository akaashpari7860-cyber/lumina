import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import type { Components } from "react-markdown";
import { isSafeLinkHref, isValidHttpsUrl } from "@/lib/validation";

interface MarkdownRendererProps {
  content: string;
}

const SANITIZE_SCHEMA = {
  ...defaultSchema,
  tagNames: (defaultSchema.tagNames || []).filter(
    (tag) => !["input", "iframe", "script", "style", "object", "embed"].includes(tag)
  ),
  attributes: {
    ...defaultSchema.attributes,
    a: ["href", "title"],
    img: ["src", "alt", "title"],
    code: [["className", /^language-[a-z0-9-]+$/i]],
  },
  protocols: {
    href: ["http", "https"],
    src: ["https"],
  },
};

const markdownComponents: Components = {
  a: ({ href, children, title }) => {
    if (!isSafeLinkHref(href)) {
      return <span>{children}</span>;
    }

    const isExternal = href?.startsWith("http://") || href?.startsWith("https://");
    return (
      <a
        href={href}
        title={title}
        rel="nofollow ugc noopener"
        target={isExternal ? "_blank" : undefined}
      >
        {children}
      </a>
    );
  },
  img: ({ src, alt, title }) => {
    if (typeof src !== "string" || !isValidHttpsUrl(src)) {
      return null;
    }
    return (
      // Markdown body images have arbitrary remote aspect ratios and user-provided URLs.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={alt || "Article illustration"}
        title={title}
        loading="lazy"
        decoding="async"
        className="my-6 max-h-[520px] w-full rounded-xl border border-stone-200 object-contain bg-stone-50"
      />
    );
  },
};

export function MarkdownRenderer({ content }: MarkdownRendererProps) {
  return (
    <div className="lumina-prose">
      <ReactMarkdown
        skipHtml
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[[rehypeSanitize, SANITIZE_SCHEMA]]}
        components={markdownComponents}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
