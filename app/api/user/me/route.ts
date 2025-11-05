// app/api/user/me/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/app/utils/db";
import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";

async function getAuthUser() {
  const { getUser } = getKindeServerSession();
  const kuser = await getUser();
  if (!kuser?.email) throw new Error("Unauthorized");
  return kuser;
}

export async function GET() {
  try {
    const kuser = await getAuthUser();
    const user = await prisma.user.findUnique({
      where: { email: kuser.email! },
      select: {
        id: true,
        email: true,
        username: true,
        name: true,
        picture: true,
        bio: true,
        links: true,
        createdAt: true,
      },
    });

    // If user not in DB, return minimal info from Kinde
    if (!user) {
      return NextResponse.json({
        id: null,
        email: kuser.email,
        username: kuser.email!.split("@")[0],
        name: kuser.given_name || null,
        picture: kuser.picture || null,
        bio: null,
        links: null,
      });
    }

    return NextResponse.json({ user });
  } catch (err) {
    console.error("GET /api/user/me error:", err);
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const kuser = await getAuthUser();
    const body = await req.json();

    // Validate incoming fields
    const username = (body.username || "").trim();
    const bio = (body.bio || "").trim();
    const picture = body.picture || null;
    const links = body.links || null; // expect either null or object { name: url }

    if (username && username.length < 2) {
      return NextResponse.json({ error: "Username too short" }, { status: 400 });
    }
    if (username && username.length > 30) {
      return NextResponse.json({ error: "Username too long" }, { status: 400 });
    }

    // ensure db user exists (create on first patch)
    let dbUser = await prisma.user.findUnique({ where: { email: kuser.email } });
    if (!dbUser) {
      dbUser = await prisma.user.create({
        data: {
          email: kuser.email!,
          username: username || kuser.email!.split("@")[0],
          name: kuser.given_name || null,
          picture: picture ?? kuser.picture ?? null,
          bio: bio || null,
          links: links ?? null,
        },
      });

      return NextResponse.json({ user: dbUser });
    }

    // if username changing, check availability (allow same username if owned by user)
    if (username && username !== dbUser.username) {
      const existing = await prisma.user.findUnique({ where: { username } });
      if (existing) {
        return NextResponse.json({ error: "Username already taken" }, { status: 400 });
      }
    }

    const updated = await prisma.user.update({
      where: { email: kuser.email! },
      data: {
        username: username || dbUser.username,
        bio: bio || null,
        picture: picture ?? dbUser.picture,
        links: links ?? dbUser.links,
        name: body.name ?? dbUser.name,
      },
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error("PATCH /api/user/me error:", err);
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
