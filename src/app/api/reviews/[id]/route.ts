import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { normalizeRating } from "@/lib/rating";

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = params;
    const body = await request.json();
    const { notes, rating, title } = body;

    const review = await prisma.review.findFirst({
      where: { id, userId: session.user.id },
      include: { recipe: true, photos: true, _count: { select: { repeats: true } } },
    });
    if (!review) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const data: { notes?: string; rating?: number } = {};
    if (typeof notes === "string") data.notes = notes;
    if (typeof rating === "number" && !Number.isNaN(rating)) {
      data.rating = normalizeRating(rating);
    }

    await prisma.review.update({ where: { id }, data });
    if (typeof title === "string") {
      await prisma.recipe.update({
        where: { id: review.recipeId },
        data: { title: title.trim() },
      });
    }

    const updatedReview = await prisma.review.findUnique({
      where: { id },
      include: {
        recipe: true,
        photos: true,
        _count: { select: { repeats: true } },
      },
    });
    return NextResponse.json({
      ...updatedReview,
      madeAgainCount: updatedReview?._count?.repeats ?? 0,
    });
  } catch (error) {
    console.error("Failed to update review:", error);
    return NextResponse.json(
      { error: "Failed to update review" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = params;
    const review = await prisma.review.findFirst({
      where: { id, userId: session.user.id },
    });
    if (!review) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    await prisma.review.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete review:", error);
    return NextResponse.json(
      { error: "Failed to delete review" },
      { status: 500 }
    );
  }
}
