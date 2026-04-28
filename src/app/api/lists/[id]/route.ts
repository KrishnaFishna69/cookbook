import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const list = await prisma.recipeList.findFirst({
    where: { id: params.id, userId: session.user.id },
    include: {
      items: {
        orderBy: { addedAt: "desc" },
        include: {
          review: { include: { recipe: true, photos: true } },
        },
      },
    },
  });
  if (!list) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json(list);
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const existing = await prisma.recipeList.findFirst({
    where: { id: params.id, userId: session.user.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const body = await request.json();
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const description =
    typeof body.description === "string" ? body.description.trim() : undefined;
  const isPublic = typeof body.isPublic === "boolean" ? body.isPublic : undefined;
  const tags =
    Array.isArray(body.tags) && body.tags.every((t: unknown) => typeof t === "string")
      ? (body.tags as string[]).map((t) => t.trim()).filter(Boolean).slice(0, 20)
      : undefined;

  if (name.length < 1 || name.length > 80) {
    return NextResponse.json({ error: "Invalid name" }, { status: 400 });
  }
  if (description !== undefined && description.length > 280) {
    return NextResponse.json(
      { error: "Description too long (max 280 chars)" },
      { status: 400 }
    );
  }

  const list = await prisma.recipeList.update({
    where: { id: params.id },
    data: {
      name,
      ...(description !== undefined ? { description } : {}),
      ...(isPublic !== undefined ? { isPublic } : {}),
      ...(tags !== undefined ? { tagsJson: JSON.stringify(tags) } : {}),
    },
    include: { _count: { select: { items: true } } },
  });
  return NextResponse.json(list);
}

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const existing = await prisma.recipeList.findFirst({
    where: { id: params.id, userId: session.user.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await prisma.recipeList.delete({ where: { id: params.id } });
  return NextResponse.json({ success: true });
}
