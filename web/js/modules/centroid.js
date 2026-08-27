// 板块：树的重心（每个节点作为根的子树重心）。
// 忠实映射 C++ 模板（图论/树的重心-求每个节点为根节点的子树重心.cpp）：
//   自底向上算子树大小 son；重心只可能落在重儿子的重心到 u 的祖先链上，从重儿子重心向上调整。

import { Stage, el } from "../core/scenes.js";
import { hierarchyLayout } from "../core/layout.js";

const MAX_N = 14;

export default {
  id: "centroid",
  name: "树的重心",
  category: "图论",
  codeFile: "图论/树的重心-求每个节点为根节点的子树重心.cpp",

  summary: "预处理每个子树的重心：删去重心后，最大连通块不超过子树大小的一半。",

  principle: `重心：删去后所有连通块的大小都不超过原树大小的一半。
<ul>
<li><b>$son[u]$</b>：以 $u$ 为根的子树大小（自底向上累计）。</li>
<li><b>重儿子</b>：子树最大的那个子节点。</li>
<li><b>重心求法</b>：$u$ 子树的重心一定在「重儿子的重心」到 $u$ 的祖先链上；从重儿子的重心出发，只要删去它后上方剩余部分 $>son[u]/2$，就向上移动，直到满足条件。</li>
</ul>`,
  boundsNote: `n：1 ≤ n ≤ ${MAX_N}；输入 fa[2..n]（共 n−1 个整数，表示节点 2..n 的父节点，根为 1）；查询：每行一个 u，查询数 ≤ 20。`,

  inputs: [
    { type: "number", id: "n", label: "节点数 n", min: 1, max: MAX_N, value: 7 },
    { type: "text", id: "fa", label: "fa[2..n]（空格分隔）", value: "1 1 2 2 3 3" },
    { type: "textarea", id: "queries", label: "查询（每行一个 u）", rows: 3, value: "2\n1\n3", hint: "求以 u 为根的子树重心" },
  ],

  problems: [
    { name: "Codeforces CF685B · 子树重心", url: "https://codeforces.com/contest/685/problem/B", tpl: true },
  ],
  recommended: [],

  parse(raw) {
    const n = Number(raw.n);
    if (!Number.isInteger(n) || n < 1 || n > MAX_N) return { ok: false, error: `n 必须是 1~${MAX_N} 的整数。` };
    const faTok = String(raw.fa || "").trim().split(/\s+/).filter(Boolean).map(Number);
    if (faTok.length !== n - 1) return { ok: false, error: `需给 ${n - 1} 个父节点（当前 ${faTok.length} 个）。` };
    const fa = new Array(n + 1).fill(0);
    for (let i = 2; i <= n; i++) {
      if (faTok[i - 2] < 1 || faTok[i - 2] >= i) return { ok: false, error: `fa[${i}] 非法（应满足 1 ≤ fa[i] < i）：${faTok[i - 2]}` };
      fa[i] = faTok[i - 2];
    }
    const queries = String(raw.queries || "").trim().split(/\s+/).filter(Boolean).map(Number);
    for (const u of queries) if (!Number.isInteger(u) || u < 1 || u > n) return { ok: false, error: `查询节点非法：${u}` };
    if (queries.length > 20) return { ok: false, error: "查询过多（≤20）。" };
    return { ok: true, value: { n, fa, queries: queries.length ? queries : [1] } };
  },

  randomExample() {
    const n = 8;
    const fa = [];
    for (let i = 2; i <= n; i++) fa.push(1 + Math.floor(Math.random() * (i - 1)));
    return { n, fa: fa.join(" "), queries: "1\n2" };
  },

  render(snap, stage) {
    stage.clear();
    stage.setWidth(960);
    stage.setHeight(440);
    const { pos, treeEdges, son, ans, nodeRoles } = snap;
    stage.ensureSize(pos.requiredWidth, pos.requiredHeight);
    for (const [u, v] of treeEdges) {
      const a = pos.get(u), b = pos.get(v);
      el("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: "#cbd5e1", "stroke-width": 1.5 }, stage.root);
    }
    for (const [u, p] of pos) {
      const role = nodeRoles[u] || "base";
      const fill = role === "result" ? "#fee2e2" : role === "query" ? "#f3e8ff" : "#fff";
      const stroke = role === "result" ? "#dc2626" : role === "query" ? "#9333ea" : "#cbd5e1";
      el("circle", { cx: p.x, cy: p.y, r: 18, fill, stroke, "stroke-width": 2 }, stage.root);
      el("text", { x: p.x, y: p.y + 1, "text-anchor": "middle", "dominant-baseline": "middle", fill: "#1f2937", "font-size": 13, "font-weight": 700 }, stage.root).textContent = u;
      el("text", { x: p.x, y: p.y + 31, "text-anchor": "middle", fill: "#94a3b8", "font-size": 9.5 }, stage.root).textContent = `son=${son[u]}`;
    }
  },

  *run(v) {
    const { n, fa, queries } = v;
    const children = new Map();
    for (let i = 2; i <= n; i++) {
      if (!children.has(fa[i])) children.set(fa[i], []);
      children.get(fa[i]).push(i);
    }
    const order = [], st = [1];
    while (st.length) { const u = st.pop(); order.push(u); for (const c of children.get(u) || []) st.push(c); }
    const son = new Array(n + 1).fill(0);
    const ans = new Array(n + 1).fill(0);
    const mk = (note, roles = {}, done = false, result = null) => {
      const treeEdges = [];
      for (let i = 2; i <= n; i++) treeEdges.push([fa[i], i]);
      const pos = hierarchyLayout([1], (u) => children.get(u) || [], { w: 960, h: 440, gapY: 58, minGapY: 50, minLeafSpan: 38, padX: 46, bottomPad: 48 });
      return { n, pos, treeEdges, son: son.slice(), ans: ans.slice(), nodeRoles: roles, note, done, result };
    };

    yield mk("自底向上计算每个子树的 son，并沿重儿子的重心链求出各子树重心。", {});

    const results = [];
    for (let idx = order.length - 1; idx >= 0; idx--) {
      const u = order[idx];
      son[u] = 1;
      let heavy = 0;
      for (const c of children.get(u) || []) { son[u] += son[c]; if (son[c] > (heavy ? son[heavy] : 0)) heavy = c; }
      if (!heavy) { ans[u] = u; }
      else {
        ans[u] = ans[heavy];
        yield mk(`处理节点 ${u}：重儿子为 ${heavy}，从它的重心 ${ans[heavy]} 开始向上调整。`, { [u]: "active", [heavy]: "query" });
        while (son[u] - son[ans[u]] > son[u] / 2) {
          yield mk(`${u} 的当前候选 ${ans[u]} 不满足（上方剩余 ${son[u] - son[ans[u]]} > ${son[u] / 2}），上移到 ${fa[ans[u]]}。`, { [ans[u]]: "query", [fa[ans[u]]]: "active" });
          ans[u] = fa[ans[u]];
        }
        yield mk(`${u} 子树的重心为 ${ans[u]}（son[${u}]=${son[u]}）。`, { [u]: "active", [ans[u]]: "result" });
      }
    }

    for (const u of queries) {
      results.push(`centroid(${u}) = ${ans[u]}`);
      yield mk(`查询：以 ${u} 为根的子树重心 = ${ans[u]}。`, { [u]: "active", [ans[u]]: "result" });
    }
    yield mk("完成。", {}, true, results.join("\n"));
  },
};
