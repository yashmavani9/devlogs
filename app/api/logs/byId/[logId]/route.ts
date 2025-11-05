// app/api/logs/[logId]/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/app/utils/db";
import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";

async function getAuthUser() {
  const { getUser } = getKindeServerSession();
  const user = await getUser();
  if (!user?.email) throw new Error("Unauthorized");
  return user;
}

export async function PATCH(req: Request, { params }: { params: { logId: string } }) {
  try {
    const kuser = await getAuthUser();
    const { logId } = params;
    const body = await req.json();

    const existing = await prisma.log.findUnique({
      where: { id: logId },
      include: { project: { include: { user: true } } },
    });
    if (!existing) return NextResponse.json({ error: "Log not found" }, { status: 404 });
    if (existing.project.user.email !== kuser.email) return NextResponse.json({ error: "Not authorized" }, { status: 403 });

    const updated = await prisma.log.update({
      where: { id: logId },
      data: {
        title: body.title ?? existing.title,
        content: body.content ?? existing.content,
        status: body.status ?? existing.status,
        images: Array.isArray(body.images) ? body.images : existing.images,
      },
    });

    return NextResponse.json({ log: updated });
  } catch (err) {
    console.error("PATCH /api/logs/[logId] error:", err);
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: { logId: string } }) {
  try {
    const kuser = await getAuthUser();
    const { logId } = params;

    const existing = await prisma.log.findUnique({
      where: { id: logId },
      include: { project: { include: { user: true } } },
    });
    if (!existing) return NextResponse.json({ error: "Log not found" }, { status: 404 });
    if (existing.project.user.email !== kuser.email) return NextResponse.json({ error: "Not authorized" }, { status: 403 });

    await prisma.log.delete({ where: { id: logId } });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE /api/logs/[logId] error:", err);
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
