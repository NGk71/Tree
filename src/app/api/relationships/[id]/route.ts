import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const before = await prisma.relationship.findUnique({ where: { id } });
  const body = await request.json();
  const relationship = await prisma.relationship.update({
    where: { id },
    data: {
      fromPersonId: body.fromPersonId,
      toPersonId: body.toPersonId,
      relationshipType: body.relationshipType,
      note: body.note,
      sourceText: body.sourceText
    }
  });
  await prisma.auditLog.create({
    data: {
      entityType: "relationship",
      entityId: id,
      action: "update",
      beforeJson: JSON.stringify(before),
      afterJson: JSON.stringify(relationship)
    }
  });
  return NextResponse.json({ relationship });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await prisma.relationship.delete({ where: { id } });
  await prisma.auditLog.create({ data: { entityType: "relationship", entityId: id, action: "delete" } });
  return NextResponse.json({ ok: true });
}
