// app/api/domains/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/app/utils/db";

export async function GET() {
  try {
    const domains = await prisma.domain.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    });

    // Put "Others" first if it exists
    const idx = domains.findIndex((d) => d.name.toLowerCase() === "others");
    const ordered =
      idx >= 0
        ? [domains[idx], ...domains.filter((_, i) => i !== idx)]
        : domains;

    return NextResponse.json({ domains: ordered });
  } catch (err) {
    console.error("GET /api/domains error:", err);
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
