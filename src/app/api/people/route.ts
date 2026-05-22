import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim();
  const generation = searchParams.get("generation");
  const people = await prisma.person.findMany({
    where: {
      deletedAt: null,
      ...(generation ? { generation: Number(generation) } : {}),
      ...(q
        ? {
            OR: [
              { displayName: { contains: q } },
              { givenName: { contains: q } },
              { courtesyName: { contains: q } },
              { artName: { contains: q } },
              { rawEntry: { contains: q } }
            ]
          }
        : {})
    },
    orderBy: [{ generation: "asc" }, { sequenceInGeneration: "asc" }],
    take: 200
  });
  return NextResponse.json({ people });
}

export async function POST(request: Request) {
  const body = await request.json();
  const person = await prisma.person.create({
    data: {
      givenName: body.givenName,
      displayName: body.displayName || `刘${body.givenName}`,
      generation: Number(body.generation),
      generationLabel: body.generationLabel || `${body.generation}世`,
      sequenceInGeneration: body.sequenceInGeneration ? Number(body.sequenceInGeneration) : null,
      courtesyName: body.courtesyName || null,
      artName: body.artName || null,
      rawEntry: body.rawEntry || `${body.displayName || body.givenName}。`,
      biography: body.biography || body.rawEntry || null,
      residence: body.residence || null,
      burialPlace: body.burialPlace || null
    }
  });
  await prisma.auditLog.create({
    data: { entityType: "person", entityId: person.id, action: "create", afterJson: JSON.stringify(person) }
  });
  return NextResponse.json({ person });
}
