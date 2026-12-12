"use client";

import React, { useMemo, useState } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { python } from "@codemirror/lang-python";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { EditorView } from "@codemirror/view";
import { tags } from "@lezer/highlight";
import { Check, Copy, Maximize2, Minimize2, WrapText } from "lucide-react";
import { toast } from "sonner";

interface CodeStudioEditorProps {
  id?: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  maxBytes?: number;
  minHeight?: string;
  error?: string;
}

const obsidianTheme = EditorView.theme(
  {
    "&": {
      backgroundColor: "#0b0c0e",
      color: "#f2efe9",
      fontFamily: "var(--font-mono), ui-monospace, monospace",
    },
    ".cm-content": {
      caretColor: "#d97736",
      padding: "12px 0",
    },
    ".cm-cursor, .cm-dropCursor": {
      borderLeftColor: "#d97736",
      borderLeftWidth: "2px",
    },
    "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection":
      {
        backgroundColor: "rgba(217, 119, 54, 0.22)",
      },
    ".cm-activeLine": {
      backgroundColor: "rgba(255, 255, 255, 0.03)",
    },
    ".cm-gutters": {
      backgroundColor: "#0e1013",
      color: "#6e6a63",
      borderRight: "1px solid rgba(242, 239, 233, 0.08)",
      paddingRight: "6px",
    },
    ".cm-activeLineGutter": {
      backgroundColor: "rgba(255, 255, 255, 0.04)",
      color: "#f2efe9",
    },
    ".cm-foldPlaceholder": {
      backgroundColor: "#1b1d22",
      border: "1px solid rgba(242, 239, 233, 0.14)",
      color: "#a6a198",
      borderRadius: "4px",
      padding: "0 4px",
    },
    ".cm-matchingBracket": {
      backgroundColor: "rgba(217, 119, 54, 0.25)",
      outline: "1px solid rgba(217, 119, 54, 0.6)",
    },
  },
  { dark: true }
);

const obsidianHighlight = HighlightStyle.define([
  { tag: tags.keyword, color: "#d97736", fontWeight: "500" },
  { tag: tags.operator, color: "#a6a198" },
  { tag: tags.string, color: "#34d399" },
  { tag: [tags.number, tags.bool, tags.null], color: "#fbbf24" },
  { tag: [tags.function(tags.variableName), tags.definition(tags.variableName)], color: "#f2efe9" },
  { tag: tags.comment, color: "#6e6a63", fontStyle: "italic" },
  { tag: tags.typeName, color: "#93c5fd" },
  { tag: tags.bracket, color: "#a6a198" },
]);

export function CodeStudioEditor({
  id,
  label,
  value,
  onChange,
  placeholder,
  maxBytes = 16_384,
  minHeight = "340px",
  error,
}: CodeStudioEditorProps) {
  const [wrap, setWrap] = useState(false);
  const [fontSize, setFontSize] = useState<12 | 13 | 14>(13);
  const [fullscreen, setFullscreen] = useState(false);
  const [copied, setCopied] = useState(false);

  const byteCount = useMemo(() => new TextEncoder().encode(value).length, [value]);
  const lineCount = useMemo(() => (value ? value.split("\n").length : 1), [value]);
  const byteRatio = Math.min(100, Math.round((byteCount / maxBytes) * 100));

  const extensions = useMemo(() => {
    const base = [
      python(),
      syntaxHighlighting(obsidianHighlight),
      EditorView.theme({
        "&": { fontSize: `${fontSize}px` },
      }),
    ];
    if (wrap) {
      base.push(EditorView.lineWrapping);
    }
    return base;
  }, [wrap, fontSize]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success(`Copied ${label}`);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error("Clipboard unavailable");
    }
  };

  return (
    <div
      className={
        fullscreen
          ? "fixed inset-3 z-50 flex flex-col rounded-2xl border border-hairline-strong bg-surface shadow-2xl overflow-hidden"
          : "flex flex-col rounded-2xl border border-hairline-strong bg-canvas overflow-hidden"
      }
    >
      {/* IDE Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline bg-surface-subtle px-3.5 py-2">
        <div className="flex items-center gap-3 min-w-0">
          <span id={id} className="font-display text-xs font-semibold text-ink truncate">
            {label}
          </span>
          <span className="font-mono text-xs text-ink-tertiary">Python 3</span>
          <span className="font-mono text-xs text-ink-tertiary tabular-nums">
            {lineCount}L
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="hidden sm:flex items-center gap-2 mr-2 font-mono text-xs text-ink-tertiary tabular-nums">
            <span>{byteCount}/{maxBytes}B</span>
            <div className="w-12 h-1.5 rounded-full bg-canvas overflow-hidden">
              <div
                className={`h-full w-full origin-left rounded-full transition-transform ${
                  byteRatio > 90 ? "bg-err-ink" : "bg-accent"
                }`}
                style={{ transform: `scaleX(${byteRatio / 100})` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => setFontSize((s) => (s === 12 ? 13 : s === 13 ? 14 : 12))}
            className="rounded-lg border border-hairline bg-surface px-2 py-1 font-mono text-xs text-ink-secondary hover:text-ink"
            title="Cycle font size"
          >
            {fontSize}px
          </button>

          <button
            type="button"
            onClick={() => setWrap((w) => !w)}
            aria-pressed={wrap}
            title="Toggle line wrapping"
            className={`rounded-lg border px-2 py-1 text-xs transition-colors ${
              wrap
                ? "border-accent/60 bg-accent/15 text-ink"
                : "border-hairline bg-surface text-ink-secondary hover:text-ink"
            }`}
          >
            <WrapText className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={handleCopy}
            title="Copy source"
            className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-surface px-2 py-1 text-xs text-ink-secondary hover:text-ink"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-ok-ink" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setFullscreen((f) => !f)}
            aria-label={fullscreen ? "Exit fullscreen editor" : "Expand fullscreen editor"}
            className="rounded-lg border border-hairline bg-surface p-1 text-ink-secondary hover:text-ink"
          >
            {fullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* CodeMirror Surface */}
      <div className={fullscreen ? "flex-1 overflow-auto" : "overflow-auto"}>
        <CodeMirror
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          theme={obsidianTheme}
          extensions={extensions}
          height={fullscreen ? "100%" : minHeight}
          basicSetup={{
            lineNumbers: true,
            highlightActiveLineGutter: true,
            foldGutter: true,
            bracketMatching: true,
            autocompletion: false,
            highlightActiveLine: true,
            indentOnInput: true,
          }}
        />
      </div>

      {error ? (
        <div className="border-t border-err-border bg-err-bg px-3.5 py-2 text-xs text-err-ink">
          {error}
        </div>
      ) : null}
    </div>
  );
}
