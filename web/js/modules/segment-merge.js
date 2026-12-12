// P4556：倍增 LCA + 点差分 + 动态权值线段树的原地合并。
// 网页保序离散化粮食类型；维护真实节点池，不用预先算好的答案代替 merge。
import { el, drawGrid, drawWrappedText, fitText } from "../core/scenes.js";
import { hierarchyLayout } from "../core/layout.js";

const MAX_N = 10, MAX_M = 8, SOURCE_C = 100000;
const ceilLog = (x) => Math.ceil(Math.log2(Math.max(1, x)));
const PHASES = {
  init: "初始化 / 节点池预算", "lca-enter": "LCA DFS 进入", "lca-build": "构建倍增祖先", "lca-ready": "LCA 预处理完成",
  "request-start": "读取发放记录", "lca-start": "查询 LCA", "lca-swap": "选择较深端点", "lca-lift": "对齐深度",
  "lca-jump": "两端同步跳跃", "lca-hold": "共同祖先层不跳", "lca-answer": "确认 LCA", "diff-plan": "四点差分方案",
  "update-start": "开始一次单点差分", "update-new": "动态开点", "update-descend": "沿值域下降", "update-leaf": "叶子增减",
  "update-pull": "向上 pushup", "update-done": "单点差分提交", "diff-complete": "差分全部写入",
  "solve-enter": "后序进入原树节点", "merge-start": "子树根交给父树", "merge-enter": "进入一对同区间节点",
  "merge-adopt": "空树直接接管", "merge-split": "对应左右子区间", "merge-attach": "接回子区间结果",
  "merge-leaf": "叶子计数相加", "merge-pull": "回拉最大值 / 最小类型", "merge-done": "本棵子树合并完成",
  answer: "保存本节点答案", complete: "完成",
};

// 两棵“当前递归区间”的真实节点池视图。#0 只画空区间卡，不递归伪造节点。
function drawValueTree(stage, s, root, l, r, x, y, width, title) {
  drawWrappedText(stage, title, x, y, { maxWidth: width, baseSize: 12, weight: 700, conservative: true, fill: "#334155" });
  const boxes = [], links = [];
  function collect(p, lo, hi, left, right, top, parent = null) {
    const box = { p, lo, hi, x: (left + right) / 2, y: top };
    boxes.push(box); if (parent) links.push([parent, box]);
    if (p && lo < hi) {
      const mid = Math.floor((lo + hi) / 2), split = left + (right - left) * (mid - lo + 1) / (hi - lo + 1);
      collect(s.pool[p].ls, lo, mid, left, split, top + 72, box);
      collect(s.pool[p].rs, mid + 1, hi, split, right, top + 72, box);
    }
  }
  collect(root, l, r, x, x + width, y + 18);
  for (const [a, b] of links) el("line", { x1: a.x, y1: a.y + 52, x2: b.x, y2: b.y, stroke: "#cbd5e1", "stroke-width": 1.3 }, stage.root);
  for (const b of boxes) {
    const gone = b.p && (s.retired.includes(root) || s.retired.includes(b.p)), busy = s.busy.includes(b.p), current = b.p && s.event && [s.event.p, s.event.a, s.event.b].includes(b.p);
    const color = !b.p || gone ? "#94a3b8" : current ? "#d97706" : "#2563eb";
    el("rect", { x: b.x - 25, y: b.y, width: 50, height: 52, rx: 5, fill: gone || !b.p ? "#f1f5f9" : current ? "#fffbeb" : "#eff6ff", stroke: color, "stroke-width": current ? 2 : 1.2,
      "data-seg-pool-node": b.p, "data-seg-pane": title }, stage.root);
    const node = s.pool[b.p], best = node.best ? s.palette[node.best - 1] : 0;
    const rows = [`#${b.p} [${b.lo},${b.hi}]`, !b.p ? "空：mx=0" : gone ? "旧结构 / 不可查" : busy ? b.lo === b.hi ? "待写入" : "待回拉" : `mx=${node.mx}`, gone ? "结构已消耗" : `类型=${best}`];
    rows.forEach((t, i) => { el("text", { x: b.x, y: b.y + 12 + i * 15, "text-anchor": "middle", fill: color, ...fitText(t, 48, { baseSize: 9, pad: 2, compressAt: 1 }).attrs }, stage.root).textContent = t; });
  }
  return Math.max(...boxes.map((b) => b.y + 52)) + 12;
}

