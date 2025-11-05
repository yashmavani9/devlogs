import { prisma } from "@/app/utils/db";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const email = searchParams.get("email");

  if (!email) return Response.json({ exists: false });

  const existing = await prisma.user.findUnique({ where: { email } });
  return Response.json({ exists: !!existing });
}
