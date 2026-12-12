// 板块：Dijkstra 单源最短路。
// 忠实映射 C++ 模板（图论/Djikstra算法单源最短路.cpp）：
//   小根堆 + dis[] 松弛：每次弹出当前最近且未过期的节点，松弛其出边。

import { Stage, drawCell } from "../core/scenes.js";
import { circularLayout } from "../core/layout.js";
import { renderGraph } from "../core/graph.js";

const MAX_N = 8;
const INF = 1e18;
// n≤8 时，简单路径最多经过 n−1 条边；限制边权后所有可达距离均远小于 INF，
// 避免合法边权与“不可达”哨兵值混淆，同时保证 Number 加法仍处于安全整数范围。
const MAX_WEIGHT = 1_000_000_000_000_000;

export default {
  id: "dijkstra",
  name: "最短路·Dijkstra",
  category: "图论",
  codeFile: "图论/Djikstra算法单源最短路.cpp",

  summary: "非负权图单源最短路：O((n+m) log n)。",

  principle: `Dijkstra 用「已确定最短距离」集合逐步扩展。用小根堆维护 $(距离,节点)$：
<ul>
<li><b>弹出</b>：每次弹出距离最小的节点 $u$；若弹出的距离不等于当前 $dis[u]$，说明是堆里的过期状态，跳过。</li>
<li><b>松弛</b>：对 $u$ 的每条出边 $(u,v,w)$，若 $dis[u]+w &lt; dis[v]$，则更新 $dis[v]$ 并把 $(dis[v],v)$ 入堆。</li>
<li><b>正确性前提</b>：边权非负，因此被弹出节点的距离已是最优。</li>
</ul>`,
  boundsNote: `n：1 ≤ n ≤ ${MAX_N}；边：每行 <code>u v w</code>（有向，0 ≤ w ≤ ${MAX_WEIGHT}），边数 ≤ 20；起点 s：1 ≤ s ≤ n。`,

  inputs: [
    { type: "number", id: "n", label: "节点数 n", min: 1, max: MAX_N, value: 6 },
    { type: "number", id: "s", label: "起点 s", min: 1, max: MAX_N, value: 1 },
    { type: "textarea", id: "edges", label: "有向边（每行 u v w，w≥0）", rows: 6, value: "1 2 4\n1 3 2\n2 4 5\n3 2 1\n3 4 8\n3 5 10\n4 6 3\n5 6 2", hint: "u v w = u→v 权 w" },
  ],

  problems: [
    { name: "洛谷 P4779 · 单源最短路径（堆优化Dijkstra）", url: "https://www.luogu.com.cn/problem/P4779", tpl: true },
  ],
  recommended: [],

  parse(raw) {
    const n = Number(raw.n);
    if (!Number.isInteger(n) || n < 1 || n > MAX_N) return { ok: false, error: `n 必须是 1~${MAX_N} 的整数。` };
    const s = Number(raw.s);
    if (!Number.isInteger(s) || s < 1 || s > n) return { ok: false, error: `起点 s 需在 1~${n}。` };
    const edges = [];
    for (const line of String(raw.edges || "").split(/\n/).map((x) => x.trim()).filter(Boolean)) {
      const p = line.split(/\s+/).map(Number);
      if (p.length !== 3 || p.some((value) => !Number.isSafeInteger(value))) return { ok: false, error: `边格式应为三个安全整数 "u v w"：${line}` };
      if (p[0] < 1 || p[0] > n || p[1] < 1 || p[1] > n) return { ok: false, error: `节点编号非法：${line}` };
      if (p[2] < 0 || p[2] > MAX_WEIGHT) return { ok: false, error: `Dijkstra 要求边权在 0~${MAX_WEIGHT} 内：${line}` };
      edges.push({ u: p[0], v: p[1], w: p[2] });
    }
    // 重边（同方向 u→v）只保留边权更小者；不同方向的双向边各自保留
    const best = new Map();
    for (const e of edges) { const k = `${e.u},${e.v}`; if (!best.has(k) || e.w < best.get(k).w) best.set(k, e); }
    const dedup = [...best.values()];
    if (dedup.length > 20) return { ok: false, error: "边数过多（≤20）。" };
    return { ok: true, value: { n, s, edges: dedup } };
  },

  randomExample() {
    const n = 6;
    const edges = [];
    for (let i = 1; i <= n; i++) {
      for (let j = 1; j <= n; j++) {
        if (i !== j && Math.random() < 0.25) edges.push({ u: i, v: j, w: 1 + Math.floor(Math.random() * 9) });
      }
    }
    return { n, s: 1, edges: edges.map((e) => `${e.u} ${e.v} ${e.w}`).join("\n") };
  },

  render(snap, stage) {
    stage.setHeight(475);
    renderGraph(stage, snap, { labelBounds: { bottom: 374 } });
    const { n, dis, nodeRoles } = snap;
    const cellW = Math.min(60, (960 - 60 - (n - 1) * 8) / n);
    const totalW = n * cellW + (n - 1) * 8;
    const x0 = (960 - totalW) / 2;
    const y = 400;
    for (let i = 1; i <= n; i++) {
      drawCell(stage, x0 + (i - 1) * (cellW + 8), y, cellW, 34, dis[i] === INF ? "∞" : String(dis[i]), nodeRoles[i] || "base", `dis[${i}]`);
    }
  },

  *run(v) {
    const { n, s, edges } = v;
    const pos = circularLayout(n, { cx: 480, cy: 205, r: 140 });
    const adj = Array.from({ length: n + 1 }, () => []);
    edges.forEach((e, idx) => adj[e.u].push({ v: e.v, w: e.w, idx }));

    const dis = new Array(n + 1).fill(INF);
    const mk = (note, nodeRoles = {}, edgeRoles = {}, done = false, result = null) => {
      const labels = {};
      for (let i = 1; i <= n; i++) labels[i] = dis[i] === INF ? "d=∞" : `d=${dis[i]}`;
      return { n, pos, edges, directed: true, nodeRoles, edgeRoles, nodeLabels: labels, dis: dis.slice(), note, done, result };
    };

    dis[s] = 0;
    yield mk(`Dijkstra 从起点 ${s} 开始：dis[${s}]=0，其余为 ∞。`, { [s]: "active" });

    const pq = [{ d: 0, u: s }];
    while (pq.length) {
      pq.sort((a, b) => a.d - b.d);
      const { d, u } = pq.shift();
      if (d !== dis[u]) { yield mk(`弹出 ${u}（d=${d}）是过期状态（dis[${u}]=${dis[u]}），跳过。`, { [u]: "dim" }); continue; }
      yield mk(`弹出当前最近节点 ${u}（d=${dis[u]}），松弛其出边。`, { [u]: "active" });
      for (const { v, w, idx } of adj[u]) {
        if (dis[u] + w < dis[v]) {
          dis[v] = dis[u] + w;
          pq.push({ d: dis[v], u: v });
          yield mk(`松弛 ${u}→${v}（权 ${w}）：dis[${v}] = ${dis[u]}+${w} = ${dis[v]}。`, { [u]: "active", [v]: "update" }, { [idx]: "update" });
        } else {
          yield mk(`${u}→${v}（权 ${w}）：dis[${v}]=${dis[v]} 不更小，跳过。`, { [u]: "active", [v]: "dim" }, { [idx]: "dim" });
        }
      }
    }
    const lines = [];
    for (let i = 1; i <= n; i++) lines.push(`${s}→${i}: ${dis[i] === INF ? "∞" : dis[i]}`);
    yield mk("Dijkstra 完成。", {}, {}, true, lines.join("\n"));
  },
};
