"use client";

import React from "react";
import type { ProblemPackage } from "@/lib/contracts";
import { CodeStudioEditor } from "../CodeStudioEditor";

interface ReferenceWorkspaceProps {
  pkg: ProblemPackage;
  onChange: (updater: (prev: ProblemPackage) => ProblemPackage) => void;
  fieldErrors: Record<string, string>;
}

export function ReferenceWorkspace({
  pkg,
  onChange,
  fieldErrors,
}: ReferenceWorkspaceProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="font-display text-lg font-semibold tracking-tight text-ink">
            Reference Implementation
          </h2>
          <p className="text-xs text-ink-secondary mt-0.5">
            Authorial solution executed against samples and differential suites in Judge0.
          </p>
        </div>
        {pkg.intendedComplexity ? (
          <span className="font-mono text-xs text-ink-secondary">
            Target: {pkg.intendedComplexity}
          </span>
        ) : null}
      </div>

      <CodeStudioEditor
        id="pkg-code-label"
        label="reference_solution.py"
        value={pkg.referenceCode}
        onChange={(next) => onChange((p) => ({ ...p, referenceCode: next }))}
        minHeight="380px"
        error={fieldErrors.referenceCode}
      />
    </div>
  );
}
