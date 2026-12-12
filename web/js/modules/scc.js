// 板块：SCC 缩点 + DAG DP（强连通分量重构图求最大路径点权和）。
// 忠实映射 C++ 模板（图论/缩点-SCC重构图+DAGDP求解图上路径点权和最值问题.cpp）：
//   Tarjan 求 SCC → 缩点成 DAG → 拓扑 DP 求最大路径点权和。

import { Stage, el, drawWrappedText } from "../core/scenes.js";
import { circularLayout } from "../core/layout.js";
import { drawEdge, edgeCurves } from "../core/graph.js";

const MAX_N = 10;
const PALETTE = ["#93c5fd", "#fca5a5", "#86efac", "#fcd34d", "#c4b5fd", "#67e8f9", "#fdba74", "#f9a8d4", "#a5b4fc", "#5eead4"];

function drawDirectedEdge(stage, a, b, { color = "#cbd5e1", width = 1.4, dash = null, active = false, curve = 0 } = {}) {
  drawEdge(stage, a.x, a.y, b.x, b.y, {
    color, directed: true, nodeR: 20, width: active ? 2.6 : width,
    dash, opacity: active ? 1 : 0.85, label: false, curve,
    loopSide: a.x < stage.w / 2 ? 1 : -1,
  });
}

function dagLayout(count, dagEdges) {
  const adj = Array.from({ length: count + 1 }, () => []);
  const indeg = new Array(count + 1).fill(0);
  for (const e of dagEdges) { adj[e.from].push(e.to); indeg[e.to]++; }
  const layer = new Array(count + 1).fill(0);
  const queue = [];
  for (let i = 1; i <= count; i++) if (indeg[i] === 0) queue.push(i);
  for (let head = 0; head < queue.length; head++) {
    const u = queue[head];
    for (const v of adj[u]) {
      layer[v] = Math.max(layer[v], layer[u] + 1);
      if (--indeg[v] === 0) queue.push(v);
    }
  }
  const groups = new Map();
  for (let i = 1; i <= count; i++) {
    const key = layer[i];
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(i);
  }
  const maxLayer = Math.max(0, ...groups.keys());
  const top = 88;
  const gapY = 72;
  const maxNodes = Math.max(1, ...[...groups.values()].map((nodes) => nodes.length));
  const pos = new Map();
  for (const [level, nodes] of groups) {
    const x = maxLayer === 0 ? 760 : 600 + level * (300 / maxLayer);
    nodes.forEach((u, i) => pos.set(u, { x, y: top + i * gapY }));
  }
  pos.requiredWidth = 960;
  // 组件下方还要显示成员集合文本，因此把标签高度一并纳入布局边界。
  pos.requiredHeight = top + (maxNodes - 1) * gapY + 58;
  pos.maxLayer = maxLayer;
  pos.maxNodes = maxNodes;
  return pos;
}

