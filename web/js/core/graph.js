// 图渲染工具：把「图快照」绘制为节点圆 + 边线 + 边权标签（可选箭头），供图论板块复用。
// 图快照 g 约定：
//   n            节点数（1-based）
//   pos          Map<node, {x,y}>
//   edges        [{u,v,w}]（可缺省 w）
//   directed     是否画箭头
//   nodeRoles    {node: role}
//   edgeRoles    {edgeIndex: role}
//   nodeLabels   {node: 附加文本}（如 "d=5"）
// 同一对节点的重边会自动错开；自环会画成侧向回路；边权标签统一布局，
// 优先沿所属边避让其它标签/节点，必要时用引导线说明归属，不随角色颜色跳动。

import { el, fitText, ROLE_COLORS } from "./scenes.js";

const NODE_R = 18;
const EDGE_PAD = 24;
const LABEL_GAP = 5;
const labelCache = new WeakMap();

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

function edgeLabelSize(value, maxWidth = 140) {
  const available = Math.max(18, maxWidth);
  const fitted = fitText(value, available - 8, { baseSize: 11, minSize: 8, pad: 2, compressAt: 1.15 });
  return { w: Math.min(available, Math.max(26, fitted.estimated + 12)), h: 18, fitted };
}

function drawEdgeLabel(stage, x, y, value, color, maxWidth = 140, placement = null, edge = null, index = null, directed = false) {
  if (value == null) return;
  const size = edgeLabelSize(value, placement ? placement.w : Math.min(maxWidth, stage.w - 8));
  const boxW = placement ? placement.w : size.w, boxH = size.h;
  const cx = placement ? placement.x : clamp(x, boxW / 2 + 3, stage.w - boxW / 2 - 3);
  const cy = placement ? placement.y : clamp(y, boxH / 2 + 2, stage.h - boxH / 2 - 2);
  const attrs = index == null ? {} : { "data-edge-index": index, "data-edge-u": edge.u, "data-edge-v": edge.v, "data-graph-label": "weight" };
  const rect = el("rect", {
    x: cx - boxW / 2, y: cy - boxH / 2, width: boxW, height: boxH, rx: 5,
    fill: "#ffffff", stroke: color === "#94a3b8" ? "#e2e8f0" : color, "stroke-width": 1,
    opacity: 0.96, ...attrs,
    ...(placement ? { "data-anchor-x": placement.ax, "data-anchor-y": placement.ay, "data-label-t": placement.t } : {}),
  }, stage.root);
  const text = el("text", {
    x: cx, y: cy + 1, "text-anchor": "middle", "dominant-baseline": "middle",
    fill: "#334155", "font-weight": 600, ...size.fitted.attrs, ...attrs,
  }, stage.root);
  text.textContent = value;
  if (edge) el("title", {}, rect).textContent = `${edge.u}${directed ? "→" : "—"}${edge.v}，边权 ${value}`;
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
  labelMaxWidth = 140, edgeIndex = null,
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
      "stroke-dasharray": dash, opacity, ...(edgeIndex == null ? {} : { "data-edge-index": edgeIndex }),
    }, stage.root);
    if (directed) drawArrowHead(stage, ex, ey, ex - cx, ey - bottomY, color, 8, opacity);
    const point = (t) => {
      const s = 1 - t;
      return { x: s ** 3 * sx + 3 * s * s * t * cx + 3 * s * t * t * cx + t ** 3 * ex,
        y: s ** 3 * sy + 3 * s * s * t * topY + 3 * s * t * t * bottomY + t ** 3 * ey };
    };
    const geometry = { point, tangent: (t) => ({ x: 3 * (1 - t) ** 2 * (cx - sx) + 3 * t * t * (ex - cx),
      y: 3 * (1 - t) ** 2 * (topY - sy) + 6 * (1 - t) * t * (bottomY - topY) + 3 * t * t * (ey - bottomY) }) };
    if (label && w != null) { const p = point(0.5); drawEdgeLabel(stage, p.x, p.y, w, color, labelMaxWidth); }
    return geometry;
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
    "stroke-dasharray": dash, opacity, ...(edgeIndex == null ? {} : { "data-edge-index": edgeIndex }),
  }, stage.root);
  if (directed) {
    const tx = curved ? ex - ctrlX : ex - sx;
    const ty = curved ? ey - ctrlY : ey - sy;
    drawArrowHead(stage, ex, ey, tx, ty, color, 8, opacity);
  }
  const geometry = {
    point: (t) => curved ? { x: (1 - t) ** 2 * sx + 2 * (1 - t) * t * ctrlX + t * t * ex,
      y: (1 - t) ** 2 * sy + 2 * (1 - t) * t * ctrlY + t * t * ey } : { x: sx + t * (ex - sx), y: sy + t * (ey - sy) },
    tangent: (t) => curved ? { x: 2 * (1 - t) * (ctrlX - sx) + 2 * t * (ex - ctrlX),
      y: 2 * (1 - t) * (ctrlY - sy) + 2 * t * (ey - ctrlY) } : { x: ex - sx, y: ey - sy },
  };
  if (label && w != null) { const p = geometry.point(0.5); drawEdgeLabel(stage, p.x, p.y, w, color, labelMaxWidth); }
  return geometry;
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

