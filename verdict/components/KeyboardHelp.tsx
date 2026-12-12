"use client";

import { useRef } from "react";
import { Keyboard } from "lucide-react";

export function KeyboardHelp() {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        aria-label="Keyboard shortcuts"
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-medium border border-hairline-strong bg-surface text-ink-secondary hover:text-ink hover:bg-canvas transition-colors"
      >
        <Keyboard className="w-3.5 h-3.5" aria-hidden="true" />
        <span className="hidden sm:inline">Shortcuts</span>
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="keyboard-heading"
        className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-2xl border border-hairline bg-surface text-ink p-6 shadow-2xl backdrop:bg-ink/30"
      >
        <h2 id="keyboard-heading" className="text-lg font-semibold tracking-tight text-ink">
          Keyboard Shortcuts
        </h2>
        <dl className="mt-4 space-y-3 text-sm">
          <div className="flex items-center justify-between gap-4">
            <dd className="text-ink-secondary">Open Command Palette</dd>
            <dt className="font-mono text-xs px-2 py-1 rounded-md bg-canvas border border-hairline">Ctrl / ⌘ + K</dt>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dd className="text-ink-secondary">Run Integrity Audit</dd>
            <dt className="font-mono text-xs px-2 py-1 rounded-md bg-canvas border border-hairline">Ctrl / ⌘ + Enter</dt>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dd className="text-ink-secondary">Switch Artifact (1 to 5)</dd>
            <dt className="font-mono text-xs px-2 py-1 rounded-md bg-canvas border border-hairline">1 .. 5</dt>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dd className="text-ink-secondary">Close Dialog</dd>
            <dt className="font-mono text-xs px-2 py-1 rounded-md bg-canvas border border-hairline">Esc</dt>
          </div>
        </dl>
        <form method="dialog" className="mt-6 flex justify-end">
          <button className="rounded-full bg-ink text-surface px-4 py-1.5 text-xs font-medium hover:opacity-90 transition-opacity">
            Done
          </button>
        </form>
      </dialog>
    </>
  );
}
