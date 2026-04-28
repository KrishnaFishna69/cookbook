import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

const MAX_FILE_SIZE = 8 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
]);

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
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

  const form = await request.formData();
  const file = form.get("photo");
  if (
    !file ||
    typeof file !== "object" ||
    !("arrayBuffer" in file) ||
    !("size" in file) ||
    !("type" in file)
  ) {
    return NextResponse.json({ error: "Missing photo" }, { status: 400 });
  }
  const typedFile = file as File;
  if (!ALLOWED_TYPES.has(typedFile.type)) {
    return NextResponse.json({ error: "Unsupported file type" }, { status: 400 });
  }
  if (typedFile.size > MAX_FILE_SIZE) {
    return NextResponse.json({ error: "File too large (max 8MB)" }, { status: 400 });
  }

  const ext =
    typedFile.type === "image/jpeg"
      ? "jpg"
      : typedFile.type === "image/png"
      ? "png"
      : typedFile.type === "image/heic"
      ? "heic"
      : typedFile.type === "image/heif"
      ? "heif"
      : "webp";
  const uploadsDir = path.join(process.cwd(), "public", "uploads", "reviews");
  await fs.mkdir(uploadsDir, { recursive: true });

  const fileName = `${review.id}-${crypto.randomUUID()}.${ext}`;
  const fullPath = path.join(uploadsDir, fileName);
  const bytes = await typedFile.arrayBuffer();
  await fs.writeFile(fullPath, Buffer.from(bytes));

  const dbPhoto = await prisma.reviewPhoto.create({
    data: {
      reviewId: review.id,
      imagePath: `/uploads/reviews/${fileName}`,
      caption: typeof form.get("caption") === "string" ? String(form.get("caption")) : "",
    },
  });

  return NextResponse.json(dbPhoto);
}
