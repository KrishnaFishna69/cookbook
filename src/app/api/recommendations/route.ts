import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { runRecommendationsML } from "@/lib/recommendForYou";

function parseIngredients(jsonStr: string | null) {
  if (!jsonStr) return [];
  try {
    const parsed = JSON.parse(jsonStr);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const userId = session.user.id as string;

    // Profile: recipes the user rated highly.
    const high = await prisma.review.findMany({
      where: { userId, rating: { gte: 4 } },
      include: { recipe: true },
      orderBy: { createdAt: "desc" },
      take: 40,
    });

    // Fallback: if none high-rated, use moderately good ratings.
    const profileReviews =
      high.length > 0
        ? high
        : await prisma.review.findMany({
            where: { userId, rating: { gte: 3.5 } },
            include: { recipe: true },
            orderBy: { createdAt: "desc" },
            take: 40,
          });

    const userHighSamples = profileReviews
      .map((r) => ({
        ingredients: parseIngredients(r.recipe.ingredientsJson),
        weight: Number(r.rating) / 5,
      }))
      .filter((s) => s.ingredients.length > 0);

    if (userHighSamples.length === 0) {
      return NextResponse.json({ results: [] });
    }

    // Candidates: recipes the user hasn't reviewed yet, with ingredients + at least 1 review.
    const userReviewedRecipeIds = await prisma.review.findMany({
      where: { userId },
      select: { recipeId: true },
    });
    const reviewedSet = new Set(userReviewedRecipeIds.map((r) => r.recipeId));

    const candidatesRaw = await prisma.recipe.findMany({
      where: { ingredientsJson: { not: null } },
      include: { reviews: true },
    });

    const candidates = candidatesRaw
      .filter((r) => !reviewedSet.has(r.id) && r.reviews.length > 0)
      .map((r) => {
        const ingredients = parseIngredients(r.ingredientsJson);
        if (ingredients.length === 0) return null;
        const avgRating =
          r.reviews.reduce(
            (s, rev) => s + Number(rev.rating || 0),
            0
          ) / r.reviews.length;
        return {
          id: r.id,
          title: r.title || r.scrapedTitle || "",
          url: r.url,
          ingredients,
          avgRating: Math.round(avgRating * 100) / 100,
          reviewCount: r.reviews.length,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    // Keep a reasonable candidate set (sorted by community quality).
    const sorted = candidates
      .sort((a: any, b: any) => {
        const aAvg = a.avgRating || 0;
        const bAvg = b.avgRating || 0;
        const aCount = a.reviewCount || 0;
        const bCount = b.reviewCount || 0;
        return bAvg - aAvg || bCount - aCount;
      })
      .slice(0, 80);

    const { results } = await runRecommendationsML({
      userHighSamples,
      candidates: sorted as any,
      limit: 8,
    });

    return NextResponse.json({ results });
  } catch (error) {
    console.error("Failed to compute recommendations:", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