export default {
  id: "segment-merge", name: "线段树合并", category: "数据结构", codeFile: "数据结构/线段树合并.cpp",
  summary: "作为优化手段的合并思想，并非通用模板；本页以 P4556 演示 LCA、点差分与动态权值线段树的原地合并。",
  principle: `<b>线段树合并是一种作为优化手段的算法思想，不存在可直接套用的标准模板。</b>C++ 源码仅供参考，可保留动态开点与合并框架，但叶子信息、$pushup$、查询、答案以及偏移量等均须按题意补充或修改。源码 $queryP$ 的叶子返回分支尚未填写，P4556 的主流程不使用这个占位接口；不能据此认为其它题目也可直接套用。
<ul>
<li><b>P4556 的模型</b>：一次 $(x,y,z)$ 发放给路径上每个点一袋 $z$ 类型的粮食，<b>是次数累加，不是覆盖染色</b>。求每点出现次数最多的类型，并列取编号最小者；无粮输出 $0$。</li>
<li><b>LCA 与点差分</b>：先预处理深度与倍增祖先，$fa[u][j]=fa[fa[u][j-1]][j-1]$。对一次发放，令 $t=LCA(x,y)$，在颜色 $z$ 上分别做 $D_x{+}{=}1$、$D_y{+}{=}1$、$D_t{-}{=}1$、$D_{parent(t)}{-}{=}1$。对任一点 $u$ 累加其整棵子树的差分，恰为经过 $u$ 的该类型次数：LCA 只保留一次，LCA 上方的多余贡献被抵消。这是<b>点差分</b>，不能换成边差分的 $-2D_t$。中间差分可负，只能在整个子树合并完后取答案。与源码一致，根的父亲是虚拟 $0$，其差分写入 $rt[0]$，但不并入原树。</li>
<li><b>为什么是权值线段树</b>：每个原树节点持有根 $rt[u]$，线段树下标是粮食类型，不是原树的 DFS 序。单点差分只沿根到该类型的叶子开点；合并仅在相同值域的对应区间进行：一侧为空直接接管非空指针；两侧都是叶子就相加；否则递归左右孩子后 $pushup$。它不是逐个搬运全部叶子，也不是建立一棵覆盖原树的普通区间树。</li>
<li><b>最大值、同频最小编号与所有权</b>：叶子记录差分值，内部维护 $mx$ 与 $mxid$，相等时选左子区间。网页对类型<b>保序离散化</b>，故最小秩仍对应最小原编号；输出时还原类型。空孩子视为 $0$。源码是<b>原地、破坏性合并</b>：先回答孩子，再合入父亲，孩子旧根可能与父树共享/指向已消耗结构，不能当作持久化版本继续查询；网页冻结孩子答案并标记其根已消费。$merge$ 不新建节点，也不意味着旧池槽已经释放。</li>
<li><b>节点池上界如何构造</b>：设值域长度为 $C$，$H=\\lceil\\log_2 C\\rceil$。一次单点修改从根到叶至多经过 $H+1$ 个节点，最坏全部新建。每条发放至多四次修改，故实际分配数 $N\\le4m(H+1)$，包括可能写入虚拟 $0$ 的那一次；$x=y$、同色重用或抵消并不会增加这个上界。源码用 $P=4m(H+1)+5$ 留余量，并为每个数组分配 $P+1$ 槽，索引 $0$ 是空节点。<b>不是简单的 $4n$，也不能只按最终剩余节点算内存。</b>合并不分配，已消耗的源结构仍占已分配池槽，计数器不会减少。</li>
<li><b>原值域与网页预算分开</b>：源码固定 $C=10^5$，$H=17$，所以 $P=72m+5$；网页用本次记录中 $K$ 种类型作为值域，显示实际开点数与对应预算，同时列出源码原值域预算。无发放时保留一个空的演示区间，不会分配节点。离散化和图形回放是网页附加处理，不用于冒充源码内存测量。</li>
<li><b>空间必须计入预分配</b>：源码四个池数组 $ls,rs,mx,mxid$ 都被宏定义为 $long~long$。按常见的每项 $8$ 字节，池本身约 $32(P+1)$ 字节；$m=10^5$ 时约 $219.7$ MiB，另有倍增祖先、邻接表、根/答案数组和递归栈。总空间为 $O(P+nJ+n)$，$J$ 是倍增层数；四个大数组已预分配，即使实际 $cnt$ 很小也不能按 $cnt$ 声称只用了小内存。实际字节以类型大小、容器开销和平台为准，层数与栈深也需适配数据范围。</li>
<li><b>时间与摊还口径</b>：LCA 预处理 $O(nJ)$、全部 LCA 查询 $O(mJ)$、差分修改 $O(m(H+1))$。一次合并可能遍历很多重叠节点，<b>并非每次最坏 $O(\\log C)$</b>；原地合并中，每对双非空节点处理后消耗一个源结构节点，总双非空处理数至多 $N$，空分支调用也可摊还，故整棵原树所有合并共 $O(N+n)$。总计 $O((n+m)J+m(H+1)+n)$，常写为 $O((n+m)\\log n+m\\log(C+1))$。若改成可持久化/合并时复制开点，以上节点池与摊还依据必须重新分析。</li>
</ul>`,
  boundsNote: `<b>演示题目：<a href="https://www.luogu.com.cn/problem/P4556" target="_blank" rel="noopener noreferrer">洛谷 P4556 · 雨天的尾巴</a></b>。n 单独填写，边表恰好 n−1 行 <code>u v</code>，须构成无向树；发放表每行 <code>x y z</code>，给路径（含端点）各加一袋 z 类型粮食，m 自动按行数统计。网页 n≤${MAX_N}、m≤${MAX_M}、1≤z≤100000，根固定为 1。并列取最小类型，无粮输出 0；网页额外允许空发放表以观察全 0 情形。`,
  inputs: [
    { type: "number", id: "n", label: "房屋数 n（P4556）", min: 1, max: MAX_N, value: 7 },
    { type: "textarea", id: "edges", label: "树边（n−1 行 u v，无向无权）", rows: 6, value: "1 2\n1 3\n2 4\n2 5\n3 6\n3 7", hint: "根为 1；必须连通、无环，不接受重边、自环或权值。" },
    { type: "textarea", id: "requests", label: "P4556 发放记录（每行 x y z）", rows: 5, value: "4 6 10\n5 7 20\n4 5 10\n1 1 20", hint: "m 由行数自动统计；同一路径可重复发放，x=y 合法，不是覆盖操作。" },
  ],
  problems: [
    { name: "洛谷 P4556 · 雨天的尾巴", url: "https://www.luogu.com.cn/problem/P4556", tpl: true, submissionUrl: "https://www.luogu.com.cn/record/306862485", desc: "本页与源码 solve 的题目：LCA 点差分写入权值树，自底向上原地合并，求次数最多且编号最小的粮食类型。" },
    { name: "洛谷 P1600 · 天天爱跑步", url: "https://www.luogu.com.cn/problem/P1600", tpl: true, submissionUrl: "https://www.luogu.com.cn/record/306854972", desc: "源码注释中的另一道框架例题：用 LCA 拆分路径，按深度/时间关系维护两类差分统计；须改写键值、查询及贡献消重，不可直接使用本页众数答案。本页不演示该题。" },
  ],
  recommended: [],
  parse(raw) {
    const n = Number(raw.n);
    if (!Number.isInteger(n) || n < 1 || n > MAX_N) return { ok: false, error: `n 必须是 1~${MAX_N} 的整数。` };
    const lines = (text) => String(text || "").split(/\n/).map((s) => s.trim()).filter(Boolean);
    const edgeLines = lines(raw.edges), edges = [], adj = Array.from({ length: n + 1 }, () => []), seenEdges = new Set();
    if (edgeLines.length !== n - 1) return { ok: false, error: `树边需要恰好 ${n - 1} 行 u v。` };
    for (const line of edgeLines) {
      const p = line.split(/\s+/).map(Number);
      if (p.length !== 2 || p.some((x) => !Number.isSafeInteger(x) || x < 1 || x > n) || p[0] === p[1]) return { ok: false, error: `树边格式/编号非法：${line}` };
      const key = sortedPair(p[0], p[1]);
      if (seenEdges.has(key)) return { ok: false, error: `树中不能有重边：${line}` };
      seenEdges.add(key); edges.push({ u: p[0], v: p[1] }); adj[p[0]].push(p[1]); adj[p[1]].push(p[0]);
    }
    const seen = new Set([1]), queue = [1];
    for (let head = 0; head < queue.length; head++) for (const v of adj[queue[head]]) if (!seen.has(v)) { seen.add(v); queue.push(v); }
    if (seen.size !== n) return { ok: false, error: "树边必须连通且无环。" };
    const requests = [];
    for (const line of lines(raw.requests)) {
      const p = line.split(/\s+/).map(Number);
      if (p.length !== 3 || p.some((x) => !Number.isSafeInteger(x)) || p[0] < 1 || p[0] > n || p[1] < 1 || p[1] > n || p[2] < 1 || p[2] > SOURCE_C) return { ok: false, error: `发放格式应为 x y z（点 1..n，类型 1..100000）：${line}` };
      requests.push({ x: p[0], y: p[1], z: p[2] });
    }
    if (requests.length > MAX_M) return { ok: false, error: `演示至多 ${MAX_M} 条发放记录。` };
    return { ok: true, value: { n, edges, adj, requests } };
  },
  teachingExample() {
    return { n: 8, edges: "1 2\n1 3\n2 4\n2 5\n3 6\n3 7\n7 8", requests: "4 5 90000\n4 6 3\n5 6 7\n2 2 7\n7 7 3\n2 6 7" };
  },
  randomExample() {
    const n = 5 + Math.floor(Math.random() * 5), colors = [3, 17, 90000];
    return { n, edges: Array.from({ length: n - 1 }, (_x, i) => `${1 + Math.floor(Math.random() * (i + 1))} ${i + 2}`).join("\n"),
      requests: Array.from({ length: 3 + Math.floor(Math.random() * 4) }, () => `${1 + Math.floor(Math.random() * n)} ${1 + Math.floor(Math.random() * n)} ${colors[Math.floor(Math.random() * colors.length)]}`).join("\n") };
  },

  *run({ n, edges, adj, requests }) {
    const palette = [...new Set(requests.map((q) => q.z))].sort((a, b) => a - b), C = Math.max(1, palette.length), H = ceilLog(C), L = Math.max(1, Math.floor(Math.log2(n)) + 1);
    const maxNode = 4 * requests.length * (H + 1) + 5, sourceMaxNode = 4 * requests.length * (ceilLog(SOURCE_C) + 1) + 5;
    const shapeParent = Array(n + 1).fill(0), children = Array.from({ length: n + 1 }, () => []), order = [1];
    for (let head = 0; head < order.length; head++) for (const v of adj[order[head]]) if (v !== shapeParent[order[head]]) { shapeParent[v] = order[head]; children[order[head]].push(v); order.push(v); }
    const pos = hierarchyLayout([1], (u) => children[u], { w: 480, h: 280, padX: 32, padY: 94, gapY: 66, minGapY: 66, minLeafSpan: 44, bottomPad: 48 });
    const depth = Array(n + 1).fill(null), up = Array.from({ length: n + 1 }, () => Array(L).fill(0)), upReady = up.map((row) => row.map(() => false)); depth[0] = 0;
    const roots = Array(n + 1).fill(0), consumedBy = Array(n + 1).fill(0), answers = Array(n + 1).fill(null), savedCounts = Array(n + 1).fill(null);
    const diff = Array.from({ length: n + 1 }, () => Array(palette.length).fill(0)), queryAnswers = Array(requests.length).fill(null);
    const pool = [{ lo: 0, hi: 0, ls: 0, rs: 0, mx: 0, best: 0 }], retired = new Set(), updateStack = [], mergeStack = [], solveStack = [];
    let part = 1, reqIndex = -1, editIndex = -1, focusOwner = 1, cursor = null, allocationAtMerge = null, mergeCalls = 0;
    let view = { a: 0, b: 0, l: 1, r: C, titleA: "空权值树", titleB: "空权值树" };
    const pair = (a, b, l, r, titleA, titleB) => { view = { a, b, l, r, titleA, titleB }; };
    const mk = (phase, note, event = null, done = false, result = null) => ({
      n, edges, requests, palette, C, H, L, maxNode, sourceMaxNode, pos, treeHeight: pos.requiredHeight, part, phase, note, event, done, result,
      depth: depth.slice(), up: up.map((r) => r.slice()), upReady: upReady.map((r) => r.slice()), roots: roots.slice(), consumedBy: consumedBy.slice(), answers: answers.slice(),
      savedCounts: savedCounts.map((r) => r ? r.slice() : null), diff: diff.map((r) => r.slice()), queryAnswers: queryAnswers.slice(), pool: pool.map((p) => ({ ...p })), retired: [...retired],
      updateStack: updateStack.map((f) => ({ ...f })), mergeStack: mergeStack.map((f) => ({ ...f })), solveStack: solveStack.slice(),
      busy: [...new Set([...updateStack.map((f) => f.p), ...mergeStack.filter((f) => f.a && f.b && f.l < f.r).flatMap((f) => [f.a, f.b])])].filter(Boolean),
      view: { ...view }, cursor: cursor ? { ...cursor } : null, reqIndex, editIndex, focusOwner, allocationAtMerge, mergeCalls,
    });
    const pushup = (p) => {
      const a = pool[pool[p].ls], b = pool[pool[p].rs], chosen = a.mx < b.mx ? b : a;
      pool[p].mx = chosen.mx; pool[p].best = chosen.best;
    };
    const readCounts = (p) => {
      const values = Array(palette.length).fill(0);
      function walk(x) { if (!x) return; const node = pool[x]; if (node.lo === node.hi) values[node.lo - 1] = node.mx; else { walk(node.ls); walk(node.rs); } }
      walk(p); return values;
    };
    yield mk("init", `先构建 LCA。演示类型值域大小 ${palette.length || "0（保留空区间）"}，池预算 4m(H+1)+5=${maxNode}；源码 C=100000 的同 m 预算为 ${sourceMaxNode}，两者不可混算。`);
    function* build(u, p) {
      depth[u] = p ? depth[p] + 1 : 0; up[u][0] = p; upReady[u][0] = true; focusOwner = u;
      yield mk("lca-enter", `进入原树节点 ${u}：深度 ${depth[u]}，直接父亲 fa[${u}][0]=${p}。`, { u });
      for (let j = 1; j < L; j++) {
        const mid = up[u][j - 1]; up[u][j] = up[mid][j - 1]; upReady[u][j] = true;
        yield mk("lca-build", `fa[${u}][${j}]=fa[fa[${u}][${j - 1}]][${j - 1}]=fa[${mid}][${j - 1}]=${up[u][j]}；两段半长跳构成 2^${j} 祖先。`, { u, j, mid });
      }
      for (const v of children[u]) yield* build(v, u);
    }
    yield* build(1, 0);
    yield mk("lca-ready", `LCA 预处理完成，网页显示所需的 ${L} 层（源码 J=20 的其余层为 0）；还没有写入差分或分配池节点。`);
    part = 2;
    function* lca(x, y) {
      let u = x, v = y; cursor = { u, v };
      yield mk("lca-start", `查询 LCA(${x},${y})，先对齐深度，再同时向上找分叉。`, { x, y });
      if (depth[u] < depth[v]) {
        [u, v] = [v, u]; cursor = { u, v };
        yield mk("lca-swap", `交换端点，使 ${u} 为较深节点。`, { u, v });
      }
      const distance = depth[u] - depth[v];
      for (let j = 0; j < L; j++) if (Math.floor(distance / 2 ** j) % 2) {
        const from = u; u = up[u][j]; cursor = { u, v };
        yield mk("lca-lift", `${from} 向上跳 2^${j}=${2 ** j} 层到 ${u}，对齐两端深度。`, { from, to: u, j });
      }
      if (u !== v) {
        for (let j = L - 1; j >= 0; j--) {
          if (up[u][j] !== up[v][j]) {
            const fromU = u, fromV = v; u = up[u][j]; v = up[v][j]; cursor = { u, v };
            yield mk("lca-jump", `第 ${j} 层祖先不同：${fromU}→${u}，${fromV}→${v}，两端同时跳。`, { fromU, fromV, u, v, j });
          } else yield mk("lca-hold", `第 ${j} 层祖先同为 ${up[u][j]}，不能跳过 LCA，本层保持 ${u}、${v}。`, { u, v, j });
        }
        u = up[u][0];
      }
      cursor = { u, v: u }; queryAnswers[reqIndex] = u;
      yield mk("lca-answer", `LCA(${x},${y})=${u}，它的父亲是 ${up[u][0]}。`, { x, y, lca: u });
      return u;
    }
    function* update(p, l, r, key, delta, owner, parent = 0, side = "") {
      const frame = { p, l, r }; updateStack.push(frame);
      if (!p) {
        p = pool.length; frame.p = p;
        if (p > maxNode) throw new Error("动态节点池超过证明的预算。");
        pool.push({ lo: l, hi: r, ls: 0, rs: 0, mx: 0, best: 0 });
        if (parent) pool[parent][side] = p; else roots[owner] = p;
        pair(p, 0, l, r, `节点 ${owner}：新建 / 当前区间`, "空树 #0（不占新槽）");
        yield mk("update-new", `为节点 ${owner} 的类型区间 [${l},${r}] 新建 #${p}；累计分配 ${p}，不是预建整棵满树。`, { p, owner, l, r });
      }
      if (l === r) {
        const old = pool[p].mx; pool[p].mx += delta; pool[p].best = l; diff[owner][key - 1] += delta; updateStack.pop();
        pair(p, 0, l, r, `类型 ${palette[key - 1]} 的叶子`, "空树 #0");
        yield mk("update-leaf", `叶 #${p} 的类型 ${palette[key - 1]}：差分 ${old}${delta > 0 ? "+" : ""}${delta}=${pool[p].mx}。负数是合法中间差分，不在此时回答原树节点。`, { p, owner, key, delta, old });
        return p;
      }
      const mid = Math.floor((l + r) / 2), dir = key <= mid ? "ls" : "rs";
      pair(p, 0, l, r, `节点 ${owner}：沿类型秩 ${key} 下降`, "空树 #0");
      yield mk("update-descend", `在 #${p} 区间 [${l},${r}]，类型秩 ${key} 落入${dir === "ls" ? "左" : "右"}半，只有该方向需要修改。`, { p, owner, key, dir });
      pool[p][dir] = yield* update(pool[p][dir], dir === "ls" ? l : mid + 1, dir === "ls" ? mid : r, key, delta, owner, p, dir);
      pushup(p); updateStack.pop(); pair(p, 0, l, r, `节点 ${owner}：回拉后的区间`, "空树 #0");
      yield mk("update-pull", `回拉 #${p}：从左右最大值选较大者，相等选左；当前 mx=${pool[p].mx}。祖先尚待回拉时不把其旧 mx 当成已提交结果。`, { p, owner });
      return p;
    }
    for (reqIndex = 0; reqIndex < requests.length; reqIndex++) {
      const { x, y, z } = requests[reqIndex], key = palette.indexOf(z) + 1;
      cursor = null; editIndex = -1;
      yield mk("request-start", `第 ${reqIndex + 1} 次发放：路径 ${x}—${y} 上每点增加一袋类型 ${z}；先查询 LCA。`, { x, y, z });
      const t = yield* lca(x, y), marks = [{ owner: x, delta: 1 }, { owner: y, delta: 1 }, { owner: t, delta: -1 }, { owner: up[t][0], delta: -1 }];
      cursor = null;
      yield mk("diff-plan", `四点差分：${x}(+1)、${y}(+1)、LCA=${t}(-1)、其父 ${up[t][0]}(-1)。重复位置仍分别执行；虚拟 0 也写入，但从不并入原树。`, { t, parent: up[t][0] });
      for (editIndex = 0; editIndex < marks.length; editIndex++) {
        const { owner, delta } = marks[editIndex]; focusOwner = owner;
        pair(roots[owner], 0, 1, C, `节点 ${owner} 的权值树`, "空树 #0");
        yield mk("update-start", `第 ${editIndex + 1}/4 个标记：在 ${owner === 0 ? "虚拟节点 0" : `节点 ${owner}`} 上给类型 ${z} 写入 ${delta > 0 ? "+1" : "-1"}。`, { owner, key, delta });
        roots[owner] = yield* update(roots[owner], 1, C, key, delta, owner);
        pair(roots[owner], 0, 1, C, `节点 ${owner}：提交后的根`, "空树 #0");
        yield mk("update-done", `该次差分已从叶子回拉至 rt[${owner}]=#${roots[owner]}；当前仍是局部差分，不是最终粮食次数。`, { owner, key, delta });
      }
    }
    reqIndex = -1; editIndex = -1; focusOwner = 1; allocationAtMerge = pool.length - 1;
    pair(roots[1], roots[0], 1, C, "rt[1]：原树根的局部差分", "rt[0]：虚拟父亲，不并入原树");
    yield mk("diff-complete", `四点差分全部完成，实际共开 ${allocationAtMerge} 个节点。随后只原地合并，开点计数不会再增长，也不会因结构消耗而减少。`);
    part = 3;
    function* merge(a, b, l, r) {
      mergeCalls++; mergeStack.push({ a, b, l, r }); pair(a, b, l, r, `目标 A：#${a}，秩 [${l},${r}]`, `来源 B：#${b}，同一区间`);
      yield mk("merge-enter", `合并同区间 [${l},${r}] 的 A=#${a} 与 B=#${b}。`, { a, b, l, r });
      if (!a || !b) {
        const result = a || b;
        yield mk("merge-adopt", `至少一侧为空，直接返回 #${result}，不扫描叶子、不复制、不分配；若两侧都空则仍为 #0。`, { a, b, result, l, r });
        mergeStack.pop(); return result;
      }
      if (l === r) {
        const oldA = pool[a].mx, oldB = pool[b].mx; pool[a].mx += pool[b].mx; pool[a].best = l;
        if (retired.has(b)) throw new Error("源结构节点被重复消费。");
        retired.add(b); mergeStack.pop();
        yield mk("merge-leaf", `类型 ${palette[l - 1]} 的同色叶合并：${oldA}+(${oldB})=${pool[a].mx}，保留 #${a}，#${b} 结构被消费但池槽不归还。`, { a, b, oldA, oldB, l, r });
        return a;
      }
      yield mk("merge-split", "两侧均非空且还未到叶子：分别合并对应的左半和右半，不把整棵源树逐叶重新插入。", { a, b, l, r });
      const mid = Math.floor((l + r) / 2);
      pool[a].ls = yield* merge(pool[a].ls, pool[b].ls, l, mid);
      pair(a, b, l, r, `目标 A：#${a}（等待右半）`, `来源 B：#${b}（部分已消费）`);
      yield mk("merge-attach", `左半结果接回 ls[#${a}]=#${pool[a].ls}；接着处理右半，当前父区间尚未回拉。`, { a, b, side: "ls", l, r });
      pool[a].rs = yield* merge(pool[a].rs, pool[b].rs, mid + 1, r);
      pushup(a);
      if (retired.has(b)) throw new Error("源结构节点被重复消费。");
      retired.add(b); mergeStack.pop(); pair(a, b, l, r, `目标 A：#${a}（本区间已回拉）`, `来源 B：#${b}（结构已消费）`);
      yield mk("merge-pull", `左右结果均接回，pushup #${a}：mx=${pool[a].mx}；并列取左。源节点 #${b} 不再拥有独立结构，分配计数保持 ${pool.length - 1}。`, { a, b, l, r });
      return a;
    }
    function* solve(u) {
      solveStack.push(u); focusOwner = u; pair(roots[u], 0, 1, C, `rt[${u}]：当前差分树`, "空树 #0");
      yield mk("solve-enter", `后序处理原树节点 ${u}：必须先完成各孩子、保存孩子答案，再把其权值树合进来。`, { u });
      for (const v of children[u]) {
        yield* solve(v); focusOwner = u; consumedBy[v] = u;
        pair(roots[u], roots[v], 1, C, `父节点 ${u} 的目标树`, `孩子 ${v} 的来源树`);
        yield mk("merge-start", `孩子 ${v} 的答案 ${answers[v]} 已冻结；开始将 rt[${v}]=#${roots[v]} 交给 ${u}。从此旧根只作来源，不是独立可查询版本。`, { u, v, a: roots[u], b: roots[v] });
        roots[u] = yield* merge(roots[u], roots[v], 1, C);
        pair(roots[u], 0, 1, C, `rt[${u}]：合并结果`, "来源已消费，不再独立查询");
        yield mk("merge-done", `已把 ${v} 的子树差分合入 ${u}；孩子旧根标记已消费，已保存答案保持 ${answers[v]}。虚拟 rt[0] 始终不参与。`, { u, v });
      }
      const values = readCounts(roots[u]), root = pool[roots[u]];
      if (values.some((x) => x < 0)) throw new Error("完整子树合并后不应有负的粮食次数。");
      answers[u] = root.mx === 0 ? 0 : palette[root.best - 1]; savedCounts[u] = values;
      yield mk("answer", `T(${u}) 的差分已经全部汇总：${root.mx === 0 ? "没有粮食，输出 0" : `最大次数 ${root.mx}，取最小类型 ${answers[u]}`}。现在保存答案，随后父层可能原地改写其树。`, { u, answer: answers[u], max: root.mx });
      solveStack.pop();
    }
    yield* solve(1); focusOwner = 1;
    yield mk("complete", `全部节点答案已保存。动态开点 ${pool.length - 1}，合并阶段新增 0；结构消费 ${retired.size} 个源节点不等于释放池内存。`, null, true,
      `P4556 输出（依次对应节点 1..${n}）：\n${answers.slice(1).join("\n")}`);
  },

  render(s, stage) {
    stage.clear(); stage.setWidth(960); stage.setHeight(s.treeHeight);
    stage.caption(`线段树合并 · ${["", "① LCA 预处理", "② LCA / 四点差分", "③ 后序原地合并"][s.part]} · ${PHASES[s.phase]}`);
    drawWrappedText(stage, "上：原树（标签为 rt 池号，× 表示已消费）；下：当前递归区间的权值树，不是历史版本", 30, 51, { maxWidth: 896, baseSize: 11, conservative: true });
    for (const { u, v } of s.edges) { const a = s.pos.get(u), b = s.pos.get(v); el("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: "#cbd5e1", "stroke-width": 1.5 }, stage.root); }
    for (const [u, p] of s.pos) {
      const active = s.focusOwner === u || s.cursor && [s.cursor.u, s.cursor.v].includes(u), color = active ? "#d97706" : s.consumedBy[u] ? "#94a3b8" : s.depth[u] !== null ? "#2563eb" : "#cbd5e1";
      el("circle", { cx: p.x, cy: p.y, r: 16, fill: active ? "#fef3c7" : "#fff", stroke: color, "stroke-width": active ? 2.5 : 1.5 }, stage.root);
      el("text", { x: p.x, y: p.y + 1, "text-anchor": "middle", "dominant-baseline": "middle", fill: color, "font-size": 12, "font-weight": 700 }, stage.root).textContent = u;
      el("rect", { x: p.x - 25, y: p.y + 21, width: 50, height: 15, fill: "#fff", opacity: 0.96 }, stage.root);
      el("text", { x: p.x, y: p.y + 32, "text-anchor": "middle", fill: color, ...fitText(`#${s.roots[u]}${s.consumedBy[u] ? "×" : ""}`, 50, { baseSize: 10, pad: 2 }).attrs }, stage.root).textContent = `#${s.roots[u]}${s.consumedBy[u] ? "×" : ""}`;
    }
    let py = 95;
    const text = (t, opt = {}) => { py += drawWrappedText(stage, t, 530, py, { maxWidth: 394, baseSize: 11, lineHeight: 17, conservative: true, ...opt }).height + 9; };
    text(`实际开点：${s.pool.length - 1} / 演示预算 ${s.maxNode}`, { weight: 700, fill: "#15803d" });
    text(`演示 C=${s.C}，H=${s.H}；4m(H+1)+5。源码 C=100000、H=17，同 m 预算 ${s.sourceMaxNode}。`);
    text(`结构已消费 ${s.retired.length} 个源节点；池槽不释放，merge 不开点。`, { fill: "#7e22ce" });
    if (s.reqIndex >= 0 && s.reqIndex < s.requests.length) {
      const q = s.requests[s.reqIndex], t = s.queryAnswers[s.reqIndex];
      text(`发放 ${s.reqIndex + 1}/${s.requests.length}：${q.x}—${q.y}，类型 ${q.z}`);
      if (t !== null) text(`四点：${q.x}(+1)、${q.y}(+1)、${t}(-1)、${s.up[t][0]}(-1)；${s.editIndex >= 0 && s.editIndex < 4 ? `当前第 ${s.editIndex + 1} 项` : "尚未开始 / 已提交"}`);
    }
    if (s.focusOwner === 0) text("当前写入虚拟 0：它不在原树上，其树不参与最后合并。", { fill: "#b45309" });
    if (s.cursor) text(`LCA 查询端点：${s.cursor.u}、${s.cursor.v}`);
    if (s.updateStack.length) text(`修改链：${s.updateStack.map((f) => `#${f.p}[${f.l},${f.r}]`).join(" → ")}`);
    if (s.mergeStack.length) text(`合并链：${s.mergeStack.map((f) => `(${f.a},${f.b})[${f.l},${f.r}]`).join(" → ")}`);
    if (s.solveStack.length) text(`原树后序调用栈：${s.solveStack.join(" → ")}`);
    let y = Math.max(s.treeHeight, py) + 22;
    y += drawWrappedText(stage, s.note, 32, y, { maxWidth: 890, baseSize: 12, lineHeight: 18, conservative: true, fill: "#334155" }).height + 18;
    const showLca = s.part === 1 || s.phase.startsWith("lca-");
    if (showLca) {
      drawGrid(stage, { x: 28, y, rows: s.L + 1, cols: s.n, rowW: 120, cellW: 72, cellH: 28,
        rowLabel: (r) => r === 0 ? "depth" : `fa[u][${r - 1}]`, colLabel: (i) => String(i + 1),
        get: (r, i) => r === 0 ? s.depth[i + 1] ?? "—" : s.upReady[i + 1][r - 1] ? s.up[i + 1][r - 1] : "—",
        role: (_r, i) => s.cursor && [s.cursor.u, s.cursor.v].includes(i + 1) || s.event?.u === i + 1 ? "mark" : "base" });
      y += (s.L + 1) * 28 + 48;
    } else {
      const a = drawValueTree(stage, s, s.view.a, s.view.l, s.view.r, 32, y, 432, s.view.titleA);
      const b = drawValueTree(stage, s, s.view.b, s.view.l, s.view.r, 496, y, 432, s.view.titleB);
      y = Math.max(a, b) + 16;
      y += drawWrappedText(stage, "#0 不占新节点；[l,r] 为离散类型秩。灰色源结构不可当独立版本查；“待回拉”不冒充已提交 mx。", 32, y, { maxWidth: 890, baseSize: 10.5, conservative: true }).height + 12;
      if (s.palette.length) {
        drawGrid(stage, { x: 28, y, rows: 2, cols: s.palette.length, rowW: 136, cellW: 90, cellH: 28,
          rowLabel: (r) => r === 0 ? `原差分 D[${s.focusOwner}]` : `已存 T[${s.focusOwner}]`, colLabel: (i) => `${i + 1}→${s.palette[i]}`,
          get: (r, i) => r === 0 ? s.diff[s.focusOwner][i] : s.savedCounts[s.focusOwner]?.[i] ?? "待完成",
          role: (r, i) => r === 0 && s.diff[s.focusOwner][i] < 0 ? "mark" : r === 1 && s.savedCounts[s.focusOwner] ? "update" : "base" });
        y += 2 * 28 + 48;
      }
    }
    drawGrid(stage, { x: 28, y, rows: 2, cols: s.n, rowW: 120, cellW: 72, cellH: 28,
      rowLabel: (r) => r === 0 ? "rt（× 已消费）" : "答案（已冻结）", colLabel: (i) => String(i + 1),
      get: (r, i) => r === 0 ? `#${s.roots[i + 1]}${s.consumedBy[i + 1] ? "×" : ""}` : s.answers[i + 1] ?? "待求",
      role: (r, i) => r === 0 && s.consumedBy[i + 1] ? "dim" : r === 1 && s.answers[i + 1] !== null ? "update" : "base" });
    stage.setHeight(y + 2 * 28 + 56);
  },
};

function sortedPair(a, b) { return a < b ? `${a}:${b}` : `${b}:${a}`; }
