// 与 SCC_VBCC 源码一致：树边 / 向祖先的回边入边栈，回溯时同时判割点、弹出点双。
import { drawArray, drawGrid, drawWrappedText } from "../core/scenes.js";
import { circularLayout } from "../core/layout.js";
import { renderGraph } from "../core/graph.js";
import { createBlockCutMode, BLOCK_CUT_PRINCIPLE } from "./block-cut-tree.js";

const MAX_N = 12;
const PHASE_LABELS = {
  init: "初始化", "dfs-root": "新连通块", "tree-push": "树边压入边栈", "dfs-enter": "递归访问孩子",
  "parent-edge": "只跳过父边", "back-edge": "返祖边入栈 / 更新 low", "skip-visited": "跳过已处理方向",
  backtrack: "子树回溯", "cut-check": "分量闭合 / 非根割点判据", "root-check": "根节点判定",
  "vbcc-start": "开始提取点双", "vbcc-pop": "弹边并去重点", "vbcc-complete": "点双闭合",
  isolated: "孤立点单独成块", complete: "完成", "tarjan-ready": "前置割点与点双完成",
};
const edgeText = ({ u, v, idx }) => `#${idx + 1} ${u}-${v}`;
const setText = (vertices) => `{${vertices.join(", ")}}`;

const cutPoint = {
  id: "cut-point",
  name: "Tarjan-割点/点双连通分量/圆方树",
  category: "图论",
  codeFile: "图论/Tarjan求割点与点双连通分量以及构建圆方树.cpp",
  summary: "一次 Tarjan DFS 同时求割点与点双连通分量：low 判据定位分界，边栈提取分量。",
  principle: `删除顶点及其关联边后，若图的连通分量数增加，这个顶点就是<b>割点</b>。本模板采用 P8435 的点双定义：<b>极大的、连通且不存在割点的子图</b>；因此一条桥的两个端点也构成一个二点分量，孤立点自成一个分量。不同点双可共享割点，并非把顶点不重不漏地划分成集合；它与删去所有桥得到的边双不同。
<ul>
<li><b>DFS 与 low</b>：$dfn[u]$ 是首次访问时间戳；$low[u]$ 是从 $u$ 的 DFS 子树沿树边向下、再至多经过一条非父返祖边可到达的最小时间戳（也含自身）。树边 $u\\to v$ 返回时更新 $low[u]\\leftarrow\\min(low[u],low[v])$；指向祖先 $w$ 的回边用 $dfn[w]$ 更新。只跳过父<b>边编号</b>，不能忽略通向父节点的其它重边。</li>
<li><b>非根割点与点双的同一个分界</b>：孩子返回后，若 $low[v]\\ge dfn[u]$，$v$ 的子树不能绕过 $u$ 到达更早祖先；非根 $u$ 因而是割点，同时这里闭合一个点双。若 $low[v]&lt;dfn[u]$，仍能回到更早祖先，此时保留边栈，等待更高层的分界。注意不是求桥的严格不等式 $low[v]&gt;dfn[u]$。</li>
<li><b>边栈提取点双</b>：沿未访问的孩子递归前将树边 $(u,v)$ 入栈；只把指向祖先的非父回边入栈，同一无向边不会因反向扫描再入栈。满足闭合判据时，从栈顶逐条弹出，直到弹出树边 $(u,v)$；所有弹出边的端点构成该点双。源码用 $vis[x]$ 记录最近加入的分量编号，在同一分量内去重，但不阻止割点再次加入其它分量。</li>
<li><b>根、孤立点与多连通块</b>：根的每棵子树都可触发点双提取，但根只有在 DFS 孩子数 $\\ge2$ 时才是割点。遍历所有未访问点分别建 DFS 树；邻接表为空的根单独输出。与源码 $add$ 一致，自环忽略，重边保留；仅有自环的点仍按孤立点处理。</li>
<li><b>复杂度口径</b>：邻接表扫描、每条有效边的一次入栈/出栈、带分量编号的去重，总时间为 $O(n+m)$；图、边栈、递归调用栈及点双结果总空间为 $O(n+m)$。顶点会跨分量重复，但端点加入总量仍为 $O(n+m)$；查询已标记的 $isCut(u)$ 为 $O(1)$，$getCuts()$ 扫描 $O(n)$，源码按值返回全部点双还需复制其总大小。这里不计网页历史快照与 SVG 布局成本。</li>
</ul>`,
  boundsNote: `n：1 ≤ n ≤ ${MAX_N}；每行 <code>u v</code>，无向无权，输入边数 ≤ 20。支持不连通图、重边；自环按源码忽略，孤立点自成点双。边栈编号按忽略自环后的输入顺序。`,
  inputs: [
    { type: "number", id: "n", label: "节点数 n", min: 1, max: MAX_N, value: 6 },
    { type: "textarea", id: "edges", label: "无向边（每行 u v）", rows: 6, value: "1 2\n1 3\n2 3\n3 4\n4 5\n4 6", hint: "允许不连通图；重边保留，自环忽略" },
  ],
  problems: [
    { name: "洛谷 P3388 · 割点", url: "https://www.luogu.com.cn/problem/P3388", tpl: true, desc: "同一次 DFS 标记割点；输出 getCuts() 的递增编号。", submissionUrl: "https://www.luogu.com.cn/record/304827260" },
    { name: "洛谷 P8435 · 点双连通分量", url: "https://www.luogu.com.cn/problem/P8435", tpl: true, desc: "源码 solve 对应题：用边栈与分量编号去重，输出每个点双的顶点。", submissionUrl: "https://www.luogu.com.cn/record/304862169" },
    { name: "洛谷 P3225 · 矿场搭建", url: "https://www.luogu.com.cn/problem/P3225", tpl: false, desc: "源码注释扩展：利用点双与割点的结构关系统计出口数和方案数；还需分类讨论与组合计数，不是直接输出点双。" },
    { name: "洛谷 P4630 · 铁人两项", url: "https://www.luogu.com.cn/problem/P4630", tpl: true, submissionUrl: "https://www.luogu.com.cn/record/307554432", desc: "切换圆方树例题模式：先求点双并建圆方森林，圆点 −1/方点大小赋权，逐树 BFS 统计圆点数，再贡献 DP 并乘 2 求有序三元组。" },
  ],
  recommended: [],
  parse(raw) {
    const n = Number(raw.n);
    if (!Number.isInteger(n) || n < 1 || n > MAX_N) return { ok: false, error: `n 必须是 1~${MAX_N} 的整数。` };
    const edges = [];
    let count = 0, ignoredLoops = 0;
    for (const line of String(raw.edges || "").split(/\n/).map((x) => x.trim()).filter(Boolean)) {
      const p = line.split(/\s+/).map(Number);
      if (p.length !== 2 || p.some((value) => !Number.isSafeInteger(value))) return { ok: false, error: `边格式应为两个安全整数 "u v"：${line}` };
      if (p[0] < 1 || p[0] > n || p[1] < 1 || p[1] > n) return { ok: false, error: `节点编号非法：${line}` };
      count++;
      if (p[0] === p[1]) ignoredLoops++;
      else edges.push({ u: p[0], v: p[1] });
    }
    if (count > 20) return { ok: false, error: "边数过多（含自环 ≤20）。" };
    return { ok: true, value: { n, edges, ignoredLoops } };
  },
  randomExample() {
    const n = 6, edges = [];
    for (let i = 1; i <= n; i++) for (let j = i + 1; j <= n; j++) if (Math.random() < 0.3) edges.push(`${i} ${j}`);
    return { n, edges: edges.join("\n") };
  },
  teachingExample() {
    return { n: 8, edges: "1 2\n2 3\n3 1\n1 4\n4 5\n5 6\n6 4\n4 5\n7 8" };
  },
  *run({ n, edges, ignoredLoops = 0 }) {
    const pos = circularLayout(n, { cx: 290, cy: 222, r: 140, h: 420, padY: 42 });
    const adj = Array.from({ length: n + 1 }, () => []);
    edges.forEach((e, idx) => { adj[e.u].push({ v: e.v, idx }); adj[e.v].push({ v: e.u, idx }); });
    const dfn = Array(n + 1).fill(0), low = Array(n + 1).fill(0), cut = Array(n + 1).fill(false);
    const parent = Array(n + 1).fill(0), parentEdge = Array(n + 1).fill(-1), childCount = Array(n + 1).fill(0);
    const stack = [], edgeStack = [], edgeKinds = Array(edges.length).fill("unseen"), components = [], vis = Array(n + 1).fill(0);
    let tim = 0, dfsRoot = 0, pending = null, focusEdges = [];
    const mk = (phase, note, roles = {}, activeEdge = -1, event = null, done = false, result = null) => {
      const nodeLabels = {}, nodeRoles = { ...roles }, memberships = Array.from({ length: n + 1 }, () => []);
      for (let u = 1; u <= n; u++) {
        if (dfn[u]) nodeLabels[u] = `d=${dfn[u]} l=${low[u]}`;
        if (cut[u]) nodeRoles[u] = "result";
      }
      components.forEach((c, i) => c.vertices.forEach((u) => memberships[u].push(i + 1)));
      const edgeRoles = Object.fromEntries(edgeKinds.map((kind, i) => [i, kind === "tree" ? "update" : kind === "back" ? "mark" : "base"]));
      for (const i of focusEdges) edgeRoles[i] = "query";
      if (activeEdge >= 0) edgeRoles[activeEdge] = "query";
      return { n, pos, edges, ignoredLoops, directed: false, nodeRoles, edgeRoles, nodeLabels, phase, note, done, result,
        dfn: dfn.slice(), low: low.slice(), cut: cut.slice(), parent: parent.slice(), parentEdge: parentEdge.slice(), childCount: childCount.slice(),
        stack: stack.slice(), edgeStack: edgeStack.map((e) => ({ ...e })), edgeKinds: edgeKinds.slice(), vis: vis.slice(), memberships,
        components: components.map((c) => ({ vertices: c.vertices.slice(), edges: c.edges.slice() })),
        pending: pending ? { ...pending, vertices: pending.vertices.slice(), edges: pending.edges.slice() } : null,
        focusEdges: focusEdges.slice(), activeEdge, dfsRoot, event };
    };
    yield mk("init", `一次 DFS 同时求割点和点双；调用栈保存顶点，边栈保存尚未归入点双的边。${ignoredLoops ? `已按源码 add 忽略 ${ignoredLoops} 条自环。` : ""}`);
    function* dfs(u, fa) {
      dfn[u] = low[u] = ++tim; stack.push(u);
      yield mk(fa < 0 ? "dfs-root" : "dfs-enter", `${fa < 0 ? "新连通块的根" : "递归进入"} ${u}：dfn=low=${tim}。`, { [u]: "active" }, fa, { parent: parent[u], child: u });
      for (const { v: to, idx } of adj[u]) {
        focusEdges = [];
        if (idx === fa) {
          yield mk("parent-edge", `跳过父边 #${idx + 1}（${u}-${to}）这一条的反向；其它通向父节点的重边仍须处理。`, { [u]: "active" }, idx);
        } else if (!dfn[to]) {
          parent[to] = u; parentEdge[to] = idx; childCount[u]++; edgeKinds[idx] = "tree";
          edgeStack.push({ u, v: to, idx });
          yield mk("tree-push", `树边 ${u}-${to} 先压入边栈，再递归；${u} 的 DFS 孩子数变为 ${childCount[u]}。`, { [u]: "active", [to]: "query" }, idx, { u, to, edge: idx });
          yield* dfs(to, idx);
          const old = low[u]; low[u] = Math.min(low[u], low[to]); focusEdges = [];
          yield mk("backtrack", `孩子 ${to} 返回：low[${u}]=min(${old}, low[${to}]=${low[to]})=${low[u]}。`, { [u]: "active", [to]: "mark" }, idx, { child: to, parent: u, old, value: low[u] });
          const separates = low[to] >= dfn[u];
          if (separates && fa >= 0) cut[u] = true;
          yield mk("cut-check", `low[${to}]=${low[to]} ${separates ? "≥" : "<"} dfn[${u}]=${dfn[u]}：${separates ? `闭合一个点双；${fa < 0 ? "根是否为割点仍须看 DFS 孩子总数" : `非根 ${u} 是割点`}` : "尚可回到更早祖先，边留栈中，本次不提取点双"}。`, { [u]: "active", [to]: "query" }, idx, { u, child: to, separates, root: fa < 0 });
          if (separates) {
            const id = components.length + 1;
            pending = { id, separator: u, child: to, stopEdge: idx, vertices: [], edges: [] };
            yield mk("vbcc-start", `开始提取 B${id}：从栈顶向下弹边，直到树边 #${idx + 1}（${u}-${to}）；用 vis=分量编号去重端点。`, { [u]: "active" }, idx, { id, u, child: to, stopEdge: idx });
            let edge;
            do {
              edge = edgeStack.pop(); pending.edges.push(edge.idx); focusEdges = pending.edges.slice();
              const added = [];
              for (const x of [edge.u, edge.v]) if (vis[x] !== id) { vis[x] = id; pending.vertices.push(x); added.push(x); }
              yield mk("vbcc-pop", `弹出 ${edgeText(edge)}；${added.length ? `将 ${added.join("、")} 加入 B${id}` : "两端在本分量内均已记录，不重复加入"}。${edge.idx === idx ? "已弹到边界树边，本分量提取完毕。" : "尚未到边界树边，继续弹栈。"}`, Object.fromEntries(pending.vertices.map((x) => [x, "query"])), edge.idx, { id, edge: edge.idx, u: edge.u, v: edge.v, added, stopEdge: idx });
            } while (edge.idx !== idx);
            components.push({ vertices: pending.vertices.slice(), edges: pending.edges.slice() }); pending = null;
            yield mk("vbcc-complete", `B${id} = ${setText(components.at(-1).vertices)} 已完成；分隔点 ${u} 不会被全局删除，后续仍可属于另一个点双。`, { [u]: "active" }, -1, { id });
          }
        } else if (dfn[to] < dfn[u]) {
          edgeKinds[idx] = "back"; edgeStack.push({ u, v: to, idx });
          const old = low[u]; low[u] = Math.min(low[u], dfn[to]);
          yield mk("back-edge", `非父返祖边 ${u}-${to} 压入边栈：low[${u}]=min(${old}, dfn[${to}]=${dfn[to]})=${low[u]}。`, { [u]: "active", [to]: "mark" }, idx, { u, to, old, value: low[u], edge: idx });
        } else {
          yield mk("skip-visited", `${u}-${to} 指向已访问后代，这条无向边的另一方向已经处理，不再入栈。`, { [u]: "active" }, idx);
        }
      }
      if (fa < 0) {
        cut[u] = childCount[u] >= 2;
        yield mk("root-check", `根 ${u} 有 ${childCount[u]} 棵 DFS 子树：${cut[u] ? "至少两棵，是割点" : "不足两棵，不是割点"}；根的点双提取不受这个特殊判据影响。`, { [u]: "mark" }, -1, { u, childCount: childCount[u], isCut: cut[u] });
      }
      stack.pop();
    }
    for (let root = 1; root <= n; root++) if (!dfn[root]) {
      dfsRoot = root; focusEdges = [];
      yield* dfs(root, -1);
      if (!adj[root].length) {
        const id = components.length + 1;
        components.push({ vertices: [root], edges: [] });
        yield mk("isolated", `孤立点 ${root} 单独构成 B${id}；没有边可入栈，也不是割点。`, { [root]: "query" }, -1, { id, u: root });
      }
    }
    const cuts = Array.from({ length: n }, (_, i) => i + 1).filter((u) => cut[u]);
    const result = [cuts.length ? `割点：${cuts.join("、")}` : "无割点", `点双连通分量：${components.length} 个`,
      ...components.map((c, i) => `B${i + 1}：${setText(c.vertices)}`),
      "割点可属于多个点双；桥的两端成块，孤立点单独成块。",
      ...(ignoredLoops ? [`按源码忽略自环：${ignoredLoops} 条。`] : [])].join("\n");
    focusEdges = [];
    yield mk("complete", "所有连通块处理完成：调用栈、边栈均已清空；割点与点双均来自同一次 DFS。", {}, -1, null, true, result);
  },
  render(snap, stage) {
    stage.setWidth(960); stage.setHeight(420);
    renderGraph(stage, snap);
    stage.caption(`${snap.contextTitle || "Tarjan 割点与点双"} · ${PHASE_LABELS[snap.phase]}`);
    drawWrappedText(stage, "绿色：树边 · 橙色：返祖边 · 紫色：当前处理 / 提取的边 · 红点：已确认割点", 44, 49, { maxWidth: 872, baseSize: 11, conservative: true });
    let leftY = 416;
    leftY += drawWrappedText(stage, `DFS 根：${snap.dfsRoot || "—"}；调用栈（底 → 顶）：${snap.stack.join(" → ") || "空"}`, 36, leftY, { maxWidth: 500, baseSize: 11, conservative: true }).height + 16;
    leftY += drawWrappedText(stage, `待归属的边栈（底 → 顶），${snap.edgeStack.length} 条；树边 / 返祖边入栈`, 36, leftY, { maxWidth: 500, baseSize: 11, conservative: true }).height + 4;
    if (snap.edgeStack.length) {
      leftY += drawArray(stage, { x: 36, y: leftY, values: snap.edgeStack, cellW: 116, cellH: 28, rowGap: 8, rightPad: 420, text: edgeText, role: (_e, i) => i === snap.edgeStack.length - 1 ? "query" : "base" }).height + 8;
    } else leftY += drawWrappedText(stage, "空（已弹出的边不会再次入栈）", 40, leftY + 10, { maxWidth: 490, baseSize: 11 }).height + 16;
    let rightY = 84;
    const text = (value, options = {}) => { rightY += drawWrappedText(stage, value, 584, rightY, { maxWidth: 334, baseSize: 11, lineHeight: 17, conservative: true, ...options }).height + 10; };
    if (snap.pending) {
      text(`正在提取 B${snap.pending.id}（尚未提交）`, { weight: 700, fill: "#7e22ce" });
      text(`边界：#${snap.pending.stopEdge + 1} ${snap.pending.separator}-${snap.pending.child}`);
      text(`已弹边：${snap.pending.edges.map((i) => `#${i + 1}`).join(", ") || "无"}`);
      text(`端点去重：${setText(snap.pending.vertices)}`);
    } else text("遇到 low[孩子] ≥ dfn[父]，从边栈弹到对应树边，形成一个点双。", { fill: "#64748b" });
    text(`已完成点双：${snap.components.length} 个`, { weight: 700, fill: "#334155" });
    if (!snap.components.length) text("尚无；不会预先显示最终分组。", { fill: "#94a3b8" });
    snap.components.forEach((c, i) => text(`B${i + 1} = ${setText(c.vertices)}`, { fill: snap.phase === "vbcc-complete" && i === snap.components.length - 1 ? "#7e22ce" : "#334155" }));
    text("注意：割点可出现在多个集合中。", { fill: "#b91c1c" });
    const shared = snap.memberships.flatMap((ids, u) => ids.length > 1 ? [`${u} → ${ids.map((id) => `B${id}`).join(" / ")}`] : []);
    if (shared.length) text(`共享顶点：${shared.join("；")}`, { fill: "#b91c1c" });
    let y = Math.max(leftY, rightY, 460) + 20;
    y += drawWrappedText(stage, snap.note, 36, y, { maxWidth: 884, baseSize: 12, lineHeight: 18, fill: "#334155", conservative: true }).height + 16;
    drawGrid(stage, { x: 32, y, rows: 6, cols: snap.n, cellW: 60, cellH: 28, rowW: 110,
      rowLabel: (i) => ["dfn", "low", "父节点", "DFS 孩子数", "是否割点", "已属点双数"][i], colLabel: (i) => `u=${i + 1}`,
      get: (row, i) => { const u = i + 1; return row === 0 ? snap.dfn[u] || "—" : row === 1 ? snap.low[u] || "—" : row === 2 ? snap.parent[u] || "根/未访" : row === 3 ? snap.childCount[u] : row === 5 ? snap.memberships[u].length : snap.cut[u] ? "是" : !snap.dfn[u] ? "—" : snap.stack.includes(u) ? "待定" : "否"; },
      role: (row, i) => row === 4 && snap.cut[i + 1] ? "result" : row === 5 && snap.memberships[i + 1].length > 1 ? "query" : snap.nodeRoles[i + 1] || "base" });
    stage.ensureHeight(y + 20 + 6 * 28 + 28);
  },
};

export default {
  ...cutPoint,
  summary: "同页切换两项演示：Tarjan 同时求割点与点双；圆方森林构建及 P4630 的 BFS / 贡献 DP 应用。",
  principle: cutPoint.principle + BLOCK_CUT_PRINCIPLE,
  modes: [{ ...cutPoint, name: "割点与点双求解" }, createBlockCutMode(cutPoint)],
};
