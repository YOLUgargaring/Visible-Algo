// 图渲染工具：把「图快照」绘制为节点圆 + 边线 + 边权标签（可选箭头），供图论板块复用。
// 图快照 g 约定：
//   n            节点数（1-based）
//   pos          Map<node, {x,y}>
//   edges        [{u,v,w}]（可缺省 w）
//   directed     是否画箭头
//   nodeRoles    {node: role}
//   edgeRoles    {edgeIndex: role}
//   nodeLabels   {node: 附加文本}（如 "d=5"）
// 同一对节点的重边会自动错开；自环会画成侧向回路；边权标签和节点附加标签
// 会根据可用宽度缩放，避免密集图中覆盖节点或溢出舞台。

import { el, fitText, ROLE_COLORS } from "./scenes.js";

const NODE_R = 18;
const EDGE_PAD = 24;

function clamp(x, lo, hi) {
  return Math.max(lo, Math.min(hi, x));
}

function norm(x, y) {
  const l = Math.hypot(x, y);
  return l < 1e-9 ? [0, 0] : [x / l, y / l];
}

function drawArrowHead(stage, x, y, tx, ty, color, size = 8, opacity = 1) {
  const [ux, uy] = norm(tx, ty);
  if (!ux && !uy) return;
  const px = -uy * size * 0.65, py = ux * size * 0.65;
  const bx = x - ux * size, by = y - uy * size;
  el("polygon", {
    points: `${x},${y} ${bx + px},${by + py} ${bx - px},${by - py}`,
    fill: color, opacity,
  }, stage.root);
}

function drawEdgeLabel(stage, x, y, value, color, maxWidth = 140) {
  if (value == null) return;
  const available = Math.max(18, Math.min(maxWidth, stage.w - 8));
  const fitted = fitText(value, available - 8, { baseSize: 11, minSize: 8, pad: 2, compressAt: 1.15 });
  const boxW = Math.max(26, Math.min(available, fitted.estimated + 12));
  const boxH = 18;
  const cx = clamp(x, boxW / 2 + 3, stage.w - boxW / 2 - 3);
  const cy = clamp(y, boxH / 2 + 2, stage.h - boxH / 2 - 2);
  el("rect", {
    x: cx - boxW / 2, y: cy - boxH / 2, width: boxW, height: boxH, rx: 5,
    fill: "#ffffff", stroke: color === "#94a3b8" ? "#e2e8f0" : color, "stroke-width": 1,
    opacity: 0.94,
  }, stage.root);
  el("text", {
    x: cx, y: cy + 1, "text-anchor": "middle", "dominant-baseline": "middle",
    fill: "#334155", "font-weight": 600, ...fitted.attrs,
  }, stage.root).textContent = value;
}

function boundedCurve(stage, midX, midY, px, py, requested) {
  if (Math.abs(requested) < 1e-9) return 0;
  let lo = -Infinity, hi = Infinity;
  const update = (component, middle, upper) => {
    if (Math.abs(component) < 1e-9) return;
    const a = (EDGE_PAD - middle) / component;
    const b = (upper - EDGE_PAD - middle) / component;
    lo = Math.max(lo, Math.min(a, b));
    hi = Math.min(hi, Math.max(a, b));
  };
  update(px, midX, stage.w);
  update(py, midY, stage.h);
  if (lo > hi) return 0;
  return clamp(requested, lo, hi);
}

