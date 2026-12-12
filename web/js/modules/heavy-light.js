import { createHeavyLight, snapshotHeavyLight, preprocessHeavyLight, renderHeavyLight, HLD_PHASES } from "../core/heavy-light.js";
import { el, drawWrappedText, fitText } from "../core/scenes.js";
import { layoutSeg } from "../core/seg.js";
import lca from "./lca.js";

const MAX_N = 12, MAX_OPS = 10, MAX_VALUE = 1000000000;
const CODE = "图论/重链剖分结合线段树求解树上问题.cpp";
const PHASE = {
  "seg-build-enter": "递归建立线段树", "seg-build-leaf": "按 DFS 序写入点权", "seg-build-pull": "建树回拉", "seg-ready": "线段树建立完成",
  "operation-start": "开始树上操作", "path-compare": "比较链顶", "path-segment": "取一段重链区间", "path-jump": "越过轻边",
  "path-final": "处理同链最后一段", "subtree-interval": "映射子树区间", "seg-visit": "访问线段树节点", "seg-cover": "完整覆盖并打标记",
  "seg-split": "拆分相交区间", "seg-push": "下传加法懒标记", "seg-pull": "更新后回拉", "seg-query-cover": "读取完整覆盖的和",
  "seg-query-merge": "合并子区间查询", "segment-done": "本段处理完成", "operation-done": "提交当前操作",
};