function boxesOverlap(a, b, gap = LABEL_GAP) {
  return Math.abs(a.x - b.x) < (a.w + b.w) / 2 + gap && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + gap;
}

function circleOverlap(box, point, radius) {
  const dx = Math.max(0, Math.abs(point.x - box.x) - box.w / 2);
  const dy = Math.max(0, Math.abs(point.y - box.y) - box.h / 2);
  return dx * dx + dy * dy < radius * radius;
}

function segmentHitsBox(a, b, box) {
  let low = 0, high = 1;
  for (const key of ["x", "y"]) {
    const half = (key === "x" ? box.w : box.h) / 2 + 2;
    const d = b[key] - a[key], min = box[key] - half, max = box[key] + half;
    if (Math.abs(d) < 1e-9) { if (a[key] < min || a[key] > max) return false; }
    else {
      const t1 = (min - a[key]) / d, t2 = (max - a[key]) / d;
      low = Math.max(low, Math.min(t1, t2)); high = Math.min(high, Math.max(t1, t2));
      if (low > high) return false;
    }
  }
  return true;
}

/** 全图统一摆放边权；仅依赖几何/权值和附加标签的有无，不依赖高亮或当前距离文本。 */
function placeEdgeLabels(stage, g, geometries, { nodeR, labelBounds, labelMaxWidth }) {
  const bounds = { left: 24, top: 40, right: stage.w - 24, bottom: stage.h - 24, ...labelBounds };
  bounds.left = Math.max(3, bounds.left); bounds.right = Math.min(stage.w - 3, bounds.right);
  bounds.top = Math.max(11, bounds.top); bounds.bottom = Math.min(stage.h - 11, bounds.bottom);
  const edges = g.edges || [], pos = g.pos || new Map();
  const signature = JSON.stringify([stage.w, stage.h, nodeR, labelMaxWidth, bounds,
    [...pos].map(([u, p]) => [u, p.x, p.y]), edges.map((e) => [e.u, e.v, String(e.w)]),
    Object.keys(g.nodeLabels || {}).filter((u) => g.nodeLabels[u] != null).sort()]);
  const cached = labelCache.get(edges);
  if (cached?.signature === signature) return cached.placements;
  const placements = new Map(), occupied = [];
  const points = [...pos.values()];
  const nodeText = [...pos].filter(([u]) => g.nodeLabels?.[u] != null).map(([_u, p]) => ({
    x: p.x, y: clamp(p.y + nodeR + 12, 12, stage.h - 4), w: 132, h: 16,
  }));
  const samples = geometries.map((geometry) => geometry ? Array.from({ length: 17 }, (_v, j) => geometry.point(j / 16)) : []);
  const times = [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8, 0.15, 0.85];
  const offsets = [0, 24, -24, 42, -42, 64, -64];
  const items = edges.flatMap((edge, index) => edge.w == null || !geometries[index] ? [] : [{
    edge, index, ...edgeLabelSize(edge.w, Math.min(labelMaxWidth, bounds.right - bounds.left)),
  }]);
  // 先摆长标签；其余按端点排序，避免单纯“后画覆盖先画”，同一帧角色变化也不会重排。
  items.sort((a, b) => b.w - a.w || a.edge.u - b.edge.u || a.edge.v - b.edge.v || a.index - b.index);
  const free = (box) => box.x - box.w / 2 >= bounds.left && box.x + box.w / 2 <= bounds.right
    && box.y - box.h / 2 >= bounds.top && box.y + box.h / 2 <= bounds.bottom
    && !occupied.some((other) => boxesOverlap(box, other))
    && !points.some((p) => circleOverlap(box, p, nodeR + 6))
    && !nodeText.some((other) => boxesOverlap(box, other, 3));
  for (const item of items) {
    const geometry = geometries[item.index], middle = geometry.point(0.5);
    let best = null, bestScore = Infinity;
    const consider = (box) => {
      if (!free(box)) return;
      const displacement = Math.hypot(box.x - box.ax, box.y - box.ay);
      const crosses = samples.reduce((count, path, index) => index === item.index ? count
        : count + (path.some((p, j) => j && segmentHitsBox(path[j - 1], p, box)) ? 1 : 0), 0);
      const score = crosses * 1000 + Math.hypot(box.x - middle.x, box.y - middle.y) + displacement * 4;
      if (score < bestScore) { best = box; bestScore = score; }
    };
    for (const t of times) {
      const anchor = geometry.point(t), tangent = geometry.tangent(t), [nx, ny] = norm(-tangent.y, tangent.x);
      for (const offset of offsets) consider({
        x: clamp(anchor.x + nx * offset, bounds.left + item.w / 2, bounds.right - item.w / 2),
        y: clamp(anchor.y + ny * offset, bounds.top + item.h / 2, bounds.bottom - item.h / 2),
        w: item.w, h: item.h, ax: anchor.x, ay: anchor.y, t,
      });
    }
    // 密集/短边找不到近邻空位时，在本图区域内找空格，并用引导线保留明确归属。
    // 最后才压缩标签宽度（完整数值仍在文字与 title 中），不改点位置、不扩大到其它面板。
    if (!best) {
      for (const w of [item.w, ...[96, 64, 40, 26].filter((w) => w < item.w)]) {
        for (let y = bounds.top + item.h / 2; y <= bounds.bottom - item.h / 2; y += 10) {
          for (let x = bounds.left + w / 2; x <= bounds.right - w / 2; x += 10) {
            const box = { x, y, w, h: item.h, ax: middle.x, ay: middle.y, t: 0.5 };
            if (!free(box)) continue;
            let nearest = Infinity;
            for (const t of times) {
              const p = geometry.point(t), d = Math.hypot(x - p.x, y - p.y);
              if (d < nearest) { nearest = d; box.ax = p.x; box.ay = p.y; box.t = t; }
            }
            consider(box);
          }
        }
        if (best) break;
      }
    }
    if (!best) throw new Error("图形区域过小，无法容纳全部边权标签，请减少边数或扩大图形区域。");
    placements.set(item.index, best); occupied.push(best);
  }
  labelCache.set(edges, { signature, placements });
  return placements;
}

