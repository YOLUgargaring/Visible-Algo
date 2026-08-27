// 板块：并查集（DSU）。
// 忠实映射 C++ 模板（图论/并查集.cpp）：find 路径压缩、unite 按大小合并、size/chk 查询。

import { Stage, el } from "../core/scenes.js";
import { circularLayout, hierarchyLayout } from "../core/layout.js";
import { renderGraph } from "../core/graph.js";

const MAX_N = 10;

// 最终树型视图：每个集合为一棵树（根在顶部、成员向下展开）
function drawTreeView(stage, snap) {
  const { n, fa, sz } = snap;
  const childrenOf = (node) => {
    const kids = [];
    for (let i = 1; i <= n; i++) if (i !== node && fa[i] === node) kids.push(i);
    return kids;
  };
  const roots = [];
  for (let i = 1; i <= n; i++) if (fa[i] === i) roots.push(i);
  const pos = hierarchyLayout(roots, childrenOf, { w: stage.w, h: stage.h, gapY: 64, minGapY: 48, minLeafSpan: 38, padX: 40, bottomPad: 42 });
  stage.ensureSize(pos.requiredWidth, pos.requiredHeight);
  for (const [node, p] of pos) {
    for (const c of childrenOf(node)) {
      const cp = pos.get(c);
      if (!cp) continue;
      el("line", { x1: p.x, y1: p.y, x2: cp.x, y2: cp.y, stroke: "#94a3b8", "stroke-width": 1.5 }, stage.root);
    }
  }
  for (const [node, p] of pos) {
    const isRoot = fa[node] === node;
    el("circle", { cx: p.x, cy: p.y, r: 18, fill: isRoot ? "#dbeafe" : "#ffffff", stroke: isRoot ? "#3b82f6" : "#cbd5e1", "stroke-width": 2 }, stage.root);
    el("text", { x: p.x, y: p.y + 1, "text-anchor": "middle", "dominant-baseline": "middle", fill: "#1f2937", "font-size": 13, "font-weight": 700 }, stage.root).textContent = node;
    if (isRoot) el("text", { x: p.x, y: p.y - 26, "text-anchor": "middle", fill: "#1d4ed8", "font-size": 11, "font-weight": 600 }, stage.root).textContent = `集合大小=${sz[node]}`;
  }
}

