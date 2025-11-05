// app/api/projects/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/app/utils/db";
import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import slugify from "slugify";

// helper to get logged-in user or throw
async function getAuthUser() {
  const { getUser } = getKindeServerSession();
  const user = await getUser();
  if (!user || !user.id) throw new Error("Unauthorized");
  return user;
}

export async function GET() {
  try {
    const user = await getAuthUser();

    const projects = await prisma.project.findMany({
      where: { user: { email: user.email! } },
      orderBy: { updatedAt: "desc" },
    });

    return NextResponse.json(projects);
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getAuthUser();
    const body = await req.json();
    const { title, description, domainId, tags, thumbnail, links, isPublic } = body;

    if (!title)
      return NextResponse.json({ error: "Title is required" }, { status: 400 });

    if (title.length > 40)
      return NextResponse.json({ error: "Title must be ≤ 40 characters" }, { status: 400 });

    // Validate domainId exists when provided
    let domainConnect: { id: string } | undefined;
    if (domainId) {
      const exist = await prisma.domain.findUnique({ where: { id: domainId } });
      if (!exist) {
        return NextResponse.json({ error: "Invalid domain" }, { status: 400 });
      }
      domainConnect = { id: domainId };
    }

    const slug = slugify(title, { lower: true, strict: true });

    // ensure user exists (create if missing)
    let dbUser = await prisma.user.findUnique({ where: { email: user.email! } });
    if (!dbUser) {
      dbUser = await prisma.user.create({
        data: {
          email: user.email!,
          username: user.email!.split("@")[0],
          name: user.given_name || null,
          picture: user.picture || null,
        },
      });
    }

    // check duplicate title per user
    const existing = await prisma.project.findFirst({
      where: { title, userId: dbUser.id },
    });
    if (existing)
      return NextResponse.json({ error: "You already have a project with this title" }, { status: 400 });

    const newProject = await prisma.project.create({
      data: {
        title,
        slug,
        description: description || "",
        domainId: domainConnect?.id ?? null,
        tags: Array.isArray(tags) ? tags : [],
        thumbnail: thumbnail || null,
        public: isPublic ?? true,
        links: links || {},
        userId: dbUser.id,
      },
    });

    return NextResponse.json(newProject);
  } catch (err) {
    console.error("Error creating project:", err);
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
