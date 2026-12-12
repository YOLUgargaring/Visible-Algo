// 板块：Kruskal 重构树。
// 忠实映射 C++ 模板（图论/Kruskal重构树.cpp）：
//   边按权值排序，每次合并两个连通块时新建一个节点作为两块的父节点（val=边权）；
//   原图为森林时重构树也是森林；两点瓶颈路径 = val[LCA(u,v)]。

import { Stage, el } from "../core/scenes.js";
import { hierarchyLayout } from "../core/layout.js";

const MAX_N = 8;
const J = 12;

export default {
  id: "krt",
  name: "Kruskal重构树",
  category: "图论",
  codeFile: "图论/Kruskal重构树.cpp",

  summary: "Kruskal 重构树：每次合并新建节点，用于求解两点间「边权最小值最大」的瓶颈路径。",

  principle: `Kruskal 重构树在 Kruskal 过程中，每次合并两个连通块时不直接连边，而是新建一个节点作为两块的父节点，其点权 $val$ 为当前边权。
<ul>
<li><b>构建</b>：原图的 $n$ 个点作为叶子；按边权从大到小合并，每个新节点 $val=边权$。</li>
<li><b>瓶颈路径</b>：两点 $u、v$ 的 LCA 的 $val$ 即「$u$ 到 $v$ 所有路径中，边权最小值最大」的那个值。</li>
</ul>`,
  boundsNote: `n：1 ≤ n ≤ ${MAX_N}；边：每行 <code>u v w</code>（无向）；查询：每行 <code>u v</code>，查询数 ≤ 20。`,

  inputs: [
    { type: "number", id: "n", label: "节点数 n", min: 1, max: MAX_N, value: 4 },
    { type: "textarea", id: "edges", label: "无向边（每行 u v w）", rows: 5, value: "1 2 10\n2 3 20\n1 3 15\n3 4 5", hint: "无向边" },
    { type: "textarea", id: "queries", label: "查询（每行 u v）", rows: 3, value: "1 2\n3 4\n1 4", hint: "求 u↔v 瓶颈路径值" },
  ],

  problems: [
    { name: "洛谷 P1967 · 货车运输", url: "https://www.luogu.com.cn/problem/P1967", tpl: true, desc: "源码 solve 的原题；降序构造，查询路径最小边权的最大值，与当前演示方向一致。" },
    { name: "洛谷 P2245 · 星际导航", url: "https://www.luogu.com.cn/problem/P2245", tpl: false, desc: "源码注释应用：改为升序构造，查询路径最大边权的最小值；当前网页只演示降序瓶颈。" },
    { name: "Codeforces CF1706E · Qpwoeirut and Vertices", url: "https://codeforces.com/problemset/problem/1706/E", tpl: false, desc: "源码注释应用：以边编号升序构造，求区间顶点连通所需的最小边前缀；还需 LCA 与区间 RMQ，当前网页未演示。" },
  ],
  recommended: [],

  parse(raw) {
    const n = Number(raw.n);
    if (!Number.isInteger(n) || n < 1 || n > MAX_N) return { ok: false, error: `n 必须是 1~${MAX_N} 的整数。` };
    const edges = [];
    for (const line of String(raw.edges || "").split(/\n/).map((x) => x.trim()).filter(Boolean)) {
      const p = line.split(/\s+/).map(Number);
      if (p.length !== 3 || p.some((value) => !Number.isSafeInteger(value))) return { ok: false, error: `边格式应为三个安全整数 "u v w"：${line}` };
      if (p[0] < 1 || p[0] > n || p[1] < 1 || p[1] > n) return { ok: false, error: `节点编号非法：${line}` };
      edges.push({ u: p[0], v: p[1], w: p[2] });
    }
    const queries = [];
    for (const line of String(raw.queries || "").split(/\n/).map((x) => x.trim()).filter(Boolean)) {
      const p = line.split(/\s+/).map(Number);
      if (p.length !== 2 || p.some((value) => !Number.isSafeInteger(value))) return { ok: false, error: `查询应为两个安全整数 "u v"：${line}` };
      if (p[0] < 1 || p[0] > n || p[1] < 1 || p[1] > n) return { ok: false, error: `节点编号非法：${line}` };
      queries.push({ u: p[0], v: p[1] });
    }
    if (queries.length > 20) return { ok: false, error: "查询过多（≤20）。" };
    return { ok: true, value: { n, edges, queries } };
  },

  randomExample() {
    const n = 4;
    const edges = [];
    for (let i = 1; i <= n; i++) for (let j = i + 1; j <= n; j++) if (Math.random() < 0.5) edges.push(`${i} ${j} ${1 + Math.floor(Math.random() * 20)}`);
    return { n, edges: edges.join("\n"), queries: "1 2" };
  },

  render(snap, stage) {
    stage.clear();
    stage.setWidth(960);
    stage.setHeight(440);
    const { pos, treeEdges, val, tot, nodeRoles } = snap;
    stage.ensureSize(pos.requiredWidth, pos.requiredHeight);
    for (const [u, v] of treeEdges) {
      const a = pos.get(u), b = pos.get(v);
      el("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: "#cbd5e1", "stroke-width": 1.5 }, stage.root);
    }
    for (const [u, p] of pos) {
      const role = nodeRoles[u] || "base";
      const isLeaf = u <= snap.n;
      const fill = role === "result" ? "#fee2e2" : role === "query" ? "#f3e8ff" : isLeaf ? "#fff" : "#dbeafe";
      const stroke = role === "result" ? "#dc2626" : role === "query" ? "#9333ea" : isLeaf ? "#cbd5e1" : "#3b82f6";
      el("circle", { cx: p.x, cy: p.y, r: isLeaf ? 16 : 17, fill, stroke, "stroke-width": 2 }, stage.root);
      el("text", { x: p.x, y: p.y + 1, "text-anchor": "middle", "dominant-baseline": "middle", fill: "#1f2937", "font-size": 12, "font-weight": 700 }, stage.root).textContent = u;
      if (!isLeaf) el("text", { x: p.x, y: p.y + 30, "text-anchor": "middle", fill: "#1d4ed8", "font-size": 9.5 }, stage.root).textContent = `val=${val[u]}`;
    }
  },

  *run(v) {
    const { n, edges, queries } = v;
    const order = [...edges].sort((a, b) => b.w - a.w); // 最大生成树
    const fa = Array.from({ length: 2 * n + 5 }, (_, i) => i);
    const find = (x) => (fa[x] === x ? x : (fa[x] = find(fa[x])));
    const val = new Array(2 * n + 5).fill(0);
    const tr = Array.from({ length: 2 * n + 5 }, () => []);
    const parent = new Array(2 * n + 5).fill(0);
    let tot = n;
    const mk = (note, roles = {}, done = false, result = null) => {
      const treeEdges = [];
      for (let i = 1; i <= tot; i++) if (parent[i]) treeEdges.push([parent[i], i]);
      const roots = [];
      for (let i = 1; i <= tot; i++) if (fa[i] === i) roots.push(i);
      const pos = hierarchyLayout(roots, (u) => tr[u] || [], { w: 960, h: 440, gapY: 56, minGapY: 44, minLeafSpan: 38, padX: 40, bottomPad: 40 });
      return { n, pos, treeEdges, val: val.slice(), tot, nodeRoles: roles, note, done, result };
    };

    yield mk("按边权从大到小处理，每次合并新建一个节点（val=边权）。", {});
    for (const e of order) {
      const fx = find(e.u), fy = find(e.v);
      if (fx === fy) { yield mk(`边 ${e.u}-${e.v}（权 ${e.w}）：已连通，跳过。`, {}); continue; }
      tot++;
      val[tot] = e.w;
      fa[tot] = tot;
      fa[fx] = fa[fy] = tot;
      tr[tot].push(fx); tr[tot].push(fy);
      parent[fx] = parent[fy] = tot;
      yield mk(`合并 ${e.u}-${e.v}（权 ${e.w}）：新建节点 ${tot}（val=${e.w}）作为两块父节点。`, { [tot]: "active", [e.u]: "update", [e.v]: "update" });
    }

    // LCA（树上倍增）
    const up = Array.from({ length: tot + 1 }, () => new Array(J).fill(0));
    const depth = new Array(tot + 1).fill(0);
    const roots = [];
    for (let i = 1; i <= tot; i++) if (fa[i] === i) roots.push(i);
    for (const r of roots) {
      const st = [r];
      while (st.length) {
        const u = st.pop();
        for (const c of tr[u]) { up[c][0] = u; depth[c] = depth[u] + 1; for (let j = 1; j < J; j++) up[c][j] = up[up[c][j - 1]][j - 1]; st.push(c); }
      }
    }
    const lca = (a, b) => {
      if (depth[a] < depth[b]) [a, b] = [b, a];
      let d = depth[a] - depth[b];
      for (let j = 0; j < J; j++) if ((d >> j) & 1) a = up[a][j];
      if (a === b) return a;
      for (let j = J - 1; j >= 0; j--) if (up[a][j] !== up[b][j]) { a = up[a][j]; b = up[b][j]; }
      return up[a][0];
    };

    const results = [];
    for (const q of queries) {
      if (find(q.u) !== find(q.v)) {
        results.push(`(${q.u},${q.v}) 不连通 → -1`);
        yield mk(`查询 ${q.u}、${q.v}：不连通，返回 -1。`, { [q.u]: "active", [q.v]: "active" });
        continue;
      }
      const w = lca(q.u, q.v);
      const ans = val[w];
      results.push(`val(LCA(${q.u},${q.v})) = ${ans}`);
      yield mk(`查询 ${q.u}、${q.v}：LCA = ${w}，瓶颈值 = val[${w}] = ${ans}。`, { [q.u]: "active", [q.v]: "active", [w]: "result" });
    }
    yield mk("完成。", {}, true, results.join("\n"));
  },
};
