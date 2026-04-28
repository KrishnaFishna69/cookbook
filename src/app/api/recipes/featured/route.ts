import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const recipes = await prisma.recipe.findMany({
      include: {
        reviews: true,
      },
    });

    const withStats = recipes
      .filter((r) => r.reviews.length > 0)
      .map((r) => {
        const avgRating =
          r.reviews.reduce((s, rev) => s + rev.rating, 0) / r.reviews.length;
        return {
          ...r,
          avgRating: Math.round(avgRating * 10) / 10,
          reviewCount: r.reviews.length,
        };
      });

    const byRating = [...withStats].sort((a, b) => b.avgRating - a.avgRating);
    const byReviews = [...withStats].sort(
      (a, b) => b.reviewCount - a.reviewCount
    );

    return NextResponse.json({
      topRated: byRating.slice(0, 6),
      mostReviewed: byReviews.slice(0, 6),
    });
  } catch (error) {
    console.error("Failed to fetch featured recipes:", error);
    return NextResponse.json(
      { error: "Failed to fetch featured recipes" },
      { status: 500 }
    );
  }
}
