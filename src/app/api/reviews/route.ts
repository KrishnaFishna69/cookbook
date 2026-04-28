import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const reviews = await prisma.review.findMany({
      where: { userId: session.user.id },
      include: {
        recipe: true,
        photos: true,
        _count: { select: { repeats: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(
      reviews.map((r) => ({
        ...r,
        madeAgainCount: r._count.repeats,
      }))
    );
  } catch (error) {
    console.error("Failed to fetch reviews:", error);
    return NextResponse.json(
      { error: "Failed to fetch reviews" },
      { status: 500 }
    );
  }
}
