// P5490：先累加上一截面的面积，再处理同一 x 的全部事件；y 叶子代表间隔。
import { el, drawArray, drawGrid, drawWrappedText, fitText } from "../core/scenes.js";

const MAX_RECTS = 6, MAX_COORD = 100;
const PHASE = { input: "输入矩形 / 生成事件", "event-sort": "按 x 排序事件", "y-sort": "排序 y 端点", "y-unique": "端点去重", "compression-ready": "建立相邻端点间隔",
  strip: "扫描到下一边界 / 计算竖条", "area-add": "累加竖条面积", "event-start": "处理本组边界事件", "update-visit": "访问覆盖树节点", "update-cover": "整段覆盖次数增减",
  "update-split": "递归相交子区间", "update-pull": "回拉覆盖长度", "event-done": "提交一个事件", "group-done": "同 x 事件全部完成", complete: "扫描完成" };
const num = (v) => String(v);
function ranges(ys, counts) {
  const out = [];
  counts.forEach((c, i) => { if (c > 0) { if (out.length && out.at(-1)[1] === ys[i]) out.at(-1)[1] = ys[i + 1]; else out.push([ys[i], ys[i + 1]]); } });
  return out;
}
const rule = (p) => p.cnt > 0 ? "cnt>0：整段" : p.l === p.r ? "cnt=0：叶归零" : "cnt=0：加孩子";

