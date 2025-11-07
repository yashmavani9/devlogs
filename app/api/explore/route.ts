// app/api/explore/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/app/utils/db";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);

    const search = searchParams.get("search")?.trim() || "";
    const sort = searchParams.get("sort") || "newest";
    const domainIdsParam = searchParams.get("domains") || ""; // comma-separated ids
    const domainIds = domainIdsParam
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const where: any = { public: true };

    if (search) {
      where.OR = [
        { title: { contains: search, mode: "insensitive" } },
        { tags: { has: search.toLowerCase() } },
        { user: { username: { contains: search, mode: "insensitive" } } },
      ];
    }

    if (domainIds.length > 0) {
      where.domainId = { in: domainIds };
    }

    let orderBy: any = { createdAt: "desc" }; // default newest
    switch (sort) {
      case "oldest":
        orderBy = { createdAt: "asc" };
        break;
      case "upvotes_desc":
        orderBy = { upvotes: "desc" };
        break;
      case "upvotes_asc":
        orderBy = { upvotes: "asc" };
        break;
      case "title_asc":
        orderBy = { title: "asc" };
        break;
      case "title_desc":
        orderBy = { title: "desc" };
        break;
    }

    const projects = await prisma.project.findMany({
      where,
      orderBy,
      include: {
        user: { select: { username: true, name: true, picture: true } },
        _count: { select: { upvoteRecords: true } },
        domain: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json({
      projects: projects.map((p) => ({
        id: p.id,
        title: p.title,
        slug: p.slug,
        description: p.description,
        thumbnail: p.thumbnail,
        public: p.public,
        username: p.user.username,
        upvotes: p._count.upvoteRecords,

        createdAt: p.createdAt,
        tags: p.tags,
        domain: p.domain ? { id: p.domain.id, name: p.domain.name } : null,
      })),
    });
  } catch (err) {
    console.error("Explore GET error:", err);
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
