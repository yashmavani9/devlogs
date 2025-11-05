// app/api/upvote/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/app/utils/db";
import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";

async function getKindeUser() {
  const { getUser } = getKindeServerSession();
  const kuser = await getUser().catch(() => null);
  return kuser;
}

export async function GET(req: Request) {
  // GET /api/upvote?projectId=...
  try {
    const url = new URL(req.url);
    const projectId = url.searchParams.get("projectId");
    if (!projectId) return NextResponse.json({ upvoted: false });

    const kuser = await getKindeUser();
    if (!kuser?.email) return NextResponse.json({ upvoted: false });

    const dbUser = await prisma.user.findUnique({ where: { email: kuser.email } });
    if (!dbUser) return NextResponse.json({ upvoted: false });

    const existing = await prisma.upvote.findUnique({
      where: { userId_projectId: { userId: dbUser.id, projectId } as any },
    });

    return NextResponse.json({ upvoted: !!existing });
  } catch (err) {
    console.error("Upvote GET error:", err);
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  // POST body: { projectId: string }
  try {
    const { projectId } = await req.json();
    if (!projectId) return NextResponse.json({ error: "Missing projectId" }, { status: 400 });

    const kuser = await getKindeUser();
    if (!kuser?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // ensure db user exists
    let dbUser = await prisma.user.findUnique({ where: { email: kuser.email } });
    if (!dbUser) {
      dbUser = await prisma.user.create({
        data: { email: kuser.email, username: kuser.email.split("@")[0], name: kuser.given_name || null, picture: kuser.picture || null },
      });
    }

    const project = await prisma.project.findUnique({ where: { id: projectId } });
    if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });

    // check existing upvote
    const existing = await prisma.upvote.findUnique({
      where: { userId_projectId: { userId: dbUser.id, projectId } as any },
    });

    if (existing) {
      // remove upvote
      await prisma.upvote.delete({ where: { userId_projectId: { userId: dbUser.id, projectId } as any } });
      await prisma.project.update({ where: { id: projectId }, data: { upvotes: { decrement: 1 } } });
      const fresh = await prisma.project.findUnique({ where: { id: projectId }, select: { upvotes: true } });
      return NextResponse.json({ upvoted: false, upvotes: fresh?.upvotes ?? 0 });
    } else {
      // create upvote
      await prisma.upvote.create({ data: { userId: dbUser.id, projectId } });
      await prisma.project.update({ where: { id: projectId }, data: { upvotes: { increment: 1 } } });
      const fresh = await prisma.project.findUnique({ where: { id: projectId }, select: { upvotes: true } });
      return NextResponse.json({ upvoted: true, upvotes: fresh?.upvotes ?? 0 });
    }
  } catch (err) {
    console.error("Upvote POST error:", err);
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
