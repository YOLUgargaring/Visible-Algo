// 渲染层：Stage（SVG 画布）+ 通用绘制原语。
// 每个板块的 render(snapshot, mount) 基于这些原语绘制，保证视觉一致、可复用。

const SVGNS = "http://www.w3.org/2000/svg";

/** 创建 SVG 元素 */
export function el(tag, attrs = {}, parent = null) {
  const node = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, v === null || v === undefined ? "" : String(v));
  }
  if (parent) parent.appendChild(node);
  return node;
}

/** 角色 → 配色（高亮/更新/查询等语义色） */
export const ROLE_COLORS = {
  base:    { fill: "#ffffff", stroke: "#cbd5e1", text: "#1f2937" },
  dim:     { fill: "#f1f5f9", stroke: "#e2e8f0", text: "#94a3b8" },
  active:  { fill: "#dbeafe", stroke: "#3b82f6", text: "#1d4ed8" },
  update:  { fill: "#dcfce7", stroke: "#16a34a", text: "#15803d" },
  query:   { fill: "#f3e8ff", stroke: "#9333ea", text: "#7e22ce" },
  mark:    { fill: "#fef3c7", stroke: "#d97706", text: "#b45309" },
  result:  { fill: "#fee2e2", stroke: "#dc2626", text: "#b91c1c" },
};

function textUnits(value) {
  return [...String(value ?? "")].reduce((sum, ch) => sum + (ch.charCodeAt(0) > 0x7f ? 1 : 0.62), 0);
}

/** 根据可用宽度估算文本占用，供格子、边权和版本 chip 复用。 */
export function fitText(text, width, { baseSize = 14, minSize = 8, pad = 10, compressAt = 1.35 } = {}) {
  const value = String(text ?? "");
  const available = Math.max(8, width - pad);
  // SVG 没有统一的文本测量 API；用中英文字符的近似宽度决定字号，
  // 极端长文本再用 textLength 做最后一道边界约束。
  const units = textUnits(value);
  const estimated = Math.max(1, units * baseSize);
  const fontSize = Math.max(minSize, Math.min(baseSize, baseSize * available / estimated));
  const attrs = { "font-size": fontSize };
  if (estimated > available * compressAt) {
    attrs.textLength = available;
    attrs.lengthAdjust = "spacingAndGlyphs";
  }
  return { value, attrs, estimated, compressed: estimated > available };
}

/** 根据格子宽度估算文本占用，避免长数字越出边界。 */
function fitCellText(text, width, baseSize = 14) {
  return fitText(text, width, { baseSize, minSize: 8, pad: 10 });
}

/** 通用矩形 + 文本的「格子」 */
export function drawCell(stage, x, y, w, h, text, role = "base", sub = null) {
  const c = ROLE_COLORS[role] || ROLE_COLORS.base;
  const fitted = fitCellText(text, w);
  el("rect", { x, y, width: w, height: h, rx: 6, fill: c.fill, stroke: c.stroke, "stroke-width": 1.6 }, stage.root);
  const valueNode = el("text", {
    x: x + w / 2, y: y + h / 2 + 1, "text-anchor": "middle",
    "dominant-baseline": "middle", fill: c.text, "font-weight": 600, ...fitted.attrs,
  }, stage.root);
  valueNode.textContent = fitted.value;
  if (fitted.compressed) valueNode.setAttribute("data-full-text", fitted.value);
  if (sub != null) {
    el("text", {
      x: x + w / 2, y: y - 6, "text-anchor": "middle", fill: "#94a3b8", "font-size": 11,
    }, stage.root).textContent = sub;
  }
}

/** 二次贝塞尔曲线箭头边 */
export function drawArc(stage, x1, y1, x2, y2, { color = "#94a3b8", width = 1.6, active = false } = {}) {
  const midY = Math.min(y1, y2) - Math.abs(x2 - x1) * 0.35 - 14;
  const d = `M ${x1} ${y1} Q ${(x1 + x2) / 2} ${midY} ${x2} ${y2}`;
  el("path", {
    d, fill: "none", stroke: color, "stroke-width": active ? 2.4 : width,
    "marker-end": active ? "url(#arrow)" : null, opacity: active ? 1 : 0.55,
  }, stage.root);
}

