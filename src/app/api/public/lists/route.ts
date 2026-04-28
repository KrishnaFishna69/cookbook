import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function parseTags(tagsJson: string | null) {
  if (!tagsJson) return [];
  try {
    const parsed = JSON.parse(tagsJson);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function hotScore({
  likeCount,
  recentLikeCount,
  updatedAt,
}: {
  likeCount: number;
  recentLikeCount: number;
  updatedAt: Date;
}) {
  const days = Math.max(
    0,
    (Date.now() - new Date(updatedAt).getTime()) / (1000 * 60 * 60 * 24)
  );
  const recencyBoost = 1 / (1 + days / 7);
  return recentLikeCount * 3 + likeCount + recencyBoost;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const sort = (searchParams.get("sort") || "hot").toLowerCase(); // hot | liked | new
  const season = (searchParams.get("season") || "").trim().toLowerCase(); // e.g. winter, spring, summer, fall

  const lists = await prisma.recipeList.findMany({
    where: { isPublic: true },
    include: {
      user: { select: { name: true, image: true } },
      _count: { select: { items: true, likes: true } },
      likes: { select: { createdAt: true } },
    },
    orderBy: { updatedAt: "desc" },
    take: 250,
  });

  const now = Date.now();
  const recentWindowMs = 14 * 24 * 60 * 60 * 1000;

  const filtered = lists.filter((l) => {
    const tags = parseTags(l.tagsJson).join(" ").toLowerCase();
    const hay = `${l.name} ${l.description || ""} ${tags}`.toLowerCase();
    if (q && !hay.includes(q)) return false;
    if (season) {
      const seasonTag = `seasonal:${season}`;
      if (!tags.includes(seasonTag)) return false;
    }
    return true;
  });

  const scored = filtered.map((l) => {
    const likeCount = l._count.likes;
    const recentLikeCount = l.likes.filter(
      (x) => now - new Date(x.createdAt).getTime() <= recentWindowMs
    ).length;
    const tags = parseTags(l.tagsJson);
    return {
      id: l.id,
      name: l.name,
      description: l.description,
      tags,
      updatedAt: l.updatedAt,
      createdAt: l.createdAt,
      owner: { name: l.user.name, image: l.user.image },
      itemCount: l._count.items,
      likeCount,
      recentLikeCount,
      hot: hotScore({ likeCount, recentLikeCount, updatedAt: l.updatedAt }),
    };
  });

  const sorted =
    sort === "liked"
      ? scored.sort((a, b) => b.likeCount - a.likeCount || b.itemCount - a.itemCount)
      : sort === "new"
      ? scored.sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
      : scored.sort((a, b) => b.hot - a.hot);

  return NextResponse.json({ results: sorted.slice(0, 40) });
}

