"use client";

import { useEffect, useState } from "react";

type RecipeWithStats = {
  id: string;
  url: string;
  title: string;
  avgRating: number;
  reviewCount: number;
};

export function FeaturedRecipes() {
  const [data, setData] = useState<{
    topRated: RecipeWithStats[];
    mostReviewed: RecipeWithStats[];
  } | null>(null);

  useEffect(() => {
    fetch("/api/recipes/featured")
      .then((r) => r.json())
      .then(setData)
      .catch(() => setData({ topRated: [], mostReviewed: [] }));
  }, []);

  if (!data) return null;
  const hasAny = data.topRated.length > 0 || data.mostReviewed.length > 0;
  if (!hasAny) return null;

  function RecipeCard({ r }: { r: RecipeWithStats }) {
    const displayTitle =
      r.title ||
      (() => {
        try {
          return new URL(r.url).hostname.replace("www.", "");
        } catch {
          return r.url;
        }
      })();
    return (
      <a
        href={r.url}
        target="_blank"
        rel="noopener noreferrer"
        className="block rounded-xl border border-amber-200/60 bg-white/80 p-4 transition hover:border-amber-300 hover:shadow"
      >
        <h4 className="truncate font-medium text-amber-950">{displayTitle}</h4>
        <div className="mt-2 flex items-center gap-3 text-sm text-amber-700">
          <span>★ {r.avgRating.toFixed(1)}</span>
          <span>{r.reviewCount} review{r.reviewCount !== 1 ? "s" : ""}</span>
        </div>
      </a>
    );
  }

  return (
    <section>
      <h2 className="mb-6 font-serif text-2xl font-bold text-amber-950">
        Community favorites
      </h2>
      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <h3 className="mb-3 text-sm font-medium uppercase tracking-wide text-amber-600">
            Highest rated
          </h3>
          <div className="space-y-3">
            {data.topRated.slice(0, 4).map((r) => (
              <RecipeCard key={r.id} r={r} />
            ))}
          </div>
        </div>
        <div>
          <h3 className="mb-3 text-sm font-medium uppercase tracking-wide text-amber-600">
            Most reviewed
          </h3>
          <div className="space-y-3">
            {data.mostReviewed.slice(0, 4).map((r) => (
              <RecipeCard key={r.id} r={r} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
