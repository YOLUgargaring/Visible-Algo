// 板块：SPFA 判负环与单源最短路。
// 忠实映射 C++ 模板（图论/SPFA判负环与单源最短路.cpp）：
//   队列 + dis[] 松弛 + cnt[]（入队次数/经过边数）判断负环。

import { Stage } from "../core/scenes.js";
import { circularLayout } from "../core/layout.js";
import { renderGraph } from "../core/graph.js";

const MAX_N = 8;
const INF = 1e18;
const MAX_ABS_WEIGHT = 1_000_000_000_000_000;

export default {
  id: "spfa",
  name: "最短路·SPFA",
  category: "图论",
  codeFile: "图论/SPFA判负环与单源最短路.cpp",

  summary: "单源最短路 + 从起点可达的负环判定（Bellman-Ford 的队列优化）。",

  principle: `SPFA 是 Bellman-Ford 的队列优化：只有距离被更新的节点才会再次入队松弛。
<ul>
<li><b>松弛</b>：对出队节点 $u$ 的每条出边 $(u,v,w)$，若 $dis[u]+w &lt; dis[v]$ 则更新 $dis[v]$，并把 $v$ 入队（若不在队中）。</li>
<li><b>判负环</b>：$cnt[v]$ 记录当前最短路径经过的边数；$n$ 个节点的无环最短路径至多 $n-1$ 条边，若 $cnt[v]≥n$ 说明路径重复经过节点，即存在从起点可达的负环。</li>
</ul>`,
  boundsNote: `n：1 ≤ n ≤ ${MAX_N}；边：每行 <code>u v w</code>（有向，可含负权，|w| ≤ ${MAX_ABS_WEIGHT}），边数 ≤ 20；起点 s：1 ≤ s ≤ n。`,

  inputs: [
    { type: "number", id: "n", label: "节点数 n", min: 1, max: MAX_N, value: 4 },
    { type: "number", id: "s", label: "起点 s", min: 1, max: MAX_N, value: 1 },
    { type: "textarea", id: "edges", label: "有向边（每行 u v w，可负）", rows: 6, value: "1 2 4\n1 3 2\n2 4 3\n3 2 -1\n3 4 1", hint: "u v w = u→v 权 w（可负）" },
  ],

  problems: [
    { name: "洛谷 P3385 · 负环判定", url: "https://www.luogu.com.cn/problem/P3385", tpl: true },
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
      if (Math.abs(p[2]) > MAX_ABS_WEIGHT) return { ok: false, error: `边权绝对值不能超过 ${MAX_ABS_WEIGHT}：${line}` };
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
    const n = 5;
    const edges = [];
    for (let i = 1; i <= n; i++) for (let j = 1; j <= n; j++) if (i !== j && Math.random() < 0.3) edges.push({ u: i, v: j, w: Math.floor(Math.random() * 9) - 2 });
    return { n, s: 1, edges: edges.map((e) => `${e.u} ${e.v} ${e.w}`).join("\n") };
  },

  render(snap, stage) {
    stage.setHeight(460);
    renderGraph(stage, snap);
  },

  *run(v) {
    const { n, s, edges } = v;
    const pos = circularLayout(n, { cx: 480, cy: 250, r: 170 });
    const adj = Array.from({ length: n + 1 }, () => []);
    edges.forEach((e, idx) => adj[e.u].push({ v: e.v, w: e.w, idx }));

    const dis = new Array(n + 1).fill(INF);
    const cnt = new Array(n + 1).fill(0);
    const inq = new Array(n + 1).fill(false);
    const mk = (note, nodeRoles = {}, edgeRoles = {}, done = false, result = null) => {
      const labels = {};
      for (let i = 1; i <= n; i++) labels[i] = dis[i] === INF ? "d=∞" : `d=${dis[i]}`;
      return { n, pos, edges, directed: true, nodeRoles, edgeRoles, nodeLabels: labels, note, done, result };
    };

    dis[s] = 0;
    const q = [s]; inq[s] = true;
    yield mk(`SPFA 从起点 ${s} 开始：dis[${s}]=0，入队。`, { [s]: "active" });

    let hasNeg = false;
    while (q.length && !hasNeg) {
      const u = q.shift(); inq[u] = false;
      yield mk(`出队 ${u}（当前队列：[${q.join(", ") || "空"}]），松弛其出边。`, { [u]: "active" });
      for (const { v: to, w, idx } of adj[u]) {
        if (dis[u] + w < dis[to]) {
          dis[to] = dis[u] + w;
          cnt[to] = cnt[u] + 1;
          if (cnt[to] >= n) {
            hasNeg = true;
            yield mk(`cnt[${to}] = ${cnt[to]} ≥ n = ${n}，检测到从起点可达的负环！`, { [to]: "result" }, { [idx]: "result" });
            break;
          }
          if (!inq[to]) { q.push(to); inq[to] = true; }
          yield mk(`松弛 ${u}→${to}（权 ${w}）：dis[${to}] = ${dis[u]}+${w} = ${dis[to]}，cnt[${to}] = ${cnt[to]}。`, { [u]: "active", [to]: "update" }, { [idx]: "update" });
        } else {
          yield mk(`${u}→${to}（权 ${w}）：dis[${to}]=${dis[to]} 不更小，跳过。`, { [u]: "active", [to]: "dim" }, { [idx]: "dim" });
        }
      }
    }

    if (hasNeg) {
      yield mk("存在从起点可达的负环。", {}, {}, true, "检测到从起点可达的负环");
    } else {
      const lines = [];
      for (let i = 1; i <= n; i++) lines.push(`${s}→${i}: ${dis[i] === INF ? "∞" : dis[i]}`);
      yield mk("SPFA 完成，无负环。", {}, {}, true, lines.join("\n"));
    }
  },
};
