import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string; photoId: string } }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const review = await prisma.review.findFirst({
    where: { id: params.id, userId: session.user.id },
  });
  if (!review) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const photo = await prisma.reviewPhoto.findFirst({
    where: { id: params.photoId, reviewId: review.id },
  });
  if (!photo) {
    return NextResponse.json({ error: "Photo not found" }, { status: 404 });
  }

  await prisma.reviewPhoto.delete({ where: { id: photo.id } });

  const diskPath = path.join(process.cwd(), "public", photo.imagePath.replace(/^\//, ""));
  try {
    await fs.unlink(diskPath);
  } catch {
    // Ignore missing file cleanup errors.
  }

  return NextResponse.json({ success: true });
}
