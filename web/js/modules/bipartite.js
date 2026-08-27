// 板块：二分图最大匹配（匈牙利 / Hopcroft-Karp 二合一）。
// 忠实映射 C++ 模板：图论/二分图最大匹配-匈牙利算法.cpp、二分图最大匹配-Hopcroft_Karp算法.cpp。

import { Stage, el, ROLE_COLORS } from "../core/scenes.js";
import { bipartiteLayout } from "../core/layout.js";
import { drawEdge, edgeCurves } from "../core/graph.js";

const MAX_N = 8;
const FILES = { hungarian: "图论/二分图最大匹配-匈牙利算法.cpp", hk: "图论/二分图最大匹配-Hopcroft_Karp算法.cpp" };

export default {
  id: "bipartite",
  name: "二分图匹配",
  category: "图论",
  codeFile: FILES.hungarian,
  codeFileFor: (raw) => FILES[raw.algo] || FILES.hungarian,

  summary: "二分图最大匹配：匈牙利算法 / Hopcroft-Karp 算法。",

  principle: `二分图最大匹配：在左右两部分节点之间找尽可能多「两两不共享端点」的边。
<ul>
<li><b>匈牙利算法</b>：依次为每个左点找增广路（DFS 交替试探），能找到就令匹配数 $+1$。</li>
<li><b>Hopcroft-Karp</b>：用 BFS 对左点分层、DFS 沿分层图找增广路，一次可增广多条，复杂度更优。</li>
</ul>`,
  boundsNote: `L、R：1 ≤ L,R ≤ ${MAX_N}；边：每行 <code>u v</code>（左点 u → 右点 v），边数 ≤ 30。`,

  inputs: [
    { type: "number", id: "L", label: "左部点数 L", min: 1, max: MAX_N, value: 3 },
    { type: "number", id: "R", label: "右部点数 R", min: 1, max: MAX_N, value: 3 },
    { type: "select", id: "algo", label: "算法", value: "hungarian", options: [{ value: "hungarian", label: "匈牙利算法" }, { value: "hk", label: "Hopcroft-Karp" }] },
    { type: "textarea", id: "edges", label: "边（每行 u v，左→右）", rows: 5, value: "1 1\n1 2\n2 1\n2 3\n3 2", hint: "左点 u 连右点 v" },
  ],

  problems: [
    { name: "洛谷 P2756 · 飞行员配对（匈牙利）", url: "https://www.luogu.com.cn/problem/P2756", tpl: true },
    { name: "Library Checker · Matching on Bipartite Graph", url: "https://judge.yosupo.jp/problem/bipartitematching", tpl: true },
  ],
  recommended: [],

  parse(raw) {
    const L = Number(raw.L), R = Number(raw.R);
    if (!Number.isInteger(L) || L < 1 || L > MAX_N) return { ok: false, error: `L 需在 1~${MAX_N}。` };
    if (!Number.isInteger(R) || R < 1 || R > MAX_N) return { ok: false, error: `R 需在 1~${MAX_N}。` };
    const edges = [];
    for (const line of String(raw.edges || "").split(/\n/).map((x) => x.trim()).filter(Boolean)) {
      const p = line.split(/\s+/).map(Number);
      if (p.length !== 2 || p.some((value) => !Number.isSafeInteger(value))) return { ok: false, error: `边格式应为两个安全整数 "u v"：${line}` };
      if (p[0] < 1 || p[0] > L || p[1] < 1 || p[1] > R) return { ok: false, error: `编号非法：${line}` };
      edges.push({ u: p[0], v: p[1] });
    }
    if (edges.length > 30) return { ok: false, error: "边数过多（≤30）。" };
    return { ok: true, value: { L, R, algo: raw.algo, edges } };
  },

  randomExample() {
    const L = 3 + Math.floor(Math.random() * 3), R = L;
    const edges = [];
    for (let u = 1; u <= L; u++) for (let v = 1; v <= R; v++) if (Math.random() < 0.4) edges.push(`${u} ${v}`);
    return { L, R, algo: "hungarian", edges: edges.join("\n") };
  },

  render(snap, stage) {
    stage.clear();
    stage.setWidth(960);
    stage.setHeight(460);
    const { L, R, edges, nodeRoles, edgeRoles, matched } = snap;
    const pos = bipartiteLayout(L, R, { w: stage.w, h: stage.h, leftX: 220, rightX: 740, padY: 44, nodeR: 16 });
    const graphEdges = edges.map((e) => ({ u: e.u, v: L + e.v }));
    const curves = edgeCurves(graphEdges);
    edges.forEach((e, idx) => {
      const a = pos.get(e.u), b = pos.get(L + e.v);
      const role = edgeRoles[idx] || "base";
      const c = ROLE_COLORS[role] || ROLE_COLORS.base;
      drawEdge(stage, a.x, a.y, b.x, b.y, {
        color: c.stroke, directed: true, nodeR: 16, curve: curves[idx],
        width: role === "update" ? 2.6 : 1.4, opacity: role === "dim" ? 0.48 : 0.9, label: false,
      });
    });
    for (let u = 1; u <= L; u++) {
      const p = pos.get(u);
      const role = nodeRoles[u] || "base";
      const c = ROLE_COLORS[role] || ROLE_COLORS.base;
      el("circle", { cx: p.x, cy: p.y, r: 16, fill: c.fill, stroke: c.stroke, "stroke-width": 2 }, stage.root);
      el("text", { x: p.x, y: p.y + 1, "text-anchor": "middle", "dominant-baseline": "middle", fill: c.text, "font-size": 12, "font-weight": 700 }, stage.root).textContent = `L${u}`;
    }
    for (let j = 1; j <= R; j++) {
      const p = pos.get(L + j);
      const role = nodeRoles[L + j] || "base";
      const c = ROLE_COLORS[role] || ROLE_COLORS.base;
      el("circle", { cx: p.x, cy: p.y, r: 16, fill: c.fill, stroke: c.stroke, "stroke-width": 2 }, stage.root);
      el("text", { x: p.x, y: p.y + 1, "text-anchor": "middle", "dominant-baseline": "middle", fill: c.text, "font-size": 12, "font-weight": 700 }, stage.root).textContent = `R${j}`;
    }
  },

  *run(v) {
    const { L, R, edges, algo } = v;
    const adj = Array.from({ length: L + 1 }, () => []);
    edges.forEach((e, idx) => adj[e.u].push({ v: e.v, idx }));
    const matchL = new Array(L + 1).fill(0); // 左点匹配的右点
    const matchR = new Array(R + 1).fill(0); // 右点匹配的左点
    const mk = (note, nodeRoles = {}, edgeRoles = {}, done = false, result = null) => ({
      L, R, edges, nodeRoles, edgeRoles, matched: matchL.slice(), note, done, result,
    });
    const matchEdgeRoles = () => { const r = {}; edges.forEach((e, idx) => { if (matchL[e.u] === e.v) r[idx] = "update"; }); return r; };

    if (algo === "hk") {
      // Hopcroft-Karp
      const INF = 1e9;
      const dist = new Array(L + 1).fill(0);
      let count = 0;
      const bfs = () => {
        const q = [];
        for (let u = 1; u <= L; u++) { if (!matchL[u]) { dist[u] = 0; q.push(u); } else dist[u] = INF; }
        dist[0] = INF;
        while (q.length) {
          const u = q.shift();
          if (dist[u] < dist[0]) {
            for (const { v } of adj[u]) {
              const last = matchR[v];
              if (dist[last] === INF) { dist[last] = dist[u] + 1; q.push(last); }
            }
          }
        }
        return dist[0] !== INF;
      };
      const dfs = (u) => {
        if (!u) return true;
        for (const { v } of adj[u]) {
          const last = matchR[v];
          if (dist[last] !== dist[u] + 1) continue;
          if (dfs(last)) { matchL[u] = v; matchR[v] = u; return true; }
        }
        dist[u] = INF;
        return false;
      };
      yield mk("Hopcroft-Karp：BFS 分层 + DFS 沿分层图找增广路。", {}, {});
      let phase = 0;
      while (bfs()) {
        phase++;
        yield mk(`第 ${phase} 轮 BFS 分层完成，开始 DFS 增广。`, {}, matchEdgeRoles());
        for (let u = 1; u <= L; u++) {
          if (!matchL[u] && dfs(u)) { count++; yield mk(`增广：${u} 匹配右点 ${matchL[u]}（当前匹配数 ${count}）。`, { [u]: "update", [L + matchL[u]]: "update" }, matchEdgeRoles()); }
        }
      }
      yield mk("Hopcroft-Karp 完成。", {}, matchEdgeRoles(), true, `最大匹配 = ${count}`);
    } else {
      // 匈牙利
      const vis = new Array(R + 1).fill(false);
      let count = 0;
      function* dfs(u) {
        for (const { v } of adj[u]) {
          if (vis[v]) continue;
          vis[v] = true;
          yield mk(`左点 ${u} 考察右点 ${v}。`, { [u]: "active", [L + v]: "query" }, matchEdgeRoles());
          if (!matchR[v] || (yield* dfs(matchR[v]))) {
            matchR[v] = u; matchL[u] = v;
            yield mk(`匹配 ${u} ↔ ${v}。`, { [u]: "update", [L + v]: "update" }, matchEdgeRoles());
            return true;
          }
        }
        return false;
      }
      yield mk("匈牙利：依次为每个左点找增广路。", {}, {});
      for (let u = 1; u <= L; u++) {
        vis.fill(false);
        yield mk(`为左点 ${u} 找增广路。`, { [u]: "active" }, matchEdgeRoles());
        if (yield* dfs(u)) count++;
        else yield mk(`左点 ${u} 找不到增广路。`, { [u]: "dim" }, matchEdgeRoles());
      }
      yield mk("匈牙利完成。", {}, matchEdgeRoles(), true, `最大匹配 = ${count}`);
    }
  },
};
