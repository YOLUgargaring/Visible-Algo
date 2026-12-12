// 板块：线段树·区间最值（无懒标记）。
// 忠实映射 C++ 模板（数据结构/简单区间最值线段树.cpp）：
//   逐点 updateP 插入 + pushup；区间 queryMax/queryMin 递归区间覆盖。

import { Stage, el, ROLE_COLORS } from "../core/scenes.js";
import { layoutSeg } from "../core/seg.js";

const MAX_N = 16;
const MAX_ABS = 1_000_000;
const NEG = -1e18, POS = 1e18;
const fmt = (v) => (v === NEG ? "-∞" : v === POS ? "+∞" : v);

export default {
  id: "seg-max",
  name: "线段树·区间最值",
  category: "数据结构",
  codeFile: "数据结构/简单区间最值线段树.cpp",

  summary: "单点修改、区间最大/最小值查询，O(log n)。",

  principle: `线段树把区间 $[1,n]$ 递归二分成一棵二叉树：每个节点维护一段区间 $[l,r]$ 的最大值 $mx$ 与最小值 $mn$，叶子就是单个元素。
<ul>
<li><b>建树</b>：当前源码与演示逐点插入：把每个 $a[i]$ 落到叶子，再沿到根路径做 pushup——父节点的 $mx=\\max(左.mx,右.mx)$、$mn=\\min(左.mn,右.mn)$。共 $n$ 次单点更新，建树为 $O(n\\log n)$；只有另写自底向上的 build 才是 $O(n)$。</li>
<li><b>单点修改</b>：只更新叶子到根路径上的 $O(\\log n)$ 个节点。</li>
<li><b>区间查询</b>：递归下钻，把询问区间拆成若干「完全覆盖」的节点，对它们的 $mx/mn$ 取最大值/最小值即可。</li>
</ul>`,
  boundsNote: `n：1 ≤ n ≤ ${MAX_N}；a[i]、v：|·| ≤ 10⁶；操作：每行 <code>1 l r</code>（区间最大）、<code>2 l r</code>（区间最小）或 <code>3 p v</code>（单点赋值），操作数 ≤ 40。`,

  inputs: [
    { type: "number", id: "n", label: "数组长度 n", min: 1, max: MAX_N, value: 8 },
    { type: "text", id: "a", label: "数组（空格分隔）", value: "5 1 9 3 7 2 8 6" },
    { type: "textarea", id: "ops", label: "操作（每行一条）", rows: 5, value: "3 3 0\n1 2 6\n2 1 8\n1 4 7", hint: "1 l r = 区间最大；2 l r = 区间最小；3 p v = 把 a[p] 赋值为 v" },
  ],

  problems: [
    { name: "洛谷 P1886 · 滑动窗口（区间最值）", url: "https://www.luogu.com.cn/problem/P1886", tpl: true },
  ],
  recommended: [],

  parse(raw) {
    const n = Number(raw.n);
    if (!Number.isInteger(n) || n < 1 || n > MAX_N) return { ok: false, error: `n 必须是 1~${MAX_N} 的整数。` };
    const toks = String(raw.a || "").trim().split(/\s+/).filter(Boolean).map(Number);
    if (toks.length !== n || toks.some((v) => !Number.isSafeInteger(v) || Math.abs(v) > MAX_ABS)) return { ok: false, error: `数组需给 ${n} 个整数，且每个值绝对值不超过 ${MAX_ABS}。` };
    const a = new Array(n + 1);
    for (let i = 0; i < n; i++) a[i + 1] = toks[i];
    const ops = [];
    for (const line of String(raw.ops || "").split(/\n/).map((s) => s.trim()).filter(Boolean)) {
      const p = line.split(/\s+/).map(Number);
      if (p.some((v) => !Number.isSafeInteger(v))) return { ok: false, error: `操作参数必须是整数：${line}` };
      if (p[0] === 3 && p.length === 3) {
        if (p[1] < 1 || p[1] > n || Math.abs(p[2]) > MAX_ABS) return { ok: false, error: `单点更新非法：${line}` };
        ops.push({ t: "update", p: p[1], v: p[2] });
      } else {
        if ((p[0] !== 1 && p[0] !== 2) || p.length !== 3) return { ok: false, error: `操作应为 "1 l r"(max)、"2 l r"(min) 或 "3 p v"(赋值)：${line}` };
        if (p[1] < 1 || p[2] > n || p[1] > p[2]) return { ok: false, error: `区间非法：${line}` };
        ops.push({ t: p[0] === 1 ? "max" : "min", l: p[1], r: p[2] });
      }
    }
    if (ops.length > 40) return { ok: false, error: "查询数过多（≤40）。" };
    return { ok: true, value: { n, a, ops } };
  },

  randomExample() {
    const n = 6 + Math.floor(Math.random() * 6);
    const a = [];
    for (let i = 0; i < n; i++) a.push(Math.floor(Math.random() * 30) - 12);
    const ops = [];
    const m = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < m; i++) {
      const l = 1 + Math.floor(Math.random() * n);
      const r = l + Math.floor(Math.random() * (n - l + 1));
      ops.push(`${Math.random() < 0.5 ? 1 : 2} ${l} ${r}`);
    }
    return { n, a: a.join(" "), ops: ops.join("\n") };
  },

  render(snap, stage) {
    stage.clear();
    stage.setHeight(420);
    const { X, Y, SEG, mx, mn, roles } = snap;
    // 边
    for (const [node, [l, r]] of SEG) {
      if (l === r) continue;
      for (const c of [node * 2, node * 2 + 1]) {
        if (SEG.has(c)) {
          el("line", { x1: X.get(node), y1: Y.get(node) + 20, x2: X.get(c), y2: Y.get(c) - 20, stroke: "#cbd5e1", "stroke-width": 1.4 }, stage.root);
        }
      }
    }
    // 节点
    for (const [node, [l, r]] of SEG) {
      const role = roles[node] || "base";
      const c = ROLE_COLORS[role] || ROLE_COLORS.base;
      const x = X.get(node), y = Y.get(node), w = 56, h = 44;
      el("rect", { x: x - w / 2, y: y - h / 2, width: w, height: h, rx: 7, fill: c.fill, stroke: c.stroke, "stroke-width": 1.6 }, stage.root);
      el("text", { x, y: y - 8, "text-anchor": "middle", fill: "#64748b", "font-size": 10.5 }, stage.root).textContent = `[${l},${r}]`;
      el("text", { x, y: y + 7, "text-anchor": "middle", fill: c.text, "font-size": 11, "font-weight": 600 }, stage.root)
        .textContent = `mx=${fmt(mx.get(node))}`;
      el("text", { x, y: y + 21, "text-anchor": "middle", fill: c.text, "font-size": 11 }, stage.root)
        .textContent = `mn=${fmt(mn.get(node))}`;
    }
  },

  *run(v) {
    const { n, a, ops } = v;
    const { X, Y, SEG } = layoutSeg(n);
    const mx = new Map(), mn = new Map();
    for (const node of SEG.keys()) { mx.set(node, NEG); mn.set(node, POS); }
    const mk = (note, roles = {}, done = false, result = null) => ({
      n, X, Y, SEG, mx: new Map(mx), mn: new Map(mn), roles, note, done, result,
    });

    yield mk("线段树初始：各节点 mx=-∞、mn=+∞（· 表示未计算）。", {});

    // 逐点插入（对应 C++ 的 n 次 updateP + pushup）
    for (let i = 1; i <= n; i++) {
      let node = 1, l = 1, r = n;
      while (l < r) {
        const md = (l + r) >> 1;
        if (i <= md) { node = node * 2; r = md; } else { node = node * 2 + 1; l = md + 1; }
      }
      mx.set(node, a[i]); mn.set(node, a[i]);
      yield mk(`插入 a[${i}] = ${a[i]}：落到叶子 [${i},${i}]，mx=mn=${a[i]}。`, { [node]: "update" });
      let cur = node;
      while (cur > 1) {
        cur = cur >> 1;
        const lm = mx.get(cur * 2), rm = mx.get(cur * 2 + 1);
        const ln = mn.get(cur * 2), rn = mn.get(cur * 2 + 1);
        mx.set(cur, Math.max(lm, rm));
        mn.set(cur, Math.min(ln, rn));
        yield mk(`pushup [${SEG.get(cur)[0]},${SEG.get(cur)[1]}]：mx=max(${lm},${rm})=${mx.get(cur)}，mn=min(${ln},${rn})=${mn.get(cur)}`, { [cur]: "mark" });
      }
    }

    // 查询
    const results = [];
    for (let k = 0; k < ops.length; k++) {
      const op = ops[k];
      if (op.t === "update") {
        let node = 1, l = 1, r = n;
        while (l < r) {
          const md = (l + r) >> 1;
          if (op.p <= md) { node *= 2; r = md; } else { node = node * 2 + 1; l = md + 1; }
        }
        mx.set(node, op.v); mn.set(node, op.v);
        yield mk(`操作 ${k + 1}：单点赋值 a[${op.p}] = ${op.v}，更新叶子 [${op.p},${op.p}]。`, { [node]: "update" });
        let cur = node;
        while (cur > 1) {
          cur >>= 1;
          const lm = mx.get(cur * 2), rm = mx.get(cur * 2 + 1);
          const ln = mn.get(cur * 2), rn = mn.get(cur * 2 + 1);
          mx.set(cur, Math.max(lm, rm));
          mn.set(cur, Math.min(ln, rn));
          yield mk(`单点更新后 pushup [${SEG.get(cur)[0]},${SEG.get(cur)[1]}]：mx=max(${lm},${rm})=${mx.get(cur)}，mn=min(${ln},${rn})=${mn.get(cur)}。`, { [cur]: "mark" });
        }
        continue;
      }
      const acc = { val: op.t === "max" ? NEG : POS, nodes: [] };
      (function collect(node, l, r) {
        if (op.r < l || op.l > r) return;
        if (op.l <= l && r <= op.r) {
          acc.nodes.push(node);
          acc.val = op.t === "max" ? Math.max(acc.val, mx.get(node)) : Math.min(acc.val, mn.get(node));
          return;
        }
        const md = (l + r) >> 1;
        collect(node * 2, l, md);
        collect(node * 2 + 1, md + 1, r);
      })(1, 1, n);
      const roles = {};
      for (const nd of acc.nodes) roles[nd] = "query";
      const cov = acc.nodes.map((nd) => `[${SEG.get(nd)[0]},${SEG.get(nd)[1]}]`).join("、");
      yield mk(`查询 [${op.l},${op.r}] 的区间${op.t === "max" ? "最大" : "最小"}值：被拆成 ${acc.nodes.length} 个覆盖节点 ${cov}。`, roles);
      results.push(`${op.t === "max" ? "max" : "min"}(${op.l}, ${op.r}) = ${acc.val}`);
      const r2 = {};
      for (const nd of acc.nodes) r2[nd] = "result";
      yield mk(`结果 = ${acc.val}`, r2);
    }
    yield mk("全部操作完成。", {}, true, results.join("\n"));
  },
};
