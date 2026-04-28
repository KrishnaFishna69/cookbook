import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

function parseTags(tagsJson: string | null) {
  if (!tagsJson) return [];
  try {
    const parsed = JSON.parse(tagsJson);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const session = await auth();
  const userId = session?.user?.id;

  const list = await prisma.recipeList.findUnique({
    where: { id: params.id },
    include: {
      user: { select: { name: true, image: true } },
      items: {
        orderBy: { addedAt: "desc" },
        include: {
          review: {
            include: { recipe: true },
          },
        },
      },
      _count: { select: { likes: true, items: true } },
      likes: userId
        ? { where: { userId }, select: { id: true } }
        : { take: 0, select: { id: true } },
    },
  });

  if (!list) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (!list.isPublic && list.userId !== userId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const tags = parseTags(list.tagsJson);
  const viewerLiked = userId ? list.likes.length > 0 : false;

  return NextResponse.json({
    id: list.id,
    name: list.name,
    description: list.description,
    tags,
    isPublic: list.isPublic,
    createdAt: list.createdAt,
    updatedAt: list.updatedAt,
    owner: list.user,
    itemCount: list._count.items,
    likeCount: list._count.likes,
    viewerLiked,
    items: list.items.map((it) => ({
      id: it.id,
      addedAt: it.addedAt,
      review: {
        id: it.review.id,
        rating: it.review.rating,
        notes: it.review.notes,
        createdAt: it.review.createdAt,
        recipe: {
          url: it.review.recipe.url,
          title: it.review.recipe.title,
          scrapedTitle: it.review.recipe.scrapedTitle,
        },
      },
    })),
  });
}

