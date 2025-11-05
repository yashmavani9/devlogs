// app/api/logs/[projectId]/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/app/utils/db";
import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";

async function getAuthUser() {
  const { getUser } = getKindeServerSession();
  const user = await getUser();
  if (!user?.email) throw new Error("Unauthorized");
  return user;
}

export async function GET(req: Request, { params }: { params: { projectId: string } }) {
  try {
    const { projectId } = params;
    const logs = await prisma.log.findMany({
      where: { projectId },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ logs });
  } catch (err) {
    console.error("GET /api/logs error:", err);
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

export async function POST(req: Request, { params }: { params: { projectId: string } }) {
  try {
    const kuser = await getAuthUser();
    const { projectId } = params;
    const body = await req.json();

    const project = await prisma.project.findUnique({ where: { id: projectId }, include: { user: true } });
    if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });
    if (project.user.email !== kuser.email) return NextResponse.json({ error: "Not authorized" }, { status: 403 });

    const created = await prisma.log.create({
      data: {
        title: (body.title || "Untitled").slice(0, 200),
        content: body.content || "",
        status: body.status || "COMPLETED",
        images: Array.isArray(body.images) ? body.images : [],
        projectId,
      },
    });

    return NextResponse.json({ log: created });
  } catch (err) {
    console.error("POST /api/logs error:", err);
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
