"use client";

import { useState } from "react";

type SearchResult = {
  id: string;
  url: string;
  title: string;
  avgRating: number;
  reviewCount: number;
};

export function SearchRecipes() {
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searched, setSearched] = useState(false);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const query = q.trim();
    if (query.length < 2) return;

    setLoading(true);
    setSearched(true);
    try {
      const res = await fetch(`/api/recipes/search?q=${encodeURIComponent(query)}`);
      const data = await res.json();
      setResults(data.results || []);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="mb-16">
      <h2 className="mb-4 font-serif text-2xl font-bold text-amber-950">
        Search Similar Recipes
      </h2>
      <form onSubmit={handleSearch} className="mb-4 flex gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Try: pasta, paneer, chocolate cake..."
          className="flex-1 rounded-lg border border-amber-200 bg-white px-3 py-2 text-amber-950 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
        />
        <button
          type="submit"
          disabled={loading || q.trim().length < 2}
          className="rounded-lg bg-amber-600 px-4 py-2 font-medium text-white hover:bg-amber-700 disabled:opacity-60"
        >
          {loading ? "Searching..." : "Search"}
        </button>
      </form>

      {searched && !loading && results.length === 0 && (
        <p className="text-sm text-amber-700">No similar recipes found yet.</p>
      )}

      {results.length > 0 && (
        <div className="space-y-3">
          {results.map((r) => (
            <a
              key={r.id}
              href={r.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block rounded-xl border border-amber-200/60 bg-white/80 p-4 transition hover:border-amber-300 hover:shadow"
            >
              <h4 className="font-medium text-amber-950">{r.title || r.url}</h4>
              <div className="mt-1 text-sm text-amber-700">
                ★ {r.avgRating.toFixed(1)} • {r.reviewCount} review
                {r.reviewCount === 1 ? "" : "s"}
              </div>
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
