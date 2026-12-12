// HMT / DSU on tree（Sack）：使用共享统计桶保留重子树，逐点重加轻子树；不是并查集。
// P9233 的 modify / answer 仅是此框架的一种题意相关维护方式。
import { el, drawCell, drawGrid, drawWrappedText, fitText } from "../core/scenes.js";
import { hierarchyLayout } from "../core/layout.js";

const MAX_N = 14, MAX_COLOR = 200000;
const PHASES = {
  init: "题意与初始状态", "color-compress": "颜色离散化", "pre-enter": "预处理进入节点", "pre-edge": "预处理遍历孩子",
  "pre-return": "累加大小 / 比较重儿子", "pre-finish": "确认子树大小和重儿子", "pre-complete": "预处理完成",
  "dfs-enter": "进入启发式 DFS", "light-call": "先计算轻子树", "light-cleared": "轻子树返回且贡献已清空",
  "heavy-call": "再计算重子树", "heavy-retain": "保留重子树贡献", "merge-start": "小子树并入保留桶",
  "merge-add": "逐点加入轻子树", "merge-done": "本棵轻子树合并完成", "self-add": "加入当前节点",
  answer: "回答当前子树", "clear-start": "开始撤销子树贡献", "clear-remove": "逐点清理", "clear-done": "统计桶已还原为空",
  keep: "保留给父层复用", "dfs-return": "返回父层", complete: "完成",
};
const COLORS = ["#dbeafe", "#fef3c7", "#fce7f3", "#e0e7ff", "#ccfbf1", "#ffedd5", "#e0f2fe", "#ede9fe", "#ecfccb", "#fae8ff", "#cffafe", "#fee2e2", "#fef9c3", "#d1fae5"];
const membersText = (items) => items.length ? items.join("、") : "空";

