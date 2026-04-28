import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { scrapeRecipeUrl } from "@/lib/scrapeRecipe";
import { normalizeRating } from "@/lib/rating";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { url, title = "", notes = "", rating = 0 } = body;

    if (!url || typeof url !== "string") {
      return NextResponse.json(
        { error: "Recipe URL is required" },
        { status: 400 }
      );
    }

    const urlTrimmed = url.trim();
    const ratingNum = normalizeRating(Number(rating) || 0);

    const scraped = await scrapeRecipeUrl(urlTrimmed);
    if (!scraped) {
      return NextResponse.json(
        {
          error:
            "Could not verify this link as a recipe. Please use a direct recipe page URL.",
        },
        { status: 400 }
      );
    }
    if (!scraped.isRecipe) {
      return NextResponse.json(
        {
          error:
            "This URL does not appear to be a recipe page. Please provide a recipe link.",
        },
        { status: 400 }
      );
    }
    if (!scraped.isSafe) {
      return NextResponse.json(
        {
          error:
            "This URL was flagged by safety checks and cannot be submitted.",
          flags: scraped.flags ?? [],
        },
        { status: 400 }
      );
    }

    const recipe = await prisma.recipe.upsert({
      where: { url: urlTrimmed },
      create: {
        url: urlTrimmed,
        title: String(title || "").trim() || scraped.title || "",
        scrapedTitle: scraped.title || null,
        scrapedAuthor: scraped.author || null,
        scrapedCookTime: scraped.cookTime || null,
        scrapedSource: scraped.source || null,
        ingredientsJson: scraped.ingredients?.length
          ? JSON.stringify(scraped.ingredients)
          : null,
        scrapedAt: new Date(),
      },
      update: {
        title: String(title || "").trim() || undefined,
        scrapedTitle: scraped.title || undefined,
        scrapedAuthor: scraped.author || undefined,
        scrapedCookTime: scraped.cookTime || undefined,
        scrapedSource: scraped.source || undefined,
        ingredientsJson: scraped.ingredients?.length
          ? JSON.stringify(scraped.ingredients)
          : undefined,
        scrapedAt: new Date(),
      },
    });

    const review = await prisma.review.create({
      data: {
        userId: session.user.id,
        recipeId: recipe.id,
        notes: String(notes || "").trim(),
        rating: ratingNum,
      },
      include: {
        recipe: true,
        photos: true,
        _count: { select: { repeats: true } },
      },
    });
    const ingredients = recipe.ingredientsJson
      ? JSON.parse(recipe.ingredientsJson)
      : [];
    return NextResponse.json({
      ...review,
      recipe: {
        ...review.recipe,
        ingredients,
      },
      madeAgainCount: review._count.repeats,
    });
  } catch (error) {
    console.error("Failed to create review:", error);
    return NextResponse.json(
      { error: "Failed to create review" },
      { status: 500 }
    );
  }
}
