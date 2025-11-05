import { prisma } from "@/app/utils/db";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const username = searchParams.get("username") || "";

  if (!username) {
    return Response.json({ available: false });
  }

  const existing = await prisma.user.findUnique({ where: { username } });
  return Response.json({ available: !existing });
}
