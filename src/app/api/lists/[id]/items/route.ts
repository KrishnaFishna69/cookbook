import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

function parseStringIds(payload: unknown): string[] {
  const body = payload as { reviewIds?: unknown };
  const raw = Array.isArray(body.reviewIds) ? body.reviewIds : [];
  const ids: string[] = [];
  for (const id of raw) {
    if (typeof id === "string") ids.push(id);
  }
  return ids;
}

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const list = await prisma.recipeList.findFirst({
    where: { id: params.id, userId: session.user.id },
  });
  if (!list) {
    return NextResponse.json({ error: "List not found" }, { status: 404 });
  }

  const ids = parseStringIds(await request.json());

  if (ids.length === 0) {
    return NextResponse.json({ error: "No review IDs provided" }, { status: 400 });
  }

  const owned = await prisma.review.findMany({
    where: { userId: session.user.id, id: { in: ids } },
    select: { id: true },
  });
  const allowed = new Set(owned.map((r) => r.id));
  const toAdd = [...new Set(ids.filter((id) => allowed.has(id)))];

  for (const reviewId of toAdd) {
    await prisma.recipeListItem.upsert({
      where: {
        listId_reviewId: { listId: list.id, reviewId },
      },
      create: { listId: list.id, reviewId },
      update: {},
    });
  }

  const updated = await prisma.recipeList.findUnique({
    where: { id: list.id },
    include: { _count: { select: { items: true } } },
  });
  return NextResponse.json({ added: toAdd.length, list: updated });
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const list = await prisma.recipeList.findFirst({
    where: { id: params.id, userId: session.user.id },
  });
  if (!list) {
    return NextResponse.json({ error: "List not found" }, { status: 404 });
  }

  const ids = parseStringIds(await request.json());

  await prisma.recipeListItem.deleteMany({
    where: { listId: list.id, reviewId: { in: ids } },
  });

  return NextResponse.json({ success: true });
}
