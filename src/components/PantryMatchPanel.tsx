"use client";

import { useState } from "react";
import { formatRating } from "@/lib/rating";

type Result = {
  id: string;
  title: string;
  url: string;
  matchScore: number;
  matchedCount: number;
  totalIngredients: number;
  missingIngredients: string[];
  avgRating: number;
  reviewCount: number;
  coverage: number;
  rankScore: number;
};

export function PantryMatchPanel() {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState<Result[]>([]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const ingredients = text
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (ingredients.length === 0) {
      setError("Add at least one ingredient (comma or new line).");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/recipes/pantry-match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ingredients }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Request failed");
      }
      setResults(data.results || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setResults([]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="pantry"
            className="mb-1 block text-sm font-medium text-amber-900"
          >
            Your ingredients
          </label>
          <textarea
            id="pantry"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={6}
            placeholder={"e.g. chicken breast\ngarlic\nlemon\nolive oil"}
            className="w-full rounded-xl border border-amber-200 bg-white px-3 py-2 text-amber-950 placeholder:text-amber-400 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
          />
          <p className="mt-1 text-xs text-amber-600">
            One per line or comma-separated. Matching uses fuzzy ingredient
            overlap; install{" "}
            <code className="rounded bg-amber-100 px-1">requirements-pantry.txt</code>{" "}
            for stronger matching + TF–IDF ranking.
          </p>
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-amber-700 px-5 py-2.5 font-medium text-white hover:bg-amber-800 disabled:opacity-60"
        >
          {loading ? "Matching…" : "Find recipes"}
        </button>
      </form>

      {results.length > 0 && (
        <div className="mt-10 space-y-4">
          <h2 className="font-serif text-xl font-bold text-amber-950">
            Best matches
          </h2>
          <p className="text-sm text-amber-700">
            <span className="font-medium text-amber-900">Match score</span> is
            roughly &quot;out of 10&quot; for how much of the recipe&apos;s
            ingredient list you cover. High ratings and more reviews lift recipes
            in the list when coverage is close.
          </p>
          <ul className="space-y-3">
            {results.map((r) => (
              <li
                key={r.id}
                className="rounded-xl border border-amber-200/80 bg-white/90 p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-amber-950 hover:underline"
                    >
                      {r.title || r.url}
                    </a>
                    <p className="mt-1 text-sm text-amber-700">
                      ★ {formatRating(r.avgRating)} avg · {r.reviewCount} reviews
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold tabular-nums text-amber-800">
                      {r.matchScore}
                      <span className="text-base font-normal text-amber-600">/10</span>
                    </p>
                    <p className="text-xs text-amber-600">
                      {r.matchedCount}/{r.totalIngredients} ingredients
                      matched
                    </p>
                  </div>
                </div>
                {r.missingIngredients.length > 0 && (
                  <p className="mt-2 text-xs text-amber-700">
                    <span className="font-medium">Still need:</span>{" "}
                    {r.missingIngredients.slice(0, 6).join(", ")}
                    {r.missingIngredients.length > 6 ? "…" : ""}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
