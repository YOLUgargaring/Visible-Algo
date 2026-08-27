// 板块：吉司机线段树（Segment Tree Beats）。
// 忠实映射 C++ 模板（数据结构/吉司机线段树-...cpp，洛谷 P6242）：
//   节点维护 sum/mx(最大)/se(严格次大)/hmx(历史最大)/mxcnt(最大值个数) 及两套懒标记；
//   区间取 min 时利用「v > se」剪枝——只降最大值而不动其它元素；否则下钻。
//   区间加对所有元素统一生效；区间历史最大值由 hmx 维护。

import { Stage, el, ROLE_COLORS } from "../core/scenes.js";
import { layoutSeg } from "../core/seg.js";

const MAX_N = 8;
const NINF = -1e18;
const MAX_ABS = 1_000_000;

export default {
  id: "seg-beats",
  name: "吉司机线段树",
  category: "数据结构",
  codeFile: "数据结构/吉司机线段树-区间最值和修改前区间最值查询以及区间非统一变化.cpp",

  summary: "区间加、区间取 min、区间和、区间最大、区间历史最大值，O(log n) 均摊。",

  principle: `吉司机线段树（Segment Tree Beats）在普通线段树上额外维护「严格次大值 $se$」，从而让区间取 min 可以整体处理而非下钻到叶子。
<ul>
<li><b>关键剪枝</b>：区间取 $\\min(x)$ 时——若 $x≥mx$ 直接返回；若 $x>se$（只比最大值小、比其它都大），则只需把「等于最大值」的那部分降到 $x$（只动最大值），打标记即可，复杂度均摊 $O(\\log n)$；只有当 $x≤se$ 时才继续下钻。</li>
<li><b>双懒标记</b>：最大值与非最大值各有一份加法标记（及各自的历史最大前缀），pushdown 时按「哪个孩子持有全局最大值」分别下放。</li>
<li><b>历史最大值 $hmx$</b>：记录区间在历次操作中曾达到的最大 $mx$。</li>
</ul>`,
  boundsNote: `n：1 ≤ n ≤ ${MAX_N}；a[i]、v：整数且绝对值 ≤ ${MAX_ABS}；操作：<code>1 l r v</code> 区间加、<code>2 l r v</code> 区间取min、<code>3 l r</code> 区间和、<code>4 l r</code> 区间最大、<code>5 l r</code> 区间历史最大；操作数 ≤ 30。`,

  inputs: [
    { type: "number", id: "n", label: "数组长度 n", min: 1, max: MAX_N, value: 5 },
    { type: "text", id: "a", label: "数组（空格分隔）", value: "1 2 3 4 5" },
    { type: "textarea", id: "ops", label: "操作（每行一条）", rows: 5, value: "1 1 5 2\n2 1 5 5\n3 1 5\n4 1 5\n5 1 5", hint: "1 加 | 2 取min | 3 和 | 4 最大 | 5 历史最大" },
  ],

  problems: [
    { name: "洛谷 P6242 · 线段树3（历史最值/区间取min）", url: "https://www.luogu.com.cn/problem/P6242", tpl: true },
  ],
  recommended: [],

  parse(raw) {
    const n = Number(raw.n);
    if (!Number.isInteger(n) || n < 1 || n > MAX_N) return { ok: false, error: `n 必须是 1~${MAX_N} 的整数。` };
    const toks = String(raw.a || "").trim().split(/\s+/).filter(Boolean).map(Number);
    if (toks.length !== n || toks.some((value) => !Number.isSafeInteger(value) || Math.abs(value) > MAX_ABS)) return { ok: false, error: `数组需给 ${n} 个整数，且每个值绝对值不超过 ${MAX_ABS}（当前 ${toks.length} 个）。` };
    const a = new Array(n + 1);
    for (let i = 0; i < n; i++) a[i + 1] = toks[i];
    const ops = [];
    for (const line of String(raw.ops || "").split(/\n/).map((s) => s.trim()).filter(Boolean)) {
      const p = line.split(/\s+/).map(Number);
      if (p.some((value) => !Number.isSafeInteger(value))) return { ok: false, error: `操作参数必须是整数：${line}` };
      const okRange = p.length >= 3 && p[1] >= 1 && p[2] <= n && p[1] <= p[2];
      if ((p[0] === 1 || p[0] === 2) && p.length === 4 && okRange && Math.abs(p[3]) <= MAX_ABS) ops.push({ t: p[0] === 1 ? "add" : "chmin", l: p[1], r: p[2], v: p[3] });
      else if ((p[0] === 3 || p[0] === 4 || p[0] === 5) && p.length === 3 && okRange) ops.push({ t: { 3: "sum", 4: "max", 5: "hist" }[p[0]], l: p[1], r: p[2] });
      else return { ok: false, error: `无法识别的操作：${line}` };
    }
    if (ops.length > 30) return { ok: false, error: "操作数过多（≤30）。" };
    return { ok: true, value: { n, a, ops } };
  },

  randomExample() {
    const n = 5;
    const a = [];
    for (let i = 0; i < n; i++) a.push(Math.floor(Math.random() * 10) + 1);
    const ops = [
      `1 1 ${n} ${Math.floor(Math.random() * 4)}`,
      `2 1 ${n} ${2 + Math.floor(Math.random() * 6)}`,
      `3 1 ${n}`, `4 1 ${n}`, `5 1 ${n}`,
    ];
    return { n, a: a.join(" "), ops: ops.join("\n") };
  },

  render(snap, stage) {
    stage.clear();
    stage.setHeight(430);
    const { X, Y, SEG, sum, mx, se, hmx, roles } = snap;
    for (const [node, [l, r]] of SEG) {
      if (l === r) continue;
      for (const c of [node * 2, node * 2 + 1]) {
        if (SEG.has(c)) el("line", { x1: X.get(node), y1: Y.get(node) + 28, x2: X.get(c), y2: Y.get(c) - 28, stroke: "#cbd5e1", "stroke-width": 1.4 }, stage.root);
      }
    }
    for (const [node, [l, r]] of SEG) {
      const role = roles[node] || "base";
      const c = ROLE_COLORS[role] || ROLE_COLORS.base;
      const x = X.get(node), y = Y.get(node), w = 66, h = 60;
      el("rect", { x: x - w / 2, y: y - h / 2, width: w, height: h, rx: 7, fill: c.fill, stroke: c.stroke, "stroke-width": 1.6 }, stage.root);
      el("text", { x, y: y - 21, "text-anchor": "middle", fill: "#64748b", "font-size": 9.5 }, stage.root).textContent = `[${l},${r}]`;
      el("text", { x, y: y - 9, "text-anchor": "middle", fill: c.text, "font-size": 11 }, stage.root).textContent = `sum=${sum[node]}`;
      el("text", { x, y: y + 4, "text-anchor": "middle", fill: c.text, "font-size": 11, "font-weight": 700 }, stage.root).textContent = `mx=${mx[node] === NINF ? "-∞" : mx[node]}`;
      el("text", { x, y: y + 16, "text-anchor": "middle", fill: "#94a3b8", "font-size": 9.5 }, stage.root).textContent = `se=${se[node] === NINF ? "-∞" : se[node]}`;
      el("text", { x, y: y + 27, "text-anchor": "middle", fill: "#94a3b8", "font-size": 9.5 }, stage.root).textContent = `hmx=${hmx[node] === NINF ? "-∞" : hmx[node]}`;
    }
  },

  *run(v) {
    const { n, a, ops } = v;
    const { X, Y, SEG } = layoutSeg(n);
    const size = 4 * n + 5;
    const sum = new Array(size).fill(0);
    const mx = new Array(size).fill(NINF);
    const se = new Array(size).fill(NINF);
    const hmx = new Array(size).fill(NINF);
    const mxcnt = new Array(size).fill(0);
    const mlazy = new Array(size).fill(0);
    const lazy = new Array(size).fill(0);
    const hmlazy = new Array(size).fill(0);
    const hlazy = new Array(size).fill(0);

    const mk = (note, roles = {}, done = false, result = null) => ({
      n, X, Y, SEG, sum: sum.slice(), mx: mx.slice(), se: se.slice(), hmx: hmx.slice(), roles, note, done, result,
    });

    function pushup(rt) {
      const L = rt * 2, R = rt * 2 + 1;
      sum[rt] = sum[L] + sum[R];
      hmx[rt] = Math.max(hmx[L], hmx[R]);
      if (mx[L] === mx[R]) { mx[rt] = mx[L]; mxcnt[rt] = mxcnt[L] + mxcnt[R]; se[rt] = Math.max(se[L], se[R]); }
      else if (mx[L] > mx[R]) { mx[rt] = mx[L]; mxcnt[rt] = mxcnt[L]; se[rt] = Math.max(se[L], mx[R]); }
      else { mx[rt] = mx[R]; mxcnt[rt] = mxcnt[R]; se[rt] = Math.max(mx[L], se[R]); }
    }
    function apply(rt, l, r, maxAdd, otherAdd, histMaxAdd, histOtherAdd) {
      const len = r - l + 1;
      hmx[rt] = Math.max(hmx[rt], mx[rt] + histMaxAdd);
      hmlazy[rt] = Math.max(hmlazy[rt], mlazy[rt] + histMaxAdd);
      hlazy[rt] = Math.max(hlazy[rt], lazy[rt] + histOtherAdd);
      sum[rt] += maxAdd * mxcnt[rt] + otherAdd * (len - mxcnt[rt]);
      mx[rt] += maxAdd;
      if (se[rt] !== NINF) se[rt] += otherAdd;
      mlazy[rt] += maxAdd;
      lazy[rt] += otherAdd;
    }
    function* pushdown(rt, l, r) {
      if (mlazy[rt] === 0 && lazy[rt] === 0 && hmlazy[rt] === 0 && hlazy[rt] === 0) return;
      const md = (l + r) >> 1;
      const childMax = Math.max(mx[rt * 2], mx[rt * 2 + 1]);
      if (mx[rt * 2] === childMax) apply(rt * 2, l, md, mlazy[rt], lazy[rt], hmlazy[rt], hlazy[rt]);
      else apply(rt * 2, l, md, lazy[rt], lazy[rt], hlazy[rt], hlazy[rt]);
      if (mx[rt * 2 + 1] === childMax) apply(rt * 2 + 1, md + 1, r, mlazy[rt], lazy[rt], hmlazy[rt], hlazy[rt]);
      else apply(rt * 2 + 1, md + 1, r, lazy[rt], lazy[rt], hlazy[rt], hlazy[rt]);
      mlazy[rt] = lazy[rt] = hmlazy[rt] = hlazy[rt] = 0;
      yield mk(`pushdown [${l},${r}]：把懒标记下放给子节点。`, { [rt]: "mark", [rt * 2]: "active", [rt * 2 + 1]: "active" });
    }
    function* build(rt, l, r) {
      if (l === r) { sum[rt] = mx[rt] = hmx[rt] = a[l]; se[rt] = NINF; mxcnt[rt] = 1; yield mk(`build：叶子 [${l},${l}] sum=mx=hmx=${a[l]}`, { [rt]: "update" }); return; }
      const md = (l + r) >> 1;
      yield* build(rt * 2, l, md);
      yield* build(rt * 2 + 1, md + 1, r);
      pushup(rt);
      yield mk(`pushup [${l},${r}]：mx=${mx[rt]}，se=${se[rt] === NINF ? "-∞" : se[rt]}，sum=${sum[rt]}`, { [rt]: "mark" });
    }
    function* rangeAdd(rt, l, r, ql, qr, v) {
      if (ql > r || qr < l) return;
      if (ql <= l && r <= qr) { apply(rt, l, r, v, v, v, v); yield mk(`区间加 [${l},${r}] + ${v}：所有元素统一 +${v}。`, { [rt]: "update" }); return; }
      yield* pushdown(rt, l, r);
      const md = (l + r) >> 1;
      yield* rangeAdd(rt * 2, l, md, ql, qr, v);
      yield* rangeAdd(rt * 2 + 1, md + 1, r, ql, qr, v);
      pushup(rt);
      yield mk(`pushup [${l},${r}]`, { [rt]: "mark" });
    }
    function* rangeChmin(rt, l, r, ql, qr, v) {
      if (ql > r || qr < l || v >= mx[rt]) return;
      if (ql <= l && r <= qr && v > se[rt]) {
        const old = mx[rt], delta = v - old;
        apply(rt, l, r, delta, 0, delta, 0);
        yield mk(`区间取min [${l},${r}] 到 ${v}：v > se，只把最大值从 ${old} 降到 ${v}（delta=${delta}），非最大值不动。`, { [rt]: "update" });
        return;
      }
      yield* pushdown(rt, l, r);
      const md = (l + r) >> 1;
      yield* rangeChmin(rt * 2, l, md, ql, qr, v);
      yield* rangeChmin(rt * 2 + 1, md + 1, r, ql, qr, v);
      pushup(rt);
      yield mk(`pushup [${l},${r}]`, { [rt]: "mark" });
    }
    function* query(rt, l, r, ql, qr, kind, acc) {
      if (ql > r || qr < l) return;
      if (ql <= l && r <= qr) {
        if (kind === "sum") acc.val += sum[rt];
        else if (kind === "max") acc.val = Math.max(acc.val, mx[rt]);
        else acc.val = Math.max(acc.val, hmx[rt]);
        const val = kind === "sum" ? sum[rt] : kind === "max" ? mx[rt] : hmx[rt];
        yield mk(`查询覆盖 [${l},${r}]：${kind === "sum" ? "累加 sum=" + val : kind === "max" ? "max 候选=" + val : "历史 max 候选=" + val}`, { [rt]: "query" });
        return;
      }
      yield* pushdown(rt, l, r);
      const md = (l + r) >> 1;
      yield* query(rt * 2, l, md, ql, qr, kind, acc);
      yield* query(rt * 2 + 1, md + 1, r, ql, qr, kind, acc);
    }

    yield mk("初始化：各节点 mx=se=hmx=-∞。", {});
    yield* build(1, 1, n);

    const results = [];
    for (let k = 0; k < ops.length; k++) {
      const op = ops[k];
      if (op.t === "add") yield* rangeAdd(1, 1, n, op.l, op.r, op.v);
      else if (op.t === "chmin") yield* rangeChmin(1, 1, n, op.l, op.r, op.v);
      else {
        const kind = op.t;
        const acc = { val: kind === "sum" ? 0 : NINF };
        yield mk(`操作 ${k + 1}：查询 [${op.l},${op.r}] 的${kind === "sum" ? "区间和" : kind === "max" ? "区间最大值" : "区间历史最大值"}。`, {});
        yield* query(1, 1, n, op.l, op.r, kind, acc);
        const label = kind === "sum" ? "sum" : kind === "max" ? "max" : "histmax";
        results.push(`${label}(${op.l}, ${op.r}) = ${acc.val}`);
        yield mk(`结果 = ${acc.val}`, { [1]: "result" });
      }
    }
    yield mk("全部操作完成。", {}, true, results.join("\n"));
  },
};
