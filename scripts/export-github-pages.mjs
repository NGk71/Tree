import { PrismaClient } from "@prisma/client";
import fs from "node:fs";
import path from "node:path";

const prisma = new PrismaClient();
const outDir = path.join(process.cwd(), "github-pages");

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function pageShell({ title, body, depth = 0 }) {
  const prefix = depth === 0 ? "." : "../".repeat(depth);
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
  <link rel="stylesheet" href="${prefix}/assets/site.css" />
</head>
<body>
  <header class="topbar">
    <a class="brand" href="${prefix}/index.html">东武刘氏家谱</a>
    <nav><a href="${prefix}/index.html">家谱树</a></nav>
  </header>
  ${body}
  <script src="${prefix}/assets/tree.js"></script>
</body>
</html>`;
}

async function loadStaticTree(rootId, visited = new Set()) {
  if (visited.has(rootId)) return null;
  visited.add(rootId);
  const person = await prisma.person.findUniqueOrThrow({ where: { id: rootId } });
  const relations = await prisma.relationship.findMany({
    where: {
      fromPersonId: rootId,
      relationshipType: { in: ["biological_parent", "heir_parent", "adoptive_parent"] },
      toPerson: { deletedAt: null }
    },
    orderBy: { toPerson: { sequenceInGeneration: "asc" } }
  });
  const childIds = [...new Set(relations.map((rel) => rel.toPersonId))];
  const children = [];
  for (const childId of childIds) {
    const child = await loadStaticTree(childId, visited);
    if (child) children.push(child);
  }
  return {
    id: person.id,
    displayName: person.displayName,
    generation: person.generation,
    courtesyName: person.courtesyName,
    artName: person.artName,
    children
  };
}

function renderTreeNode(node) {
  const note = node.courtesyName ? `字 ${node.courtesyName}` : node.artName ? `号 ${node.artName}` : "查看详情";
  return `<div class="tree-node">
    <a class="person-card" href="people/${node.id}/index.html">
      <strong>${escapeHtml(node.displayName)}</strong>
      <span>第 ${node.generation} 世</span>
      <span>${escapeHtml(note)}</span>
    </a>
    ${
      node.children.length
        ? `<div class="branch-line"></div><div class="tree-level">${node.children.map(renderTreeNode).join("")}</div>`
        : ""
    }
  </div>`;
}

function renderPersonLink(person, currentId) {
  const href = person.id === currentId ? "#" : `../${person.id}/index.html`;
  return `<p><a href="${href}">${escapeHtml(person.displayName)}</a><span class="muted"> · 第 ${person.generation} 世</span></p>`;
}

async function main() {
  fs.rmSync(outDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  fs.mkdirSync(path.join(outDir, "assets"), { recursive: true });

  const root = await prisma.person.findFirst({ where: { generation: 1, deletedAt: null }, orderBy: { createdAt: "asc" } });
  if (!root) throw new Error("No root person found.");

  const [peopleCount, relationCount, issueCount, tree] = await Promise.all([
    prisma.person.count({ where: { deletedAt: null } }),
    prisma.relationship.count(),
    prisma.importIssue.count({ where: { status: "open" } }),
    loadStaticTree(root.id)
  ]);

  const home = pageShell({
    title: "东武刘氏家谱",
    body: `<main class="page">
      <section class="page-title">
        <div>
          <h1>家谱树</h1>
          <p>从 Word 家谱导入的人物已经整理为静态网站。滚动鼠标滚轮缩放，按住空白处拖动家谱树，点击人物卡片进入详情。</p>
        </div>
      </section>
      <section class="stat-row">
        <div class="panel stat"><strong>${peopleCount}</strong><span>人物条目</span></div>
        <div class="panel stat"><strong>${relationCount}</strong><span>已识别关系</span></div>
        <div class="panel stat"><strong>${issueCount}</strong><span>待校对问题</span></div>
      </section>
      <section class="panel tree-shell">
        <div class="tree-controls">
          <div><h2>家谱关系树</h2><p>滚轮缩放，按住空白处拖动，点击人物查看详情。</p></div>
          <div class="zoom-buttons"><strong id="zoom-label">72%</strong><button class="button secondary icon-button" id="reset-view" title="恢复视图">恢复</button></div>
        </div>
        <div class="tree-wrap" id="tree-wrap">
          <div class="tree-scale" id="tree-scale">${renderTreeNode(tree)}</div>
        </div>
      </section>
    </main>`
  });
  fs.writeFileSync(path.join(outDir, "index.html"), home);

  const people = await prisma.person.findMany({
    where: { deletedAt: null },
    include: {
      relationsFrom: { include: { toPerson: true } },
      relationsTo: { include: { fromPerson: true } }
    },
    orderBy: [{ generation: "asc" }, { sequenceInGeneration: "asc" }]
  });

  for (const person of people) {
    const dir = path.join(outDir, "people", person.id);
    fs.mkdirSync(dir, { recursive: true });
    const parents = person.relationsTo.filter((rel) => ["biological_parent", "heir_parent", "adoptive_parent"].includes(rel.relationshipType));
    const children = person.relationsFrom.filter((rel) => ["biological_parent", "heir_parent", "adoptive_parent"].includes(rel.relationshipType));
    const html = pageShell({
      title: person.displayName,
      depth: 2,
      body: `<main class="page">
        <section class="page-title">
          <div>
            <h1>${escapeHtml(person.displayName)}</h1>
            <p>第 ${person.generation} 世${person.courtesyName ? ` · 字 ${escapeHtml(person.courtesyName)}` : ""}${person.artName ? ` · 号 ${escapeHtml(person.artName)}` : ""}</p>
          </div>
          <a class="button secondary" href="../../index.html">返回家谱树</a>
        </section>
        <section class="detail-layout">
          <div class="grid">
            <div class="panel detail-section">
              <h2>基本信息</h2>
              <div class="kv">
                <span>姓名</span><span>${escapeHtml(person.displayName)}</span>
                <span>世代</span><span>${escapeHtml(person.generationLabel)}</span>
                <span>字</span><span>${escapeHtml(person.courtesyName ?? "未载")}</span>
                <span>号</span><span>${escapeHtml(person.artName ?? "未载")}</span>
                <span>享年</span><span>${person.ageAtDeath ? `${person.ageAtDeath} 岁` : "未载"}</span>
                <span>忌日</span><span>${escapeHtml(person.deathAnniversaryText ?? "未载")}</span>
                <span>葬地</span><span>${escapeHtml(person.burialPlace ?? "未载")}</span>
              </div>
            </div>
            <div class="panel detail-section"><h2>原文</h2><p class="raw-text">${escapeHtml(person.rawEntry)}</p></div>
          </div>
          <aside class="grid">
            <div class="panel detail-section">
              <h2>父辈</h2>
              ${parents.length ? parents.map((rel) => renderPersonLink(rel.fromPerson, person.id)).join("") : '<p class="muted">未识别</p>'}
              <h2>子辈</h2>
              ${children.length ? children.map((rel) => renderPersonLink(rel.toPerson, person.id)).join("") : '<p class="muted">未识别</p>'}
            </div>
          </aside>
        </section>
      </main>`
    });
    fs.writeFileSync(path.join(dir, "index.html"), html);
  }

  fs.writeFileSync(path.join(outDir, "assets", "tree.js"), `(() => {
  const wrap = document.getElementById("tree-wrap");
  const scaleEl = document.getElementById("tree-scale");
  const label = document.getElementById("zoom-label");
  const reset = document.getElementById("reset-view");
  if (!wrap || !scaleEl) return;
  let zoom = 0.72;
  let pan = { x: 24, y: 24 };
  let drag = null;
  function apply() {
    scaleEl.style.transform = \`translate(\${pan.x}px, \${pan.y}px) scale(\${zoom})\`;
    if (label) label.textContent = Math.round(zoom * 100) + "%";
  }
  wrap.addEventListener("wheel", (event) => {
    event.preventDefault();
    zoom = Math.min(1.7, Math.max(0.25, zoom - event.deltaY * 0.0012));
    apply();
  }, { passive: false });
  wrap.addEventListener("pointerdown", (event) => {
    if (event.target.closest("a")) return;
    wrap.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, panX: pan.x, panY: pan.y };
    wrap.classList.add("dragging");
  });
  wrap.addEventListener("pointermove", (event) => {
    if (!drag || drag.id !== event.pointerId) return;
    pan = { x: drag.panX + event.clientX - drag.x, y: drag.panY + event.clientY - drag.y };
    apply();
  });
  function stopDrag() { drag = null; wrap.classList.remove("dragging"); }
  wrap.addEventListener("pointerup", stopDrag);
  wrap.addEventListener("pointercancel", stopDrag);
  if (reset) reset.addEventListener("click", () => { zoom = 0.72; pan = { x: 24, y: 24 }; apply(); });
  apply();
})();`);

  fs.writeFileSync(path.join(outDir, "assets", "site.css"), fs.readFileSync(path.join(process.cwd(), "src", "app", "globals.css"), "utf8"));
  console.log(`GitHub Pages site exported to ${outDir}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