export default {
  id: "scanline-area", name: "扫描线-矩形面积并", category: "计算几何", codeFile: "计算几何/扫描线-矩形面积并.cpp",
  summary: "从左向右扫描矩形边界，用覆盖长度线段树维护 y 区间并，逐条累加覆盖长度 × 横向宽度。",
  principle: `<p>以 <a href="https://www.luogu.com.cn/problem/P5490" target="_blank" rel="noopener noreferrer">P5490</a> 为模型，求轴对齐矩形并集面积；重叠区域只计算一次。网页缩小坐标与矩形数量，核心顺序与 C++ 一致。</p>
<ul><li><b>把连续面积分成竖条</b>：矩形的左边界生成进入事件 $(x_1,y_1,y_2,+1)$，右边界生成离开事件 $(x_2,y_1,y_2,-1)$。按 $x$ 排序，相邻事件横坐标之间的活动矩形不变；若该竖条的 y 覆盖并长度是 $L$，则 $\\Delta A=L(x-lastx)$。</li>
<li><b>先面积，后更新</b>：扫描到 $x$ 时，先用上次整组事件处理后的 $L$ 累加 $[lastx,x)$ 的面积，再处理本次同一 $x$ 的所有进入/离开，最后令 $lastx=x$。同 x 内没有宽度，不对各中间状态重复积面积；无覆盖的空隙贡献为零，最后一组离开后长度归零。</li>
<li><b>离散化的是端点，树叶代表间隔</b>：收集全部 y 端点、排序、去重为 $Y_0&lt;\\cdots&lt;Y_{k-1}$，只有 $k-1$ 个基本间隔 $[Y_i,Y_{i+1})$。事件 $[y_1,y_2)$ 对应下标 $[lower(y_1),lower(y_2)-1]$；覆盖长度必须用真实差值，不能用下标个数。节点 $[l,r]$ 的整段长度是 $Y_{r+1}-Y_l$。</li>
<li><b>覆盖次数与并长度</b>：$cnt_p$ 记录<b>完整覆盖该节点区间</b>的更新次数，不能理解成所有子间隔都相同的总重数。回拉遵循
$$len_p=\\begin{cases}Y_{r+1}-Y_l,&cnt_p&gt;0,\\\\0,&cnt_p=0,\\ l=r,\\\\len_{2p}+len_{2p+1},&cnt_p=0,\\ l&lt;r.\\end{cases}$$
即使父区间已覆盖，部分覆盖的子区间更新也要记录；撤去父覆盖后，孩子的覆盖仍然有效。根 $len_1$ 是整个截面并长度，不把重叠重数相加成面积。</li>
<li><b>为什么不需要普通懒标记下放</b>：这里保存的是完整覆盖该节点的计数；一个矩形进入和离开会分解到相同节点，成对增减。父覆盖只决定当前长度如何回拉，不覆盖或抹掉孩子的局部记录。嵌套、重复矩形和边相接均能处理。</li>
<li><b>复杂度与数值</b>：$2n$ 个事件和端点排序 $O(n\\log n)$，每次更新 $O(\\log n)$，读根 $O(1)$，总时间 $O(n\\log n)$、空间 $O(n)$（含事件、离散数组、树和递归栈）。源码用 64 位整数计算，P5490 坐标上限 $10^9$ 下总面积不超过 $10^{18}$；网页只接收 $[0,100]$ 整数，面积至多 $10000$，Number 可精确表示。快照和图形布局成本另计。</li></ul>`,
  boundsNote: `演示题目：<a href="https://www.luogu.com.cn/problem/P5490" target="_blank" rel="noopener noreferrer">洛谷 P5490 · 扫描线与矩形面积并</a>。每行 <code>x1 y1 x2 y2</code>，行数自动作为 n；1~${MAX_RECTS} 个矩形，坐标均为 0~${MAX_COORD} 的整数，必须 x1&lt;x2、y1&lt;y2。与原题一样不接受零面积或倒置端点；允许重复、嵌套、相交与边相接。缩小演示范围以保持图形可辨；排序去重仍完整演示。`,
  inputs: [{ type: "textarea", id: "rectangles", label: "P5490 矩形（每行 x1 y1 x2 y2）", rows: 6, value: "1 3 4 5\n3 1 7 4\n5 3 8 6", hint: "1~6 行；非负整数坐标 ≤100，左下角在前、右上角在后，不单独输入 n。" }],
  problems: [{ name: "洛谷 P5490 · 扫描线 & 矩形面积并", url: "https://www.luogu.com.cn/problem/P5490", tpl: true, submissionUrl: "https://www.luogu.com.cn/record/309650394", desc: "源码原题：按 x 分组扫描矩形边，离散 y 间隔并维护截面覆盖并长度。本页完整演示面积累加与覆盖树更新。" }],
  recommended: [],
  parse(raw) {
    const lines = String(raw.rectangles ?? "").split(/\n/).map((v) => v.trim()).filter(Boolean);
    if (lines.length < 1 || lines.length > MAX_RECTS) return { ok: false, error: `请输入 1~${MAX_RECTS} 行矩形坐标，不单独填写 n。` };
    const rectangles = [];
    for (const line of lines) {
      const tokens = line.split(/\s+/), values = tokens.map(Number);
      if (tokens.length !== 4 || tokens.some((v) => !/^\+?\d+$/.test(v)) || values.some((v) => !Number.isSafeInteger(v) || v < 0 || v > MAX_COORD)) return { ok: false, error: `每行需四个 0~${MAX_COORD} 的整数坐标：${line}` };
      const [x1, y1, x2, y2] = values;
      if (x1 >= x2 || y1 >= y2) return { ok: false, error: `需要 x1<x2 且 y1<y2（左下角、右上角）：${line}` };
      rectangles.push({ x1, y1, x2, y2 });
    }
    return { ok: true, value: { rectangles } };
  },
  teachingExample() { return { rectangles: "0 0 6 8\n1 1 4 3\n2 2 8 6\n6 0 9 8\n9 2 10 4" }; },
  randomExample() {
    return { rectangles: Array.from({ length: 3 + Math.floor(Math.random() * 4) }, () => {
      const x = Math.floor(Math.random() * 15), y = Math.floor(Math.random() * 15);
      return `${x} ${y} ${x + 1 + Math.floor(Math.random() * 12)} ${y + 1 + Math.floor(Math.random() * 12)}`;
    }).join("\n") };
  },
  *run({ rectangles }) {
    let events = rectangles.map((r, rect) => ({ x: r.x1, y1: r.y1, y2: r.y2, delta: 1, rect })).concat(rectangles.map((r, rect) => ({ x: r.x2, y1: r.y1, y2: r.y2, delta: -1, rect })));
    const ysRaw = rectangles.map((r) => r.y1).concat(rectangles.map((r) => r.y2));
    let ysSorted = [], ys = [], tree = [null], coverage = [], active = rectangles.map(() => false), x = null, lastX = null, area = 0;
    let event = null, eventIndex = -1, doneEvents = 0, groupEnd = 0, dirty = false, focus = 0, pending = [], strip = null, slabs = [];
    const mk = (phase, note, done = false) => ({ phase, note, done, result: done ? String(area) : null,
      rectangles: rectangles.map((r) => ({ ...r })), events: events.map((e) => ({ ...e })), ysRaw: ysRaw.slice(), ysSorted: ysSorted.slice(), ys: ys.slice(),
      tree: tree.map((p) => p ? { ...p } : null), coverage: coverage.slice(), active: active.slice(), x, lastX, area, event: event ? { ...event } : null,
      eventIndex, doneEvents, groupEnd, dirty, focus, pending: pending.slice(), strip: strip ? { ...strip, ranges: strip.ranges.map((r) => r.slice()) } : null,
      slabs: slabs.map((q) => ({ ...q, ranges: q.ranges.map((r) => r.slice()) })),
    });
    yield mk("input", `输入 ${rectangles.length} 个矩形，每个生成左边 +1、右边 -1 两个事件；n 不需要重复填写。`);
    events.sort((a, b) => a.x - b.x || b.delta - a.delta || a.rect - b.rect); lastX = events[0].x;
    yield mk("event-sort", "按 x 排序事件；同 x 为一组。网页固定先进入后离开便于回放，源码同 x 内任意合法顺序均不影响最终截面和面积。");
    ysSorted = ysRaw.slice().sort((a, b) => a - b);
    yield mk("y-sort", "收集所有 y1/y2 后排序；重复端点暂时保留。");
    ys = [...new Set(ysSorted)];
    yield mk("y-unique", `排序去重得到 ${ys.length} 个端点，形成 ${ys.length - 1} 个基本间隔；端点个数不是叶子个数。`);
    function build(p, l, r) { tree[p] = { p, l, r, cnt: 0, len: 0 }; if (l < r) { const m = (l + r) >> 1; build(p * 2, l, m); build(p * 2 + 1, m + 1, r); } }
    build(1, 0, ys.length - 2); tree = Array.from(tree, (p) => p || null); coverage = ys.slice(1).map(() => 0);
    yield mk("compression-ready", "每个叶子 i 对应 [Y[i],Y[i+1])，长度是坐标差；空树长度从 0 开始。");
    const pushup = (p) => { const q = tree[p]; q.len = q.cnt > 0 ? ys[q.r + 1] - ys[q.l] : q.l === q.r ? 0 : tree[p * 2].len + tree[p * 2 + 1].len; };
    function* update(p, ul, ur, delta) {
      const q = tree[p]; pending.push(p); focus = p;
      yield mk("update-visit", `访问 #${p}，下标 [${q.l},${q.r}]、真实区间 [${ys[q.l]},${ys[q.r + 1]})；目标下标 [${ul},${ur}]。`);
      if (ul <= q.l && q.r <= ur) {
        q.cnt += delta; pushup(p); pending.pop();
        yield mk("update-cover", `完整覆盖 #${p}：cnt ${delta > 0 ? "+1" : "-1"} 后为 ${q.cnt}；${rule(q)}，len=${q.len}。孩子原有记录保留。`);
      } else {
        yield mk("update-split", `没有完整包含 #${p}，只递归相交的孩子；即使当前 cnt>0 也要保留子区间更新。`);
        const m = (q.l + q.r) >> 1;
        if (ul <= m) yield* update(p * 2, ul, ur, delta);
        if (ur > m) yield* update(p * 2 + 1, ul, ur, delta);
        pushup(p); pending.pop(); focus = p;
        yield mk("update-pull", `回拉 #${p}：${rule(q)}，len=${q.len}；已完成当前层，尚在递归链中的祖先继续等待回拉。`);
      }
    }
    for (let start = 0; start < events.length;) {
      x = events[start].x; groupEnd = start; while (groupEnd < events.length && events[groupEnd].x === x) groupEnd++;
      event = null; eventIndex = -1; focus = 0;
      strip = { from: lastX, to: x, length: tree[1].len, area: tree[1].len * (x - lastX), ranges: ranges(ys, coverage) };
      yield mk("strip", `扫描从 x=${lastX} 移到 x=${x}：先取上组完成后的覆盖长度 L=${strip.length}，宽 Δx=${x - lastX}；本组 ${groupEnd - start} 个事件还未执行。`);
      area += strip.area; slabs.push(strip); strip = null;
      const slab = slabs.at(-1);
      yield mk("area-add", `竖条贡献 ${slab.length} × (${x}-${lastX}) = ${slab.area}；累计面积 ${area}。${x === lastX ? "首次宽度为 0，不产生面积。" : slab.length === 0 ? "这是一段未覆盖空隙。" : "重叠只计一次覆盖长度。"}`);
      for (eventIndex = start; eventIndex < groupEnd; eventIndex++) {
        event = { ...events[eventIndex], left: ys.indexOf(events[eventIndex].y1), right: ys.indexOf(events[eventIndex].y2) - 1 }; dirty = true;
        yield mk("event-start", `x=${x}：R${event.rect + 1} ${event.delta > 0 ? "进入 +1" : "离开 -1"}，y=[${event.y1},${event.y2}) → 下标 [${event.left},${event.right}]；先完成树更新再提交活动截面。`);
        yield* update(1, event.left, event.right, event.delta);
        active[event.rect] = event.delta === 1;
        coverage = ys.slice(0, -1).map((y) => active.reduce((sum, on, i) => sum + (on && rectangles[i].y1 <= y && y < rectangles[i].y2 ? 1 : 0), 0));
        // coverage 仅为讲解当前截面；面积与根长度始终来自实际 cnt/len 树。
        dirty = false; focus = 1; doneEvents++;
        yield mk("event-done", `R${event.rect + 1} 的单个事件已提交，根 len=${tree[1].len}。${eventIndex + 1 < groupEnd ? "同 x 仍有事件，暂不向右积面积。" : "本组事件已全部执行。"}`);
      }
      lastX = x; focus = 0; event = null;
      yield mk("group-done", `x=${x} 整组完成，向右的截面长度 L=${tree[1].len}；lastx 更新为 ${lastX}，等待下一边界。`);
      start = groupEnd;
    }
    eventIndex = -1;
    yield mk("complete", `全部事件完成，所有矩形均已离开、根长度为 0；所有竖条面积之和为 ${area}。`, true);
  },
  render(s, stage) {
    stage.clear(); stage.setWidth(960); stage.setHeight(700);
    stage.caption(`扫描线-矩形面积并 · ${PHASE[s.phase]}`);
    const text = (t, x, y, width, size = 11, color = "#475569") => drawWrappedText(stage, t, x, y, { maxWidth: width, baseSize: size, lineHeight: 17, conservative: true, fill: color }).height;
    text("橙线：扫描位置；绿色：已累计面积；紫线：已提交截面的 y 区间并。更新中保留上次截面，等待树更新完成。", 28, 50, 900);
    el("rect", { x: 28, y: 72, width: 592, height: 382, rx: 7, fill: "#f8fafc", stroke: "#cbd5e1" }, stage.root);
    const minX = Math.min(...s.rectangles.map((r) => r.x1)), maxX = Math.max(...s.rectangles.map((r) => r.x2)), minY = Math.min(...s.rectangles.map((r) => r.y1)), maxY = Math.max(...s.rectangles.map((r) => r.y2));
    const scale = Math.min(442 / (maxX - minX), 292 / (maxY - minY));
    const X = (v) => 318 + (v - (minX + maxX) / 2) * scale, Y = (v) => 260 - (v - (minY + maxY) / 2) * scale;
    for (const slab of s.slabs) for (const [a, b] of slab.ranges) el("rect", { x: X(slab.from), y: Y(b), width: (slab.to - slab.from) * scale, height: (b - a) * scale, fill: "#bbf7d0", opacity: .75 }, stage.root);
    for (const [i, r] of s.rectangles.entries()) {
      const current = s.event?.rect === i;
      const rect = el("rect", { x: X(r.x1), y: Y(r.y2), width: (r.x2 - r.x1) * scale, height: (r.y2 - r.y1) * scale, fill: "none", stroke: current ? "#d97706" : s.active[i] ? "#2563eb" : "#94a3b8", "stroke-width": current ? 3 : 1.4, "stroke-dasharray": s.active[i] || current ? null : "4 3" }, stage.root);
      el("title", {}, rect).textContent = `R${i + 1}: (${r.x1},${r.y1})—(${r.x2},${r.y2})`;
    }
    if (s.strip && s.strip.to > s.strip.from) el("rect", { x: X(s.strip.from), y: 94, width: X(s.strip.to) - X(s.strip.from), height: 330, fill: "#f59e0b", opacity: .12 }, stage.root);
    if (s.x !== null) {
      el("line", { x1: X(s.x), x2: X(s.x), y1: 94, y2: 424, stroke: "#d97706", "stroke-width": 2.5 }, stage.root);
      el("text", { x: X(s.x), y: 444, "text-anchor": "middle", "font-size": 11, fill: "#b45309" }, stage.root).textContent = `x=${s.x}`;
    }
    for (const [a, b] of ranges(s.ys, s.coverage)) el("line", { x1: 577, x2: 577, y1: Y(a), y2: Y(b), stroke: "#9333ea", "stroke-width": 8 }, stage.root);
    text(`y=${maxY}`, 36, 99, 56, 10); text(`y=${minY}`, 36, 421, 56, 10);
    text(`${minX} ≤ x ≤ ${maxX}；真实比例`, 190, 87, 330, 10);
    let py = 91;
    const side = (t, color) => { py += text(t, 648, py, 278, 12, color) + 12; };
    side(`累计面积 A = ${s.area}`, "#15803d");
    side(s.tree.length > 1 ? `根覆盖长度 L = ${s.pending.includes(1) ? "待回拉" : s.tree[1].len}${s.dirty ? "（更新中）" : "（已提交）"}` : "覆盖树尚未建立", "#7e22ce");
    side(`扫描边界：${s.x ?? "待排序"}；上一组 lastx：${s.lastX ?? "—"}`);
    const strip = s.strip || s.slabs.at(-1);
    if (strip) side(`当前竖条 [${strip.from},${strip.to})：L=${strip.length}，Δx=${strip.to - strip.from}，贡献=${strip.area}`);
    side(`活动矩形：${s.active.map((v, i) => v ? `R${i + 1}` : "").filter(Boolean).join("、") || "无"}`);
    if (s.event) side(`R${s.event.rect + 1}：${s.event.delta > 0 ? "+1 进入" : "-1 离开"}，y=[${s.event.y1},${s.event.y2})；目标下标 [${s.event.left},${s.event.right}]`);
    if (s.pending.length) side(`待回拉链：${s.pending.map((p) => `#${p}`).join(" → ")}`);
    let y = Math.max(480, py + 12);
    y += text(s.note, 28, y, 900, 12, "#334155") + 20;
    const endpointValues = s.ys.length ? s.ys : s.ysSorted.length ? s.ysSorted : s.ysRaw;
    y += text(s.ys.length ? "Y：已去重端点（下方叶子为相邻端点之间的间隔）" : s.ysSorted.length ? "排序端点（重复尚未删除）" : "原始 y 端点（先 y1，后 y2）", 28, y, 900) + 12;
    const endRow = drawArray(stage, { x: 28, y, values: endpointValues, cellW: 68, cellH: 27, rowGap: 8 }); y += endRow.height + 24;
    if (s.coverage.length) {
      drawGrid(stage, { x: 28, y, rows: 2, cols: s.coverage.length, rowW: 140, cellW: 65, cellH: 27,
        colLabel: (i) => `[${s.ys[i]},${s.ys[i + 1]})`, rowLabel: (r) => r === 0 ? "真实间隔长度" : "已提交覆盖重数",
        get: (r, i) => r === 0 ? s.ys[i + 1] - s.ys[i] : s.coverage[i], role: (r, i) => r === 1 && s.coverage[i] ? "query" : "base" }); y += 112;
      y += text("线段树：下标区间 + cnt（本节点整段记录）+ len；橙框为焦点，待回拉节点不显示旧长度。", 28, y, 900) + 14;
      const list = s.tree.filter(Boolean), bottom = Math.max(...list.map((p) => Math.floor(Math.log2(p.p))));
      const positions = new Map(list.map((p) => [p.p, { x: 45 + ((p.l + p.r + 1) / 2) * (868 / s.coverage.length), y: y + Math.floor(Math.log2(p.p)) * 74 }]));
      for (const p of list) if (p.p > 1) { const a = positions.get(p.p >> 1), b = positions.get(p.p); el("line", { x1: a.x, y1: a.y + 52, x2: b.x, y2: b.y, stroke: "#cbd5e1", "stroke-width": 1.5 }, stage.root); }
      for (const p of list) {
        const pos = positions.get(p.p), focused = s.focus === p.p;
        el("rect", { x: pos.x - 34, y: pos.y, width: 68, height: 52, rx: 5, fill: focused ? "#fef3c7" : p.cnt > 0 ? "#ede9fe" : "#fff", stroke: focused ? "#d97706" : "#94a3b8", "stroke-width": focused ? 2 : 1 }, stage.root);
        const rows = [`#${p.p} [${p.l},${p.r}]`, `y=[${s.ys[p.l]},${s.ys[p.r + 1]})`, `c=${p.cnt} L=${s.pending.includes(p.p) ? "待回拉" : p.len}`];
        rows.forEach((t, j) => { el("text", { x: pos.x, y: pos.y + 12 + j * 15, "text-anchor": "middle", fill: "#334155", ...fitText(t, 64, { baseSize: 10, pad: 2, compressAt: 1 }).attrs }, stage.root).textContent = t; });
      }
      y += bottom * 74 + 78;
    }
    y += text(s.phase === "input" ? "原始事件（左右边界各一条）" : "事件队列（x 排序后同坐标一起处理；下方面积记录每组只累加一次）", 28, y, 900) + 12;
    const evRow = drawArray(stage, { x: 28, y, values: s.events, cellW: 216, cellH: 29, rowGap: 8,
      text: (e) => `x=${e.x} R${e.rect + 1} ${e.delta > 0 ? "+1" : "-1"} [${e.y1},${e.y2})`, role: (_, i) => i < s.doneEvents ? "update" : i === s.eventIndex ? "mark" : "base" }); y += evRow.height + 24;
    y += text("矩形输入（标号对应输入行）", 28, y, 900) + 10;
    const recRow = drawArray(stage, { x: 28, y, values: s.rectangles, cellW: 288, cellH: 29, rowGap: 8,
      text: (r, i) => `R${i + 1} (${r.x1},${r.y1})—(${r.x2},${r.y2})`, role: (_, i) => s.event?.rect === i ? "mark" : s.active[i] ? "active" : "base" }); y += recRow.height + 24;
    y += text("面积账本：使用竖条到达前的覆盖长度，重叠区域不重复计算", 28, y, 900) + 10;
    for (const [i, slab] of s.slabs.entries()) { const total = s.slabs.slice(0, i + 1).reduce((sum, q) => sum + q.area, 0); y += text(`[${slab.from},${slab.to})：${slab.length} × ${slab.to - slab.from} = ${slab.area}；累计 ${total}`, 40, y, 880) + 5; }
    if (!s.slabs.length) y += text("尚未扫描，面积为 0。", 40, y, 880);
    stage.setHeight(y + 28);
  },
};
