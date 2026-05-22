import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";

export default async function PersonDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const person = await prisma.person.findFirst({
    where: { id, deletedAt: null },
    include: {
      relationsFrom: { include: { toPerson: true } },
      relationsTo: { include: { fromPerson: true } },
      locations: { include: { place: true }, orderBy: { startYear: "asc" } }
    }
  });

  if (!person) notFound();

  const children = person.relationsFrom.filter((rel) =>
    ["biological_parent", "heir_parent", "adoptive_parent"].includes(rel.relationshipType)
  );
  const parents = person.relationsTo.filter((rel) =>
    ["biological_parent", "heir_parent", "adoptive_parent"].includes(rel.relationshipType)
  );

  return (
    <main className="page">
      <section className="page-title">
        <div>
          <h1>{person.displayName}</h1>
          <p>
            第 {person.generation} 世
            {person.courtesyName ? ` · 字 ${person.courtesyName}` : ""}
            {person.artName ? ` · 号 ${person.artName}` : ""}
          </p>
        </div>
        <Link className="button secondary" href="/">
          返回家谱树
        </Link>
      </section>

      <section className="detail-layout">
        <div className="grid">
          <div className="panel detail-section">
            <h2>基本信息</h2>
            <div className="kv">
              <span>姓名</span>
              <span>{person.displayName}</span>
              <span>世代</span>
              <span>{person.generationLabel}</span>
              <span>字</span>
              <span>{person.courtesyName ?? "未载"}</span>
              <span>号</span>
              <span>{person.artName ?? "未载"}</span>
              <span>享年</span>
              <span>{person.ageAtDeath ? `${person.ageAtDeath} 岁` : "未载"}</span>
              <span>忌日</span>
              <span>{person.deathAnniversaryText ?? "未载"}</span>
              <span>葬地</span>
              <span>{person.burialPlace ?? "未载"}</span>
            </div>
          </div>

          <div className="panel detail-section">
            <h2>原文</h2>
            <p style={{ lineHeight: 1.9 }}>{person.rawEntry}</p>
          </div>
        </div>

        <aside className="grid">
          <div className="panel detail-section">
            <h2>关系</h2>
            <p>父辈</p>
            {parents.length ? (
              parents.map((rel) => (
                <p key={rel.id}>
                  <Link href={`/people/${rel.fromPersonId}`}>{rel.fromPerson.displayName}</Link>
                  <span style={{ color: "var(--muted)" }}> · {rel.relationshipType}</span>
                </p>
              ))
            ) : (
              <p style={{ color: "var(--muted)" }}>未识别</p>
            )}
            <p>子辈</p>
            {children.length ? (
              children.map((rel) => (
                <p key={rel.id}>
                  <Link href={`/people/${rel.toPersonId}`}>{rel.toPerson.displayName}</Link>
                  <span style={{ color: "var(--muted)" }}> · {rel.relationshipType}</span>
                </p>
              ))
            ) : (
              <p style={{ color: "var(--muted)" }}>未识别</p>
            )}
          </div>

          <div className="panel detail-section">
            <h2>城市位置</h2>
            {person.locations.length ? (
              person.locations.map((loc) => (
                <p key={loc.id}>
                  {loc.place.shortName}
                  <span style={{ color: "var(--muted)" }}>
                    {" "}
                    · {loc.locationType}
                    {loc.yearText ? ` · ${loc.yearText}` : ""}
                  </span>
                </p>
              ))
            ) : (
              <p style={{ color: "var(--muted)" }}>未识别城市位置</p>
            )}
          </div>
        </aside>
      </section>
    </main>
  );
}
