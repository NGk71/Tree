import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() ?? "";
  const people = q
    ? await prisma.person.findMany({
        where: {
          deletedAt: null,
          OR: [
            { displayName: { contains: q } },
            { givenName: { contains: q } },
            { courtesyName: { contains: q } },
            { artName: { contains: q } },
            { rawEntry: { contains: q } }
          ]
        },
        orderBy: [{ generation: "asc" }, { sequenceInGeneration: "asc" }],
        take: 50
      })
    : [];
  return NextResponse.json({ people });
}