export function renderGraph(stage, g, { clear = true, nodeR = NODE_R, showEdgeLabels = true, labelBounds = {}, labelMaxWidth = 140 } = {}) {
  if (clear) stage.clear();
  const pos = g.pos || new Map();
  const edges = g.edges || [];
  const nodeRoles = g.nodeRoles || {};
  const edgeRoles = g.edgeRoles || {};
  const nodeLabels = g.nodeLabels || {};
  const directed = !!g.directed;
  const curves = edgeCurves(edges);
  const geometries = new Array(edges.length).fill(null);

  for (let i = 0; i < edges.length; i++) {
    const e = edges[i];
    const a = pos.get(e.u), b = pos.get(e.v);
    if (!a || !b) continue;
    const role = edgeRoles[i] || "base";
    const c = ROLE_COLORS[role] || ROLE_COLORS.base;
    const loopSide = e.u === e.v ? (i % 2 ? -1 : 1) * (a.x < stage.w / 2 ? 1 : -1) : 1;
    geometries[i] = drawEdge(stage, a.x, a.y, b.x, b.y, {
      w: e.w, color: c.stroke, directed, curve: curves[i], nodeR,
      width: role === "update" || role === "result" ? 2.6 : 1.8,
      opacity: role === "dim" ? 0.48 : 0.9, label: false,
      loopSide, edgeIndex: i,
    });
  }
  if (showEdgeLabels && edges.some((e) => e.w != null)) {
    const placements = placeEdgeLabels(stage, g, geometries, { nodeR, labelBounds, labelMaxWidth });
    // 所有边先画完，再画引导线和所有标签；后输入的边也不能从先前权值文字上穿过去。
    for (const [index, p] of placements) {
      const dx = p.ax - p.x, dy = p.ay - p.y;
      if (Math.abs(dx) <= p.w / 2 + 1 && Math.abs(dy) <= p.h / 2 + 1) continue;
      const scale = Math.min(p.w / 2 / Math.max(Math.abs(dx), 1e-9), p.h / 2 / Math.max(Math.abs(dy), 1e-9));
      el("line", { x1: p.ax, y1: p.ay, x2: p.x + dx * scale, y2: p.y + dy * scale,
        stroke: "#64748b", "stroke-width": 1, "stroke-dasharray": "3 2", "data-weight-leader": index }, stage.root);
    }
    for (const [index, p] of placements) {
      const color = (ROLE_COLORS[edgeRoles[index] || "base"] || ROLE_COLORS.base).stroke;
      drawEdgeLabel(stage, p.x, p.y, edges[index].w, color, labelMaxWidth, p, edges[index], index, directed);
    }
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
        x: p.x, y: labelY, "text-anchor": "middle", fill: c.text, ...fitted.attrs, "data-graph-node-label": u,
      }, stage.root).textContent = fitted.value;
    }
  }
}
