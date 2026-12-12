"use client";

import React, { useEffect, useState } from "react";
import { Command } from "cmdk";
import {
  FileCode2,
  FileText,
  FlaskConical,
  GitBranch,
  LayoutPanelLeft,
  Play,
  RotateCcw,
  Search,
  ShieldAlert,
  Terminal,
} from "lucide-react";
import { DEMO_FIXTURES } from "@/fixtures";
import type { ArtifactTab } from "./ArtifactEditor";

export type StudioMode = "compose" | "topology" | "dossier";

interface CommandPaletteProps {
  onRunAudit: () => void;
  onSelectTab: (tab: ArtifactTab) => void;
  onSelectMode: (mode: StudioMode) => void;
  onLoadFixture: (key: string) => void;
  onExportJson: () => void;
  onExportMarkdown: () => void;
  hasReport: boolean;
  isAuditing: boolean;
}

export function CommandPalette({
  onRunAudit,
  onSelectTab,
  onSelectMode,
  onLoadFixture,
  onExportJson,
  onExportMarkdown,
  hasReport,
  isAuditing,
}: CommandPaletteProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
      if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open command palette (Ctrl+K)"
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border border-hairline-strong bg-surface text-ink-secondary hover:text-ink hover:bg-canvas transition-colors"
      >
        <Search className="w-3.5 h-3.5" aria-hidden="true" />
        <span className="hidden sm:inline">Search</span>
        <kbd className="text-xs font-mono text-ink-tertiary">⌘K</kbd>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open command palette (Ctrl+K)"
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border border-accent bg-accent text-ink"
      >
        <Search className="w-3.5 h-3.5" aria-hidden="true" />
        <span className="hidden sm:inline">Search</span>
      </button>

      <div
        className="fixed inset-0 z-50 bg-ink/25 backdrop-blur-sm flex items-start justify-center pt-[14vh] px-4"
        onClick={() => setOpen(false)}
      >
        <div
          className="w-full max-w-lg rounded-2xl bg-surface border border-hairline shadow-2xl text-ink overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <Command label="VERDICT Command Palette">
            <div className="flex items-center gap-2.5 border-b border-hairline px-4 py-3">
              <Terminal className="w-4 h-4 text-ink-tertiary shrink-0" aria-hidden="true" />
              <Command.Input
                autoFocus
                placeholder="Jump to studio stage, artifact, fixture, or run audit..."
                className="w-full bg-transparent text-sm text-ink placeholder:text-ink-tertiary focus:outline-none"
              />
            </div>

            <Command.List className="max-h-80 overflow-y-auto p-2 space-y-2 text-xs">
              <Command.Empty className="py-6 text-center text-ink-tertiary font-mono">
                No matching command.
              </Command.Empty>

              <Command.Group heading="Studio Stage" className="text-ink-tertiary font-medium px-2 py-1">
                <Command.Item
                  onSelect={() => {
                    setOpen(false);
                    onSelectMode("compose");
                  }}
                  className="flex items-center gap-2 px-2.5 py-2 rounded-lg cursor-pointer text-ink aria-selected:bg-canvas"
                >
                  <LayoutPanelLeft className="w-3.5 h-3.5 text-ink-secondary" aria-hidden="true" />
                  <span>Switch to Compose Stage</span>
                </Command.Item>
                <Command.Item
                  onSelect={() => {
                    setOpen(false);
                    onSelectMode("topology");
                  }}
                  className="flex items-center gap-2 px-2.5 py-2 rounded-lg cursor-pointer text-ink aria-selected:bg-canvas"
                >
                  <GitBranch className="w-3.5 h-3.5 text-ink-secondary" aria-hidden="true" />
                  <span>Switch to Integrity Map</span>
                </Command.Item>
                <Command.Item
                  onSelect={() => {
                    setOpen(false);
                    onSelectMode("dossier");
                  }}
                  className="flex items-center gap-2 px-2.5 py-2 rounded-lg cursor-pointer text-ink aria-selected:bg-canvas"
                >
                  <FileText className="w-3.5 h-3.5 text-ink-secondary" aria-hidden="true" />
                  <span>Switch to Verdict Dossier</span>
                </Command.Item>
              </Command.Group>

              <Command.Group heading="Audit Actions" className="text-ink-tertiary font-medium px-2 py-1">
                <Command.Item
                  disabled={isAuditing}
                  onSelect={() => {
                    setOpen(false);
                    onRunAudit();
                  }}
                  className="flex items-center gap-2 px-2.5 py-2 rounded-lg cursor-pointer text-ink aria-selected:bg-canvas"
                >
                  <Play className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                  <span>{isAuditing ? "Audit in progress..." : "Run Integrity Audit"}</span>
                </Command.Item>

                {hasReport && (
                  <>
                    <Command.Item
                      onSelect={() => {
                        setOpen(false);
                        onExportJson();
                      }}
                      className="flex items-center gap-2 px-2.5 py-2 rounded-lg cursor-pointer text-ink aria-selected:bg-canvas"
                    >
                      <FileCode2 className="w-3.5 h-3.5 text-ink-secondary" aria-hidden="true" />
                      <span>Export Audit Report (JSON)</span>
                    </Command.Item>
                    <Command.Item
                      onSelect={() => {
                        setOpen(false);
                        onExportMarkdown();
                      }}
                      className="flex items-center gap-2 px-2.5 py-2 rounded-lg cursor-pointer text-ink aria-selected:bg-canvas"
                    >
                      <FileText className="w-3.5 h-3.5 text-ink-secondary" aria-hidden="true" />
                      <span>Export Audit Report (Markdown)</span>
                    </Command.Item>
                  </>
                )}
              </Command.Group>

              <Command.Group heading="Jump to Artifact" className="text-ink-tertiary font-medium px-2 py-1">
                {(
                  [
                    ["statement", "Statement & Constraints"],
                    ["referenceCode", "Reference Code"],
                    ["editorial", "Editorial"],
                    ["tests", "Samples & Tests"],
                    ["candidate", "Candidate & Oracle"],
                  ] as const
                ).map(([tab, label]) => (
                  <Command.Item
                    key={tab}
                    onSelect={() => {
                      setOpen(false);
                      onSelectMode("compose");
                      onSelectTab(tab);
                    }}
                    className="flex items-center gap-2 px-2.5 py-2 rounded-lg cursor-pointer text-ink aria-selected:bg-canvas"
                  >
                    <FlaskConical className="w-3.5 h-3.5 text-ink-secondary" aria-hidden="true" />
                    <span>{label}</span>
                  </Command.Item>
                ))}
              </Command.Group>

              <Command.Group heading="Load Fixture" className="text-ink-tertiary font-medium px-2 py-1">
                {Object.entries(DEMO_FIXTURES).map(([key, item]) => (
                  <Command.Item
                    key={key}
                    disabled={isAuditing}
                    onSelect={() => {
                      setOpen(false);
                      onLoadFixture(key);
                    }}
                    className="flex items-center gap-2 px-2.5 py-2 rounded-lg cursor-pointer text-ink aria-selected:bg-canvas"
                  >
                    {key.includes("defective") ? (
                      <ShieldAlert className="w-3.5 h-3.5 text-err-ink" aria-hidden="true" />
                    ) : (
                      <RotateCcw className="w-3.5 h-3.5 text-ink-secondary" aria-hidden="true" />
                    )}
                    <span>{item.label}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            </Command.List>
          </Command>
        </div>
      </div>
    </>
  );
}
