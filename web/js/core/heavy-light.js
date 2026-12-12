// 两种 HLD 演示共用与 C++ 一致的两遍 DFS；布局预先确定，算法状态逐步计算。
import { el, drawGrid, drawWrappedText, drawCurvedArrow, ROLE_COLORS } from "./scenes.js";
import { hierarchyLayout } from "./layout.js";

export const HLD_PHASES = {
  "hld-init": "等待预处理", "hld-dfs1-enter": "DFS1 进入", "hld-dfs1-return": "累加子树大小",
  "hld-heavy-choice": "比较重儿子候选", "hld-dfs1-finish": "确定子树与重儿子", "hld-first-ready": "第一遍 DFS 完成",
  "hld-dfs2-number": "DFS2 编号", "hld-heavy-next": "优先走重边", "hld-light-next": "轻儿子开新链",
  "hld-dfs2-return": "DFS2 返回", "hld-ready": "重链剖分预处理完成", "hld-query": "开始 LCA 询问",
  "hld-compare": "比较链顶深度", "hld-jump": "跳到链顶的父节点", "hld-answer": "同链确定 LCA", complete: "完成",
};

export function createHeavyLight({ n, root, edges }) {
  const adj = Array.from({ length: n + 1 }, () => []);
  for (const { u, v } of edges) { adj[u].push(v); adj[v].push(u); }
  const children = Array.from({ length: n + 1 }, () => []), seen = new Set([root]), queue = [root], treeEdges = [];
  for (const u of queue) for (const v of adj[u]) if (!seen.has(v)) { seen.add(v); children[u].push(v); treeEdges.push([u, v]); queue.push(v); }
  const blank = () => Array.from({ length: n + 1 }, (_, i) => i ? null : 0);
  return {
    n, root, adj, children, treeEdges,
    pos: hierarchyLayout([root], (u) => children[u], { w: 960, h: 350, gapY: 80, minGapY: 80, minLeafSpan: 66, padX: 60, padY: 84, bottomPad: 70 }),
    fa: blank(), depth: blank(), siz: blank(), big: blank(), top: blank(), dfn: blank(), rnk: blank(),
    sizeReady: Array(n + 1).fill(false), tim: 0, ready: false, stack: [], focus: 0,
  };
}

export function snapshotHeavyLight(h, phase, note, extra = {}) {
  return {
    n: h.n, root: h.root, treeEdges: h.treeEdges, pos: h.pos, phase, note, done: false, result: null,
    fa: h.fa.slice(), depth: h.depth.slice(), siz: h.siz.slice(), big: h.big.slice(), top: h.top.slice(), dfn: h.dfn.slice(), rnk: h.rnk.slice(),
    sizeReady: h.sizeReady.slice(), tim: h.tim, ready: h.ready, stack: h.stack.slice(), focus: h.focus, activeNodes: [], event: null, ...extra,
  };
}

