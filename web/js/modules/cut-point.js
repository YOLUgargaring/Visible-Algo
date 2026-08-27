// 板块：割点（无向图的关节点）。
// 忠实映射 C++ 模板（图论/割点-去除该点后图不连通的点.cpp）：
//   Tarjan 求 dfn/low；根有 ≥2 子树、非根存在子节点 v 满足 low[v] ≥ dfn[u] 则为割点。

import { Stage } from "../core/scenes.js";
import { circularLayout } from "../core/layout.js";
import { renderGraph } from "../core/graph.js";

const MAX_N = 12;

export default {
  id: "cut-point",
  name: "割点",
  category: "图论",
  codeFile: "图论/割点-去除该点后图不连通的点.cpp",

  summary: "Tarjan 求无向图的割点（关节点）：删去后图连通分量增多的点。",

  principle: `割点：删除该点后原图不再连通。Tarjan 用 DFS 树上的 $dfn$（访问时间戳）与 $low$（不经过父边能回到的最早时间戳）判定。
<ul>
<li><b>非根节点 $u$ 是割点</b>：存在子树 $v$ 满足 $low[v]≥dfn[u]$，说明 $v$ 无法绕过 $u$ 回到更早的祖先。</li>
<li><b>根节点是割点</b>：在 DFS 树中有 $≥2$ 棵子树。</li>
</ul>`,
  boundsNote: `n：1 ≤ n ≤ ${MAX_N}；边：每行 <code>u v</code>（无向），边数 ≤ 20。`,

  inputs: [
    { type: "number", id: "n", label: "节点数 n", min: 1, max: MAX_N, value: 6 },
    { type: "textarea", id: "edges", label: "无向边（每行 u v）", rows: 6, value: "1 2\n1 3\n2 3\n3 4\n4 5\n4 6", hint: "无向边" },
  ],

  problems: [
    { name: "洛谷 P3388 · 割点", url: "https://www.luogu.com.cn/problem/P3388", tpl: true },
  ],
  recommended: [],

  parse(raw) {
    const n = Number(raw.n);
    if (!Number.isInteger(n) || n < 1 || n > MAX_N) return { ok: false, error: `n 必须是 1~${MAX_N} 的整数。` };
    const edges = [];
    for (const line of String(raw.edges || "").split(/\n/).map((x) => x.trim()).filter(Boolean)) {
      const p = line.split(/\s+/).map(Number);
      if (p.length !== 2 || p.some((value) => !Number.isSafeInteger(value))) return { ok: false, error: `边格式应为两个安全整数 "u v"：${line}` };
      if (p[0] < 1 || p[0] > n || p[1] < 1 || p[1] > n) return { ok: false, error: `节点编号非法：${line}` };
      edges.push({ u: p[0], v: p[1] });
    }
    if (edges.length > 20) return { ok: false, error: "边数过多（≤20）。" };
    return { ok: true, value: { n, edges } };
  },

  randomExample() {
    const n = 6;
    const edges = [];
    for (let i = 1; i <= n; i++) for (let j = i + 1; j <= n; j++) if (Math.random() < 0.3) edges.push(`${i} ${j}`);
    return { n, edges: edges.join("\n") };
  },

  render(snap, stage) {
    stage.setHeight(460);
    renderGraph(stage, snap);
  },

  *run(v) {
    const { n, edges } = v;
    const pos = circularLayout(n, { cx: 480, cy: 250, r: 170 });
    const adj = Array.from({ length: n + 1 }, () => []);
    edges.forEach((e, idx) => { adj[e.u].push({ v: e.v, idx }); adj[e.v].push({ v: e.u, idx }); });
    const dfn = new Array(n + 1).fill(0), low = new Array(n + 1).fill(0);
    const cut = new Array(n + 1).fill(false);
    let tim = 0;
    const mk = (note, roles = {}, done = false, result = null) => {
      const labels = {};
      for (let i = 1; i <= n; i++) if (dfn[i]) labels[i] = `dfn=${dfn[i]} low=${low[i]}`;
      return { n, pos, edges, directed: false, nodeRoles: roles, nodeLabels: labels, note, done, result };
    };

    function* dfs(u, fa) {
      dfn[u] = low[u] = ++tim;
      let child = 0;
      yield mk(`访问 ${u}：dfn=${dfn[u]}、low=${low[u]}。`, { [u]: "active" });
      for (const { v: to } of adj[u]) {
        if (to === fa) continue;
        if (!dfn[to]) {
          child++;
          yield* dfs(to, u);
          low[u] = Math.min(low[u], low[to]);
          if (fa !== 0 && low[to] >= dfn[u]) { cut[u] = true; yield mk(`${u} 是割点：子节点 ${to} 的 low=${low[to]} ≥ dfn[${u}]=${dfn[u]}，删去 ${u} 后 ${to} 子树会断开。`, { [u]: "result" }); }
        } else {
          low[u] = Math.min(low[u], dfn[to]);
        }
      }
      if (fa === 0 && child >= 2) { cut[u] = true; yield mk(`根 ${u} 有 ${child} 棵子树，是割点。`, { [u]: "result" }); }
    }
    for (let i = 1; i <= n; i++) if (!dfn[i]) yield* dfs(i, 0);

    const cuts = [];
    for (let i = 1; i <= n; i++) if (cut[i]) cuts.push(i);
    const roles = {};
    for (const c of cuts) roles[c] = "result";
    yield mk("完成。", roles, true, cuts.length ? `割点：${cuts.join("、")}` : "无割点");
  },
};
