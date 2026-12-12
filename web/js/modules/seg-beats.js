// 板块：吉司机线段树（Segment Tree Beats）。
// 忠实映射 C++ 模板（数据结构/吉司机线段树-...cpp，洛谷 P6242）：
//   节点维护 sum/mx(最大)/se(严格次大)/hmx(历史最大)/mxcnt(最大值个数) 及两套懒标记；
//   区间取 min 时利用「v > se」剪枝——只降最大值而不动其它元素；否则下钻。
//   区间加对所有元素统一生效；区间历史最大值由 hmx 维护。

import { el, ROLE_COLORS, fitText, drawWrappedText } from "../core/scenes.js";
import { layoutSeg } from "../core/seg.js";

const MAX_N = 8;
const NINF = -1e18;
const MAX_ABS = 1_000_000;

export default {
  id: "seg-beats",
  name: "吉司机线段树",
  category: "数据结构",
  codeFile: "数据结构/吉司机线段树-区间最值和修改前区间最值查询以及区间非统一变化.cpp",

  summary: "维护严格次大值以剪枝的线段树：区间加、取 min、区间和、最大与历史最大；chmin 不能无条件宣称单次或均摊 O(log n)。",

  principle: `吉司机线段树（Segment Tree Beats）在普通线段树上额外维护「严格次大值 $se$」，从而让区间取 min 可以整体处理而非下钻到叶子。
<ul>
<li><b>关键剪枝</b>：区间取 $\\min(x)$ 时——若 $x≥mx$ 直接返回；完全覆盖且 $se&lt;x&lt;mx$ 时，只把等于最大值的 $mxcnt$ 个元素降到 $x$，$sum\\leftarrow sum+(x-mx)\\cdot mxcnt$，单个节点 $O(1)$ 完成；否则继续下钻。局部常数时间不等于整个 chmin 为对数时间。</li>
<li><b>双懒标记</b>：最大值与非最大值各有一份加法标记（及各自的历史最大前缀），pushdown 时按「哪个孩子持有全局最大值」分别下放。</li>
<li><b>历史最大值 $hmx$</b>：记录区间在历次操作中曾达到的最大 $mx$。</li>
<li><b>历史标记不是单次最大增量</b>：$mlazy/lazy$ 是自上次下放以来两类元素的累计增量，$hmlazy/hlazy$ 是累计增量的最大前缀（含初始 0）。例如先加 5 再减 5，当前增量为 0，但历史前缀仍是 5，不能丢弃。接上新标记时，历史前缀取“原前缀”和“原累计增量加新前缀”的较大值；下放前冻结孩子的最大值基准，持有该最大值的孩子接收两类标记，其它孩子全部接收非最大类标记。</li>
</ul><b>复杂度边界</b>：区间加和三类查询单次最坏 $O(\\log n)$；chmin 单次可能访问整棵树，最坏 $O(n)$。本表仅给可直接由访问节点数验证的保守总界 $O(n+q\\log n+cn)$，其中 $q$ 为操作数、$c$ 为 chmin 次数，这不是紧的均摊界。不能把不含区间加的某种势能分析直接推广到本模板的操作组合。参见<a href="https://jiry-2.blog.uoj.ac/blog/1404" target="_blank" rel="noopener noreferrer">原作者对复杂度证明的说明</a>。`,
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

  teachingExample() {
    return { n: 4, a: "9 9 4 1", ops: "1 1 4 5\n1 1 4 -5\n2 1 4 7\n3 1 2\n5 3 4\n2 1 4 4\n2 1 4 20\n3 1 4\n4 1 4\n5 1 4" };
  },

  render(snap, stage) {
    stage.clear();
    stage.setWidth(960);
    stage.setHeight(430);
    const { X, Y, SEG, sum, mx, se, hmx, mxcnt, roles } = snap;
    const finite = (x) => x === NINF ? "−∞" : String(x);
    const textAt = (text, x, y, w, size = 11, fill = "#334155", anchor = "middle") => {
      const fitted = fitText(text, w, { baseSize: size, pad: 4 });
      el("text", { x, y, "text-anchor": anchor, fill, ...fitted.attrs }, stage.root).textContent = fitted.value;
    };
    stage.caption("mx：最大值 · cnt：最大值个数 · se：严格次大 · hmx：历史最大", 20);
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
      textAt(`[${l},${r}]${snap.pending.includes(node) ? " *" : ""}`, x, y - 21, w, 9.5);
      textAt(`sum=${sum[node]}`, x, y - 9, w, 11, c.text);
      textAt(`mx=${finite(mx[node])} ×${mxcnt[node]}`, x, y + 4, w, 11, c.text);
      textAt(`se=${finite(se[node])}`, x, y + 16, w, 9.5);
      textAt(`hmx=${finite(hmx[node])}`, x, y + 27, w, 9.5);
    }
    let y = Math.max(...Y.values()) + 66;
    const focus = snap.event.rt || 1;
    const shown = [focus, focus * 2, focus * 2 + 1].filter((node) => SEG.has(node));
    textAt("焦点节点与孩子的标记：当前累计增量 / 历史最大前缀（不是单次增量最大值）", 480, y, 900, 12); y += 16;
    const widths = [130, 180, 220, 220, 154], headings = ["节点 / 值域", "mx / se / cnt", "最大值类 mlazy / hmlazy", "非最大类 lazy / hlazy", "sum / hmx"];
    let x = 28;
    headings.forEach((label, i) => { textAt(label, x + widths[i] / 2, y + 16, widths[i], 11); x += widths[i]; }); y += 24;
    for (const node of shown) {
      const [l, r] = SEG.get(node);
      const row = [`#${node} [${l},${r}]`, `${finite(mx[node])} / ${finite(se[node])} / ${mxcnt[node]}`,
        `${snap.mlazy[node]} / ${snap.hmlazy[node]}`, `${snap.lazy[node]} / ${snap.hlazy[node]}`, `${sum[node]} / ${finite(hmx[node])}`];
      x = 28;
      row.forEach((label, i) => {
        el("rect", { x, y, width: widths[i] - 4, height: 30, rx: 4, fill: i === 2 ? "#dcfce7" : i === 3 ? "#fef3c7" : "#f8fafc", stroke: "#e2e8f0" }, stage.root);
        textAt(label, x + (widths[i] - 4) / 2, y + 20, widths[i] - 4); x += widths[i];
      }); y += 34;
    }
    const panel = drawWrappedText(stage, snap.pushing != null
      ? "正在分步下放：孩子依次接收标记，父标记到本次下放结束才清零；不要把这一帧当作可再次执行的稳定树。"
      : snap.pending.length ? "带 * 的祖先等待子区间处理完后 pushup，当前框中仍是旧汇总。其余节点也可能因懒标记尚未下放而与叶子值不同。"
        : "节点汇总包含尚未下放的增量。区间 chmin：x≥mx 无效；完整覆盖且 se<x<mx 只改 cnt 个最大值；x≤se 必须下钻。",
    28, y + 16, { maxWidth: 904 });
    stage.ensureHeight(y + panel.height + 38);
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
    const pending = new Set();
    let pushing = null, opIndex = 0, operation = null;
    const mk = (note, roles = {}, done = false, result = null, phase = "build", event = {}) => ({
      n, X, Y, SEG, sum: sum.slice(), mx: mx.slice(), se: se.slice(), hmx: hmx.slice(), mxcnt: mxcnt.slice(),
      mlazy: mlazy.slice(), lazy: lazy.slice(), hmlazy: hmlazy.slice(), hlazy: hlazy.slice(),
      pending: [...pending], pushing, opIndex, operation: operation && { ...operation }, event: structuredClone(event),
      roles: { ...roles }, phase, note, done, result,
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
      const tags = { maxAdd: mlazy[rt], otherAdd: lazy[rt], histMaxAdd: hmlazy[rt], histOtherAdd: hlazy[rt] };
      const targets = [[rt * 2, l, md], [rt * 2 + 1, md + 1, r]].map(([child, a, b]) => ({ child, l: a, r: b, holdsMax: mx[child] === childMax, oldMx: mx[child] }));
      pushing = rt;
      yield mk(`pushdown [${l},${r}]：冻结孩子原最大值基准 ${childMax}，判断谁包含父节点的最大值类。`, { [rt]: "mark" }, false, null, "pushdown-plan", { rt, childMax, tags, targets });
      for (const target of targets) {
        const { child, l: a, r: b, holdsMax } = target;
        const incoming = holdsMax ? tags : { maxAdd: tags.otherAdd, otherAdd: tags.otherAdd, histMaxAdd: tags.histOtherAdd, histOtherAdd: tags.histOtherAdd };
        const before = { sum: sum[child], mx: mx[child], hmx: hmx[child], mlazy: mlazy[child], lazy: lazy[child], hmlazy: hmlazy[child], hlazy: hlazy[child] };
        apply(child, a, b, incoming.maxAdd, incoming.otherAdd, incoming.histMaxAdd, incoming.histOtherAdd);
        yield mk(`孩子 #${child} 原 mx=${target.oldMx}${holdsMax ? " 等于基准：分别接收最大/非最大两类标记" : " 小于基准：所有元素接收非最大类标记"}；历史峰值一并传递。`, { [rt]: "mark", [child]: "update" }, false, null, "pushdown-child", { rt, ...target, childMax, incoming, before });
      }
      mlazy[rt] = lazy[rt] = hmlazy[rt] = hlazy[rt] = 0;
      pushing = null;
      yield mk(`pushdown [${l},${r}] 完成：父节点两类当前/历史标记全部清零。`, { [rt]: "mark" }, false, null, "pushdown-clear", { rt });
    }
    function* build(rt, l, r) {
      if (l === r) { sum[rt] = mx[rt] = hmx[rt] = a[l]; se[rt] = NINF; mxcnt[rt] = 1; yield mk(`build：叶子 [${l},${l}] sum=mx=hmx=${a[l]}`, { [rt]: "update" }, false, null, "build-leaf", { rt }); return; }
      const md = (l + r) >> 1;
      yield* build(rt * 2, l, md);
      yield* build(rt * 2 + 1, md + 1, r);
      pushup(rt);
      yield mk(`pushup [${l},${r}]：mx=${mx[rt]}，se=${se[rt] === NINF ? "-∞" : se[rt]}，cnt=${mxcnt[rt]}，sum=${sum[rt]}`, { [rt]: "mark" }, false, null, "build-pull", { rt });
    }
    function* rangeAdd(rt, l, r, ql, qr, v) {
      if (ql > r || qr < l) return;
      if (ql <= l && r <= qr) {
        const before = { sum: sum[rt], mx: mx[rt], hmx: hmx[rt], mlazy: mlazy[rt], lazy: lazy[rt], hmlazy: hmlazy[rt], hlazy: hlazy[rt] };
        apply(rt, l, r, v, v, v, v);
        yield mk(`区间加 [${l},${r}] + ${v}：两类统一加，累计增量与历史最大前缀分别合成。`, { [rt]: "update" }, false, null, "add-apply", { rt, l, r, value: v, before });
        return;
      }
      pending.add(rt);
      yield* pushdown(rt, l, r);
      const md = (l + r) >> 1;
      yield* rangeAdd(rt * 2, l, md, ql, qr, v);
      yield* rangeAdd(rt * 2 + 1, md + 1, r, ql, qr, v);
      pushup(rt);
      pending.delete(rt);
      yield mk(`pushup [${l},${r}]：重新合并 mx / se / cnt / sum / hmx。`, { [rt]: "mark" }, false, null, "update-pull", { rt });
    }
    function* rangeChmin(rt, l, r, ql, qr, v) {
      if (ql > r || qr < l) return;
      if (v >= mx[rt]) {
        yield mk(`chmin(${v})：${v} ≥ mx=${mx[rt]}，区间 [${l},${r}] 没有数需要降低，直接剪枝。`, { [rt]: "dim" }, false, null, "chmin-skip", { rt, l, r, value: v });
        return;
      }
      if (ql <= l && r <= qr && v > se[rt]) {
        const old = mx[rt], delta = v - old;
        const before = { sum: sum[rt], mx: mx[rt], se: se[rt], count: mxcnt[rt], hmx: hmx[rt] };
        apply(rt, l, r, delta, 0, delta, 0);
        yield mk(`完整覆盖 [${l},${r}]：se=${se[rt] === NINF ? "−∞" : se[rt]} < ${v} < ${old}，只降 ${mxcnt[rt]} 个最大值；sum=${before.sum}+(${v}−${old})×${mxcnt[rt]}=${sum[rt]}，非最大类不变。`, { [rt]: "update" }, false, null, "chmin-apply", { rt, l, r, value: v, delta, before });
        return;
      }
      yield mk(`chmin(${v}) 在 [${l},${r}] ${ql <= l && r <= qr ? `不满足 x>se（${v}≤${se[rt]}），只改最大类已不足以维护严格次大与计数` : "未完全覆盖"}，必须下钻。`, { [rt]: "active" }, false, null, "chmin-descend", { rt, l, r, value: v, full: ql <= l && r <= qr });
      pending.add(rt);
      yield* pushdown(rt, l, r);
      const md = (l + r) >> 1;
      yield* rangeChmin(rt * 2, l, md, ql, qr, v);
      yield* rangeChmin(rt * 2 + 1, md + 1, r, ql, qr, v);
      pushup(rt);
      pending.delete(rt);
      yield mk(`pushup [${l},${r}]：重新统计最大值、严格次大和最大值个数。`, { [rt]: "mark" }, false, null, "update-pull", { rt });
    }
    function* query(rt, l, r, ql, qr, kind, acc) {
      if (ql > r || qr < l) return;
      if (ql <= l && r <= qr) {
        if (kind === "sum") acc.val += sum[rt];
        else if (kind === "max") acc.val = Math.max(acc.val, mx[rt]);
        else acc.val = Math.max(acc.val, hmx[rt]);
        const val = kind === "sum" ? sum[rt] : kind === "max" ? mx[rt] : hmx[rt];
        yield mk(`查询覆盖 [${l},${r}]：${kind === "sum" ? "累加 sum=" + val : kind === "max" ? "max 候选=" + val : "历史 max 候选=" + val}`, { [rt]: "query" }, false, null, "query-take", { rt, l, r, kind, value: val, total: acc.val });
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
      opIndex = k + 1; operation = op;
      yield mk(`操作 ${opIndex}：${op.t} [${op.l},${op.r}]${op.v == null ? "" : ` ${op.v}`}。`, {}, false, null, "operation-start");
      if (op.t === "add") yield* rangeAdd(1, 1, n, op.l, op.r, op.v);
      else if (op.t === "chmin") yield* rangeChmin(1, 1, n, op.l, op.r, op.v);
      else {
        const kind = op.t;
        const acc = { val: kind === "sum" ? 0 : NINF };
        yield* query(1, 1, n, op.l, op.r, kind, acc);
        const label = kind === "sum" ? "sum" : kind === "max" ? "max" : "histmax";
        results.push(`${label}(${op.l}, ${op.r}) = ${acc.val}`);
        yield mk(`结果 = ${acc.val}`, { [1]: "result" }, false, null, "query-result", { answer: acc.val });
      }
      yield mk(`操作 ${opIndex} 完成；本次递归访问路径上的汇总已完成，未下放的标记继续保留。`, {}, false, null, "operation-done");
    }
    yield mk("全部操作完成。", {}, true, results.join("\n"), "complete");
  },
};
