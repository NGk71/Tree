"use client";

import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { PointerEvent, WheelEvent, useRef, useState } from "react";
import type { TreePerson } from "@/lib/tree";

function TreeNode({ node }: { node: TreePerson }) {
  return (
    <div className="tree-node">
      <Link className="person-card" href={`/people/${node.id}`}>
        <strong>{node.displayName}</strong>
        <span>第 {node.generation} 世</span>
        <span>{node.courtesyName ? `字 ${node.courtesyName}` : node.artName ? `号 ${node.artName}` : "查看详情"}</span>
      </Link>
      {node.children.length > 0 ? (
        <>
          <div className="branch-line" />
          <div className="tree-level">
            {node.children.map((child) => (
              <TreeNode key={child.id} node={child} />
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}

export function TreeView({ tree }: { tree: TreePerson }) {
  const [zoom, setZoom] = useState(0.72);
  const [pan, setPan] = useState({ x: 24, y: 24 });
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef({ pointerId: 0, startX: 0, startY: 0, panX: 0, panY: 0, moved: false });

  function resetView() {
    setZoom(0.72);
    setPan({ x: 24, y: 24 });
  }

  function handleWheel(event: WheelEvent<HTMLDivElement>) {
    event.preventDefault();
    const nextZoom = Math.min(1.7, Math.max(0.25, zoom - event.deltaY * 0.0012));
    setZoom(nextZoom);
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    const target = event.target as HTMLElement;
    if (target.closest("a")) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      panX: pan.x,
      panY: pan.y,
      moved: false
    };
    setDragging(true);
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!dragging || dragRef.current.pointerId !== event.pointerId) return;
    const dx = event.clientX - dragRef.current.startX;
    const dy = event.clientY - dragRef.current.startY;
    if (Math.abs(dx) + Math.abs(dy) > 4) dragRef.current.moved = true;
    setPan({ x: dragRef.current.panX + dx, y: dragRef.current.panY + dy });
  }

  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    if (dragRef.current.pointerId === event.pointerId) setDragging(false);
  }

  return (
    <section className="panel tree-shell">
      <div className="tree-controls">
        <div>
          <h2>家谱关系树</h2>
          <p>滚动鼠标滚轮缩放，按住空白处拖动家谱树，点击人物卡片进入详情。</p>
        </div>
        <div className="zoom-buttons">
          <strong>{Math.round(zoom * 100)}%</strong>
          <button className="button secondary icon-button" onClick={resetView} title="恢复视图">
            <RotateCcw size={16} />
          </button>
        </div>
      </div>
      <div
        className={`tree-wrap ${dragging ? "dragging" : ""}`}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <div className="tree-scale" style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}>
          <TreeNode node={tree} />
        </div>
      </div>
    </section>
  );
}
