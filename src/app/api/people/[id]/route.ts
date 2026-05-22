import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const person = await prisma.person.findUnique({
    where: { id },
    include: { locations: { include: { place: true } }, relationsFrom: true, relationsTo: true }
  });
  return NextResponse.json({ person });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const before = await prisma.person.findUnique({ where: { id } });
  const body = await request.json();
  const person = await prisma.person.update({
    where: { id },
    data: {
      givenName: body.givenName,
      displayName: body.displayName,
      generation: body.generation ? Number(body.generation) : undefined,
      generationLabel: body.generationLabel,
      sequenceInGeneration: body.sequenceInGeneration === "" ? null : body.sequenceInGeneration ? Number(body.sequenceInGeneration) : undefined,
      courtesyName: body.courtesyName,
      artName: body.artName,
      residence: body.residence,
      burialPlace: body.burialPlace,
      rawEntry: body.rawEntry,
      biography: body.biography
    }
  });
  await prisma.auditLog.create({
    data: {
      entityType: "person",
      entityId: id,
      action: "update",
      beforeJson: JSON.stringify(before),
      afterJson: JSON.stringify(person)
    }
  });
  return NextResponse.json({ person });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const before = await prisma.person.findUnique({ where: { id } });
  const person = await prisma.person.update({ where: { id }, data: { deletedAt: new Date() } });
  await prisma.auditLog.create({
    data: { entityType: "person", entityId: id, action: "delete", beforeJson: JSON.stringify(before) }
  });
  return NextResponse.json({ person });
}
