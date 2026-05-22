import { prisma } from "@/lib/db";
import { getTree } from "@/lib/tree";
import { TreeView } from "@/app/TreeView";

export default async function Home() {
  const [tree, peopleCount, relationCount, issueCount] = await Promise.all([
    getTree(undefined, 20),
    prisma.person.count({ where: { deletedAt: null } }),
    prisma.relationship.count(),
    prisma.importIssue.count({ where: { status: "open" } })
  ]);

  return (
    <main className="page">
      <section className="page-title">
        <div>
          <h1>家谱树</h1>
          <p>
            从 Word 家谱导入的人物已经进入数据库。首页直接展示已识别关系的完整家谱树，点击人物卡片可以查看原文和关系。
          </p>
        </div>
      </section>

      <section className="stat-row">
        <div className="panel stat">
          <strong>{peopleCount}</strong>
          <span>人物条目</span>
        </div>
        <div className="panel stat">
          <strong>{relationCount}</strong>
          <span>已识别关系</span>
        </div>
        <div className="panel stat">
          <strong>{issueCount}</strong>
          <span>待校对问题</span>
        </div>
      </section>

      {tree ? <TreeView tree={tree} /> : <section className="panel tree-wrap">请先导入家谱数据。</section>}
    </main>
  );
}
