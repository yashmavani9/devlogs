// app/api/comments/[projectId]/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/app/utils/db";
import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";

export async function GET(req: Request, { params }: { params: { projectId: string } }) {
  try {
    const projectId = params.projectId;
    const project = await prisma.project.findUnique({ where: { id: projectId } });
    if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });

    const comments = await prisma.comment.findMany({
      where: { projectId },
      orderBy: { createdAt: "desc" }, // newest first
      include: { user: { select: { id: true, username: true, name: true, picture: true } } },
    });

    return NextResponse.json({ comments });
  } catch (err) {
    console.error("Comments GET error:", err);
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

export async function POST(req: Request, { params }: { params: { projectId: string } }) {
  try {
    const projectId = params.projectId;
    const { getUser } = getKindeServerSession();
    const kuser = await getUser().catch(() => null);
    if (!kuser?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const content = (body.content || "").trim();
    if (!content) return NextResponse.json({ error: "Empty comment" }, { status: 400 });

    let dbUser = await prisma.user.findUnique({ where: { email: kuser.email } });
    if (!dbUser) {
      dbUser = await prisma.user.create({
        data: { email: kuser.email, username: kuser.email.split("@")[0], name: kuser.given_name || null, picture: kuser.picture || null },
      });
    }

    const project = await prisma.project.findUnique({ where: { id: projectId } });
    if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });

    const newComment = await prisma.comment.create({
      data: { content, userId: dbUser.id, projectId },
      include: { user: { select: { id: true, username: true, name: true, picture: true } } },
    });

    return NextResponse.json({ comment: newComment });
  } catch (err) {
    console.error("Comments POST error:", err);
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
