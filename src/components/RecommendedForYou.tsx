"use client";

import { useEffect, useState } from "react";

import { formatRating } from "@/lib/rating";

type Recommendation = {
  id: string;
  title: string;
  url: string;
  score: number;
  avgRating: number;
  reviewCount: number;
  semanticBoost: number;
  reason: string;
};

export function RecommendedForYou() {
  const [items, setItems] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/recommendations")
      .then(async (r) => {
        if (!r.ok) return [];
        const data = await r.json();
        return data.results || [];
      })
      .then((res) => setItems(res))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="rounded-xl border border-amber-200 bg-white/80 p-4">
        <p className="text-sm text-amber-700">Loading recommendations…</p>
      </div>
    );
  }

  if (items.length === 0) return null;

  return (
    <section className="mb-6">
      <h2 className="mb-3 font-serif text-xl font-bold text-amber-950">
        You might enjoy
      </h2>
      <div className="grid gap-3 md:grid-cols-2">
        {items.map((r) => (
          <a
            key={r.id}
            href={r.url}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl border border-amber-200/60 bg-white/90 p-4 transition hover:border-amber-300 hover:shadow"
            title={r.reason}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-amber-950">
                  {r.title || r.url}
                </p>
                <p className="mt-1 text-sm text-amber-700">
                  ★ {formatRating(r.avgRating)} avg • {r.reviewCount} review
                  {r.reviewCount !== 1 ? "s" : ""}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-lg font-semibold text-amber-800">
                  {Math.round(r.score * 100)}
                  <span className="text-sm font-normal text-amber-600">
                    /100
                  </span>
                </p>
              </div>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}

