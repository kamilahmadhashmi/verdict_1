"use client";

import React from "react";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";

interface MathDocumentProps {
  content: string;
  emptyMessage?: string;
}

export function MathDocument({
  content,
  emptyMessage = "Nothing written yet.",
}: MathDocumentProps) {
  if (!content.trim()) {
    return <p className="text-xs italic text-ink-tertiary">{emptyMessage}</p>;
  }

  return (
    <div className="space-y-3 text-sm text-ink leading-relaxed [&_h1]:font-display [&_h1]:text-xl [&_h1]:font-semibold [&_h1]:text-ink [&_h2]:font-display [&_h2]:text-base [&_h2]:font-semibold [&_h2]:text-ink [&_h2]:pt-2 [&_h3]:font-display [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:text-ink [&_p]:text-ink-secondary [&_strong]:text-ink [&_code]:font-mono [&_code]:text-xs [&_code]:bg-surface-subtle [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_pre]:rounded-xl [&_pre]:border [&_pre]:border-hairline [&_pre]:bg-canvas [&_pre]:p-3 [&_pre]:overflow-x-auto [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_ul]:text-ink-secondary [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:space-y-1 [&_ol]:text-ink-secondary [&_blockquote]:border-l-2 [&_blockquote]:border-accent [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:text-ink-secondary">
      <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
        {content}
      </ReactMarkdown>
    </div>
  );
}
