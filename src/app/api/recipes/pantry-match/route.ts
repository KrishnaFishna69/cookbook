import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { runPantryMatch, type PantryRecipeInput } from "@/lib/pantryMatch";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { ingredients?: unknown };
    const raw = Array.isArray(body.ingredients) ? body.ingredients : [];
    const ingredients = raw
      .filter((x): x is string => typeof x === "string")
      .map((s) => s.trim())
      .filter(Boolean);

    if (ingredients.length === 0) {
      return NextResponse.json(
        { error: "Add at least one ingredient" },
        { status: 400 }
      );
    }

    const recipes = await prisma.recipe.findMany({
      where: { ingredientsJson: { not: null } },
      include: { reviews: true },
    });

    const payload: PantryRecipeInput[] = [];
    for (const r of recipes) {
      if (r.reviews.length === 0) continue;
      let ing: string[] = [];
      try {
        const parsed = JSON.parse(r.ingredientsJson || "[]");
        ing = Array.isArray(parsed) ? parsed.map(String) : [];
      } catch {
        ing = [];
      }
      if (ing.length === 0) continue;
      const avgRating =
        r.reviews.reduce((s, rev) => s + rev.rating, 0) / r.reviews.length;
      const displayTitle = r.title || r.scrapedTitle || "";
      payload.push({
        id: r.id,
        title: displayTitle,
        url: r.url,
        ingredients: ing,
        avgRating: Math.round(avgRating * 100) / 100,
        reviewCount: r.reviews.length,
      });
    }

    const { results, error } = await runPantryMatch(ingredients, payload);
    if (error) {
      return NextResponse.json({ error, results: [] }, { status: 500 });
    }
    return NextResponse.json({ results });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: "Pantry match failed" },
      { status: 500 }
    );
  }
}
