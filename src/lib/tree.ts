import { prisma } from "@/lib/db";

export type TreePerson = {
  id: string;
  displayName: string;
  givenName: string;
  generation: number;
  courtesyName: string | null;
  artName: string | null;
  children: TreePerson[];
};

export async function getTree(rootId?: string, depth = 5) {
  const root =
    (rootId
      ? await prisma.person.findFirst({ where: { id: rootId, deletedAt: null } })
      : await prisma.person.findFirst({
          where: { generation: 1, deletedAt: null },
          orderBy: { createdAt: "asc" }
        })) ?? null;

  if (!root) return null;
  return loadNode(root.id, depth, new Set());
}

async function loadNode(id: string, depth: number, visited: Set<string>): Promise<TreePerson | null> {
  if (visited.has(id)) return null;
  visited.add(id);

  const person = await prisma.person.findUniqueOrThrow({ where: { id } });
  const childRelations =
    depth <= 0
      ? []
      : await prisma.relationship.findMany({
          where: {
            fromPersonId: id,
            relationshipType: { in: ["biological_parent", "heir_parent", "adoptive_parent"] },
            toPerson: { deletedAt: null }
          },
          include: { toPerson: true },
          orderBy: { toPerson: { sequenceInGeneration: "asc" } }
        });

  const uniqueChildIds = [...new Set(childRelations.map((rel) => rel.toPersonId))];
  const children: TreePerson[] = [];
  for (const childId of uniqueChildIds) {
    const child = await loadNode(childId, depth - 1, visited);
    if (child) children.push(child);
  }

  return {
    id: person.id,
    displayName: person.displayName,
    givenName: person.givenName,
    generation: person.generation,
    courtesyName: person.courtesyName,
    artName: person.artName,
    children
  };
}