/** 画一条边（可带权标签、箭头、弯曲偏移和自环）。 */
export function drawEdge(stage, x1, y1, x2, y2, {
  w, color = "#94a3b8", directed = false, curve = 0, nodeR = NODE_R,
  width = 1.8, dash = null, opacity = 1, label = true, loopSide = 1,
  labelMaxWidth = 140,
} = {}) {
  const dx = x2 - x1, dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 1) {
    const side0 = loopSide < 0 ? -1 : 1;
    const loopW = Math.min(58, Math.max(38, stage.w * 0.06));
    const loopH = Math.min(58, Math.max(36, stage.h * 0.12));
    const side = x1 + side0 * (loopW + nodeR + 8) < stage.w - EDGE_PAD
      && x1 + side0 * (loopW + nodeR + 8) > EDGE_PAD ? side0 : -side0;
    // 让回路起止点落在节点圆周附近，避免被节点填充完全遮住。
    const sx = x1 + side * nodeR * 0.92, sy = y1 - nodeR * 0.38;
    const ex = x1 + side * nodeR * 0.92, ey = y1 + nodeR * 0.38;
    const cx = clamp(x1 + side * loopW, EDGE_PAD, stage.w - EDGE_PAD);
    const topY = clamp(y1 - loopH, EDGE_PAD, stage.h - EDGE_PAD);
    const bottomY = clamp(y1 + loopH, EDGE_PAD, stage.h - EDGE_PAD);
    el("path", {
      d: `M ${sx} ${sy} C ${cx} ${topY}, ${cx} ${bottomY}, ${ex} ${ey}`,
      fill: "none", stroke: color, "stroke-width": width,
      "stroke-dasharray": dash, opacity,
    }, stage.root);
    if (directed) drawArrowHead(stage, ex, ey, ex - cx, ey - bottomY, color, 8, opacity);
    if (label && w != null) drawEdgeLabel(stage, cx, y1, w, color, labelMaxWidth);
    return;
  }

  const [ux, uy] = norm(dx, dy);
  const r = nodeR + 2;
  const sx = x1 + ux * r, sy = y1 + uy * r;
  const ex = x2 - ux * r, ey = y2 - uy * r;
  const midX = (sx + ex) / 2, midY = (sy + ey) / 2;
  const [px, py] = norm(-dy, dx);
  const actualCurve = boundedCurve(stage, midX, midY, px, py, Number.isFinite(curve) ? curve : 0);
  const ctrlX = midX + px * actualCurve, ctrlY = midY + py * actualCurve;
  const curved = Math.abs(actualCurve) >= 1;
  const pathD = curved
    ? `M ${sx} ${sy} Q ${ctrlX} ${ctrlY} ${ex} ${ey}`
    : `M ${sx} ${sy} L ${ex} ${ey}`;
  el("path", {
    d: pathD, fill: "none", stroke: color, "stroke-width": width,
    "stroke-dasharray": dash, opacity,
  }, stage.root);
  if (directed) {
    const tx = curved ? ex - ctrlX : ex - sx;
    const ty = curved ? ey - ctrlY : ey - sy;
    drawArrowHead(stage, ex, ey, tx, ty, color, 8, opacity);
  }
  if (label && w != null) drawEdgeLabel(stage, curved ? ctrlX : midX, curved ? ctrlY : midY, w, color, labelMaxWidth);
}

function pairKey(e) {
  return `${Math.min(e.u, e.v)}-${Math.max(e.u, e.v)}`;
}

/** 为同一节点对的重边分配屏幕上的对称弯曲量。 */
export function edgeCurves(edges) {
  const groups = new Map();
  edges.forEach((edge, index) => {
    if (edge.u === edge.v) return;
    const key = pairKey(edge);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(index);
  });
  const curves = new Array(edges.length).fill(0);
  for (const indexes of groups.values()) {
    if (indexes.length < 2) continue;
    const gap = Math.min(28, Math.max(16, 60 / Math.max(1, indexes.length - 1)));
    const middle = (indexes.length - 1) / 2;
    indexes.forEach((index, rank) => {
      const e = edges[index];
      const physical = (rank - middle) * gap;
      // canonical 方向以较小编号到较大编号为准；反向边换算回自身方向，
      // 使双向边真正位于两侧，而不是被画到同一条曲线上。
      curves[index] = e.u <= e.v ? physical : -physical;
    });
  }
  return curves;
}

export function renderGraph(stage, g, { clear = true, nodeR = NODE_R, showEdgeLabels = true } = {}) {
  if (clear) stage.clear();
  const pos = g.pos || new Map();
  const edges = g.edges || [];
  const nodeRoles = g.nodeRoles || {};
  const edgeRoles = g.edgeRoles || {};
  const nodeLabels = g.nodeLabels || {};
  const directed = !!g.directed;
  const curves = edgeCurves(edges);

  for (let i = 0; i < edges.length; i++) {
    const e = edges[i];
    const a = pos.get(e.u), b = pos.get(e.v);
    if (!a || !b) continue;
    const role = edgeRoles[i] || "base";
    const c = ROLE_COLORS[role] || ROLE_COLORS.base;
    const loopSide = e.u === e.v ? (i % 2 ? -1 : 1) * (a.x < stage.w / 2 ? 1 : -1) : 1;
    drawEdge(stage, a.x, a.y, b.x, b.y, {
      w: e.w, color: c.stroke, directed, curve: curves[i], nodeR,
      width: role === "update" || role === "result" ? 2.6 : 1.8,
      opacity: role === "dim" ? 0.48 : 0.9, label: showEdgeLabels,
      loopSide,
    });
  }
  for (let u = 1; u <= g.n; u++) {
    const p = pos.get(u);
    if (!p) continue;
    const role = nodeRoles[u] || "base";
    const c = ROLE_COLORS[role] || ROLE_COLORS.base;
    el("circle", { cx: p.x, cy: p.y, r: nodeR, fill: c.fill, stroke: c.stroke, "stroke-width": 2 }, stage.root);
    el("text", {
      x: p.x, y: p.y + 1, "text-anchor": "middle", "dominant-baseline": "middle",
      fill: c.text, "font-size": 13, "font-weight": 700,
    }, stage.root).textContent = u;
    if (nodeLabels[u] != null) {
      const fitted = fitText(nodeLabels[u], 132, { baseSize: 10.5, minSize: 8, pad: 2, compressAt: 1.2 });
      const labelY = clamp(p.y + nodeR + 12, 12, stage.h - 4);
      el("text", {
        x: p.x, y: labelY, "text-anchor": "middle", fill: c.text, ...fitted.attrs,
      }, stage.root).textContent = fitted.value;
    }
  }
}
