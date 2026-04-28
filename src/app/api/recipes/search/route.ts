import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function includesAny(haystack: string, terms: string[]) {
  const lower = haystack.toLowerCase();
  return terms.some((t) => lower.includes(t));
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") || "").trim();
  if (query.length < 2) {
    return NextResponse.json({ results: [] });
  }

  const terms = query
    .toLowerCase()
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean);

  const recipes = await prisma.recipe.findMany({
    include: { reviews: true },
  });

  const scored = recipes
    .map((r) => {
      const ingredients = r.ingredientsJson ? String(r.ingredientsJson) : "";
      const haystack = [r.title, r.scrapedTitle, r.url, ingredients]
        .filter(Boolean)
        .join(" ");
      const matches = includesAny(haystack, terms);
      if (!matches || r.reviews.length === 0) return null;
      const avgRating =
        r.reviews.reduce((sum, rev) => sum + rev.rating, 0) / r.reviews.length;
      const reviewCount = r.reviews.length;
      const relevance = terms.reduce(
        (acc, term) => (haystack.toLowerCase().includes(term) ? acc + 1 : acc),
        0
      );
      // prioritize relevance, then quality/community confidence
      const rankScore = relevance * 100 + avgRating * 10 + reviewCount;
      return {
        id: r.id,
        url: r.url,
        title: r.title || r.scrapedTitle || "",
        avgRating: Math.round(avgRating * 10) / 10,
        reviewCount,
        rankScore,
      };
    })
    .filter(Boolean)
    .sort((a, b) => (b?.rankScore || 0) - (a?.rankScore || 0))
    .slice(0, 12);

  return NextResponse.json({ results: scored });
}
