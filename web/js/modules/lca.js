// 板块：LCA（倍增 / RMQ / Tarjan 三合一）。
// 忠实映射 C++ 模板：图论/LCA-倍增法.cpp、LCA-RMQ在线法.cpp、LCA-Tarjan离线法.cpp。

import { Stage, el, drawCell } from "../core/scenes.js";
import { hierarchyLayout } from "../core/layout.js";

const MAX_N = 12;
const J = 12;
const FILES = {
  bin: "图论/LCA-倍增法.cpp",
  rmq: "图论/LCA-RMQ在线法.cpp",
  tarjan: "图论/LCA-Tarjan离线法.cpp",
};

function buildTree(n, edges, root) {
  const adj = Array.from({ length: n + 1 }, () => []);
  for (const e of edges) { adj[e.u].push(e.v); adj[e.v].push(e.u); }
  const children = new Map(), parent = new Map(), depth = new Array(n + 1).fill(0);
  const order = [], st = [root];
  parent.set(root, 0);
  const visited = new Set([root]);
  while (st.length) {
    const u = st.pop(); order.push(u);
    for (const v of adj[u]) {
      if (visited.has(v)) continue;
      visited.add(v);
      parent.set(v, u); depth[v] = depth[u] + 1;
      if (!children.has(u)) children.set(u, []);
      children.get(u).push(v);
      st.push(v);
    }
  }
  return { adj, children, parent, depth, order };
}

