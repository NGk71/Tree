(() => {
  const wrap = document.getElementById("tree-wrap");
  const scaleEl = document.getElementById("tree-scale");
  const label = document.getElementById("zoom-label");
  const reset = document.getElementById("reset-view");
  if (!wrap || !scaleEl) return;
  let zoom = 0.72;
  let pan = { x: 24, y: 24 };
  let drag = null;
  function apply() {
    scaleEl.style.transform = `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`;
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
})();