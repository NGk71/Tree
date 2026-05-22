import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  const relationships = await prisma.relationship.findMany({
    include: { fromPerson: true, toPerson: true },
    orderBy: { createdAt: "desc" },
    take: 200
  });
  return NextResponse.json({ relationships });
}

export async function POST(request: Request) {
  const body = await request.json();
  const relationship = await prisma.relationship.create({
    data: {
      fromPersonId: body.fromPersonId,
      toPersonId: body.toPersonId,
      relationshipType: body.relationshipType || "biological_parent",
      note: body.note || null,
      sourceText: body.sourceText || null
    }
  });
  await prisma.auditLog.create({
    data: { entityType: "relationship", entityId: relationship.id, action: "create", afterJson: JSON.stringify(relationship) }
  });
  return NextResponse.json({ relationship });
}
