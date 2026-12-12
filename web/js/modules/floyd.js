// 板块：Floyd 全源最短路。
// 忠实映射 C++ 模板（图论/Floyd算法全源最短路.cpp）：
//   dis[u][v] 距离矩阵 + nxt[u][v] 路径后继矩阵；三重循环依次允许节点 k 作为中转点。

import { Stage, drawCell, el } from "../core/scenes.js";
import { circularLayout } from "../core/layout.js";
import { renderGraph } from "../core/graph.js";

const MAX_N = 5;
const INF = 1e18;

function drawMatrix(stage, x, y, title, mat, fmt, roleOf, legend) {
  const n = mat.length - 1;
  el("text", { x, y, fill: "#64748b", "font-size": 12, "font-weight": 600 }, stage.root).textContent = title;
  const cellW = 40, cellH = 26, rowW = 34;
  const gy = y + 6;
  for (let j = 1; j <= n; j++) el("text", { x: x + rowW + (j - 1) * cellW + cellW / 2, y: gy + 8, "text-anchor": "middle", fill: "#94a3b8", "font-size": 9.5 }, stage.root).textContent = `j${j}`;
  for (let i = 1; i <= n; i++) {
    el("text", { x: x + rowW - 10, y: gy + 20 + (i - 1) * cellH + cellH / 2 + 1, "text-anchor": "middle", fill: "#94a3b8", "font-size": 9.5 }, stage.root).textContent = `i${i}`;
    for (let j = 1; j <= n; j++) {
      drawCell(stage, x + rowW + (j - 1) * cellW, gy + 20 + (i - 1) * cellH, cellW, cellH, String(fmt(mat[i][j])), roleOf(i, j));
    }
  }
  el("text", { x, y: gy + 20 + n * cellH + 13, fill: "#94a3b8", "font-size": 9.5 }, stage.root).textContent = legend;
}