export default {
  id: "dsu",
  name: "并查集",
  category: "图论",
  codeFile: "图论/并查集.cpp",

  summary: "维护不相交集合：合并、连通性判断、集合大小查询，均摊近 O(1)。",

  principle: `并查集用父指针数组 $fa[]$ 表示森林：根节点满足 $fa[i]=i$，其它节点的 $fa$ 指向父节点。
<ul>
<li><b>find(x)</b>：沿父链走到根，并把沿途每个节点直接指向根（路径压缩），加速后续查询。</li>
<li><b>unite(x,y)</b>：找到两根，按集合大小把小根挂到大根下（按大小合并），保持树较矮。</li>
<li><b>size(x)/chk(x,y)</b>：取根的大小 / 判断两根是否相同。</li>
</ul>`,
  boundsNote: `n：1 ≤ n ≤ ${MAX_N}；操作：<code>u x y</code> 合并、<code>q x y</code> 是否同集合、<code>s x</code> 集合大小、<code>f x</code> 查根（演示路径压缩）；操作数 ≤ 30。`,

  inputs: [
    { type: "number", id: "n", label: "元素个数 n", min: 1, max: MAX_N, value: 7 },
    { type: "textarea", id: "ops", label: "操作（每行一条）", rows: 5, value: "u 1 2\nu 2 3\nu 4 5\nq 1 3\ns 1\nf 3\nq 3 4", hint: "u 合并 | q 同集合? | s 大小 | f 查根" },
  ],

  problems: [
    { name: "洛谷 P3367 · 并查集", url: "https://www.luogu.com.cn/problem/P3367", tpl: true },
  ],
  recommended: [],

  parse(raw) {
    const n = Number(raw.n);
    if (!Number.isInteger(n) || n < 1 || n > MAX_N) return { ok: false, error: `n 必须是 1~${MAX_N} 的整数。` };
    const ops = [];
    for (const line of String(raw.ops || "").split(/\n/).map((s) => s.trim()).filter(Boolean)) {
      const p = line.split(/\s+/);
      const num = (s) => { const v = Number(s); return Number.isSafeInteger(v) ? v : null; };
      if (p[0] === "u" && p.length === 3) { const x = num(p[1]), y = num(p[2]); if (x >= 1 && x <= n && y >= 1 && y <= n) { ops.push({ t: "unite", x, y }); continue; } }
      if (p[0] === "q" && p.length === 3) { const x = num(p[1]), y = num(p[2]); if (x >= 1 && x <= n && y >= 1 && y <= n) { ops.push({ t: "chk", x, y }); continue; } }
      if ((p[0] === "s" || p[0] === "f") && p.length === 2) { const x = num(p[1]); if (x >= 1 && x <= n) { ops.push({ t: p[0] === "s" ? "size" : "find", x }); continue; } }
      return { ok: false, error: `无法识别的操作：${line}` };
    }
    if (ops.length > 30) return { ok: false, error: "操作数过多（≤30）。" };
    return { ok: true, value: { n, ops } };
  },

  randomExample() {
    const n = 6 + Math.floor(Math.random() * 3);
    const ops = [];
    for (let i = 0; i < 6; i++) {
      const x = 1 + Math.floor(Math.random() * n), y = 1 + Math.floor(Math.random() * n);
      ops.push(`${Math.random() < 0.6 ? "u" : "q"} ${x} ${y}`);
    }
    return { n, ops: ops.join("\n") };
  },

  render(snap, stage) {
    stage.setWidth(960);
    stage.setHeight(460);
    if (snap.treeView) { stage.clear(); drawTreeView(stage, snap); }
    else renderGraph(stage, snap);
  },

  *run(v) {
    const { n, ops } = v;
    const fa = Array.from({ length: n + 1 }, (_, i) => i);
    const sz = new Array(n + 1).fill(1);
    const pos = circularLayout(n, { cx: 480, cy: 250, r: 170 });
    const mk = (note, roles = {}, done = false, result = null) => {
      const edges = [], labels = {};
      for (let i = 1; i <= n; i++) {
        if (fa[i] !== i) edges.push({ u: i, v: fa[i] });
        else labels[i] = `size=${sz[i]}`;
      }
      return { n, pos, edges, directed: true, nodeRoles: roles, nodeLabels: labels, fa: fa.slice(), sz: sz.slice(), treeView: false, note, done, result };
    };
    const pathRoles = (arr, role) => { const r = {}; for (const i of arr) r[i] = role; return r; };

    function* find(x) {
      const path = [];
      let p = x;
      while (fa[p] !== p) { path.push(p); p = fa[p]; }
      const full = path.concat(p);
      yield mk(`find(${x})：沿父链 ${full.join("→")} 找到根 ${p}。`, pathRoles(full, "query"));
      for (const nd of path) { fa[nd] = p; yield mk(`路径压缩：${nd} 直接指向根 ${p}。`, { [nd]: "update" }); }
      return p;
    }

    yield mk("初始：每个元素自成一个集合（size=1）。", {});

    const results = [];
    for (let k = 0; k < ops.length; k++) {
      const op = ops[k];
      if (op.t === "unite") {
        const fx = yield* find(op.x);
        const fy = yield* find(op.y);
        if (fx === fy) { yield mk(`操作 ${k + 1}：${op.x}、${op.y} 已在同一集合。`, {}); }
        else {
          let r1 = fx, r2 = fy;
          if (sz[r1] < sz[r2]) [r1, r2] = [r2, r1];
          fa[r2] = r1; sz[r1] += sz[r2];
          yield mk(`操作 ${k + 1}：合并 ${op.x}、${op.y} —— 小根 ${r2} 指向大根 ${r1}，size=${sz[r1]}。`, { [r2]: "update", [r1]: "mark" });
        }
      } else if (op.t === "chk") {
        const fx = yield* find(op.x), fy = yield* find(op.y);
        const same = fx === fy;
        results.push(`${same ? "Y" : "N"}`);
        yield mk(`操作 ${k + 1}：${op.x}、${op.y} 是否同集合 → ${same ? "是" : "否"}。`, { [fx]: "query", [fy]: "query" });
      } else if (op.t === "size") {
        const fx = yield* find(op.x);
        results.push(`size(${op.x}) = ${sz[fx]}`);
        yield mk(`操作 ${k + 1}：${op.x} 所在集合大小 = ${sz[fx]}。`, { [fx]: "query" });
      } else if (op.t === "find") {
        const fx = yield* find(op.x);
        results.push(`root(${op.x}) = ${fx}`);
      }
    }
    yield { ...mk("最终结果：树型显示每个集合的成员（根在顶部、成员向下展开）。", {}, true, results.join("\n")), treeView: true };
  },
};