export function* preprocessHeavyLight(h, mk) {
  function* first(u, f) {
    h.stack.push(u); h.focus = u; h.fa[u] = f; h.depth[u] = h.depth[f] + 1; h.siz[u] = 1; h.big[u] = 0;
    yield mk("hld-dfs1-enter", `进入 ${u}：fa=${f}，dep=${h.depth[u]}，siz 先记自身 1；big 尚无候选。根深度按源码记为 1。`);
    for (const v of h.adj[u]) if (v !== f) {
      yield* first(v, u);
      h.focus = u; h.siz[u] += h.siz[v];
      yield mk("hld-dfs1-return", `从 ${v} 返回 ${u}：siz[${u}] += siz[${v}]=${h.siz[v]}，当前累计 ${h.siz[u]}，其余孩子仍需处理。`, { event: { kind: "return", u, child: v }, activeNodes: [u, v] });
      const old = h.big[u], replace = h.siz[v] > h.siz[old];
      if (replace) h.big[u] = v;
      yield mk("hld-heavy-choice", `比较 siz[${v}]=${h.siz[v]} 与${old ? `候选 ${old} 的 ${h.siz[old]}` : "空候选的 0"}：${replace ? `把重儿子候选改为 ${v}` : `保留 ${old}；大小相等时保留先访问者`}。`, { activeNodes: [u, v], event: { kind: "heavy-choice", u, child: v, old, replace } });
    }
    h.focus = u; h.sizeReady[u] = true;
    yield mk("hld-dfs1-finish", `${u} 的全部孩子处理完：siz=${h.siz[u]}，${h.big[u] ? `确定重儿子 ${h.big[u]}` : "是叶子，没有重儿子"}。`);
    h.stack.pop();
  }
  yield* first(h.root, 0); h.focus = 0;
  yield mk("hld-first-ready", "DFS1 完成：子树大小和重儿子已确定；top/dfn/rnk 尚未填写，接下来重儿子优先遍历。");
  function* second(u, head) {
    h.stack.push(u); h.focus = u; h.top[u] = head; h.dfn[u] = ++h.tim; h.rnk[h.tim] = u;
    yield mk("hld-dfs2-number", `访问 ${u}：top[${u}]=${head}，dfn[${u}]=${h.tim}，rnk[${h.tim}]=${u}。`);
    if (h.big[u]) {
      yield mk("hld-heavy-next", `先沿重边 ${u}→${h.big[u]}：沿用链顶 ${head}，下一个 DFS 序紧接 ${h.dfn[u]}。`, { activeNodes: [u, h.big[u]] });
      yield* second(h.big[u], head);
    }
    for (const v of h.adj[u]) if (v !== h.fa[u] && v !== h.big[u]) {
      h.focus = u;
      yield mk("hld-light-next", `重子树完成后再走轻边 ${u}→${v}：以 ${v} 为新链顶，递归处理整棵轻子树。`, { activeNodes: [u, v] });
      yield* second(v, v);
    }
    h.stack.pop(); h.focus = u;
    yield mk("hld-dfs2-return", `结束 ${u} 的重边优先 DFS：子树连续区间为 [${h.dfn[u]},${h.dfn[u] + h.siz[u] - 1}]。`);
  }
  yield* second(h.root, h.root); h.ready = true; h.focus = 0;
  yield mk("hld-ready", "两遍 DFS 完成。同一重链的编号连续，每棵子树也占一个连续区间；一般路径则要拆成多条重链区间。");
}

export function* runHeavyLightLca(v) {
  const h = createHeavyLight(v), answers = Array(v.queries.length).fill(null);
  const mk = (phase, note, extra = {}) => snapshotHeavyLight(h, phase, note, { algo: "hld", queries: v.queries, answers: answers.slice(), ...extra });
  yield mk("hld-init", `以 ${v.root} 为根，先 DFS1 求重儿子，再 DFS2 求链顶和 DFS 序；此时表格均未计算。`);
  yield* preprocessHeavyLight(h, mk);
  for (const [id, q] of v.queries.entries()) {
    let u = q.u, w = q.v;
    yield mk("hld-query", `询问 #${id + 1}：LCA(${u},${w})；每轮只越过一条轻边，保留最近公共祖先。`, { activeNodes: [u, w] });
    while (h.top[u] !== h.top[w]) {
      const liftU = h.depth[h.top[u]] > h.depth[h.top[w]], from = liftU ? u : w, other = liftU ? w : u, head = h.top[from], to = h.fa[head];
      yield mk("hld-compare", `链顶不同：top[${u}]=${h.top[u]}（深度 ${h.depth[h.top[u]]}），top[${w}]=${h.top[w]}（深度 ${h.depth[h.top[w]]}）；跳 ${from} 所在链。比较的是链顶深度，等深按源码跳第二端。`, { activeNodes: [u, w] });
      if (liftU) u = to; else w = to;
      yield mk("hld-jump", `${from} 沿本链到链顶 ${head}，再越轻边跳到 fa[${head}]=${to}；当前两端为 ${u}、${w}。`, { activeNodes: [u, w], event: { kind: "jump", id, from, head, to, other } });
    }
    const answer = h.depth[u] > h.depth[w] ? w : u; answers[id] = answer;
    yield mk("hld-answer", `两端 ${u}、${w} 已在链顶 ${h.top[u]} 的同一重链；较浅的 ${answer} 就是 LCA。`, { focus: answer, activeNodes: [u, w], event: { kind: "answer", id, answer } });
  }
  yield mk("complete", "全部询问完成；结果按输入顺序输出。", { done: true, result: v.queries.map((q, i) => `LCA(${q.u},${q.v}) = ${answers[i]}`).join("\n") });
}