export default {
  id: "scc",
  name: "Tarjan-SCC缩点",
  category: "图论",
  codeFile: "图论/缩点-SCC重构图+DAGDP求解图上路径点权和最值问题.cpp",

  summary: "非负点权有向图：Tarjan 求强连通分量，缩点成 DAG 后拓扑 DP 求最大路径点权和。",

  principle: `强连通分量（SCC）：分量内任意两点互相可达。缩点后原图变成有向无环图（DAG）。本模块采用 P3387 的模型：点权非负，可重复经过点和边，但每个点的权值只计一次，起点和终点任意。强连通性允许在分量内走遍所有点，非负性保证收集全部点权不会更差，因此可以用分量点权和代替整个 SCC；不能直接推广到任意负点权。
<ul>
<li><b>Tarjan</b>：DFS 求 $dfn/low$，$dfn[u]=low[u]$ 时弹栈得到一个 SCC；同一 SCC 缩成一个点，点权为内部点权和。</li>
<li><b>重构图</b>：不同 SCC 之间的边保留（重复边不影响 DP 正确性）。</li>
<li><b>DAG 拓扑 DP</b>：$dp[v]=sccw[v]+\\max(\\{0\\}\\cup\\{dp[u]\\mid u\\to v\\})$，其中 $0$ 表示从本分量开始；初始化 $dp[v]=sccw[v]$，按拓扑顺序松弛，最终答案为 $\\max_v dp[v]$。</li>
</ul>`,
  boundsNote: `n：1 ≤ n ≤ ${MAX_N}；非负整数点权：0 ≤ w[i] ≤ 100；允许重复经过点/边，但每点权只计一次；边：每行 <code>u v</code>（有向），边数 ≤ 20。`,

  inputs: [
    { type: "number", id: "n", label: "节点数 n", min: 1, max: MAX_N, value: 4 },
    { type: "text", id: "w", label: "点权（n 个整数，空格分隔）", value: "1 2 3 4" },
    { type: "textarea", id: "edges", label: "有向边（每行 u v）", rows: 5, value: "1 2\n2 1\n2 3\n3 4", hint: "u v = u→v" },
  ],

  problems: [
    { name: "洛谷 P3387 · 缩点（最大路径点权和）", url: "https://www.luogu.com.cn/problem/P3387", tpl: true },
  ],
  recommended: [],

  parse(raw) {
    const n = Number(raw.n);
    if (!Number.isInteger(n) || n < 1 || n > MAX_N) return { ok: false, error: `n 必须是 1~${MAX_N} 的整数。` };
    const wt = String(raw.w || "").trim().split(/\s+/).filter(Boolean).map(Number);
    if (wt.length !== n || wt.some((value) => !Number.isSafeInteger(value) || value < 0 || value > 100)) return { ok: false, error: `需给 ${n} 个 0~100 的非负整数点权（当前 ${wt.length} 个）；本模块不支持负点权缩点加总。` };
    const w = new Array(n + 1);
    for (let i = 0; i < n; i++) w[i + 1] = wt[i];
    const edges = [];
    for (const line of String(raw.edges || "").split(/\n/).map((x) => x.trim()).filter(Boolean)) {
      const p = line.split(/\s+/).map(Number);
      if (p.length !== 2 || p.some((value) => !Number.isSafeInteger(value))) return { ok: false, error: `边格式应为两个安全整数 "u v"：${line}` };
      if (p[0] < 1 || p[0] > n || p[1] < 1 || p[1] > n) return { ok: false, error: `节点编号非法：${line}` };
      edges.push({ u: p[0], v: p[1] });
    }
    if (edges.length > 20) return { ok: false, error: "边数过多（≤20）。" };
    return { ok: true, value: { n, w, edges } };
  },

  randomExample() {
    const n = 5;
    const w = [];
    for (let i = 0; i < n; i++) w.push(Math.floor(Math.random() * 10) + 1);
    const edges = [];
    for (let i = 1; i <= n; i++) for (let j = 1; j <= n; j++) if (i !== j && Math.random() < 0.25) edges.push(`${i} ${j}`);
    return { n, w: w.join(" "), edges: edges.join("\n") };
  },

  render(snap, stage) {
    stage.clear();
    stage.setWidth(960);
    stage.setHeight(500);
    const { n, pos, edges, scc, sccw, w, pathSccs, dfn, low, inst, stack, phase, activeNode, activeEdge, dagEdges, dagPos, dp, sccMembers } = snap;
    const pathSet = new Set(pathSccs || []);
    const infoY = Math.max(382, (dagPos?.requiredHeight || 0) + 18);
    stage.ensureSize(960, infoY + 132);
    const originalCurves = edgeCurves(edges);
    const dagCurves = edgeCurves((dagEdges || []).map((e) => ({ u: e.from, v: e.to })));
    el("text", { x: 230, y: 50, "text-anchor": "middle", fill: "#64748b", "font-size": 12, "font-weight": 600 }, stage.root).textContent = "原图：Tarjan DFS";
    el("text", { x: 740, y: 50, "text-anchor": "middle", fill: "#64748b", "font-size": 12, "font-weight": 600 }, stage.root).textContent = "缩点后的 DAG：拓扑 DP";

    for (let i = 0; i < edges.length; i++) {
      const e = edges[i];
      const a = pos.get(e.u), b = pos.get(e.v);
      const same = scc[e.u] > 0 && scc[e.u] === scc[e.v];
      drawDirectedEdge(stage, a, b, {
        color: activeEdge === i ? "#2563eb" : (same ? "#cbd5e1" : "#94a3b8"),
        width: same ? 1.2 : 1.5, dash: same ? "4 3" : null, active: activeEdge === i, curve: originalCurves[i],
      });
    }
    for (let u = 1; u <= n; u++) {
      const p = pos.get(u);
      const component = scc[u] || 0;
      const color = component ? PALETTE[(component - 1) % PALETTE.length] : "#ffffff";
      const inPath = component > 0 && pathSet.has(component);
      const isActive = activeNode === u;
      el("circle", { cx: p.x, cy: p.y, r: 20, fill: color, stroke: isActive ? "#2563eb" : (inPath ? "#dc2626" : "#475569"), "stroke-width": isActive || inPath ? 3 : 1.6 }, stage.root);
      el("text", { x: p.x, y: p.y - 1, "text-anchor": "middle", "dominant-baseline": "middle", fill: "#1f2937", "font-size": 13, "font-weight": 700 }, stage.root).textContent = u;
      el("text", { x: p.x, y: p.y + 34, "text-anchor": "middle", fill: "#64748b", "font-size": 9.5 }, stage.root).textContent = `dfn=${dfn?.[u] || "—"} low=${low?.[u] || "—"}`;
      el("text", { x: p.x, y: p.y + 47, "text-anchor": "middle", fill: "#94a3b8", "font-size": 9 }, stage.root).textContent = `w=${w[u]} ${component ? `C${component}` : "未归类"}`;
    }

    if (dagPos && dagPos.size > 0 && sccw && sccw.length > 1) {
      for (let i = 0; i < dagEdges.length; i++) {
        const e = dagEdges[i];
        const a = dagPos.get(e.from), b = dagPos.get(e.to);
        if (a && b) drawDirectedEdge(stage, a, b, { color: pathSet.has(e.from) && pathSet.has(e.to) ? "#dc2626" : "#94a3b8", width: 1.7, active: pathSet.has(e.from) && pathSet.has(e.to), curve: dagCurves[i] });
      }
      for (let c = 1; c < sccw.length; c++) {
        const p = dagPos.get(c);
        if (!p) continue;
        const inPath = pathSet.has(c);
        el("rect", { x: p.x - 39, y: p.y - 22, width: 78, height: 44, rx: 8, fill: PALETTE[(c - 1) % PALETTE.length], stroke: inPath ? "#dc2626" : "#475569", "stroke-width": inPath ? 3 : 1.6 }, stage.root);
        el("text", { x: p.x, y: p.y - 6, "text-anchor": "middle", fill: "#1f2937", "font-size": 11, "font-weight": 700 }, stage.root).textContent = `C${c}`;
        el("text", { x: p.x, y: p.y + 10, "text-anchor": "middle", fill: "#334155", "font-size": 9.5 }, stage.root).textContent = `w=${sccw[c]} dp=${dp?.[c] ?? "—"}`;
        const members = sccMembers?.[c] || [];
        el("text", { x: p.x, y: p.y + 36, "text-anchor": "middle", fill: "#64748b", "font-size": 9 }, stage.root).textContent = `{${members.join(",")}}`;
      }
    } else {
      el("text", { x: 740, y: 190, "text-anchor": "middle", fill: "#94a3b8", "font-size": 12 }, stage.root).textContent = "等待完成 SCC 缩点";
    }

    const panelH = 122;
    el("rect", { x: 28, y: infoY, width: 904, height: panelH, rx: 8, fill: "#f8fafc", stroke: "#e2e8f0" }, stage.root);
    el("text", { x: 46, y: infoY + 22, fill: "#334155", "font-size": 11.5, "font-weight": 600 }, stage.root).textContent = `阶段：${phase || "tarjan"}`;
    el("text", { x: 250, y: infoY + 22, fill: "#2563eb", "font-size": 11 }, stage.root).textContent = `Tarjan 栈：${(stack || []).join(" → ") || "空"}`;
    el("text", { x: 650, y: infoY + 22, fill: "#7c3aed", "font-size": 11 }, stage.root).textContent = `当前节点：${activeNode || "—"}`;
    drawWrappedText(stage, snap.note || "", 46, infoY + 47, { maxWidth: 860, baseSize: 10.5, lineHeight: 15 });
    const finished = `已完成 SCC：${sccMembers?.slice(1).filter((x) => x.length).map((x, i) => `C${i + 1}={${x.join(",")}}`).join("  ") || "暂无"}`;
    drawWrappedText(stage, finished, 46, infoY + 82, { maxWidth: snap.queue ? 560 : 860, baseSize: 10.5, lineHeight: 15 });
    if (snap.queue) drawWrappedText(stage, `拓扑队列：${snap.queue.join(" → ") || "空"}`, 620, infoY + 82, { maxWidth: 270, baseSize: 10.5, lineHeight: 15, fill: "#7c3aed" });
  },

  *run(v) {
    const { n, w, edges } = v;
    const pos = circularLayout(n, { cx: 230, cy: 190, r: 120, h: 420 });
    const adj = Array.from({ length: n + 1 }, () => []);
    edges.forEach((e, edgeIndex) => adj[e.u].push({ v: e.v, edgeIndex }));
    const dfn = new Array(n + 1).fill(0), low = new Array(n + 1).fill(0);
    const inst = new Array(n + 1).fill(false);
    const scc = new Array(n + 1).fill(0);
    const stk = [];
    let tim = 0, sccs = 0;
    const sccw = [0];
    const sccMembers = [[]];
    let ntu = [], dagEdges = [], dagPos = new Map();
    let dp = [], pre = [], queue = [], deg = [];
    const mk = (note, roles = {}, pathSccs = null, done = false, result = null, extra = {}) => ({
      n, pos, edges, w: w.slice(), scc: scc.slice(), sccw: sccw.slice(),
      dfn: dfn.slice(), low: low.slice(), inst: inst.slice(), stack: stk.slice(), tim, sccs,
      sccMembers: sccMembers.map((members) => members.slice()), ntu: ntu.map((to) => to.slice()),
      dagEdges: dagEdges.map((e) => ({ ...e })), dagPos, dp: dp.slice(), pre: pre.slice(), queue: queue.slice(), deg: deg.slice(),
      pathSccs, roles, note, done, result,
      phase: extra.phase || "tarjan", activeNode: extra.activeNode || 0, activeEdge: extra.activeEdge ?? -1,
    });

    function* dfs(u) {
      dfn[u] = low[u] = ++tim;
      stk.push(u); inst[u] = true;
      yield mk(`DFS 进入节点 ${u}：设置 dfn[${u}]=low[${u}]=${dfn[u]}，压入栈。`, { [u]: "active" }, null, false, null, { phase: "tarjan", activeNode: u });
      for (const { v, edgeIndex } of adj[u]) {
        if (!dfn[v]) {
          yield mk(`考察边 ${u}→${v}：${v} 尚未访问，递归进入 DFS。`, {}, null, false, null, { phase: "tarjan", activeNode: u, activeEdge: edgeIndex });
          yield* dfs(v);
          low[u] = Math.min(low[u], low[v]);
          yield mk(`从 ${v} 回溯到 ${u}：low[${u}]=min(low[${u}], low[${v}])=${low[u]}。`, {}, null, false, null, { phase: "tarjan", activeNode: u, activeEdge: edgeIndex });
        } else if (inst[v]) {
          low[u] = Math.min(low[u], dfn[v]);
          yield mk(`边 ${u}→${v} 指向 Tarjan 栈内尚未归类的节点：low[${u}]=min(low[${u}], dfn[${v}])=${low[u]}。`, {}, null, false, null, { phase: "tarjan", activeNode: u, activeEdge: edgeIndex });
        } else {
          yield mk(`边 ${u}→${v} 指向已完成节点：不更新 low[${u}]。`, {}, null, false, null, { phase: "tarjan", activeNode: u, activeEdge: edgeIndex });
        }
      }
      if (dfn[u] === low[u]) {
        sccs++;
        sccMembers[sccs] = [];
        yield mk(`节点 ${u} 满足 dfn[${u}]==low[${u}]，开始弹栈构造 SCC ${sccs}。`, {}, null, false, null, { phase: "tarjan", activeNode: u });
        let sum = 0;
        while (true) {
          const x = stk.pop(); inst[x] = false; scc[x] = sccs; sum += w[x]; sccMembers[sccs].push(x);
          sccw[sccs] = sum;
          yield mk(`弹出节点 ${x}：归入 SCC ${sccs}，当前分量点权和=${sum}。`, { [x]: "update" }, null, false, null, { phase: "tarjan", activeNode: x });
          if (x === u) break;
        }
        sccw[sccs] = sum;
        yield mk(`SCC ${sccs} 完成：成员 {${sccMembers[sccs].join(",")}}，点权和=${sum}。`, {}, null, false, null, { phase: "tarjan", activeNode: u });
      }
    }
    yield mk("Tarjan 初始化：从未访问节点出发，维护 dfn、low、栈和栈内标记。", {}, null, false, null, { phase: "tarjan" });
    for (let i = 1; i <= n; i++) if (!dfn[i]) {
      yield mk(`开始新的 DFS 根节点 ${i}。`, {}, null, false, null, { phase: "tarjan", activeNode: i });
      yield* dfs(i);
    }

    // 缩点重构图
    ntu = Array.from({ length: sccs + 1 }, () => []);
    const ind = new Array(sccs + 1).fill(0);
    const seen = new Set();
    for (let edgeIndex = 0; edgeIndex < edges.length; edgeIndex++) {
      const e = edges[edgeIndex];
      const su = scc[e.u], sv = scc[e.v];
      if (su === sv) {
        yield mk(`原边 ${e.u}→${e.v} 位于同一 SCC ${su} 内：缩点后不产生新边。`, {}, null, false, null, { phase: "condense", activeEdge: edgeIndex });
      } else if (!seen.has(`${su},${sv}`)) {
        seen.add(`${su},${sv}`); ntu[su].push(sv); ind[sv]++;
        dagEdges.push({ from: su, to: sv });
        yield mk(`保留跨分量边 ${e.u}→${e.v}：得到 DAG 边 C${su}→C${sv}。`, {}, null, false, null, { phase: "condense", activeEdge: edgeIndex });
      } else {
        yield mk(`原边 ${e.u}→${e.v} 与已有 C${su}→C${sv} 重复：可合并显示。`, {}, null, false, null, { phase: "condense", activeEdge: edgeIndex });
      }
    }
    dagPos = dagLayout(sccs, dagEdges);
    yield mk(`缩点完成：共 ${sccs} 个 SCC，点权分别为 ${sccw.slice(1).join("、")}，重构图为 DAG。`, {}, null, false, null, { phase: "condense" });

    // 拓扑 DP
    deg = ind.slice();
    dp = new Array(sccs + 1).fill(0);
    pre = new Array(sccs + 1).fill(0);
    queue = [];
    for (let i = 1; i <= sccs; i++) { dp[i] = sccw[i]; if (deg[i] === 0) queue.push(i); }
    yield mk(`拓扑排序初始化：入度为 0 的 SCC 入队，初始 dp[C]=该 SCC 点权。`, {}, null, false, null, { phase: "topo" });
    while (queue.length) {
      const u = queue.shift();
      yield mk(`取出队首 C${u}：沿 DAG 边松弛后继节点。`, {}, null, false, null, { phase: "topo", activeNode: u });
      for (const v of ntu[u]) {
        const candidate = dp[u] + sccw[v];
        if (candidate > dp[v]) {
          dp[v] = candidate; pre[v] = u;
          yield mk(`松弛 C${u}→C${v}：dp[C${v}]=${candidate}，前驱记为 C${u}。`, {}, null, false, null, { phase: "topo", activeNode: v });
        } else {
          yield mk(`检查 C${u}→C${v}：候选值 ${candidate} 不优于当前 dp[C${v}]=${dp[v]}。`, {}, null, false, null, { phase: "topo", activeNode: v });
        }
        if (--deg[v] === 0) {
          queue.push(v);
          yield mk(`C${v} 入度降为 0：加入拓扑队列。`, {}, null, false, null, { phase: "topo", activeNode: v });
        }
      }
    }
    let best = 1;
    for (let i = 1; i <= sccs; i++) if (dp[i] > dp[best]) best = i;
    const pathSccs = [];
    let cur = best;
    while (cur) { pathSccs.push(cur); cur = pre[cur]; }
    yield mk(`DAG 拓扑 DP 完成：最大路径点权和=${dp[best]}，最优路径经过 SCC：${pathSccs.join(" ← ")}。`, {}, pathSccs, true, `最大路径点权和 = ${dp[best]}`, { phase: "complete" });
  },
};
