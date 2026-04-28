import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const list = await prisma.recipeList.findUnique({ where: { id: params.id } });
  if (!list || !list.isPublic) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await prisma.recipeListLike.upsert({
    where: { listId_userId: { listId: list.id, userId: session.user.id } },
    create: { listId: list.id, userId: session.user.id },
    update: {},
  });

  const likeCount = await prisma.recipeListLike.count({
    where: { listId: list.id },
  });

  return NextResponse.json({ success: true, likeCount, viewerLiked: true });
}

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await prisma.recipeListLike.deleteMany({
    where: { listId: params.id, userId: session.user.id },
  });

  const likeCount = await prisma.recipeListLike.count({
    where: { listId: params.id },
  });

  return NextResponse.json({ success: true, likeCount, viewerLiked: false });
}