function curveUnit(x, y, fallbackX = 0, fallbackY = 0) {
  const length = Math.hypot(x, y);
  if (length >= 1e-9) return [x / length, y / length];
  const fallbackLength = Math.hypot(fallbackX, fallbackY);
  return fallbackLength >= 1e-9 ? [fallbackX / fallbackLength, fallbackY / fallbackLength] : [1, 0];
}

function curveClamp(value, lower, upper) {
  const lo = Math.min(lower, upper), hi = Math.max(lower, upper);
  return Math.max(lo, Math.min(hi, value));
}

/** 绘制一条裁剪到节点边界的二次贝塞尔曲线箭头，适合 suffix link/fail 等辅助指针。 */
export function drawCurvedArrow(stage, x1, y1, x2, y2, {
  color = "#f59e0b", width = 1.5, dash = "4 4", markerEnd = "url(#fail-arrow)",
  opacity = 0.82, nodeR = 16, bend = null, side = 1, pad = 24,
} = {}) {
  const dx = x2 - x1, dy = y2 - y1;
  const length = Math.hypot(dx, dy);
  if (length < 1) return;

  const ux = dx / length, uy = dy / length;
  const px = -uy, py = ux;
  const requestedBend = Number.isFinite(bend) ? Math.abs(bend) : Math.max(24, Math.min(72, length * 0.28));
  const direction = side < 0 ? -1 : 1;
  const midX = (x1 + x2) / 2, midY = (y1 + y2) / 2;
  const safePad = Math.max(4, Math.min(pad, stage.w / 3, stage.h / 3));
  const controlX = curveClamp(midX + px * requestedBend * direction, safePad, stage.w - safePad);
  const controlY = curveClamp(midY + py * requestedBend * direction, safePad, stage.h - safePad);
  const [startUx, startUy] = curveUnit(controlX - x1, controlY - y1, ux, uy);
  const [endUx, endUy] = curveUnit(x2 - controlX, y2 - controlY, ux, uy);
  const startX = x1 + startUx * nodeR, startY = y1 + startUy * nodeR;
  const endX = x2 - endUx * nodeR, endY = y2 - endUy * nodeR;
  const d = "M " + startX + " " + startY + " Q " + controlX + " " + controlY + " " + endX + " " + endY;
  el("path", {
    d, fill: "none", stroke: color, "stroke-width": width,
    "stroke-dasharray": dash, "marker-end": markerEnd, opacity,
  }, stage.root);
}

/** 按近似字符宽度切分文本，供面板布局和 SVG 绘制共同使用。 */
export function wrapText(text, { maxWidth = 860, baseSize = 11, conservative = false } = {}) {
  const value = String(text ?? "");
  const maxUnits = Math.max(1, maxWidth / (baseSize * (conservative ? 1 : 0.72)));
  const lines = [];
  let line = "", units = 0;
  const flush = () => { if (line || !lines.length) lines.push(line); line = ""; units = 0; };
  for (const ch of value) {
    if (ch === "\n") { flush(); continue; }
    const unitsOfChar = ch.charCodeAt(0) > 0x7f ? 1 : 0.62;
    if (line && units + unitsOfChar > maxUnits) flush();
    line += ch;
    units += unitsOfChar;
  }
  flush();
  return lines;
}

/** 在舞台中绘制可换行文本，返回实际占用高度。 */
export function drawWrappedText(stage, text, x, y, {
  maxWidth = 860, baseSize = 11, lineHeight = 16, fill = "#64748b", weight = 400, conservative = false,
} = {}) {
  const lines = wrapText(text, { maxWidth, baseSize, conservative });
  lines.forEach((item, i) => {
    const fitted = conservative ? fitText(item, maxWidth, { baseSize, pad: 2, compressAt: 1 }) : null;
    el("text", { x, y: y + i * lineHeight, fill, "font-size": baseSize, "font-weight": weight, ...(fitted?.attrs || {}) }, stage.root).textContent = item;
  });
  return { lines, height: lines.length * lineHeight };
}