export default {
  id: "floyd",
  name: "最短路·Floyd",
  category: "图论",
  codeFile: "图论/Floyd算法全源最短路.cpp",

  summary: "全源最短路：O(n³)，支持无向非负权图的任意两点间最短距离。",

  principle: `Floyd 用动态规划思想求所有点对最短路：$dis[i][j]$ 表示 $i$ 到 $j$ 的当前最短距离，$nxt[i][j]$ 记录 $i$ 到 $j$ 最短路上的下一跳。
<ul>
<li><b>初始化</b>：$dis[i][i]=0$，有边填边权（重边取最小），无边为 $∞$；$nxt[i][j]=j$（直接到达）。</li>
<li><b>三重循环</b>：依次允许节点 $k$ 作为中转点，若 $dis[i][k]+dis[k][j] &lt; dis[i][j]$ 则更新，并把 $nxt[i][j]$ 改为 $nxt[i][k]$（先走到 $k$）。</li>
<li>结束后的 $dis$ 即任意两点最短距离，$nxt$ 可用于回溯具体路径。</li>
</ul>`,
  boundsNote: `n：1 ≤ n ≤ ${MAX_N}；边：每行 <code>u v w</code>（无向，w≥0）；边数 ≤ 12。`,

  inputs: [
    { type: "number", id: "n", label: "节点数 n", min: 1, max: MAX_N, value: 4 },
    { type: "textarea", id: "edges", label: "无向边（每行 u v w）", rows: 5, value: "1 2 3\n2 3 4\n1 3 8\n3 4 2", hint: "u v w = 无向边，w≥0" },
  ],

  problems: [
    { name: "洛谷 B3647 · Floyd 全源最短路", url: "https://www.luogu.com.cn/problem/B3647", tpl: true },
  ],
  recommended: [],

  parse(raw) {
    const n = Number(raw.n);
    if (!Number.isInteger(n) || n < 1 || n > MAX_N) return { ok: false, error: `n 必须是 1~${MAX_N} 的整数。` };
    const best = new Map();
    for (const line of String(raw.edges || "").split(/\n/).map((x) => x.trim()).filter(Boolean)) {
      const p = line.split(/\s+/).map(Number);
      if (p.length !== 3 || p.some((v) => !Number.isSafeInteger(v))) return { ok: false, error: `边格式应为三个整数 "u v w"：${line}` };
      if (p[0] < 1 || p[0] > n || p[1] < 1 || p[1] > n) return { ok: false, error: `节点编号非法：${line}` };
      if (p[2] < 0) return { ok: false, error: `无向 Floyd 演示要求边权 w≥0：${line}` };
      const a = Math.min(p[0], p[1]), b = Math.max(p[0], p[1]);
      const k = `${a},${b}`;
      if (!best.has(k) || p[2] < best.get(k)) best.set(k, p[2]);
    }
    const edges = [];
    for (const [k, w] of best) { const [a, b] = k.split(",").map(Number); edges.push({ u: a, v: b, w }); }
    if (edges.length > 12) return { ok: false, error: "边数过多（≤12）。" };
    return { ok: true, value: { n, edges } };
  },

  randomExample() {
    const n = 4;
    const edges = [];
    for (let i = 1; i <= n; i++) for (let j = i + 1; j <= n; j++) if (Math.random() < 0.6) edges.push({ u: i, v: j, w: 1 + Math.floor(Math.random() * 8) });
    return { n, edges: edges.map((e) => `${e.u} ${e.v} ${e.w}`).join("\n") };
  },

  render(snap, stage) {
    stage.clear();
    stage.setWidth(960);
    stage.setHeight(460);
    const { n, pos, edges, dis, nxt, roles } = snap;
    // 图（左）
    renderGraph(stage, { n, pos, edges, directed: false }, { labelBounds: { top: 52, right: 400, bottom: 420 } });
    el("text", { x: 200, y: 30, "text-anchor": "middle", fill: "#64748b", "font-size": 12, "font-weight": 600 }, stage.root).textContent = "图";
    // 距离矩阵（右上）
    drawMatrix(stage, 440, 46, "距离矩阵 dis", dis, (v) => (v === INF ? "∞" : v), (i, j) => roles[`dis,${i},${j}`] || "base", "∞ = 不可达");
    // 路径矩阵（右下）
    drawMatrix(stage, 440, 262, "路径矩阵 nxt", nxt, (v) => (v === -1 ? "·" : v), (i, j) => roles[`nxt,${i},${j}`] || "base", "nxt[i][j] = i→j 的下一跳，· = 不可达");
  },

  *run(v) {
    const { n, edges } = v;
    const pos = circularLayout(n, { cx: 200, cy: 240, r: 118 });
    const dis = [], nxt = [];
    for (let i = 0; i <= n; i++) { dis[i] = new Array(n + 1).fill(INF); nxt[i] = new Array(n + 1).fill(-1); }
    for (let i = 1; i <= n; i++) { dis[i][i] = 0; nxt[i][i] = i; }
    for (const e of edges) {
      if (e.w < dis[e.u][e.v]) { dis[e.u][e.v] = e.w; dis[e.v][e.u] = e.w; nxt[e.u][e.v] = e.v; nxt[e.v][e.u] = e.u; }
    }
    const mk = (note, roles = {}, done = false, result = null) => ({ n, pos, edges, dis: dis.map((r) => r.slice()), nxt: nxt.map((r) => r.slice()), roles, note, done, result });

    yield mk("初始化：dis[i][i]=0、有边取最小权、无边 ∞；nxt 记录直接后继。", {});

    for (let k = 1; k <= n; k++) {
      yield mk(`以节点 ${k} 为中转点，检查所有 i→k→j 是否更短。`, {});
      let updated = 0;
      for (let i = 1; i <= n; i++) {
        if (dis[i][k] === INF) continue;
        for (let j = 1; j <= n; j++) {
          if (dis[k][j] === INF) continue;
          if (dis[i][k] + dis[k][j] < dis[i][j]) {
            dis[i][j] = dis[i][k] + dis[k][j];
            nxt[i][j] = nxt[i][k];
            updated++;
            yield mk(`dis[${i}][${j}] = dis[${i}][${k}] + dis[${k}][${j}] = ${dis[i][k]} + ${dis[k][j]} = ${dis[i][j]}；nxt[${i}][${j}] = nxt[${i}][${k}] = ${nxt[i][k]}`, { [`dis,${i},${k}`]: "mark", [`dis,${k},${j}`]: "mark", [`dis,${i},${j}`]: "active", [`nxt,${i},${j}`]: "active" });
          }
        }
      }
      if (updated === 0) yield mk(`中转点 ${k} 未带来任何改进。`, {});
    }
    const lines = [];
    for (let i = 1; i <= n; i++) lines.push(dis[i].slice(1).map((x) => (x === INF ? "∞" : x)).join(" "));
    yield mk("Floyd 完成。", {}, true, lines.join("\n"));
  },
};
