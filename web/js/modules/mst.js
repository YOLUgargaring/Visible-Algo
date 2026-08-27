// 板块：最小生成树（Kruskal / Prim / Borůvka 三合一）。
// 忠实映射 C++ 模板：图论/Kruskal算法求解生成树.cpp、Prim算法求解生成树.cpp、Boruvka算法求解生成树.cpp。

import { Stage } from "../core/scenes.js";
import { circularLayout } from "../core/layout.js";
import { renderGraph } from "../core/graph.js";

const MAX_N = 8;
const FILES = {
  kruskal: "图论/Kruskal算法求解生成树.cpp",
  prim: "图论/Prim算法求解生成树.cpp",
  boruvka: "图论/Boruvka算法求解生成树.cpp",
};

export default {
  id: "mst",
  name: "最小生成树",
  category: "图论",
  codeFile: FILES.kruskal,
  codeFileFor: (raw) => FILES[raw.algo] || FILES.kruskal,

  summary: "无向连通图的最小生成树（最小边权和）：Kruskal / Prim / Borůvka 三种算法。",

  principle: `最小生成树（MST）是无向连通图中连接所有节点且边权和最小的子图（一棵树）。
<ul>
<li><b>Kruskal</b>：边按权值升序，依次尝试加入——两端不同集合则加入（并查集维护），否则跳过（会成环）。</li>
<li><b>Prim</b>：从任一点出发，每次把「连接树内与树外、权最小」的边加入，逐步生长。</li>
<li><b>Borůvka</b>：每轮让每个连通块各自选一条最小出边，全部合并，直到只剩一个连通块。</li>
</ul>`,
  boundsNote: `n：1 ≤ n ≤ ${MAX_N}；边：每行 <code>u v w</code>（无向，w≥1），边数 ≤ 20；三种算法结果一致。`,

  inputs: [
    { type: "number", id: "n", label: "节点数 n", min: 1, max: MAX_N, value: 5 },
    { type: "select", id: "algo", label: "算法", value: "kruskal", options: [{ value: "kruskal", label: "Kruskal" }, { value: "prim", label: "Prim" }, { value: "boruvka", label: "Borůvka" }] },
    { type: "textarea", id: "edges", label: "无向边（每行 u v w）", rows: 6, value: "1 2 1\n1 3 4\n2 3 2\n2 4 5\n3 4 3\n4 5 2\n3 5 6", hint: "u v w = 无向边" },
  ],

  problems: [
    { name: "洛谷 P3366 · 最小生成树", url: "https://www.luogu.com.cn/problem/P3366", tpl: true },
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
      if (p[2] < 1) return { ok: false, error: `MST 演示要求边权 w≥1：${line}` };
      const a = Math.min(p[0], p[1]), b = Math.max(p[0], p[1]);
      const k = `${a},${b}`;
      if (!best.has(k) || p[2] < best.get(k)) best.set(k, p[2]);
    }
    const edges = [];
    for (const [k, w] of best) { const [a, b] = k.split(",").map(Number); edges.push({ u: a, v: b, w }); }
    if (edges.length > 20) return { ok: false, error: "边数过多（≤20）。" };
    const adj = Array.from({ length: n + 1 }, () => []);
    for (const { u, v } of edges) { adj[u].push(v); adj[v].push(u); }
    const seen = new Set([1]), stack = [1];
    while (stack.length) {
      const u = stack.pop();
      for (const v of adj[u]) if (!seen.has(v)) { seen.add(v); stack.push(v); }
    }
    if (seen.size !== n) return { ok: false, error: "MST 要求无向图连通：请补充连接所有节点的边。" };
    return { ok: true, value: { n, algo: raw.algo, edges } };
  },

  randomExample() {
    const n = 5;
    const edges = [];
    for (let i = 2; i <= n; i++) edges.push(`${1 + Math.floor(Math.random() * (i - 1))} ${i} ${1 + Math.floor(Math.random() * 8)}`);
    for (let i = 1; i <= n; i++) for (let j = i + 1; j <= n; j++) if (Math.random() < 0.35) edges.push(`${i} ${j} ${1 + Math.floor(Math.random() * 8)}`);
    return { n, algo: "kruskal", edges: edges.join("\n") };
  },

  render(snap, stage) {
    stage.setHeight(460);
    renderGraph(stage, snap);
  },

  *run(v) {
    const { n, edges } = v;
    const pos = circularLayout(n, { cx: 480, cy: 250, r: 170 });
    const mk = (note, nodeRoles = {}, edgeRoles = {}, done = false, result = null) => ({
      n, pos, edges, directed: false, nodeRoles, edgeRoles, note, done, result,
    });
    const base = (mstSet) => { const r = {}; for (const i of mstSet) r[i] = "update"; return r; };

    if (v.algo === "prim") {
      const adj = Array.from({ length: n + 1 }, () => []);
      edges.forEach((e, idx) => { adj[e.u].push({ to: e.v, w: e.w, idx }); adj[e.v].push({ to: e.u, w: e.w, idx }); });
      const vis = new Array(n + 1).fill(false);
      const mstSet = new Set();
      let total = 0;
      vis[1] = true;
      yield mk("Prim：从节点 1 出发，逐步把「离树最近的树外节点」加入。", { 1: "active" }, {});
      const pq = [];
      for (const { to, w, idx } of adj[1]) pq.push({ w, to, idx });
      while (pq.length) {
        pq.sort((a, b) => a.w - b.w);
        const { w, to, idx } = pq.shift();
        if (vis[to]) { yield mk(`候选边（权 ${w}）指向的 ${to} 已在树中，跳过。`, { [to]: "dim" }, { ...base(mstSet), [idx]: "dim" }); continue; }
        vis[to] = true; mstSet.add(idx); total += w;
        yield mk(`把 ${to} 加入生成树（边权 ${w}，总权 ${total}）。`, { [to]: "update" }, { ...base(mstSet), [idx]: "active" });
        for (const { to: to2, w: w2, idx: idx2 } of adj[to]) if (!vis[to2]) pq.push({ w: w2, to: to2, idx: idx2 });
      }
      yield mk("Prim 完成。", {}, base(mstSet), true, `MST 总权 = ${total}`);
    } else if (v.algo === "boruvka") {
      const parent = Array.from({ length: n + 1 }, (_, i) => i);
      const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
      const mstSet = new Set();
      let total = 0, comps = n, round = 0;
      yield mk("Borůvka：每轮每个连通块选一条最小出边，整体合并。", {}, {});
      while (comps > 1) {
        round++;
        const best = new Array(n + 1).fill(-1);
        for (let i = 0; i < edges.length; i++) {
          const e = edges[i];
          const ru = find(e.u), rv = find(e.v);
          if (ru === rv) continue;
          if (best[ru] === -1 || e.w < edges[best[ru]].w) best[ru] = i;
          if (best[rv] === -1 || e.w < edges[best[rv]].w) best[rv] = i;
        }
        let merged = false;
        for (let c = 1; c <= n; c++) {
          if (find(c) !== c || best[c] === -1) continue;
          const e = edges[best[c]];
          if (find(e.u) === find(e.v)) continue;
          parent[find(e.u)] = find(e.v); comps--;
          mstSet.add(best[c]); total += e.w;
          merged = true;
          yield mk(`第 ${round} 轮：连通块选最小出边 ${e.u}-${e.v}（权 ${e.w}），合并（总权 ${total}）。`, {}, { ...base(mstSet), [best[c]]: "active" });
        }
        if (!merged) break;
      }
      yield mk("Borůvka 完成。", {}, base(mstSet), true, `MST 总权 = ${total}`);
    } else {
      // Kruskal
      const order = edges.map((e, i) => ({ e, i })).sort((a, b) => a.e.w - b.e.w);
      const parent = Array.from({ length: n + 1 }, (_, i) => i);
      const size = new Array(n + 1).fill(1);
      const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
      const mstSet = new Set();
      let total = 0;
      yield mk("Kruskal：先把所有边按权值升序排序，依次考察。", {}, {});
      for (const { e, i } of order) {
        const rx = find(e.u), ry = find(e.v);
        if (rx !== ry) {
          if (size[rx] < size[ry]) { parent[rx] = ry; size[ry] += size[rx]; } else { parent[ry] = rx; size[rx] += size[ry]; }
          mstSet.add(i); total += e.w;
          yield mk(`选边 ${e.u}-${e.v}（权 ${e.w}）：两端不同集合，加入生成树（总权 ${total}）。`, {}, { ...base(mstSet), [i]: "active" });
        } else {
          yield mk(`跳过边 ${e.u}-${e.v}（权 ${e.w}）：两端已连通，加入会成环。`, {}, { ...base(mstSet), [i]: "dim" });
        }
      }
      yield mk("Kruskal 完成。", {}, base(mstSet), true, `MST 总权 = ${total}`);
    }
  },
};