export default {
  id: "heuristic-merge", name: "树上启发式合并", category: "图论", codeFile: "图论/树上启发式合并.cpp",
  summary: "优化思想而非通用模板：保留重子树统计，把轻子树贡献逐点合入；本页演示 P9233 颜色平衡树。",
  principle: `<b>这是作为优化手段的算法思想，不存在可直接套用的标准模板。</b>C++ 源码仅供参考，可采用类似的预处理与轻重遍历框架，但 $modify$、子树信息、答案提取和撤销逻辑必须按题意补充与修改。这里的 DSU on tree 指 Sack / 保留重子树的写法，不需要并查集的 $find$ 或 $unite$。
<ul>
<li><b>演示模型：P9233 颜色平衡树</b>。根为 $1$，对每个节点 $u$，考察包含自身的整棵子树 $T_u$；若其中<b>实际出现的每种颜色</b>的节点数相同，就计入答案。未出现的颜色不参与比较，因此叶子和单色子树也合法。并非要求所有节点同色，也不枚举任意连通子图。</li>
<li><b>先确定大与小</b>：DFS 自底向上求 $sz[u]=1+\\sum_v sz[v]$，从孩子中选子树最大的一个为 $big[u]$。本页与源码一样用严格大于更新候选，大小相同保留先遍历的孩子；叶子的重儿子为 $0$。</li>
<li><b>小的重加，大的复用</b>：依次递归轻儿子，传 $keep=false$，先得到其答案再撤销贡献；随后递归重儿子，传 $keep=true$，保留统计桶。再遍历各轻子树逐点加入这个桶，最后加入 $u$、回答 $T_u$。若本层 $keep=false$，还要删除 $T_u$ 的贡献；否则留给父层。被保留的贡献也可能在更高层清理，不能理解为永久不删除。</li>
<li><b>不是反复扫描大子树</b>：合并时只重扫轻子树，重子树已经在共享桶里；这里合并的是贡献，不是把多个独立集合做并查集合并。沿轻边向上，所在子树规模至少翻倍，每个点只会因轻祖先被重复加入、删除 $O(\\log n)$ 次。单点维护为 $O(1)$、每个子树取答案为 $O(1)$ 时，总时间为 $O(n\\log n)$；换成多重集等维护方式时必须计入额外代价，并非任意题目都保证这个总界。</li>
<li><b>P9233 的维护</b>：$cnt[c]$ 是当前桶中颜色 $c$ 的数量；$freq[k]$ 是恰好出现 $k$ 次的颜色数，<b>不维护零频桶</b>。$dif=|\\{k&gt;0:freq[k]&gt;0\\}|$ 是正频次种数，不是颜色种数。一次增删先移除旧正频次，再加入新正频次，桶在整个操作提交后保持一致。桶恰好等于 $T_u$ 时，$dif=1$ 即颜色平衡；清空时 $dif=0$，不能在清理中途判子树答案。</li>
<li><b>空间与值域</b>：记 $K$ 为不同颜色数，树、大小/重儿子、计数桶、频次桶及最深 $O(n)$ 的递归栈共 $O(n+K)$ 空间。网页先排序离散化颜色，$K\\le n$，故总空间 $O(n)$，预处理离散化 $O(n\\log n)$；仍显示原始颜色。参考源码按 $n+1$ 分配 $cnt$，若颜色值超过 $n$，使用前需扩大颜色桶或离散化，不能直接将原值当作合法下标。若直接按原值域 $C$ 开桶，空间应计为 $O(n+C)$。网页回放快照与布局成本另计。</li>
</ul>`,
  boundsNote: `<b>演示题目：<a href="https://www.luogu.com.cn/problem/P9233" target="_blank" rel="noopener noreferrer">洛谷 P9233 · 颜色平衡树</a></b>。节点数 n 单独填写，下方恰好 n 行，每行 <code>C_i F_i</code>，依次对应节点 1..n 的颜色与父亲。根为 1，必须 F₁=0；其余父亲编号在 1..n 内，可大于子节点，但必须构成一棵树。网页缩小到 n≤${MAX_N}；1≤Cᵢ≤${MAX_COLOR}。统计实际出现的颜色，输出颜色平衡子树个数。`,
  inputs: [
    { type: "number", id: "n", label: "节点数 n（P9233）", min: 1, max: MAX_N, value: 9 },
    { type: "textarea", id: "nodes", label: "P9233：每行 Cᵢ Fᵢ（颜色、父亲）", rows: 9, value: "1 0\n2 1\n1 1\n2 2\n1 2\n3 3\n2 3\n3 6\n3 6", hint: "共 n 行，第 i 行描述节点 i；F₁=0。不是边列表；不填查询。" },
  ],
  problems: [
    { name: "洛谷 P9233 · 颜色平衡树", url: "https://www.luogu.com.cn/problem/P9233", tpl: true, submissionUrl: "https://www.luogu.com.cn/record/306506921", desc: "本页演示与源码 solve 的题目：用 cnt/freq/dif 判断子树中实际出现的颜色频次是否一致。" },
    { name: "洛谷 P13900 · 聚集方差", url: "https://www.luogu.com.cn/problem/P13900", tpl: true, submissionUrl: "https://www.luogu.com.cn/record/306063443", desc: "源码注释中的另一道框架例题：维护子树可重集合中每个值到其它元素的最近距离平方和；需重写增删与相邻贡献逻辑，不能照搬本页颜色频次桶。本页不演示该题。" },
  ],
  recommended: [],
  parse(raw) {
    const n = Number(raw.n);
    if (!Number.isInteger(n) || n < 1 || n > MAX_N) return { ok: false, error: `n 必须是 1~${MAX_N} 的整数。` };
    const lines = String(raw.nodes || "").trim().split(/\n/).map((x) => x.trim()).filter(Boolean);
    if (lines.length !== n) return { ok: false, error: `P9233 需要恰好 ${n} 行 Cᵢ Fᵢ（当前 ${lines.length} 行）；节点数 n 在上方单独填写。` };
    const colors = Array(n + 1).fill(0), fa = Array(n + 1).fill(0), children = Array.from({ length: n + 1 }, () => []);
    for (let i = 1; i <= n; i++) {
      const row = lines[i - 1].split(/\s+/).map(Number);
      if (row.length !== 2 || row.some((x) => !Number.isSafeInteger(x))) return { ok: false, error: `第 ${i} 行应为两个安全整数 Cᵢ Fᵢ。` };
      const [c, f] = row;
      if (c < 1 || c > MAX_COLOR) return { ok: false, error: `节点 ${i} 的颜色必须在 1~${MAX_COLOR}。` };
      if (i === 1 ? f !== 0 : f < 1 || f > n || f === i) return { ok: false, error: `节点 ${i} 的父亲非法：根 1 的父亲必须为 0，其余父亲在 1..n 且不能是自身。` };
      colors[i] = c; fa[i] = f;
      if (f) children[f].push(i);
    }
    const seen = new Set([1]), queue = [1];
    for (let head = 0; head < queue.length; head++) for (const v of children[queue[head]]) {
      if (seen.has(v)) return { ok: false, error: "父亲关系含环，必须是一棵以 1 为根的树。" };
      seen.add(v); queue.push(v);
    }
    if (seen.size !== n) return { ok: false, error: "父亲关系含环或不能全部到达根 1，必须是一棵树。" };
    return { ok: true, value: { n, colors, fa, children } };
  },
  teachingExample() {
    return { n: 10, nodes: "200000 0\n7 1\n200000 1\n7 2\n200000 2\n1000 3\n7 3\n1000 6\n1000 6\n7 5" };
  },
  randomExample() {
    const n = 7 + Math.floor(Math.random() * 6), palette = [1, 7, 23, 1000];
    return { n, nodes: Array.from({ length: n }, (_x, i) => `${palette[Math.floor(Math.random() * palette.length)]} ${i ? 1 + Math.floor(Math.random() * i) : 0}`).join("\n") };
  },

  *run({ n, colors, fa, children }) {
    const palette = [...new Set(colors.slice(1))].sort((a, b) => a - b), index = new Map(palette.map((c, i) => [c, i]));
    const col = colors.map((c, u) => u ? index.get(c) : -1);
    let pos = hierarchyLayout([1], (u) => children[u], { w: 560, h: 360, padX: 42, padY: 104, gapY: 80, minGapY: 76, minLeafSpan: 64, bottomPad: 50 });
    const wide = pos.requiredWidth > 560;
    if (wide) pos = hierarchyLayout([1], (u) => children[u], { w: 960, h: 360, padX: 42, padY: 104, gapY: 80, minGapY: 76, minLeafSpan: 64, bottomPad: 50 });
    const treeHeight = pos.requiredHeight;
    const sz = Array(n + 1).fill(0), big = Array(n + 1).fill(0), preDone = Array(n + 1).fill(false);
    const cnt = Array(palette.length).fill(0), freq = Array(n + 1).fill(0), inBag = Array(n + 1).fill(false);
    const answers = Array(n + 1).fill(null), checks = Array(n + 1).fill(null), adds = Array(n + 1).fill(0), removes = Array(n + 1).fill(0);
    const stack = [], walkStack = [];
    let dif = 0, ans = 0, part = 1, plan = null;
    const mk = (phase, note, event = null, focus = 0, done = false, result = null) => ({
      n, colors, fa, children, col, palette, pos, wide, treeHeight, phase, note, event, focus, part, done, result,
      sz: sz.slice(), big: big.slice(), preDone: preDone.slice(), cnt: cnt.slice(), freq: freq.slice(), inBag: inBag.slice(), dif, ans,
      answers: answers.slice(), checks: checks.map((c) => c ? { ...c, counts: c.counts.slice() } : null), adds: adds.slice(), removes: removes.slice(),
      stack: stack.map((f) => ({ ...f })), walkStack: walkStack.slice(), plan: plan ? { ...plan } : null,
    });
    yield mk("init", "P9233：只计每个节点的完整子树。先求 sz/big，再运行保留重子树的 DFS；答案和统计桶都从空开始。");
    yield mk("color-compress", `原颜色 ${palette.join("、")} 映射到 ${palette.length} 个紧凑桶，保留颜色相等关系；不把原颜色值直接用作 n 大小数组下标。`);
    function* preprocess(u) {
      stack.push({ u, keep: false }); sz[u] = 1;
      yield mk("pre-enter", `进入 ${u}，先计自身：sz[${u}]=1；重儿子尚未确定。`, { u }, u);
      for (const v of children[u]) {
        yield mk("pre-edge", `从 ${u} 递归孩子 ${v}，必须先算完孩子大小才能比较重儿子。`, { u, v }, v);
        yield* preprocess(v);
        const oldSize = sz[u], oldBig = big[u]; sz[u] += sz[v];
        if (sz[v] > sz[big[u]]) big[u] = v;
        yield mk("pre-return", `孩子 ${v} 返回：sz[${u}]=${oldSize}+${sz[v]}=${sz[u]}；${big[u] === v && oldBig !== v ? `重儿子候选改为 ${v}` : `保留候选 ${big[u]}（等大不替换）`}。`, { u, v, oldSize, oldBig }, u);
      }
      preDone[u] = true;
      yield mk("pre-finish", `${u} 的子树大小为 ${sz[u]}，重儿子为 ${big[u] || "无（叶子）"}。`, { u }, u);
      stack.pop();
    }
    yield* preprocess(1);
    yield mk("pre-complete", "sz 与 big 预处理全部完成；粗绿边是重边，其余为轻边。统计桶仍为空，尚未计算任何子树答案。");
    part = 2;
    function* modify(u, d, phase, owner) {
      const c = col[u], old = cnt[c], oldDif = dif;
      if (inBag[u] === (d > 0)) throw new Error(`节点 ${u} 被重复加入或错误删除。`);
      if (old > 0 && --freq[old] === 0) dif--;
      cnt[c] += d;
      if (cnt[c] > 0 && freq[cnt[c]]++ === 0) dif++;
      inBag[u] = d > 0;
      if (d > 0) adds[u]++; else removes[u]++;
      if (phase === "merge-add") plan.moved++;
      yield mk(phase, `${d > 0 ? "加入" : "删除"}节点 ${u}（颜色 ${colors[u]}）：cnt 从 ${old} 变为 ${cnt[c]}；撤销旧正频次、计入新正频次，dif 从 ${oldDif} 变为 ${dif}。${phase === "merge-add" ? "只扫描轻子树，重子树贡献未被重加。" : ""}`, { u, c, d, old, value: cnt[c], oldDif, owner }, u);
    }
    function* modifySub(u, d, phase, owner) {
      walkStack.push(u);
      yield* modify(u, d, phase, owner);
      for (const v of children[u]) yield* modifySub(v, d, phase, owner);
      walkStack.pop();
    }
    function* solve(u, keep) {
      stack.push({ u, keep }); plan = null;
      yield mk("dfs-enter", `进入 dfs(${u}, keep=${keep})；先算轻子树并清空，再算重子树并保留。`, { u, keep }, u);
      for (const v of children[u]) if (v !== big[u]) {
        yield mk("light-call", `轻儿子 ${v}（sz=${sz[v]}）：先计算其答案，传 keep=false，返回时必须清空贡献。`, { u, v }, v);
        yield* solve(v, false); plan = null;
        yield mk("light-cleared", `轻子树 ${v} 的答案已经保存，统计贡献已清空，避免污染下一棵子树。`, { u, v }, u);
      }
      if (big[u]) {
        yield mk("heavy-call", `重儿子 ${big[u]}（sz=${sz[big[u]]}）：最后递归，传 keep=true。`, { u, v: big[u] }, big[u]);
        yield* solve(big[u], true); plan = null;
        yield mk("heavy-retain", `重子树 ${big[u]} 的 ${sz[big[u]]} 个节点已经在桶内，直接保留，合并时不重新扫描它。`, { u, v: big[u] }, u);
      }
      for (const v of children[u]) if (v !== big[u]) {
        plan = { u, from: v, into: big[u], lightSize: sz[v], heavySize: sz[big[u]], moved: 0 };
        yield mk("merge-start", `将轻子树 ${v}（${sz[v]} 点）逐点合入以重子树 ${big[u]}（${sz[big[u]]} 点）为底座的共享桶。`, { u, v }, v);
        yield* modifySub(v, 1, "merge-add", u);
        yield mk("merge-done", `轻子树 ${v} 的 ${sz[v]} 个贡献已全部合入；重子树原有贡献保持不动。`, { u, v }, u);
      }
      plan = null;
      yield* modify(u, 1, "self-add", u);
      const balanced = dif === 1; answers[u] = balanced;
      checks[u] = { dif, counts: cnt.slice(), balanced };
      if (balanced) ans++;
      yield mk("answer", `桶恰好等于 T(${u})，共 ${sz[u]} 个节点；正频次种数 dif=${dif}，${balanced ? "是颜色平衡子树，答案 +1" : "各颜色频次不全相同，不计入"}。累计答案 ${ans}。`, { u, balanced }, u);
      if (!keep) {
        yield mk("clear-start", `本层 keep=false：删除整个 T(${u}) 的贡献，但已保存的子树答案不撤销。`, { u }, u);
        yield* modifySub(u, -1, "clear-remove", u);
        yield mk("clear-done", `T(${u}) 已逐点清理，cnt/freq 均为空且 dif=0，答案仍为 ${ans}。`, { u }, u);
      } else yield mk("keep", `本层 keep=true：保留 T(${u}) 的统计供父层复用；以后仍可能被祖先层清理。`, { u }, u);
      stack.pop();
      yield mk("dfs-return", `dfs(${u}, keep=${keep}) 返回：${keep ? "桶内保留该子树" : "桶已还原为空"}。`, { u, keep }, u);
    }
    yield* solve(1, true);
    const roots = answers.flatMap((yes, u) => yes ? [u] : []);
    yield mk("complete", "所有节点的完整子树均已回答；根以 keep=true 结束，桶中保留整棵树的颜色统计。", null, 0, true,
      `P9233 答案：${ans}\n颜色平衡子树的根：${membersText(roots)}\n仅比较子树中实际出现的颜色，单色子树和叶子也合法。`);
  },

  render(s, stage) {
    stage.clear(); stage.setWidth(960); stage.setHeight(s.treeHeight);
    stage.caption(`树上启发式合并 · ${s.part === 1 ? "① 重儿子预处理" : "② 保留重贡献 / 轻贡献重加"} · ${PHASES[s.phase]}`);
    drawWrappedText(stage, `填色区分原颜色；绿框=在统计桶内；橙框=本步焦点；粗绿边=${s.part === 1 ? "重儿子候选" : "已选重边"}，虚线=其余边`, 32, 51, { maxWidth: 890, baseSize: 11, conservative: true });
    for (let u = 2; u <= s.n; u++) {
      const a = s.pos.get(s.fa[u]), b = s.pos.get(u), heavy = s.big[s.fa[u]] === u;
      const from = { x: a.x, y: a.y + 20 }, to = { x: b.x, y: b.y - 20 };
      el("line", { x1: from.x, y1: from.y, x2: to.x, y2: to.y, stroke: heavy ? "#16a34a" : "#94a3b8", "stroke-width": heavy ? 3.5 : 1.4, "stroke-dasharray": heavy ? "" : "4 3" }, stage.root);
    }
    for (const [u, p] of s.pos) {
      const focus = s.focus === u, stroke = focus ? "#ea580c" : s.inBag[u] ? "#16a34a" : "#94a3b8";
      el("circle", { cx: p.x, cy: p.y, r: 20, fill: COLORS[s.col[u]], stroke, "stroke-width": focus || s.inBag[u] ? 3.2 : 1.4, "data-hmt-node": u }, stage.root);
      el("text", { x: p.x, y: p.y + 1, "text-anchor": "middle", "dominant-baseline": "middle", "font-size": 13, "font-weight": 700, fill: "#0f172a" }, stage.root).textContent = u;
      // 单链时树边竖直穿过颜色注记，用底板隔开文字，避免 c 的数值被线划穿。
      el("rect", { x: p.x - 33, y: p.y + 24, width: 66, height: 16, rx: 3, fill: "#fff", opacity: 0.96 }, stage.root);
      el("text", { x: p.x, y: p.y + 35, "text-anchor": "middle", fill: "#475569", "data-hmt-color-label": u, ...fitText(`c=${s.colors[u]}`, 66, { baseSize: 10, pad: 2 }).attrs }, stage.root).textContent = `c=${s.colors[u]}`;
    }
    const panelX = s.wide ? 36 : 588, panelW = s.wide ? 880 : 332;
    let py = s.wide ? s.treeHeight + 18 : 98;
    const text = (t, opt = {}) => { py += drawWrappedText(stage, t, panelX, py, { maxWidth: panelW, baseSize: 11, lineHeight: 17, conservative: true, ...opt }).height + 10; };
    text(s.part === 1 ? "先选重儿子，暂不维护颜色桶" : `当前共享桶：${s.inBag.filter(Boolean).length} 个节点`, { weight: 700, fill: "#15803d" });
    if (s.plan) {
      const p = s.plan, cardW = Math.min(128, (panelW - 40) / 2);
      drawCell(stage, panelX, py, cardW, 34, `轻子树 ${p.from} (${p.lightSize})`, "mark");
      drawCell(stage, panelX + cardW + 40, py, cardW, 34, `重底座 ${p.into} (${p.heavySize})`, "update");
      el("line", { x1: panelX + cardW + 5, y1: py + 17, x2: panelX + cardW + 34, y2: py + 17, stroke: "#3b82f6", "stroke-width": 2, "marker-end": "url(#arrow)" }, stage.root);
      py += 56;
      text(`轻子树已加入 ${p.moved}/${p.lightSize} 点；重子树贡献直接复用、不重扫。`, { fill: "#b45309" });
    }
    text(`桶内节点：${membersText(s.inBag.flatMap((yes, u) => yes ? [u] : []))}`);
    text(`dif = ${s.dif}（正频次种数）；累计答案 = ${s.ans}`, { weight: 700, fill: "#7e22ce" });
    const positives = s.freq.flatMap((v, k) => v > 0 ? [`${k} 次 × ${v} 种颜色`] : []);
    text(`当前正频次分布：${positives.join("；") || "空（dif=0）"}`);
    text(`DFS 调用栈：${s.stack.map((f) => s.part === 1 ? f.u : `${f.u}[${f.keep ? "留" : "清"}]`).join(" → ") || "空"}`);
    if (s.walkStack.length) text(`逐点维护的递归链：${s.walkStack.join(" → ")}`);
    text(`实际维护：加 ${s.adds.reduce((a, b) => a + b, 0)} 次 / 删 ${s.removes.reduce((a, b) => a + b, 0)} 次。只有跨轻边的贡献需要反复处理。`, { fill: "#64748b" });
    let y = Math.max(py, s.treeHeight) + 22;
    y += drawWrappedText(stage, s.note, 36, y, { maxWidth: 882, baseSize: 12, lineHeight: 18, conservative: true, fill: "#334155" }).height + 16;
    drawGrid(stage, { x: 28, y, rows: 4, cols: s.n, rowW: 120, cellW: 54, cellH: 27,
      rowLabel: (i) => ["sz（累计）", "重儿子候选", "平衡子树？", "轻合并重加次数"][i], colLabel: (i) => String(i + 1),
      get: (r, i) => r === 0 ? s.sz[i + 1] || "—" : r === 1 ? s.sz[i + 1] ? s.big[i + 1] || (s.preDone[i + 1] ? "无" : "待定") : "—" : r === 2 ? s.answers[i + 1] === null ? "待求" : s.answers[i + 1] ? "是" : "否" : Math.max(0, s.adds[i + 1] - 1),
      role: (r, i) => s.focus === i + 1 ? "mark" : r === 2 && s.answers[i + 1] ? "update" : "base" });
    y += 4 * 27 + 48;
    drawGrid(stage, { x: 28, y, rows: 1, cols: s.palette.length, rowW: 120, cellW: 64, cellH: 28,
      rowLabel: () => "cnt[原颜色]", colLabel: (i) => String(s.palette[i]), get: (_r, i) => s.cnt[i],
      role: (_r, i) => s.event?.c === i ? "mark" : s.cnt[i] ? "update" : "base" });
    y += 76;
    drawGrid(stage, { x: 28, y, rows: 1, cols: s.n, rowW: 120, cellW: 54, cellH: 28,
      rowLabel: () => "freq[正频次 k]", colLabel: (i) => String(i + 1), get: (_r, i) => s.freq[i + 1],
      role: (_r, i) => [s.event?.old, s.event?.value].includes(i + 1) ? "mark" : s.freq[i + 1] ? "query" : "base" });
    stage.setHeight(y + 80);
  },
};