export default {
  id: "lca",
  name: "LCA",
  category: "图论",
  codeFile: FILES.bin,
  codeFileFor: (raw) => FILES[raw.algo] || FILES.bin,

  summary: "最近公共祖先（LCA）：倍增 / RMQ / Tarjan 三种算法。",

  principle: `LCA 求树上两节点的最近公共祖先。
<ul>
<li><b>倍增法</b>：预处理 $fa[u][j]$（$u$ 的第 $2^j$ 个祖先），查询时先把较深的节点跳到同一深度，再一起向上倍增。</li>
<li><b>RMQ 在线法</b>：做欧拉序遍历，两节点的 LCA 即它们首次出现位置之间「深度最小」的节点，用 ST 表 $O(1)$ 查询。</li>
<li><b>Tarjan 离线法</b>：DFS 过程中用并查集，处理完子树后把子节点合并到父节点，遇到已访问的查询点即记录答案。</li>
</ul>`,
  boundsNote: `n：1 ≤ n ≤ ${MAX_N}；树：n−1 条无向边（每行 <code>u v</code>）；root：根节点；查询：每行 <code>u v</code>，查询数 ≤ 20。`,

  inputs: [
    { type: "number", id: "n", label: "节点数 n", min: 1, max: MAX_N, value: 7 },
    { type: "number", id: "root", label: "根节点 root", min: 1, max: MAX_N, value: 1 },
    { type: "select", id: "algo", label: "算法", value: "bin", options: [{ value: "bin", label: "倍增法" }, { value: "rmq", label: "RMQ在线法" }, { value: "tarjan", label: "Tarjan离线法" }] },
    { type: "textarea", id: "edges", label: "树边（每行 u v，共 n−1 条）", rows: 6, value: "1 2\n1 3\n2 4\n2 5\n3 6\n3 7", hint: "无向边" },
    { type: "textarea", id: "queries", label: "查询（每行 u v）", rows: 3, value: "4 5\n4 6\n5 7", hint: "求 u、v 的 LCA" },
  ],

  problems: [
    { name: "洛谷 P3379 · LCA", url: "https://www.luogu.com.cn/problem/P3379", tpl: true },
  ],
  recommended: [],

  parse(raw) {
    const n = Number(raw.n);
    if (!Number.isInteger(n) || n < 1 || n > MAX_N) return { ok: false, error: `n 必须是 1~${MAX_N} 的整数。` };
    const root = Number(raw.root);
    if (!Number.isInteger(root) || root < 1 || root > n) return { ok: false, error: `root 需在 1~${n}。` };
    const edges = [];
    for (const line of String(raw.edges || "").split(/\n/).map((x) => x.trim()).filter(Boolean)) {
      const p = line.split(/\s+/).map(Number);
      if (p.length !== 2 || p.some((v) => !Number.isSafeInteger(v))) return { ok: false, error: `边格式应为两个整数 "u v"：${line}` };
      if (p[0] < 1 || p[0] > n || p[1] < 1 || p[1] > n) return { ok: false, error: `节点编号非法：${line}` };
      edges.push({ u: p[0], v: p[1] });
    }
    if (edges.length !== n - 1) return { ok: false, error: `树应有 ${n - 1} 条边（当前 ${edges.length} 条）。` };
    const adj = Array.from({ length: n + 1 }, () => []);
    for (const { u, v } of edges) { adj[u].push(v); adj[v].push(u); }
    const seen = new Set([root]), stack = [root];
    while (stack.length) {
      const u = stack.pop();
      for (const v of adj[u]) if (!seen.has(v)) { seen.add(v); stack.push(v); }
    }
    if (seen.size !== n) return { ok: false, error: "树必须连通：请检查是否存在重复边、环或孤立节点。" };
    const queries = [];
    for (const line of String(raw.queries || "").split(/\n/).map((x) => x.trim()).filter(Boolean)) {
      const p = line.split(/\s+/).map(Number);
      if (p.length !== 2 || p.some((v) => !Number.isSafeInteger(v))) return { ok: false, error: `查询应为两个整数 "u v"：${line}` };
      if (p[0] < 1 || p[0] > n || p[1] < 1 || p[1] > n) return { ok: false, error: `节点编号非法：${line}` };
      queries.push({ u: p[0], v: p[1] });
    }
    if (queries.length > 20) return { ok: false, error: "查询数过多（≤20）。" };
    return { ok: true, value: { n, root, algo: raw.algo, edges, queries } };
  },

  randomExample() {
    const n = 7;
    const edges = [];
    for (let i = 2; i <= n; i++) edges.push(`${Math.max(1, i - 1 - Math.floor(Math.random() * 2))} ${i}`);
    const q = [];
    for (let i = 0; i < 3; i++) q.push(`${1 + Math.floor(Math.random() * n)} ${1 + Math.floor(Math.random() * n)}`);
    return { n, root: 1, algo: "bin", edges: edges.join("\n"), queries: q.join("\n") };
  },

  render(snap, stage) {
    stage.clear();
    stage.setWidth(960);
    stage.setHeight(440);
    const { n, pos, treeEdges, depth, nodeRoles, euler } = snap;
    stage.ensureSize(pos.requiredWidth, pos.requiredHeight);
    for (const [u, v] of treeEdges) {
      const a = pos.get(u), b = pos.get(v);
      el("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: "#cbd5e1", "stroke-width": 1.5 }, stage.root);
    }
    for (const [u, p] of pos) {
      const role = nodeRoles[u] || "base";
      const fill = { base: "#fff", active: "#dbeafe", update: "#dcfce7", result: "#fee2e2", query: "#f3e8ff" }[role] || "#fff";
      const stroke = { base: "#cbd5e1", active: "#3b82f6", update: "#16a34a", result: "#dc2626", query: "#9333ea" }[role] || "#cbd5e1";
      el("circle", { cx: p.x, cy: p.y, r: 17, fill, stroke, "stroke-width": 2 }, stage.root);
      el("text", { x: p.x, y: p.y + 1, "text-anchor": "middle", "dominant-baseline": "middle", fill: "#1f2937", "font-size": 13, "font-weight": 700 }, stage.root).textContent = u;
      el("text", { x: p.x, y: p.y + 30, "text-anchor": "middle", fill: "#94a3b8", "font-size": 9.5 }, stage.root).textContent = `dep=${depth[u]}`;
    }
    if (euler) {
      const arr = euler.arr;
      const cellW = 34, cellH = 26;
      const totalW = arr.length * cellW;
      const x0 = (960 - totalW) / 2;
      const treeBottom = [...pos.values()].reduce((max, p) => Math.max(max, p.y), 0);
      const y = Math.max(400, treeBottom + 54);
      for (let i = 0; i < arr.length; i++) {
        const role = i >= euler.l && i <= euler.r ? "query" : "base";
        drawCell(stage, x0 + i * cellW, y, cellW, cellH, arr[i], role, `t${i}`);
      }
      stage.ensureHeight(y + cellH + 22);
    }
  },

  *run(v) {
    const { n, edges, root, queries, algo } = v;
    const { adj, children, parent, depth } = buildTree(n, edges, root);
    const treeEdges = [];
    for (let u = 1; u <= n; u++) if (parent.get(u)) treeEdges.push([parent.get(u), u]);
    const pos = hierarchyLayout([root], (u) => children.get(u) || [], { w: 960, h: 440, gapY: 64, minGapY: 48, minLeafSpan: 38, padX: 50, bottomPad: 48 });
    const mk = (note, nodeRoles = {}, done = false, result = null, euler = null) => ({ n, pos, treeEdges, depth, nodeRoles, note, done, result, euler });

    yield mk(`以 ${root} 为根建立树（${algo} 算法）。`, {});

    if (algo === "rmq") {
      // 欧拉序
      const dfn = [], dep = [], first = new Array(n + 1).fill(-1);
      (function dfs(u) {
        first[u] = dfn.length; dfn.push(u); dep.push(depth[u]);
        for (const v of children.get(u) || []) { dfs(v); dfn.push(u); dep.push(depth[u]); }
      })(root);
      const M = dfn.length;
      const log = new Array(M + 1).fill(0);
      for (let i = 2; i <= M; i++) log[i] = log[i >> 1] + 1;
      const K = log[M] + 1;
      const st = Array.from({ length: M }, () => new Array(K).fill(0));
      for (let i = 0; i < M; i++) st[i][0] = i;
      for (let j = 1; (1 << j) <= M; j++)
        for (let i = 0; i + (1 << j) - 1 < M; i++)
          st[i][j] = dep[st[i][j - 1]] <= dep[st[i + (1 << (j - 1))][j - 1]] ? st[i][j - 1] : st[i + (1 << (j - 1))][j - 1];
      const results = [];
      for (const q of queries) {
        let l = first[q.u], r = first[q.v];
        if (l > r) [l, r] = [r, l];
        const k = log[r - l + 1];
        const idx = dep[st[l][k]] <= dep[st[r - (1 << k) + 1][k]] ? st[l][k] : st[r - (1 << k) + 1][k];
        const lca = dfn[idx];
        results.push(`LCA(${q.u},${q.v}) = ${lca}`);
        yield mk(`查询 LCA(${q.u},${q.v})：欧拉序位置 [${l},${r}] 内深度最小者为 ${lca}。`, { [q.u]: "active", [q.v]: "active", [lca]: "result" }, false, null, { arr: dfn, l, r });
      }
      yield mk("RMQ 完成。", {}, true, results.join("\n"), { arr: dfn, l: -1, r: -1 });
    } else if (algo === "tarjan") {
      const fa = Array.from({ length: n + 1 }, (_, i) => i);
      const find = (x) => (fa[x] === x ? x : (fa[x] = find(fa[x])));
      const qmap = new Map();
      queries.forEach((q, id) => {
        if (!qmap.has(q.u)) qmap.set(q.u, []);
        if (!qmap.has(q.v)) qmap.set(q.v, []);
        qmap.get(q.u).push({ v: q.v, id });
        qmap.get(q.v).push({ v: q.u, id });
      });
      const ans = new Array(queries.length).fill(0);
      const vis = new Array(n + 1).fill(false);
      (function dfs(u) {
        for (const v of children.get(u) || []) { dfs(v); fa[v] = u; }
        vis[u] = true;
        for (const { v: w, id } of qmap.get(u) || []) {
          if (vis[w] && ans[id] === 0) ans[id] = find(w);
        }
      })(root);
      const results = queries.map((q, id) => `LCA(${q.u},${q.v}) = ${ans[id]}`);
      yield mk(`Tarjan：DFS 过程中合并子树，离线求出全部 ${results.length} 个查询的答案。`, {}, true, results.join("\n"));
    } else {
      // 倍增法
      const fa = Array.from({ length: n + 1 }, () => new Array(J).fill(0));
      for (let u = 1; u <= n; u++) fa[u][0] = parent.get(u) || 0;
      for (let j = 1; j < J; j++) for (let u = 1; u <= n; u++) fa[u][j] = fa[fa[u][j - 1]][j - 1];
      const results = [];
      for (const q of queries) {
        let u = q.u, v = q.v;
        yield mk(`查询 LCA(${u},${v})：先把较深的节点提升到同一深度。`, { [u]: "active", [v]: "active" });
        if (depth[u] < depth[v]) [u, v] = [v, u];
        let d = depth[u] - depth[v];
        for (let j = 0; j < J; j++) if ((d >> j) & 1) u = fa[u][j];
        if (u === v) { results.push(`LCA(${q.u},${q.v}) = ${u}`); yield mk(`两节点已在同一位置，LCA = ${u}。`, { [u]: "result" }); continue; }
        for (let j = J - 1; j >= 0; j--) if (fa[u][j] !== fa[v][j]) { u = fa[u][j]; v = fa[v][j]; }
        const lca = fa[u][0];
        results.push(`LCA(${q.u},${q.v}) = ${lca}`);
        yield mk(`倍增后两节点父节点相同，LCA = ${lca}。`, { [q.u]: "active", [q.v]: "active", [lca]: "result" });
      }
      yield mk("倍增法完成。", {}, true, results.join("\n"));
    }
  },
};
