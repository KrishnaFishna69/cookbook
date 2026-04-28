"use client";

import { useRef } from "react";
import { formatRating } from "@/lib/rating";

function StarGlyphs({ value }: { value: number }) {
  const v = Math.min(5, Math.max(0, value));
  return (
    <div className="flex">
      {[1, 2, 3, 4, 5].map((i) => {
        const full = v >= i;
        const half = !full && v >= i - 0.5;
        return (
          <span key={i} className="relative inline-block w-[1.05em] text-center">
            <span className="text-amber-200">★</span>
            <span
              className="absolute left-0 top-0 overflow-hidden text-amber-500"
              style={{ width: full ? "100%" : half ? "50%" : "0%" }}
            >
              ★
            </span>
          </span>
        );
      })}
    </div>
  );
}

export function StarRating({
  value,
  onChange,
  readonly = false,
}: {
  value: number;
  onChange?: (rating: number) => void;
  readonly?: boolean;
}) {
  const barRef = useRef<HTMLDivElement>(null);

  function pickFromPointer(clientX: number) {
    const el = barRef.current;
    if (!el || !onChange) return;
    const rect = el.getBoundingClientRect();
    const x = Math.min(Math.max(0, clientX - rect.left), rect.width);
    const step = Math.round((x / rect.width) * 10) / 2;
    onChange(Math.min(5, Math.max(0, step)));
  }

  if (readonly) {
    return (
      <div className="flex items-center gap-1.5 text-xl leading-none" title={`${formatRating(value)} / 5`}>
        <StarGlyphs value={value} />
        {value > 0 && (
          <span className="text-sm font-medium text-amber-800">{formatRating(value)}</span>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <div
        ref={barRef}
        role="slider"
        aria-valuemin={0}
        aria-valuemax={5}
        aria-valuenow={value}
        tabIndex={0}
        className="inline-block cursor-pointer select-none rounded-lg p-1 outline-none ring-amber-400 focus-visible:ring-2"
        onClick={(e) => pickFromPointer(e.clientX)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") onChange?.(Math.min(5, value + 0.5));
          if (e.key === "ArrowLeft") onChange?.(Math.max(0, value - 0.5));
        }}
      >
        <StarGlyphs value={value} />
      </div>
      <p className="text-xs text-amber-700">
        Tap along the stars for half stars (0–5). Current: {formatRating(value)} / 5
      </p>
    </div>
  );
}
