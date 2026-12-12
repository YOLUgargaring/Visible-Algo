// 数学板块的小型状态卡和长公式说明；不在 SVG 中解析 TeX，原理区仍由 MathJax 排版。
import { el, fitText, drawGrid, drawWrappedText } from "./scenes.js";

export function mathNote(stage, text, y, { fill = "#475569" } = {}) {
  const panel = drawWrappedText(stage, text, 28, y, { maxWidth: stage.w - 56, baseSize: 12, lineHeight: 18, conservative: true, fill });
  stage.ensureHeight(y + panel.height + 20);
  return y + panel.height + 14;
}

export function mathFields(stage, entries, y, { columns = 3 } = {}) {
  const gap = 10, w = (stage.w - 56 - (columns - 1) * gap) / columns, h = 49;
  entries.forEach(([label, value], i) => {
    const x = 28 + (i % columns) * (w + gap), top = y + Math.floor(i / columns) * (h + gap);
    el("rect", { x, y: top, width: w, height: h, rx: 6, fill: "#f8fafc", stroke: "#e2e8f0" }, stage.root);
    const head = fitText(label, w - 18, { baseSize: 10.5, pad: 0 });
    el("text", { x: x + 9, y: top + 15, fill: "#64748b", ...head.attrs }, stage.root).textContent = head.value;
    const content = fitText(value == null ? "—" : value, w - 18, { baseSize: 13, pad: 0, compressAt: 1 });
    el("text", { x: x + 9, y: top + 35, fill: "#1e293b", "font-weight": 600, ...content.attrs }, stage.root).textContent = content.value;
  });
  const bottom = y + Math.ceil(entries.length / columns) * (h + gap);
  stage.ensureHeight(bottom + 14);
  return bottom;
}

// EXCRT 与扩展 Lucas 的合并面板：当前已提交解和待提交草稿分开显示。
export function congruencePanel(stage, snap, y) {
  y = mathFields(stage, [["已合并方程数", snap.prefix], ["当前 ans", snap.ans], ["当前周期 M", snap.M]], y);
  const m = snap.merge;
  if (m) {
    y = mathFields(stage, [["新方程 A / m", `${m.A} / ${m.m}`], ["差值 A − ans", m.diff], ["gcd / 可整除？", m.g == null ? "—" : `${m.g} / ${m.divisible ? "是" : "否"}`],
      ["除 gcd 后：系数 / 模数", m.reducedMod == null ? "—" : `${m.reducedM} / ${m.reducedMod}`], ["除 gcd 后：右端 / 逆元", m.reducedDiff == null ? "—" : `${m.reducedDiff} / ${m.inverse ?? "无需"}`], ["k（最小非负代表）", m.k],
      ["待提交 ans", m.newAns], ["待提交周期", m.newM], ["合并状态", snap.prefix > m.index ? "已提交" : "尚未提交"]], y);
  }
  y = mathNote(stage, "前缀解历史（仅记录已提交的状态）：", y + 8);
  drawGrid(stage, { x: 60, y, rows: snap.history.length, cols: 3, cellW: 250, cellH: 25, headH: 23, rowW: 0,
    colLabel: (j) => ["已合并条数", "ans", "周期 M"][j], rowLabel: () => "",
    get: (i, j) => [snap.history[i].count, snap.history[i].ans, snap.history[i].M][j] });
  return y + 23 + snap.history.length * 25 + 24;
}
