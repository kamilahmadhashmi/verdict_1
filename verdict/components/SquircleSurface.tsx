"use client";

import React, { useEffect, useRef, useState } from "react";
import { getSvgPath } from "figma-squircle";

interface SquircleSurfaceProps extends React.HTMLAttributes<HTMLDivElement> {
  cornerRadius?: number;
  cornerSmoothing?: number;
  children: React.ReactNode;
}

/**
 * Continuous superellipse squircle surface powered by `figma-squircle`.
 * Falls back gracefully to CSS `.squircle-outer` before measurement.
 */
export function SquircleSurface({
  cornerRadius = 22,
  cornerSmoothing = 0.8,
  className = "",
  style,
  children,
  ...rest
}: SquircleSurfaceProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [clipPath, setClipPath] = useState<string | undefined>(undefined);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const update = () => {
      const { width, height } = el.getBoundingClientRect();
      if (width > 0 && height > 0) {
        const path = getSvgPath({
          width,
          height,
          cornerRadius: Math.min(cornerRadius, width / 2, height / 2),
          cornerSmoothing,
        });
        setClipPath(`path('${path}')`);
      }
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [cornerRadius, cornerSmoothing]);

  return (
    <div
      ref={ref}
      className={`squircle-outer ${className}`}
      style={{
        ...style,
        clipPath,
      }}
      {...rest}
    >
      {children}
    </div>
  );
}
