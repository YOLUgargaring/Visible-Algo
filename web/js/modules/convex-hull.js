// Andrew 单调链：共享栈先构造下凸壳，再构造上凸壳，最后移除重复起点。
import { el, drawArray, drawWrappedText } from "../core/scenes.js";

// P2742 坐标最多两位小数；整数化后用 BigInt 精确判断方向。
export function orientation(a, b, c) {
  return BigInt(b.ix - a.ix) * BigInt(c.iy - a.iy) - BigInt(b.iy - a.iy) * BigInt(c.ix - a.ix);
}
const label = (p) => "P" + p.id;
export default {
  id: "convex-hull", name: "二维凸包·Andrew", category: "计算几何",
  codeFile: "计算几何/Andrew算法二维凸包.cpp",
  summary: "按坐标排序，用单调栈构造上下凸壳，再沿闭合凸包逐边累加周长。",
  principle: `<p>凸包是包含所有输入点的最小凸多边形。Andrew 算法先按 $x$、再按 $y$ 升序排序并去重。</p>
<ul><li>从左到右构造下凸壳。设栈顶两点为 $A,B$，待加入点为 $C$，计算 $\\operatorname{cross}(A,B,C)=(x_B-x_A)(y_C-y_A)-(y_B-y_A)(x_C-x_A)$。</li>
<li>叉积大于零表示左转；小于等于零时弹出 $B$，再检查新的栈顶两点。这样删除右转点及共线中间点。</li>
<li>记录下凸壳长度 $t$，逆序扫描其余点构造上凸壳；只有栈长至少 $t+1$ 时才允许弹栈，保护下凸壳。最后删除重复的起点。</li>
<li>凸包有 $h$ 个点时，依次累加 $C=\\sum_{i=0}^{h-1}\\sqrt{(x_i-x_{(i+1)\\bmod h})^2+(y_i-y_{(i+1)\\bmod h})^2}$，包括最后一条回到起点的边。仅在输出时保留两位小数。</li></ul>
<p>排序为 $O(n\\log n)$；每个点在每条凸壳至多入栈、出栈一次，构造为 $O(n)$；周长遍历为 $O(h)$。额外空间为 $O(n)$，不含网页回放快照。重复点先去重；单点周长为零；两点或全部共线时，按模板闭合遍历得到两端距离的两倍。</p>
<p>输入遵循 P2742 的两位小数坐标。网页将坐标乘以 100 后以整数精确判断叉积符号，避免近共线点的浮点误判；边长仍使用浮点欧氏距离。</p>`,
  boundsNote: "每行 x y，1~30 个点，x、y 均在 [-100,100] 内，最多两位小数。演示范围已缩小，避免大坐标压缩其它点的间距。重复点会去重；支持单点、两点及共线的退化演示。橙色为待加入点，红色虚线为方向检查，蓝色为当前栈路径，绿色为已累计周长的边。",
  inputs: [{ type: "textarea", id: "points", label: "点坐标（每行 x y）", rows: 8, value: "0 0\n4 0\n4 3\n0 3\n1 1\n2 2\n3 1\n2 0\n0 0" }],
  problems: [{ name: "洛谷 P2742 · 二维凸包 / 圈奶牛", url: "https://www.luogu.com.cn/problem/P2742", tpl: true }],
  recommended: [],
  randomExample() {
    const n = 8 + Math.floor(Math.random() * 9), points = [];
    for (let i = 0; i < n; i++) points.push((Math.floor(Math.random() * 41) - 20) + " " + (Math.floor(Math.random() * 31) - 15));
    return { points: points.join("\n") };
  },
  parse(raw) {
    const lines = String(raw.points ?? "").trim().split(/\n/).map((s) => s.trim()).filter(Boolean);
    if (!lines.length || lines.length > 30) return { ok: false, error: "请输入 1~30 行点坐标。" };
    const points = [];
    for (const line of lines) {
      const tokens = line.split(/\s+/);
      if (tokens.length !== 2 || tokens.some((s) => !/^[+-]?(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/.test(s) || !Number.isFinite(Number(s)) || Math.abs(Number(s)) > 100)) return { ok: false, error: "每行需两个在 [-100,100] 内、最多两位小数的坐标：" + line };
      const [x, y] = tokens.map(Number);
      points.push({ x, y, ix: Math.round(x * 100), iy: Math.round(y * 100), id: points.length + 1 });
    }
    return { ok: true, value: { points } };
  },
  *run({ points }) {
    let ordered = points.slice(), stack = [], candidate = null, triple = [], cross = "", phase = "input", boundary = 0, edges = [], perimeter = 0;
    const copy = (arr) => arr.map((p) => ({ ...p }));
    const mk = (note, done = false) => ({ points: copy(points), ordered: copy(ordered), stack: copy(stack), candidate: candidate ? { ...candidate } : null,
      triple: copy(triple), cross, boundary, edges: edges.map((e) => ({ ...e })), perimeter, phase, note, done,
      result: done ? perimeter.toFixed(2) : null });
    yield mk("输入点集；P 编号对应原始输入行。");
    ordered.sort((a, b) => a.ix - b.ix || a.iy - b.iy); phase = "sort";
    yield mk("按 x 升序、再按 y 升序排序。");
    ordered = ordered.filter((p, i) => !i || p.ix !== ordered[i - 1].ix || p.iy !== ordered[i - 1].iy); phase = "deduplicate";
    yield mk("去除重复坐标，保留 " + ordered.length + " 个不同点。");
    function* insert(p, minimum, half) {
      candidate = p; triple = []; cross = ""; phase = half + "-candidate";
      yield mk("构造" + (half === "lower" ? "下" : "上") + "凸壳，准备加入 " + label(p) + "。");
      while (stack.length >= minimum) {
        const a = stack.at(-2), b = stack.at(-1), value = orientation(a, b, p);
        triple = [a, b, p]; cross = String(value); phase = half + "-check";
        yield mk(label(a) + " → " + label(b) + " → " + label(p) + "：叉积=" + Number(value) / 10000 + (value > 0n ? "，左转，保留栈顶。" : value === 0n ? "，共线，移除中间点。" : "，右转，需要弹栈。"));
        if (value > 0n) break;
        stack.pop(); phase = half + "-pop";
        yield mk("弹出 " + label(b) + "，继续检查新栈顶。");
      }
      stack.push(p); triple = []; cross = ""; candidate = null; phase = half + "-push";
      yield mk(label(p) + " 入栈。");
    }
    if (ordered.length === 1) stack = ordered.slice();
    else {
      for (const p of ordered) yield* insert(p, 2, "lower");
      boundary = stack.length; phase = "lower-complete";
      yield mk("下凸壳完成，记录 t=" + boundary + "，开始逆序构造上凸壳。");
      for (let i = ordered.length - 2; i >= 0; i--) yield* insert(ordered[i], boundary + 1, "upper");
      stack.pop();
    }
    phase = "hull"; triple = []; candidate = null;
    yield mk("凸包完成，移除重复起点；凸包顶点数 h=" + stack.length + "。");
    for (let i = 0; i < stack.length; i++) {
      const a = stack[i], b = stack[(i + 1) % stack.length];
      const length = Math.hypot(a.x - b.x, a.y - b.y);
      const before = perimeter; perimeter += length;
      edges.push({ from: a.id, to: b.id, length }); phase = "perimeter";
      yield mk(label(a) + " → " + label(b) + (i === stack.length - 1 ? "（闭合边）" : "") + "：" + before.toFixed(6) + " + " + length.toFixed(6) + " = " + perimeter.toFixed(6) + "。显示值取近似，内部不逐边舍入。");
    }
    phase = "done";
    yield mk("周长遍历完成，按 P2742 要求保留两位小数：" + perimeter.toFixed(2), true);
  },
  render(snap, stage) {
    stage.clear(); stage.setWidth(960); stage.setHeight(660);
    stage.caption("Andrew 二维凸包 · " + snap.phase);
    const xs = snap.points.map((p) => p.x), ys = snap.points.map((p) => p.y);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const scale = Math.min(800 / (maxX - minX || 1), 330 / (maxY - minY || 1));
    const pos = (p) => ({ x: 480 + (p.x - (minX + maxX) / 2) * scale, y: 245 - (p.y - (minY + maxY) / 2) * scale });
    el("rect", { x: 28, y: 42, width: 904, height: 402, fill: "#f8fafc", stroke: "#e2e8f0", rx: 8 }, stage.root);
    const line = (a, b, color, dash = null, width = 2) => {
      const u = pos(a), v = pos(b);
      el("line", { x1: u.x, y1: u.y, x2: v.x, y2: v.y, stroke: color, "stroke-width": width, "stroke-dasharray": dash }, stage.root);
    };
    for (let i = 1; i < snap.stack.length; i++) line(snap.stack[i - 1], snap.stack[i], "#3b82f6");
    if (["hull", "perimeter", "done"].includes(snap.phase) && snap.stack.length > 1) line(snap.stack.at(-1), snap.stack[0], "#3b82f6");
    const byId = new Map(snap.points.map((p) => [p.id, p]));
    snap.edges.forEach((e, i) => line(byId.get(e.from), byId.get(e.to), i === snap.edges.length - 1 ? "#16a34a" : "#86efac", null, i === snap.edges.length - 1 ? 4 : 3));
    for (let i = 1; i < snap.triple.length; i++) line(snap.triple[i - 1], snap.triple[i], "#dc2626", "5 4", 2.5);
    const visible = snap.points.filter((p, i, all) => all.findIndex((q) => q.ix === p.ix && q.iy === p.iy) === i);
    for (const p of visible) {
      const v = pos(p), selected = snap.stack.some((q) => q.id === p.id), active = snap.candidate?.id === p.id;
      const circle = el("circle", { cx: v.x, cy: v.y, r: active ? 7 : 5, fill: active ? "#f59e0b" : selected ? "#3b82f6" : "#94a3b8", stroke: "#fff", "stroke-width": 1 }, stage.root);
      el("title", {}, circle).textContent = label(p) + " (" + p.x + ", " + p.y + ")";
      // 近邻点只保留当前候选标签，其余坐标可从下方卡片和悬停读取。
      const crowded = visible.some((q) => q.id !== p.id && Math.hypot(pos(q).x - v.x, pos(q).y - v.y) < 34);
      if (!crowded || active) el("text", { x: v.x + 9, y: v.y - 10, fill: "#334155", "font-size": 11 }, stage.root).textContent = label(p);
    }
    let y = 468;
    const text = (value) => { const box = drawWrappedText(stage, value, 28, y, { maxWidth: 904, baseSize: 12, lineHeight: 18 }); y += box.height + 12; };
    text("等比例显示，y 轴向上；蓝线=栈路径，红虚线=转向检查，橙点=候选点，绿线=周长已累计边。");
    text("过程：" + snap.note);
    text("当前栈（从栈底到栈顶）：" + (snap.stack.map(label).join(" → ") || "空"));
    text("累计周长：" + snap.perimeter.toFixed(6) + (snap.done ? "；最终输出：" + snap.result : ""));
    text("排序/去重序列（P 编号保持输入行编号）：");
    const grid = drawArray(stage, { x: 28, y, values: snap.ordered, cellW: 170, cellH: 32, rowGap: 10,
      text: (p) => label(p) + " (" + p.x + ", " + p.y + ")", role: (p) => snap.candidate?.id === p.id ? "mark" : snap.stack.some((q) => q.id === p.id) ? "active" : "base" });
    stage.ensureHeight(y + grid.height + 24);
  },
};
