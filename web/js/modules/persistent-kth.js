// 板块：主席树（可持久化线段树 · 静态区间第 k 小）。
// 忠实映射 C++ 模板（数据结构/可持久化线段树-区间k'th值.cpp）：
//   先对原数组离散化；root[i] = 前 i 个元素构成的权值线段树（节点存计数 count）；
//   queryKth 用 root[r] 与 root[l-1] 两棵树的左子树计数之差，判断第 k 小落在左还是右子树。

import { Stage, el, drawChipRow } from "../core/scenes.js";
import { layoutPersist } from "../core/seg.js";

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
  boundsNote: `n：1 ≤ n ≤ ${MAX_N}；a[i]：|a[i]| ≤ 10⁶（会自动离散化）；查询：每行 <code>l r k</code>，1 ≤ l ≤ r ≤ n，1 ≤ k ≤ r-l+1，查询数 ≤ 20。`,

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

  render(snap, stage) {
    stage.clear();
    stage.setWidth(960);
    stage.setHeight(430);
    const { m, values, nodes, roots, curVer, path } = snap;
    // 版本 chips
    const chipLayout = drawChipRow(stage, { items: roots, active: (_item, v) => v === curVer });
    // 离散化值映射
    const layout = layoutPersist(roots[curVer], nodes, m, 130 + Math.max(0, chipLayout.height - 22) + 10);
    const { X, Y, SEG } = layout;
    stage.ensureSize(layout.requiredWidth, layout.requiredHeight);
    const pathSet = new Set(path || []);
    for (const [idx, [l, r]] of SEG) {
      if (l === r) continue;
      for (const c of [nodes[idx].left, nodes[idx].right]) {
        if (c && SEG.has(c)) {
          const on = pathSet.has(idx) && pathSet.has(c);
          el("line", { x1: X.get(idx), y1: Y.get(idx) + 18, x2: X.get(c), y2: Y.get(c) - 18, stroke: on ? "#9333ea" : "#cbd5e1", "stroke-width": on ? 2.4 : 1.4 }, stage.root);
        }
      }
    }
    for (const [idx, [l, r]] of SEG) {
      const on = pathSet.has(idx);
      const x = X.get(idx), y = Y.get(idx), w = 54, h = 40;
      el("rect", { x: x - w / 2, y: y - h / 2, width: w, height: h, rx: 7, fill: on ? "#f3e8ff" : "#ffffff", stroke: on ? "#9333ea" : "#cbd5e1", "stroke-width": 1.6 }, stage.root);
      if (l === r) {
        el("text", { x, y: y - 7, "text-anchor": "middle", fill: "#64748b", "font-size": 10 }, stage.root).textContent = `${values[l - 1]}`;
      } else {
        el("text", { x, y: y - 7, "text-anchor": "middle", fill: "#64748b", "font-size": 10 }, stage.root).textContent = `[${l},${r}]`;
      }
      el("text", { x, y: y + 8, "text-anchor": "middle", fill: "#1f2937", "font-size": 11.5, "font-weight": 600 }, stage.root).textContent = nodes[idx].count;
    }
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

    const mk = (note, curVer, path = [], done = false, result = null) => ({
      m, values, nodes: nodes.map((x) => ({ ...x })), roots: roots.slice(), curVer, path, note, done, result,
    });

    yield mk(`离散化：${a.slice(1).join(", ")} → 排名 1..${m} 对应值 ${values.join(", ")}。版本 v0 为空树。`, 0);

    for (let i = 1; i <= n; i++) {
      const pos = rankOf(a[i]);
      roots.push(insert(roots[i - 1], 1, m, pos, i));
      yield mk(`插入 a[${i}] = ${a[i]}（排名 ${pos}）：沿值路径 count+1，路径复制，生成版本 v${i}。`, i);
    }

    const results = [];
    for (let q = 0; q < ops.length; q++) {
      const { l, r, k } = ops[q];
      let L = roots[l - 1], R = roots[r], lo = 1, hi = m, kk = k;
      const path = [];
      yield mk(`查询 a[${l}..${r}] 第 ${k} 小：用版本 v${r} 减 v${l - 1}，从根开始比较左子树计数。`, r, [roots[r]]);
      while (lo < hi) {
        const md = (lo + hi) >> 1;
        const leftCnt = nodes[nodes[R].left].count - nodes[nodes[L].left].count;
        path.push(R, L);
        if (kk <= leftCnt) {
          R = nodes[R].left; L = nodes[L].left; hi = md;
          yield mk(`当前值域 [${lo},${hi}]：区间内落入左半的元素数 = ${leftCnt}，k=${kk} ≤ ${leftCnt}，进入左子树。`, r, path.concat([R]));
        } else {
          R = nodes[R].right; L = nodes[L].right; lo = md + 1; kk -= leftCnt;
          yield mk(`当前值域 [${lo - 1},${hi}]：区间内落入左半的元素数 = ${leftCnt}，k=${kk + leftCnt} > ${leftCnt}，去右子树（k 减为 ${kk}）。`, r, path.concat([R]));
        }
      }
      const ans = values[lo - 1];
      results.push(`第k小(${l}, ${r}, ${k}) = ${ans}`);
      yield mk(`到达叶子 rank=${lo}，第 ${k} 小 = ${ans}。`, r, [R]);
    }
    yield mk("全部查询完成。", n, [], true, results.join("\n"));
  },
};