export default {
  id: "heavy-light", name: "树链剖分-重链剖分", category: "图论", codeFile: CODE,
  summary: "把树上路径拆成少量重链区间，把子树映射成一个 DFS 区间，再用线段树维护点权。",
  principle: String.raw`<b>从树到序列：</b>重链剖分把树上问题转化为区间问题。第一遍 DFS 维护 $fa,dep,siz$，选子树最大的孩子为 $big[u]$；其余孩子为轻儿子。轻儿子的子树大小不到父节点子树的一半，因此任意根路径只有 $O(\log n)$ 条轻边。第二遍 DFS <b>优先递归重儿子</b>，重儿子继承 $top[u]$，轻儿子以自身为链顶，同时生成 $dfn$ 和逆映射 $rnk$。同一重链上的点编号连续；DFS 不离开子树直到遍历完毕，因此 $u$ 的整棵子树恰为 $[dfn[u],dfn[u]+siz[u]-1]$。
<ul>
<li><b>路径拆段：</b>当 $top[u]\ne top[v]$，选择链顶更深的一端，把 $[dfn[top[u]],dfn[u]]$ 交给区间结构，然后令 $u=fa[top[u]]$。这些区间互不重叠；同链后再处理两个端点之间的最后一段，LCA 只计一次。一般路径不是单个连续区间。最多 $O(\log n)$ 段，每段线段树操作 $O(\log n)$，路径加/求和为 $O(\log^2 n)$。</li>
<li><b>子树操作：</b>直接处理上述一个子树区间，区间加/求和均为 $O(\log n)$。本演示根固定，维护的是<b>点权</b>且路径含两端点。</li>
<li><b>P3384 的维护：</b>令 $a[dfn[u]]=w[u]$，线段树存区间和与加法懒标记。整段加 $z$ 时，$sum\gets(sum+z\cdot len)\bmod p$，$lazy\gets(lazy+z)\bmod p$。部分覆盖先下传，再递归相交的孩子并回拉；查询合并各段和后取模。源码通用线段树还支持乘法，但本题只使用加法与求和。网页用精确整数完成模乘，允许 $p=1$。
</li>
<li><b>空间与适用边界：</b>两遍 DFS 与线段树建树均为 $O(n)$，全部树、剖分数组、线段树和递归栈合计 $O(n)$；$m$ 次操作最坏总时间 $O(n+m\log^2 n)$。链形树的 DFS 栈可达 $O(n)$。换用最大值、颜色段等维护目标时需要修改区间结构；颜色段等不满足交换律的汇总还必须保留路径方向、左右端颜色和接缝合并逻辑。本源码是重链框架与具体维护结构的组合，不能只替换查询名称。</li>
</ul>`,
  boundsNote: `演示来源：<a href="https://www.luogu.com.cn/problem/P3384" target="_blank" rel="noopener noreferrer">洛谷 P3384 · 重链剖分</a>。n=1~${MAX_N}，root 为固定根；恰好 n 个非负点权、n−1 行无向无权边。模数 p=1~2³⁰。操作最多 ${MAX_OPS} 行，m 按行数统计；点权/增量为 0~10⁹ 的整数。`,
  inputs: [
    { type: "number", id: "n", label: "节点数 n", min: 1, max: MAX_N, value: 7 },
    { type: "number", id: "root", label: "固定根 root", min: 1, max: MAX_N, value: 1 },
    { type: "number", id: "p", label: "模数 p", min: 1, max: 1073741824, value: 100 },
    { type: "textarea", id: "weights", label: "初始点权（按节点 1..n 顺序）", rows: 2, value: "1 2 3 4 5 6 7", hint: "恰好 n 个整数，不是边权" },
    { type: "textarea", id: "edges", label: "树边（每行 u v）", rows: 6, value: "1 2\n1 3\n2 4\n2 5\n3 6\n3 7", hint: "共 n−1 条无向无权边" },
    { type: "textarea", id: "ops", label: "P3384 操作（每行一条）", rows: 7, value: "2 4 7\n1 4 7 10\n2 4 7\n3 2 5\n4 2\n2 5 6", hint: "1 x y z：路径加；2 x y：路径和；3 x z：子树加；4 x：子树和。均模 p。" },
  ],
  problems: [
    { name: "洛谷 P3384 · 重链剖分", url: "https://www.luogu.com.cn/problem/P3384", submissionUrl: "https://www.luogu.com.cn/record/309674022", tpl: true, desc: "本板块演示原题四类操作：路径加/和、子树加/和；两遍 DFS 后以重边优先编号建立懒标记线段树。" },
    { name: "洛谷 P3379 · 最近公共祖先（LCA）", url: "https://www.luogu.com.cn/problem/P3379", tpl: false, desc: "源码框架提供 queryLCA；只需按链顶深度上跳，不需要线段树。完整过程可在 LCA 板块选择重链剖分法查看。" },
    { name: "洛谷 P2590 · 树的统计", url: "https://www.luogu.com.cn/problem/P2590", tpl: false, desc: "把区间结构改为点赋值、区间和与区间最大值；普通线段树即可处理。保留路径拆段，移除本题模运算并处理负点权。" },
    { name: "洛谷 P2486 · 染色", url: "https://www.luogu.com.cn/problem/P2486", tpl: false, desc: "路径覆盖颜色并统计颜色段数；区间结构需维护左右端颜色与段数，跨链汇总要处理方向和同色接缝，不能直接使用求和版本。" },
  ],
  recommended: [],
  parse(raw) {
    const tree = lca.parse({ n: raw.n, root: raw.root, edges: raw.edges, queries: "", algo: "hld" });
    if (!tree.ok) return tree;
    const { n, root, edges } = tree.value, p = Number(raw.p);
    if (!Number.isSafeInteger(p) || p < 1 || p > 1073741824) return { ok: false, error: "模数 p 必须为 1~2³⁰ 的整数。" };
    const weights = String(raw.weights ?? "").trim().split(/\s+/).filter(Boolean).map(Number);
    const validValue = (x) => Number.isSafeInteger(x) && x >= 0 && x <= MAX_VALUE;
    if (weights.length !== n || !weights.every(validValue)) return { ok: false, error: `请按节点顺序输入恰好 ${n} 个 0~10⁹ 的整数点权。` };
    const ops = [], validNode = (x) => Number.isSafeInteger(x) && x >= 1 && x <= n;
    for (const line of String(raw.ops ?? "").split(/\n/).map((x) => x.trim()).filter(Boolean)) {
      const a = line.split(/\s+/).map(Number), type = a[0];
      if (!a.every(Number.isSafeInteger) || ![1, 2, 3, 4].includes(type) || a.length !== [0, 4, 3, 3, 2][type] || !validNode(a[1]) || (type <= 2 && !validNode(a[2])) || ((type === 1 || type === 3) && !validValue(a.at(-1)))) return { ok: false, error: `操作格式或数值非法：${line}。请使用 1 x y z / 2 x y / 3 x z / 4 x。` };
      ops.push({ type, u: a[1], v: type <= 2 ? a[2] : a[1], z: type === 1 || type === 3 ? a.at(-1) : 0 });
    }
    if (ops.length > MAX_OPS) return { ok: false, error: `操作最多 ${MAX_OPS} 行。` };
    return { ok: true, value: { n, root, edges, p, weights, ops } };
  },
  randomExample() {
    const n = 7 + Math.floor(Math.random() * 3), node = () => 1 + Math.floor(Math.random() * n), z = () => 1 + Math.floor(Math.random() * 30);
    return { n, root: node(), p: 97, weights: Array.from({ length: n }, z).join(" "), edges: Array.from({ length: n - 1 }, (_, i) => `${i + 2} ${1 + Math.floor(Math.random() * (i + 1))}`).join("\n"), ops: `2 ${node()} ${node()}\n1 ${node()} ${node()} ${z()}\n2 ${node()} ${node()}\n3 ${node()} ${z()}\n4 ${node()}\n2 ${node()} ${node()}` };
  },
  teachingExample() {
    return { n: 10, root: 1, p: 100, weights: "1 2 3 4 5 6 7 8 9 10", edges: "1 2\n1 3\n2 4\n4 5\n5 8\n3 6\n6 7\n7 9\n7 10", ops: "2 8 10\n1 8 10 20\n2 8 9\n3 3 7\n4 3\n2 8 10\n2 4 4" };
  },
  *run(v) {
    const h = createHeavyLight(v), bigP = BigInt(v.p), mod = (x) => Number(BigInt(x) % bigP), mul = (x, len) => Number(BigInt(x) * BigInt(len) % bigP);
    const tree = [], pending = [], answers = []; let weights = [0, ...v.weights.map(mod)], opIndex = -1, interval = null, segments = [], partial = 0, segFocus = 0, cursor = null;
    const mk = (phase, note, extra = {}) => snapshotHeavyLight(h, phase, note, {
      p: v.p, ops: v.ops, weights: weights.slice(), tree: Array.from(tree, (q) => q ? { ...q } : null), pending: pending.slice(), answers: answers.map((q) => ({ ...q })),
      opIndex, interval: interval ? { ...interval } : null, segments: segments.map((q) => ({ ...q })), partial, segFocus, cursor: cursor ? { ...cursor } : null,
      activeNodes: interval ? h.rnk.slice(interval.l, interval.r + 1) : cursor ? [cursor.u, cursor.v] : [], ...extra,
    });
    yield mk("hld-init", `P3384：以 ${v.root} 为固定根，先求重链与重边优先 DFS 序；四种操作均维护点权并模 ${v.p}。`);
    yield* preprocessHeavyLight(h, mk);
    function* build(id, l, r) {
      tree[id] = { id, l, r, sum: 0, lazy: 0 }; pending.push(id); segFocus = id;
      yield mk("seg-build-enter", `建立线段树 #${id}，维护 DFS 区间 [${l},${r}]；上方 rnk 指出原树节点。`);
      if (l === r) {
        tree[id].sum = weights[h.rnk[l]]; pending.pop();
        yield mk("seg-build-leaf", `叶子位置 ${l} 对应原树节点 ${h.rnk[l]}，写入点权 ${tree[id].sum}。`, { focus: h.rnk[l] });
      } else {
        const m = (l + r) >> 1; yield* build(id * 2, l, m); yield* build(id * 2 + 1, m + 1, r);
        tree[id].sum = mod(tree[id * 2].sum + tree[id * 2 + 1].sum); pending.pop(); segFocus = id;
        yield mk("seg-build-pull", `回拉 #${id}：左右子区间和相加后模 ${v.p}，得到 ${tree[id].sum}。`);
      }
    }
    yield* build(1, 1, v.n); segFocus = 0;
    yield mk("seg-ready", "点权已经按 DFS 序写入线段树；开始按输入顺序执行四类操作。");
    const apply = (id, z) => { const q = tree[id]; q.sum = mod(q.sum + mul(z, q.r - q.l + 1)); q.lazy = mod(q.lazy + z); };
    function* push(id) {
      const q = tree[id]; if (!q.lazy || q.l === q.r) return;
      const z = q.lazy; apply(id * 2, z); apply(id * 2 + 1, z); q.lazy = 0; segFocus = id;
      yield mk("seg-push", `#${id} 的 lazy=${z} 下传给两个孩子：分别按孩子长度更新 sum 与 lazy，再清零父标记。父区间总和保持不变。`);
    }
    function* add(id, l, r, z) {
      const q = tree[id]; pending.push(id); segFocus = id;
      yield mk("seg-visit", `区间加访问 #${id} [${q.l},${q.r}]，目标 [${l},${r}]；递归中的祖先暂待回拉。`);
      if (l <= q.l && q.r <= r) {
        apply(id, z); pending.pop();
        yield mk("seg-cover", `完整覆盖 #${id}：sum += ${z}×${q.r - q.l + 1}，得到 ${q.sum}；lazy=${q.lazy}（模 ${v.p}）。无需下探叶子。`);
      } else {
        yield* push(id);
        yield mk("seg-split", `#${id} 部分相交，拆到相交孩子；完成孩子后再回拉当前节点。`);
        const m = (q.l + q.r) >> 1;
        if (l <= m) yield* add(id * 2, l, r, z);
        if (r > m) yield* add(id * 2 + 1, l, r, z);
        q.sum = mod(tree[id * 2].sum + tree[id * 2 + 1].sum); pending.pop(); segFocus = id;
        yield mk("seg-pull", `回拉 #${id}：(${tree[id * 2].sum}+${tree[id * 2 + 1].sum}) mod ${v.p}=${q.sum}。`);
      }
    }
    function* query(id, l, r) {
      const q = tree[id]; segFocus = id;
      yield mk("seg-visit", `区间和访问 #${id} [${q.l},${q.r}]，目标 [${l},${r}]。`);
      if (l <= q.l && q.r <= r) {
        yield mk("seg-query-cover", `完整包含 #${id}：直接取已维护的 sum=${q.sum}，不必逐点访问。`); return q.sum;
      }
      yield* push(id); const m = (q.l + q.r) >> 1; let sum = 0;
      yield mk("seg-split", `查询 #${id} 部分相交，只递归相交的孩子。`);
      if (l <= m) sum = mod(sum + (yield* query(id * 2, l, r)));
      if (r > m) sum = mod(sum + (yield* query(id * 2 + 1, l, r)));
      segFocus = id;
      yield mk("seg-query-merge", `#${id} 目标交集的查询和为 ${sum}；这是局部查询结果，节点原有 sum=${q.sum} 不改。`);
      return sum;
    }
    function* process(l, r, op) {
      interval = { l, r }; segments.push({ l, r });
      if (op.type === 1 || op.type === 3) yield* add(1, l, r, mod(op.z));
      else partial = mod(partial + (yield* query(1, l, r)));
      segFocus = 0;
      yield mk("segment-done", `DFS 区间 [${l},${r}] 完成，原树节点为 ${h.rnk.slice(l, r + 1).join("、")}。${op.type === 2 || op.type === 4 ? `已处理各段累计和=${partial}。` : "整次操作结束后再提交点权表。"}`);
    }
    for (opIndex = 0; opIndex < v.ops.length; opIndex++) {
      const op = v.ops[opIndex], names = ["", "路径加", "路径和", "子树加", "子树和"];
      segments = []; partial = 0; interval = null; cursor = { u: op.u, v: op.v };
      yield mk("operation-start", `操作 #${opIndex + 1}：${names[op.type]} ${op.type <= 2 ? `(${op.u},${op.v})` : `子树 ${op.u}`}${op.type === 1 || op.type === 3 ? `，增量 ${op.z}` : ""}。`, { activeNodes: [op.u, op.v] });
      if (op.type <= 2) {
        let u = op.u, w = op.v;
        while (h.top[u] !== h.top[w]) {
          const beforeU = u, beforeV = w;
          if (h.depth[h.top[u]] < h.depth[h.top[w]]) [u, w] = [w, u];
          cursor = { u, v: w };
          yield mk("path-compare", `比较链顶深度：${h.top[beforeU]}（${h.depth[h.top[beforeU]]}）与 ${h.top[beforeV]}（${h.depth[h.top[beforeV]]}）；${u !== beforeU ? "交换两端后，" : ""}处理链顶更深的 ${u} 端。`, { activeNodes: [u, w] });
          const head = h.top[u], l = h.dfn[head], r = h.dfn[u]; interval = { l, r };
          yield mk("path-segment", `取重链 ${head}→${u}，映射 DFS 闭区间 [${l},${r}]，交给线段树。`, { activeNodes: h.rnk.slice(l, r + 1) });
          yield* process(l, r, op);
          const from = u, to = h.fa[head]; u = to; cursor = { u, v: w };
          yield mk("path-jump", `本段完成：${from} 跳到链顶 ${head} 的父节点 ${to}，继续处理尚未覆盖的路径。`, { activeNodes: [u, w], event: { kind: "jump", from, head, to, other: w } });
        }
        if (h.depth[u] > h.depth[w]) [u, w] = [w, u]; cursor = { u, v: w };
        interval = { l: h.dfn[u], r: h.dfn[w] };
        yield mk("path-final", `两端已在同一重链：取最后区间 [${interval.l},${interval.r}]，包含 LCA ${u} 且只计算一次。`, { activeNodes: h.rnk.slice(interval.l, interval.r + 1) });
        yield* process(interval.l, interval.r, op);
      } else {
        interval = { l: h.dfn[op.u], r: h.dfn[op.u] + h.siz[op.u] - 1 };
        yield mk("subtree-interval", `子树 ${op.u}：dfn=${h.dfn[op.u]}、siz=${h.siz[op.u]}，正好是一个连续区间 [${interval.l},${interval.r}]。`, { activeNodes: h.rnk.slice(interval.l, interval.r + 1) });
        yield* process(interval.l, interval.r, op);
      }
      if (op.type === 1 || op.type === 3) {
        const next = weights.slice();
        for (const { l, r } of segments) for (let i = l; i <= r; i++) next[h.rnk[i]] = mod(next[h.rnk[i]] + mod(op.z));
        weights = next; // 仅是讲解用的已提交点权表；查询结果始终来自真实线段树。
      } else answers.push({ operation: opIndex, value: partial });
      yield mk("operation-done", `操作 #${opIndex + 1} 完成，共 ${segments.length} 段。${op.type === 2 || op.type === 4 ? `查询结果 ${partial} 已按操作顺序记录。` : "所有区间更新完成，提交新的点权表。"}`);
    }
    opIndex = -1; interval = null; cursor = null;
    yield mk("complete", "全部操作完成，下面按输入顺序只输出路径和/子树和查询的答案。", { done: true, result: answers.map((q) => q.value).join("\n") });
  },
  render(s, stage) {
    let y = renderHeavyLight(s, stage, { title: "树链剖分-重链剖分 · P3384", phase: HLD_PHASES[s.phase] || PHASE[s.phase] || s.phase, weights: s.weights });
    const text = (t, size = 11, color = "#475569") => { y += drawWrappedText(stage, t, 28, y, { maxWidth: 900, baseSize: size, lineHeight: 17, conservative: true, fill: color }).height + 10; };
    if (s.opIndex >= 0) {
      const op = s.ops[s.opIndex];
      text(`操作 #${s.opIndex + 1}：${["", "路径加", "路径和", "子树加", "子树和"][op.type]}；${s.cursor ? `当前两端 ${s.cursor.u}、${s.cursor.v}；` : ""}模数 p=${s.p}。`, 12);
      text(`已交给线段树的 DFS 区间：${s.segments.map((q) => `[${q.l},${q.r}]`).join(" + ") || "尚无"}${op.type === 2 || op.type === 4 ? `；分段累计和 ${s.partial}` : "；点权表在整次操作完成后提交"}。`);
    }
    if (s.tree.length > 1) {
      text("实际线段树：每个框显示 DFS 区间 / sum / lazy；待回拉显示“待回拉”。lazy 只记本层未下传的增量，孩子可暂不含祖先标记。", 11);
      const layout = layoutSeg(s.n), base = y;
      for (const q of s.tree.filter(Boolean)) if (q.id > 1) {
        const parent = Math.floor(q.id / 2);
        el("line", { x1: layout.X.get(parent), y1: base + layout.Y.get(parent), x2: layout.X.get(q.id), y2: base + layout.Y.get(q.id), stroke: "#cbd5e1", "stroke-width": 1.5 }, stage.root);
      }
      for (const q of s.tree.filter(Boolean)) {
        const x = layout.X.get(q.id), cy = base + layout.Y.get(q.id), pending = s.pending.includes(q.id), focus = s.segFocus === q.id;
        el("rect", { x: x - 31, y: cy - 25, width: 62, height: 52, rx: 6, fill: pending ? "#fef3c7" : focus ? "#f3e8ff" : "#fff", stroke: focus ? "#9333ea" : pending ? "#d97706" : "#cbd5e1", "stroke-width": 1.6 }, stage.root);
        for (const [i, label] of [`#${q.id} [${q.l},${q.r}]`, pending ? "待回拉" : `Σ ${q.sum}`, `+ ${q.lazy}`].entries()) {
          const f = fitText(label, 60, { baseSize: i ? 11 : 10, pad: 5 });
          el("text", { x, y: cy - 10 + i * 15, "text-anchor": "middle", fill: pending ? "#92400e" : "#334155", ...f.attrs }, stage.root).textContent = f.value;
        }
      }
      y = base + layout.requiredHeight + 12;
    }
    text(`查询记录：${s.answers.map((q) => `操作 #${q.operation + 1} = ${q.value}`).join("；") || "尚无已完成查询"}`, 12, "#15803d");
    stage.ensureHeight(y + 20);
  },
};
