// app/api/projects/[slug]/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/app/utils/db";
import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import slugify from "slugify";

async function getAuthUser() {
  const { getUser } = getKindeServerSession();
  const user = await getUser();
  if (!user || !user.id) throw new Error("Unauthorized");
  return user;
}

// ✅ GET returns full project with domainId included
export async function GET(req: Request, { params }: { params: { slug: string } }) {
  try {
    const user = await getAuthUser();

    const project = await prisma.project.findFirst({
      where: {
        slug: params.slug,
        user: { email: user.email! },
      },
      select: {
        id: true,
        title: true,
        slug: true,
        description: true,
        thumbnail: true,
        tags: true,
        public: true,
        links: true,
        createdAt: true,
        updatedAt: true,

        // ✅ Important: include real domainId
        domainId: true,

        // ✅ Domain details for UI
        domain: {
          select: {
            id: true,
            name: true,
          },
        },

        _count: {
          select: {
            upvoteRecords: true,
          },
        },

        // ✅ Include logs, comments, user if needed
        logs: true,
        comments: true,
        user: true,
      },
    });

    if (!project)
      return NextResponse.json({ error: "Project not found" }, { status: 404 });

    return NextResponse.json(project);
  } catch (err) {
    console.error("GET /api/projects/[slug] error:", err);
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

// ✅ PATCH updates project
export async function PATCH(req: Request, { params }: { params: { slug: string } }) {
  try {
    const kuser = await getAuthUser();
    const data = await req.json();

    const dbUser = await prisma.user.findUnique({
      where: { email: kuser.email! },
    });
    if (!dbUser) throw new Error("User not found in DB");

    const currentProject = await prisma.project.findUnique({
      where: { userId_slug: { userId: dbUser.id, slug: params.slug } },
    });

    if (!currentProject)
      return NextResponse.json({ error: "Project not found" }, { status: 404 });

    const updateData: any = {};

    // ✅ Title + slug update
    if (typeof data.title === "string" && data.title.trim().length > 0) {
      const newTitle = data.title.trim().slice(0, 40);
      const newSlug = slugify(newTitle, { lower: true, strict: true });

      if (newSlug !== currentProject.slug) {
        const existing = await prisma.project.findFirst({
          where: { userId: dbUser.id, slug: newSlug },
        });
        if (existing) {
          return NextResponse.json(
            { error: "You already have a project with this title/slug" },
            { status: 400 }
          );
        }
      }

      updateData.title = newTitle;
      updateData.slug = newSlug;
    }

    if (data.description !== undefined)
      updateData.description = data.description ?? "";

    if (data.public !== undefined)
      updateData.public = !!data.public;

    if (data.thumbnail !== undefined)
      updateData.thumbnail = data.thumbnail ?? null;

    // ✅ Domain update
    if (data.domainId !== undefined) {
      if (data.domainId === null) {
        updateData.domainId = null;
      } else {
        const exist = await prisma.domain.findUnique({
          where: { id: String(data.domainId) },
        });
        if (!exist)
          return NextResponse.json({ error: "Invalid domain" }, { status: 400 });

        updateData.domainId = String(data.domainId);
      }
    }

    // ✅ Tags update
    if (data.tags !== undefined) {
      updateData.tags = Array.isArray(data.tags)
        ? data.tags.map((t: any) => String(t))
        : [];
    }

    // ✅ Links update
    if (data.links !== undefined)
      updateData.links = data.links ?? null;

    const updated = await prisma.project.update({
      where: {
        userId_slug: { userId: dbUser.id, slug: params.slug },
      },
      data: updateData,
    });

    return NextResponse.json(updated);
  } catch (err) {
    console.error("PATCH /api/projects/[slug] error:", err);
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

// ✅ DELETE unchanged
export async function DELETE(req: Request, { params }: { params: { slug: string } }) {
  try {
    const kuser = await getAuthUser();
    const dbUser = await prisma.user.findUnique({
      where: { email: kuser.email! },
    });
    if (!dbUser) throw new Error("User not found");

    await prisma.project.delete({
      where: { userId_slug: { userId: dbUser.id, slug: params.slug } },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE /api/projects/[slug] error:", err);
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
