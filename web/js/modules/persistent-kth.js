// 板块：主席树（可持久化线段树 · 静态区间第 k 小）。
// 忠实映射 C++ 模板（数据结构/可持久化线段树-区间k'th值.cpp）：
//   先对原数组离散化；root[i] = 前 i 个元素构成的权值线段树（节点存计数 count）；
//   queryKth 用 root[r] 与 root[l-1] 两棵树的左子树计数之差，判断第 k 小落在左还是右子树。

import { drawChipRow, drawWrappedText } from "../core/scenes.js";
import { drawPersistentPair } from "../core/persistent.js";

const MAX_N = 12;

export default {
  id: "persistent-kth",
  name: "主席树·区间kth",
  category: "数据结构",
  codeFile: "数据结构/可持久化线段树-区间k'th值.cpp",

  summary: "静态数组的区间第 k 小查询：O(n log n) 预处理、O(log n) 查询。",

  principle: `主席树 = 可持久化权值线段树。把值离散化到排名 $1..m$，每个前缀 $i$ 建一棵「权值线段树」，节点存该值域内元素个数 $count$。
<ul>
<li><b>建树</b>：$root[i]$ 由 $root[i-1]$ 插入 $a[i]$ 得到（沿值路径 $count+1$，路径复制，其余共享）。</li>
<li><b>区间 $[l,r]$ 第 $k$ 小</b>：$root[r]$ 与 $root[l-1]$ 两棵树的同一位置相减，就得到区间内元素在值域上的分布。设 $leftCnt=root[r].left.count-root[l-1].left.count$，若 $k≤leftCnt$ 说明第 $k$ 小在左子树，否则去右子树并令 $k\\leftarrow k-leftCnt$，直到叶子即答案。</li>
</ul>`,
  boundsNote: `n：1 ≤ n ≤ ${MAX_N}；a[i]：安全整数（会自动离散化）；查询：每行 <code>l r k</code>，1 ≤ l ≤ r ≤ n，1 ≤ k ≤ r-l+1，查询数 ≤ 20。`,

  inputs: [
    { type: "number", id: "n", label: "数组长度 n", min: 1, max: MAX_N, value: 7 },
    { type: "text", id: "a", label: "数组（空格分隔，可重复）", value: "5 3 7 3 9 1 5" },
    { type: "textarea", id: "ops", label: "查询（每行 l r k）", rows: 4, value: "2 5 3\n1 7 1\n3 6 2", hint: "查询 a[l..r] 的第 k 小" },
  ],

  problems: [
    { name: "洛谷 P3834 · 可持久化线段树（区间第k小）", url: "https://www.luogu.com.cn/problem/P3834", tpl: true },
  ],
  recommended: [],

  parse(raw) {
    const n = Number(raw.n);
    if (!Number.isInteger(n) || n < 1 || n > MAX_N) return { ok: false, error: `n 必须是 1~${MAX_N} 的整数。` };
    const toks = String(raw.a || "").trim().split(/\s+/).filter(Boolean).map(Number);
    if (toks.length !== n || toks.some((value) => !Number.isSafeInteger(value))) return { ok: false, error: `数组需给 ${n} 个安全整数（当前 ${toks.length} 个）。` };
    const a = new Array(n + 1);
    for (let i = 0; i < n; i++) a[i + 1] = toks[i];
    const ops = [];
    for (const line of String(raw.ops || "").split(/\n/).map((s) => s.trim()).filter(Boolean)) {
      const p = line.split(/\s+/).map(Number);
      if (p.length !== 3 || p.some((value) => !Number.isSafeInteger(value))) return { ok: false, error: `查询格式应为三个安全整数 "l r k"：${line}` };
      if (p[0] < 1 || p[1] > n || p[0] > p[1]) return { ok: false, error: `区间非法：${line}` };
      if (p[2] < 1 || p[2] > p[1] - p[0] + 1) return { ok: false, error: `k 非法：${line}` };
      ops.push({ l: p[0], r: p[1], k: p[2] });
    }
    if (ops.length > 20) return { ok: false, error: "查询数过多（≤20）。" };
    return { ok: true, value: { n, a, ops } };
  },

  randomExample() {
    const n = 6 + Math.floor(Math.random() * 5);
    const a = [];
    for (let i = 0; i < n; i++) a.push(Math.floor(Math.random() * 20));
    const ops = [];
    const m = 3 + Math.floor(Math.random() * 2);
    for (let i = 0; i < m; i++) {
      const l = 1 + Math.floor(Math.random() * n);
      const r = l + Math.floor(Math.random() * (n - l + 1));
      const k = 1 + Math.floor(Math.random() * (r - l + 1));
      ops.push(`${l} ${r} ${k}`);
    }
    return { n, a: a.join(" "), ops: ops.join("\n") };
  },

  teachingExample() {
    return { n: 7, a: "5 3 7 3 9 1 5", ops: "2 5 3\n2 5 1\n3 7 4\n1 7 1" };
  },

  render(snap, stage) {
    stage.clear();
    stage.setWidth(960);
    stage.setHeight(430);
    stage.ensureWidth(snap.m * 94 + 56);
    const { m, values, nodes, roots, curVer, compareVer, query, freshFrom } = snap;
    const chipLayout = drawChipRow(stage, { items: roots, active: (_item, v) => v === curVer || (query && v === query.leftVersion) });
    const leftVersion = query ? query.leftVersion : compareVer;
    const rightVersion = query ? query.rightVersion : curVer;
    const bottom = drawPersistentPair(stage, { n: m, nodes, values, field: "count", leftRoot: roots[leftVersion], rightRoot: roots[rightVersion],
      y: 104 + chipLayout.height, leftLabel: `root[${leftVersion}]`, rightLabel: `root[${rightVersion}]`,
      activeRange: query ? [query.lo, query.hi] : null, freshFrom });
    const info = query ? query.leftCount == null
      ? `查询 a[${query.l}..${query.r}] 第 ${query.originalK} 小：当前值域排名 [${query.lo},${query.hi}]，局部 k=${query.k}；两列的 count 右减左，就是区间内数量。`
      : `左半计数差：${query.leftR} − ${query.leftL} = ${query.leftCount}；k=${query.k} ${query.k <= query.leftCount ? "≤" : ">"} ${query.leftCount}，${query.k <= query.leftCount ? "进入左半，k 不变" : `进入右半，k 减为 ${query.k - query.leftCount}`}。`
      : "每个叶子对应离散化后的原值；每列下方数字为 count。#0 在各值域代表隐式零树，不是所有空区间挤在同一个可视节点。";
    const panel = drawWrappedText(stage, info, 28, bottom + 24, { maxWidth: stage.w - 56, baseSize: 12 });
    stage.ensureHeight(bottom + panel.height + 42);
  },

  *run(v) {
    const { n, a, ops } = v;
    // 离散化
    const sorted = a.slice(1).sort((x, y) => x - y);
    const values = [];
    for (const x of sorted) if (values[values.length - 1] !== x) values.push(x);
    const m = values.length;
    const rankOf = (x) => { let lo = 0, hi = m - 1; while (lo < hi) { const md = (lo + hi) >> 1; if (values[md] >= x) hi = md; else lo = md + 1; } return lo + 1; };

    const nodes = [{ left: 0, right: 0, count: 0, ver: -1 }];
    const roots = [0];
    let curVer = 0, compareVer = 0, query = null, freshFrom = null;

    function cloneNode(pre) { nodes.push({ ...nodes[pre] }); return nodes.length - 1; }
    function insert(pre, l, r, pos, ver) {
      const idx = cloneNode(pre);
      nodes[idx].count++;
      nodes[idx].ver = ver;
      if (l === r) return idx;
      const md = (l + r) >> 1;
      if (pos <= md) nodes[idx].left = insert(nodes[pre].left, l, md, pos, ver);
      else nodes[idx].right = insert(nodes[pre].right, md + 1, r, pos, ver);
      return idx;
    }

    const mk = (phase, note, event = {}, done = false, result = null) => ({
      m, values: values.slice(), nodes: nodes.map((x) => ({ ...x })), roots: roots.slice(), curVer, compareVer,
      query: query && { ...query }, freshFrom, event: { ...event }, phase, note, done, result,
    });

    yield mk("discretize", `离散化：排名 1..${m} 对应值 ${values.join(", ")}。版本 v0 为空树。`);

    for (let i = 1; i <= n; i++) {
      const pos = rankOf(a[i]);
      freshFrom = nodes.length;
      roots.push(insert(roots[i - 1], 1, m, pos, i));
      compareVer = i - 1; curVer = i;
      yield mk("prefix-insert", `插入 a[${i}] = ${a[i]}（排名 ${pos}）：只复制值路径并 count+1；v${i - 1} 与 v${i} 在未经过的子树共享 #编号。`, { pos });
    }

    const results = [];
    for (let q = 0; q < ops.length; q++) {
      const { l, r, k } = ops[q];
      curVer = r; freshFrom = null;
      query = { l, r, originalK: k, leftVersion: l - 1, rightVersion: r, L: roots[l - 1], R: roots[r], lo: 1, hi: m, k,
        leftR: null, leftL: null, leftCount: null };
      yield mk("query-start", `查询 a[${l}..${r}] 第 ${k} 小：同时沿 root[${r}] 与 root[${l - 1}] 向下。`);
      while (query.lo < query.hi) {
        const md = (query.lo + query.hi) >> 1;
        query.leftR = nodes[nodes[query.R].left].count;
        query.leftL = nodes[nodes[query.L].left].count;
        query.leftCount = query.leftR - query.leftL;
        yield mk("query-count", `值域 [${query.lo},${query.hi}]，左半 [${query.lo},${md}] 的数量 = ${query.leftR} − ${query.leftL} = ${query.leftCount}。`);
        const side = query.k <= query.leftCount ? "left" : "right";
        yield mk("query-branch", `k=${query.k} ${side === "left" ? "≤" : ">"} ${query.leftCount}，${side === "left" ? "保留 k，进入左半" : `排除左半，k 减为 ${query.k - query.leftCount}`}。`, { side, md });
        if (side === "left") query.hi = md;
        else { query.lo = md + 1; query.k -= query.leftCount; }
        query.L = nodes[query.L][side]; query.R = nodes[query.R][side];
        query.leftR = query.leftL = query.leftCount = null;
        yield mk("query-descend", `两个版本同步进入${side === "left" ? "左" : "右"}子树，现在值域 [${query.lo},${query.hi}]，局部 k=${query.k}。`, { side });
      }
      const ans = values[query.lo - 1];
      results.push(`第k小(${l}, ${r}, ${k}) = ${ans}`);
      yield mk("query-answer", `到达叶子 rank=${query.lo}，映射回原值：第 ${k} 小 = ${ans}。`, { answer: ans });
    }
    yield mk("complete", "全部查询完成；查询不分配节点，也不改变任何前缀树。", {}, true, results.join("\n"));
  },
};
