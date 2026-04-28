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

  try {
    const review = await prisma.review.findFirst({
      where: { id: params.id, userId: session.user.id },
      select: { id: true },
    });
    if (!review) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    await prisma.reviewRepeat.create({
      data: { reviewId: review.id },
    });

    const madeAgainCount = await prisma.reviewRepeat.count({
      where: { reviewId: review.id },
    });

    return NextResponse.json({ success: true, madeAgainCount });
  } catch (error) {
    console.error("Failed to add made-again repeat:", error);
    return NextResponse.json(
      { error: "Failed to add made-again" },
      { status: 500 }
    );
  }
}