/** 绘制可换行的版本/状态 chip 行，避免版本数量增加后横向溢出。 */
export function drawChipRow(stage, {
  items = [], x = 28, y = 16, chipW = 46, chipH = 22, gap = 8, rowGap = 6,
  rightPad = 28, label = (_item, index) => `v${index}`, active = () => false,
} = {}) {
  if (!items.length) return { rows: 0, columns: 0, height: 0 };
  const available = Math.max(chipW, stage.w - x - rightPad);
  const columns = Math.max(1, Math.min(items.length, Math.floor((available + gap) / (chipW + gap))));
  const rows = Math.ceil(items.length / columns);
  for (let i = 0; i < items.length; i++) {
    const row = Math.floor(i / columns), col = i % columns;
    const px = x + col * (chipW + gap), py = y + row * (chipH + rowGap);
    const isActive = !!active(items[i], i);
    el("rect", {
      x: px, y: py, width: chipW, height: chipH, rx: chipH / 2,
      fill: isActive ? "#3b82f6" : "#e2e8f0",
      stroke: isActive ? "#2563eb" : "#cbd5e1", "stroke-width": 1,
    }, stage.root);
    const fitted = fitText(label(items[i], i), chipW - 8, { baseSize: 11, minSize: 8, pad: 2 });
    el("text", {
      x: px + chipW / 2, y: py + chipH / 2 + 1, "text-anchor": "middle",
      "dominant-baseline": "middle", fill: isActive ? "#fff" : "#334155",
      "font-weight": 600, ...fitted.attrs,
    }, stage.root).textContent = fitted.value;
  }
  return { rows, columns, height: rows * chipH + (rows - 1) * rowGap };
}

/**
 * 通用网格：rows×cols 的表格，带行列标签，供矩阵/数组可视化复用。
 * 当调用方给出的列宽会超出舞台时，自动压缩列宽，避免 SVG 内容被裁切。
 */
export function drawGrid(stage, { x, y, rows, cols, cellW = 48, cellH = 30, headH = 20, rowW = 34,
  rowLabel = (i) => `${i}`, colLabel = (j) => `${j}`, get = () => "", role = () => "base", rightPad = 20 }) {
  const available = Math.max(1, stage.w - x - rowW - rightPad);
  const fittedCellW = Math.min(cellW, available / Math.max(1, cols));
  for (let j = 0; j < cols; j++) {
    el("text", { x: x + rowW + j * fittedCellW + fittedCellW / 2, y: y + headH / 2 + 4, "text-anchor": "middle", fill: "#64748b", "font-size": 11, "font-weight": 600 }, stage.root).textContent = colLabel(j);
  }
  for (let i = 0; i < rows; i++) {
    el("text", { x: x + rowW / 2, y: y + headH + i * cellH + cellH / 2 + 1, "text-anchor": "middle", fill: "#94a3b8", "font-size": 10.5 }, stage.root).textContent = rowLabel(i);
    for (let j = 0; j < cols; j++) {
      drawCell(stage, x + rowW + j * fittedCellW, y + headH + i * cellH, fittedCellW, cellH, String(get(i, j)), role(i, j));
    }
  }
}

/**
 * 可换行的一维数组布局。默认按舞台可用宽度自动决定列数，适合长数组、
 * 质数表等内容；返回几何信息，调用方可据此放置标题或扩展舞台高度。
 */