// 返回下面的空闲 y，独立的 P3384 渲染器可继续画实际线段树。
export function renderHeavyLight(s, stage, { title = "LCA · 重链剖分法", phase = HLD_PHASES[s.phase] || s.phase, weights = null } = {}) {
  stage.clear(); stage.setWidth(960); stage.setHeight(Math.max(400, s.pos.requiredHeight));
  stage.caption(`${title} · ${phase}`);
  const text = (t, y, size = 11, color = "#475569") => drawWrappedText(stage, t, 28, y, { maxWidth: 900, baseSize: size, lineHeight: 17, conservative: true, fill: color }).height;
  text("绿粗线：已确定的重边；橙虚线：DFS1 的候选重边；灰虚线：其余边。节点下方显示已计算的 dep / top / dfn。", 48, 10.5);
  const route = new Set();
  if (s.event?.kind === "jump") for (let u = s.event.from; u !== s.event.to && u; u = s.fa[u]) route.add(u);
  for (const [u, v] of s.treeEdges) {
    const a = s.pos.get(u), b = s.pos.get(v), heavy = s.big[u] === v, settled = s.sizeReady[u], jump = route.has(v);
    el("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: jump ? "#9333ea" : heavy ? settled ? "#16a34a" : "#d97706" : "#cbd5e1", "stroke-width": jump || heavy ? 3.5 : 1.4, "stroke-dasharray": !jump && (!heavy || !settled) ? "5 4" : null }, stage.root);
  }
  if (s.event?.kind === "jump") {
    const a = s.pos.get(s.event.head), b = s.pos.get(s.event.to);
    drawCurvedArrow(stage, a.x, a.y, b.x, b.y, { color: "#9333ea", markerEnd: "url(#arrow)", dash: "4 3", width: 2, bend: 32, nodeR: 18 });
  }
  for (const [u, p] of s.pos) {
    const role = u === s.focus ? s.event?.kind === "answer" ? "result" : "active" : s.activeNodes.includes(u) ? "query" : s.depth[u] == null ? "dim" : "base", c = ROLE_COLORS[role];
    el("circle", { cx: p.x, cy: p.y, r: 17, fill: c.fill, stroke: c.stroke, "stroke-width": 2 }, stage.root);
    el("text", { x: p.x, y: p.y + 1, "text-anchor": "middle", "dominant-baseline": "middle", "font-size": 13, fill: c.text, "font-weight": 700 }, stage.root).textContent = u;
    el("rect", { x: p.x - 30, y: p.y + 22, width: 60, height: 30, rx: 4, fill: "#fff", opacity: .94 }, stage.root);
    for (const [i, label] of [`dep=${s.depth[u] ?? "—"}`, `t=${s.top[u] ?? "—"} i=${s.dfn[u] ?? "—"}`].entries()) el("text", { x: p.x, y: p.y + 33 + i * 12, "text-anchor": "middle", "font-size": 10, fill: "#64748b" }, stage.root).textContent = label;
  }
  let y = Math.max(s.pos.requiredHeight, ...[...s.pos.values()].map((p) => p.y + 78));
  y += text(s.note, y, 12, "#334155") + 14;
  y += text(`DFS 调用栈：${s.stack.join(" → ") || "空"}；siz 带 * 表示尚在累加，big 带 * 表示当前候选。`, y) + 12;
  const rows = ["fa", "dep", "siz", "big", "top", "dfn"], arrays = [s.fa, s.depth, s.siz, s.big, s.top, s.dfn];
  drawGrid(stage, { x: 28, y, rows: 6, cols: s.n, rowW: 90, cellW: 68, cellH: 26, colLabel: (j) => `u=${j + 1}`, rowLabel: (i) => rows[i],
    get: (r, j) => arrays[r][j + 1] == null ? "—" : `${arrays[r][j + 1]}${(r === 2 || r === 3) && !s.sizeReady[j + 1] ? "*" : ""}`, role: (_r, j) => s.focus === j + 1 ? "active" : s.activeNodes.includes(j + 1) ? "query" : "base" });
  y += 200;
  y += text("重边优先 DFS 序（上行为位置，下方 rnk 为该位置的原树节点）：", y) + 8;
  drawGrid(stage, { x: 28, y, rows: weights ? 2 : 1, cols: s.n, rowW: 90, cellW: 68, cellH: 30, colLabel: (j) => `i=${j + 1}`, rowLabel: (r) => r ? "已提交点权" : "rnk[i]",
    get: (r, j) => s.rnk[j + 1] == null ? "—" : r ? weights[s.rnk[j + 1]] : s.rnk[j + 1],
    role: (_r, j) => s.interval && s.interval.l <= j + 1 && j + 1 <= s.interval.r ? "query" : s.rnk[j + 1] === s.focus ? "active" : "base" });
  y += weights ? 108 : 78;
  if (s.queries?.length) y += text(s.queries.map((q, i) => `#${i + 1} (${q.u},${q.v})=${s.answers[i] ?? "待答"}`).join("  "), y) + 14;
  stage.ensureHeight(y + 20);
  return y;
}
