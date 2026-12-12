// 板块：懒标记线段树（区间加 + 区间乘 + 区间和，模 m）。
// 忠实映射 C++ 模板（数据结构/懒标记线段树.cpp，洛谷 P3373）：
//   节点维护 data（区间和）、lazy（加标记）、mlazy（乘标记）；
//   pushdown 先下放乘标记再下放加标记；区间操作在完全覆盖时打标记，否则 pushdown 后下钻。

import { Stage, el, fitText, ROLE_COLORS } from "../core/scenes.js";
import { layoutSeg } from "../core/seg.js";

const MAX_N = 12;
const MAX_ABS = 1_000_000;
const MAX_MOD = 1_000_000_007;

export default {
  id: "seg-lazy",
  name: "线段树·懒标记",
  category: "数据结构",
  codeFile: "数据结构/懒标记线段树.cpp",

  summary: "区间加、区间乘、区间求和，懒标记把整段更新延迟到真正需要时下放，O(log n)。",

  principle: `懒标记线段树支持「区间整体修改」而不逐个更新叶子：给节点打一个标记，表示「这个区间被整体改过、但子节点还没更新」，查询或继续修改经过时才 pushdown 下放。
<ul>
<li><b>加乘双标记</b>：节点存 $data$（区间和）、$lazy$（加法标记）、$mlazy$（乘法标记，初始为 $1$），表示对子区间延迟执行仿射变换 $x\\mapsto mlazy\\cdot x+lazy$，所有值均模 $m$。</li>
<li><b>pushdown</b>：先把乘标记 $mlazy$ 下放（子节点的 $data/lazy/mlazy$ 都乘），再把加标记 $lazy$ 下放（子节点 $data\\leftarrow data+lazy×区间长度$）。</li>
<li><b>区间乘/加</b>：完全覆盖时，乘 $v$ 要同时把 $data、lazy、mlazy$ 乘 $v$；加 $v$ 只修改 $data\\leftarrow data+v\\cdot 区间长度$ 与 $lazy\\leftarrow lazy+v$。标记顺序不能交换：先加后乘会把原加标记也乘上 $v$。否则 pushdown 后递归两个子区间，回来 pushup。</li>
<li><b>区间和查询</b>：完全覆盖直接返回 $data$，否则 pushdown 后累加两个子区间。</li>
</ul>`,
  boundsNote: `n：1 ≤ n ≤ ${MAX_N}；模数 m：2~${MAX_MOD}；a[i]、v：整数且绝对值 ≤ ${MAX_ABS}；操作：<code>1 l r v</code> 区间乘、<code>2 l r v</code> 区间加、<code>3 l r</code> 区间和查询；操作数 ≤ 40。`,

  inputs: [
    { type: "number", id: "n", label: "数组长度 n", min: 1, max: MAX_N, value: 6 },
    { type: "number", id: "m", label: "模数 m", min: 2, max: MAX_MOD, value: 1000000007 },
    { type: "text", id: "a", label: "数组（空格分隔）", value: "1 2 3 4 5 6" },
    { type: "textarea", id: "ops", label: "操作（每行一条）", rows: 5, value: "2 1 3 2\n1 2 4 3\n3 1 6\n2 1 6 1\n3 2 5", hint: "1 l r v 乘 | 2 l r v 加 | 3 l r 求和" },
  ],

  problems: [
    { name: "洛谷 P3373 · 线段树2（区间加/乘/求和）", url: "https://www.luogu.com.cn/problem/P3373", tpl: true },
  ],
  recommended: [],

  parse(raw) {
    const n = Number(raw.n);
    if (!Number.isInteger(n) || n < 1 || n > MAX_N) return { ok: false, error: `n 必须是 1~${MAX_N} 的整数。` };
    const m = Number(raw.m);
    if (!Number.isSafeInteger(m) || m < 2 || m > MAX_MOD) return { ok: false, error: `模数 m 必须是 2~${MAX_MOD} 的整数。` };
    const toks = String(raw.a || "").trim().split(/\s+/).filter(Boolean).map(Number);
    if (toks.length !== n || toks.some((value) => !Number.isSafeInteger(value) || Math.abs(value) > MAX_ABS)) return { ok: false, error: `数组需给 ${n} 个整数，且每个值绝对值不超过 ${MAX_ABS}（当前 ${toks.length} 个）。` };
    const a = new Array(n + 1);
    for (let i = 0; i < n; i++) a[i + 1] = toks[i];
    const ops = [];
    for (const line of String(raw.ops || "").split(/\n/).map((s) => s.trim()).filter(Boolean)) {
      const p = line.split(/\s+/).map(Number);
      if (p.some((value) => !Number.isSafeInteger(value))) return { ok: false, error: `操作参数必须是整数：${line}` };
      if (p[0] === 3 && p.length === 3) {
        if (p[1] < 1 || p[2] > n || p[1] > p[2]) return { ok: false, error: `区间非法：${line}` };
        ops.push({ t: "query", l: p[1], r: p[2] });
      } else if ((p[0] === 1 || p[0] === 2) && p.length === 4) {
        if (p[1] < 1 || p[2] > n || p[1] > p[2]) return { ok: false, error: `区间非法：${line}` };
        if (Math.abs(p[3]) > MAX_ABS) return { ok: false, error: `操作值绝对值不能超过 ${MAX_ABS}：${line}` };
        ops.push({ t: p[0] === 1 ? "mul" : "add", l: p[1], r: p[2], v: p[3] });
      } else return { ok: false, error: `操作应为 "1 l r v"(乘) / "2 l r v"(加) / "3 l r"(查)：${line}` };
    }
    if (ops.length > 40) return { ok: false, error: "操作数过多（≤40）。" };
    return { ok: true, value: { n, m, a, ops } };
  },

  randomExample() {
    const n = 5 + Math.floor(Math.random() * 5);
    const a = [];
    for (let i = 0; i < n; i++) a.push(Math.floor(Math.random() * 9) + 1);
    const ops = [];
    const m = 4 + Math.floor(Math.random() * 2);
    for (let i = 0; i < m; i++) {
      const l = 1 + Math.floor(Math.random() * n);
      const r = l + Math.floor(Math.random() * (n - l + 1));
      const v = Math.floor(Math.random() * 5) + 1;
      const t = Math.random() < 0.4 ? 1 : 2;
      ops.push(`${t} ${l} ${r} ${v}`);
    }
    ops.push(`3 ${1} ${n}`);
    return { n, m: 1000000007, a: a.join(" "), ops: ops.join("\n") };
  },

  render(snap, stage) {
    stage.clear();
    stage.setHeight(430);
    const { X, Y, SEG, data, lazy, mlazy, m, roles } = snap;
    for (const [node, [l, r]] of SEG) {
      if (l === r) continue;
      for (const c of [node * 2, node * 2 + 1]) {
        if (SEG.has(c)) {
          el("line", { x1: X.get(node), y1: Y.get(node) + 26, x2: X.get(c), y2: Y.get(c) - 26, stroke: "#cbd5e1", "stroke-width": 1.4 }, stage.root);
        }
      }
    }
    for (const [node, [l, r]] of SEG) {
      const role = roles[node] || "base";
      const c = ROLE_COLORS[role] || ROLE_COLORS.base;
      const x = X.get(node), y = Y.get(node), w = 62, h = 56;
      el("rect", { x: x - w / 2, y: y - h / 2, width: w, height: h, rx: 7, fill: c.fill, stroke: c.stroke, "stroke-width": 1.6 }, stage.root);
      el("text", { x, y: y - 19, "text-anchor": "middle", fill: "#64748b", "font-size": 10 }, stage.root).textContent = `[${l},${r}]`;
      const sumText = fitText(`sum=${data[node]}`, w, { baseSize: 12, minSize: 8 });
      el("text", { x, y: y - 4, "text-anchor": "middle", fill: c.text, "font-weight": 700, ...sumText.attrs }, stage.root).textContent = sumText.value;
      const add = lazy[node] % m, mul = mlazy[node] % m;
      const tag = (mul !== 1 || add !== 0) ? `×${mul} +${add}` : "无标记";
      const tagText = fitText(tag, w, { baseSize: 10.5, minSize: 8 });
      el("text", { x, y: y + 11, "text-anchor": "middle", fill: (mul !== 1 || add !== 0) ? "#d97706" : "#94a3b8", ...tagText.attrs }, stage.root).textContent = tagText.value;
      el("text", { x, y: y + 25, "text-anchor": "middle", fill: "#94a3b8", "font-size": 9 }, stage.root).textContent = `加/乘标记`;
    }
  },

  *run(v) {
    const { n, m, a, ops } = v;
    const { X, Y, SEG } = layoutSeg(n);
    const data = new Array(4 * n + 5).fill(0);
    const lazy = new Array(4 * n + 5).fill(0);
    const mlazy = new Array(4 * n + 5).fill(1);
    const mod = (x) => ((x % m) + m) % m;
    // 两个模内值相乘可达约 1e18，不能先用 Number 相乘再取模。
    // 精确乘法取模后再转回安全整数，快照和渲染继续使用 Number。
    const bigMod = BigInt(m);
    const mulMod = (a, b) => Number((BigInt(a) * BigInt(b) % bigMod + bigMod) % bigMod);
    const mk = (note, roles = {}, done = false, result = null) => ({
      n, X, Y, SEG, data: data.slice(), lazy: lazy.slice(), mlazy: mlazy.slice(), m, roles, note, done, result,
    });

    function* build(node, l, r) {
      if (l === r) { data[node] = mod(a[l]); yield mk(`build：叶子 [${l},${l}] sum=${data[node]}`, { [node]: "update" }); return; }
      const md = (l + r) >> 1;
      yield* build(node * 2, l, md);
      yield* build(node * 2 + 1, md + 1, r);
      data[node] = mod(data[node * 2] + data[node * 2 + 1]);
      yield mk(`pushup [${l},${r}]：sum=${data[node]}`, { [node]: "mark" });
    }

    function* pushdown(node, l, r) {
      if (mod(mlazy[node]) !== 1) {
        const v = mod(mlazy[node]);
        for (const c of [node * 2, node * 2 + 1]) {
          data[c] = mulMod(data[c], v);
          lazy[c] = mulMod(lazy[c], v);
          mlazy[c] = mulMod(mlazy[c], v);
        }
        mlazy[node] = 1;
        yield mk(`pushdown [${l},${r}]：乘标记 mlazy=${v} 下放，子节点 data/lazy/mlazy 各乘 ${v}。`, { [node]: "mark", [node * 2]: "active", [node * 2 + 1]: "active" });
      }
      if (mod(lazy[node]) !== 0) {
        const v = mod(lazy[node]);
        const md = (l + r) >> 1;
        const lenL = md - l + 1, lenR = r - md;
        data[node * 2] = mod(data[node * 2] + v * lenL);
        lazy[node * 2] = mod(lazy[node * 2] + v);
        data[node * 2 + 1] = mod(data[node * 2 + 1] + v * lenR);
        lazy[node * 2 + 1] = mod(lazy[node * 2 + 1] + v);
        lazy[node] = 0;
        yield mk(`pushdown [${l},${r}]：加标记 lazy=${v} 下放，左子 sum += ${v}×${lenL}、右子 sum += ${v}×${lenR}。`, { [node]: "mark", [node * 2]: "active", [node * 2 + 1]: "active" });
      }
    }

    function* updateMul(node, l, r, ql, qr, v) {
      if (ql > r || qr < l) return;
      if (ql <= l && r <= qr) {
        data[node] = mulMod(data[node], v); lazy[node] = mulMod(lazy[node], v); mlazy[node] = mulMod(mlazy[node], v);
        yield mk(`区间乘 [${l},${r}] × ${v}：sum/lazy/mlazy 各乘 ${v}。`, { [node]: "update" });
        return;
      }
      yield* pushdown(node, l, r);
      const md = (l + r) >> 1;
      yield* updateMul(node * 2, l, md, ql, qr, v);
      yield* updateMul(node * 2 + 1, md + 1, r, ql, qr, v);
      data[node] = mod(data[node * 2] + data[node * 2 + 1]);
      yield mk(`pushup [${l},${r}]：sum=${data[node]}`, { [node]: "mark" });
    }

    function* updateAdd(node, l, r, ql, qr, v) {
      if (ql > r || qr < l) return;
      if (ql <= l && r <= qr) {
        data[node] = mod(data[node] + v * (r - l + 1)); lazy[node] = mod(lazy[node] + v);
        yield mk(`区间加 [${l},${r}] + ${v}：sum += ${v}×${r - l + 1}，lazy += ${v}。`, { [node]: "update" });
        return;
      }
      yield* pushdown(node, l, r);
      const md = (l + r) >> 1;
      yield* updateAdd(node * 2, l, md, ql, qr, v);
      yield* updateAdd(node * 2 + 1, md + 1, r, ql, qr, v);
      data[node] = mod(data[node * 2] + data[node * 2 + 1]);
      yield mk(`pushup [${l},${r}]：sum=${data[node]}`, { [node]: "mark" });
    }

    function* query(node, l, r, ql, qr, acc) {
      if (ql > r || qr < l) return;
      if (ql <= l && r <= qr) { acc.sum = mod(acc.sum + data[node]); yield mk(`查询覆盖 [${l},${r}]：累加 sum=${data[node]}，当前和=${acc.sum}`, { [node]: "query" }); return; }
      yield* pushdown(node, l, r);
      const md = (l + r) >> 1;
      yield* query(node * 2, l, md, ql, qr, acc);
      yield* query(node * 2 + 1, md + 1, r, ql, qr, acc);
    }

    yield mk("初始化：data 全 0、lazy 全 0、mlazy 全 1。", {});
    yield* build(1, 1, n);

    const results = [];
    for (let k = 0; k < ops.length; k++) {
      const op = ops[k];
      if (op.t === "mul") { yield* updateMul(1, 1, n, op.l, op.r, op.v); }
      else if (op.t === "add") { yield* updateAdd(1, 1, n, op.l, op.r, op.v); }
      else {
        const acc = { sum: 0 };
        yield mk(`操作 ${k + 1}：查询区间和 [${op.l},${op.r}]。`, {});
        yield* query(1, 1, n, op.l, op.r, acc);
        results.push(`sum(${op.l}, ${op.r}) = ${acc.sum}`);
        yield mk(`区间和 = ${acc.sum}`, { [1]: "result" });
      }
    }
    yield mk("全部操作完成。", {}, true, results.join("\n"));
  },
};