export function drawArray(stage, {
  x = null, y = 0, values = [], cellW = 36, cellH = 30, gap = 6, rowGap = 12,
  rightPad = 24, text = (value) => value, role = () => "base", sub = null,
} = {}) {
  const count = values.length;
  if (!count) return { x: 0, y, columns: 0, rows: 0, cellW, cellH, gap, rowGap, width: 0, height: 0 };
  const left = x == null ? 0 : x;
  const available = Math.max(1, stage.w - left - rightPad);
  const columns = Math.max(1, Math.min(count, Math.floor((available + gap) / (cellW + gap))));
  const fittedCellW = Math.min(cellW, (available - (columns - 1) * gap) / columns);
  const width = columns * fittedCellW + (columns - 1) * gap;
  const x0 = x == null ? (stage.w - width) / 2 : Math.max(0, Math.min(x, stage.w - rightPad - width));
  const rows = Math.ceil(count / columns);
  const height = rows * cellH + (rows - 1) * rowGap;

  for (let i = 0; i < count; i++) {
    const row = Math.floor(i / columns), col = i % columns;
    const px = x0 + col * (fittedCellW + gap);
    const py = y + row * (cellH + rowGap);
    drawCell(stage, px, py, fittedCellW, cellH, String(text(values[i], i)), role(values[i], i), sub ? sub(values[i], i) : null);
  }
  return { x: x0, y, columns, rows, cellW: fittedCellW, cellH, gap, rowGap, width, height };
}

export class Stage {
  constructor(container) {
    this.container = container;
    this.w = 960;
    this.h = 460;
    this.svg = el("svg", { viewBox: "0 0 960 460", preserveAspectRatio: "xMidYMid meet" });
    container.appendChild(this.svg);
    this._defs = el("defs", {}, this.svg);
    const m = el("marker", {
      id: "arrow", viewBox: "0 0 10 10", refX: 8, refY: 5,
      markerWidth: 6.5, markerHeight: 6.5, orient: "auto-start-reverse",
    }, this._defs);
    el("path", { d: "M0,0 L10,5 L0,10 z", fill: "#3b82f6" }, m);
    const failMarker = el("marker", {
      id: "fail-arrow", viewBox: "0 0 10 10", refX: 8, refY: 5,
      markerWidth: 6.5, markerHeight: 6.5, orient: "auto-start-reverse",
    }, this._defs);
    el("path", { d: "M0,0 L10,5 L0,10 z", fill: "#f59e0b" }, failMarker);
    this.root = el("g", {}, this.svg);
  }

  /** 清空当前帧（保留 defs） */
  clear() {
    while (this.root.firstChild) this.root.removeChild(this.root.firstChild);
  }

  /** 开始渲染新板块时恢复公共默认宽度，避免上一个复杂布局的宽度泄漏。 */
  resetWidth() {
    this.setWidth(960);
  }

  /** 调整画布高度，容纳更多内容 */
  setHeight(h) {
    this.h = Math.max(1, Math.ceil(h));
    this.svg.setAttribute("viewBox", `0 0 ${this.w} ${this.h}`);
  }

  /** 调整画布宽度，供节点密集的树/图布局保留最小间距。 */
  setWidth(w) {
    this.w = Math.max(1, Math.ceil(w));
    this.svg.setAttribute("viewBox", `0 0 ${this.w} ${this.h}`);
  }

  /** 只在内容确实需要时增加宽度。 */
  ensureWidth(w) {
    if (Number.isFinite(w) && w > this.w) this.setWidth(w);
  }

  /** 同时适配宽高，减少复杂布局模块的重复判断。 */
  ensureSize(w, h) {
    if (Number.isFinite(w) && w > this.w) this.w = Math.ceil(w);
    if (Number.isFinite(h) && h > this.h) this.h = Math.ceil(h);
    this.svg.setAttribute("viewBox", `0 0 ${this.w} ${this.h}`);
  }

  /** 只在内容确实需要时增加高度，避免绘制辅助内容后被舞台裁切。 */
  ensureHeight(h) {
    if (Number.isFinite(h) && h > this.h) this.setHeight(h);
  }

  /** 居中标题文本 */
  caption(text, y = 24) {
    el("text", {
      x: this.w / 2, y, "text-anchor": "middle", fill: "#64748b", "font-size": 12.5,
    }, this.root).textContent = text;
  }
}
