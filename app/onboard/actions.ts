"use server";

import { prisma } from "@/app/utils/db";
import { redirect } from "next/navigation";

export async function createUser({
  email,
  username,
  name,
  picture,
}: {
  email: string;
  username: string;
  name?: string;
  picture?: string;
}) {
  const existingUser = await prisma.user.findFirst({
    where: { OR: [{ email }, { username }] },
  });

  if (existingUser) {
    redirect("/dashboard");
  }

  await prisma.user.create({
    data: {
      email,
      username,
      name,
      picture,
    },
  });

  redirect("/dashboard");
}
