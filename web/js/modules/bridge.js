// Tarjan 割边 → 强连通定向 → 删桥求边双/缩点树 → 叶子配对消桥。
// 与 SCC_B 的核心思路相同；网页只接受连通无权图，每条无向边有独立编号。
import { el, drawGrid, drawChipRow, drawWrappedText } from "../core/scenes.js";
import { circularLayout, hierarchyLayout } from "../core/layout.js";
import { drawEdge, edgeCurves } from "../core/graph.js";

const MAX_N = 12, MAX_M = 20;
const COLORS = ["#dbeafe", "#dcfce7", "#fef3c7", "#f3e8ff", "#fee2e2", "#cffafe", "#ffedd5", "#e0e7ff", "#fce7f3", "#ccfbf1", "#ecfccb", "#e2e8f0"];
const KINDS = { unseen: "未分类", tree: "树边", back: "返祖边", loop: "自环" };
const DEFAULT_EDGES = "1 2\n2 3\n3 1\n4 5\n5 6\n6 4\n3 4";
const POSITIVE_EDGES = "1 2\n2 3\n1 3\n4 5\n4 6\n5 6\n2 4\n3 5";
const sourceFile = "图论/Tarjan求割边与无向图重定向强连通与边双连通分量.cpp";
const label = (stage, text, x, y, size = 12, fill = "#475569", anchor = "start") =>
  el("text", { x, y, "font-size": size, fill, "text-anchor": anchor }, stage.root).textContent = text;

function treeLayout(count, edges) {
  const adj = Array.from({ length: count + 1 }, () => []), children = Array.from({ length: count + 1 }, () => []);
  edges.forEach(({ u, v }) => { adj[u].push(v); adj[v].push(u); });
  const build = (u, p) => { for (const v of adj[u]) if (v !== p) { children[u].push(v); build(v, u); } };
  build(1, 0);
  const pos = hierarchyLayout([1], (u) => children[u], { w: 350, h: 340, padX: 26, padY: 48, bottomPad: 40, gapY: 56, minGapY: 52, minLeafSpan: 36 });
  if (pos.requiredWidth > 350) {
    // 宽星/宽分叉旋转为从左到右，叶子纵向展开；不压缩到节点重叠。
    const gapX = Math.min(70, 270 / Math.max(1, pos.maxDepth));
    const portrait = new Map([...pos].map(([u, p]) => [u, { x: 620 + p.depth * gapX, y: 112 + p.x - 26 }]));
    return { pos: portrait, height: Math.max(424, ...[...portrait.values()].map((p) => p.y + 36)) };
  }
  return { pos: new Map([...pos].map(([u, p]) => [u, { x: p.x + 580, y: p.y + 84 }])), height: pos.requiredHeight + 84 };
}

export default {
  id: "bridge", name: "Tarjan-割边与边双连通分量", category: "图论", codeFile: sourceFile,
  summary: "连通无向无权图：逐步求桥，判断并构造强连通定向，删桥划分边双、缩成桥树，再配对叶子求最少加边数。",
  principle: `本板块只接受<b>连通无向图</b>，允许重边与自环；每条输入边都有独立编号。割边（桥）是删除后使连通分量数增加的边，与“删点”的割点不同。边双连通分量按删去所有桥后的连通块定义，孤立于桥的单个点也算一个分量；它不是点双连通分量。
<ol>
<li><b>DFS 求桥</b>：$dfn[u]$ 为首次进入时间；$low[u]$ 为从 $u$ 的 DFS 子树出发，沿树边向下再至多经一条返祖边能够到达的最早时间戳（含自身）。树边 $u\\to v$ 回溯时用 $low[v]$ 更新 $low[u]$；返祖边 $u\\to w$ 用 $dfn[w]$ 更新。若 $low[v]>dfn[u]$，子树无法绕过这条树边返回父侧，所以它是桥。注意这里是严格大于，割点的非根判据才是大于等于。只能跳过同一个父边<b>编号</b>，第二条连向父节点的重边仍能降低 low；自环不可能是桥。</li>
<li><b>重定向为强连通图</b>：Robbins 定理说明，连通无向图存在强连通定向当且仅当无桥。有桥时不论朝哪边定向，总有一个方向无法跨越该割；无桥时，把 DFS 树边定向为父到子，非树边定向为后代到祖先（自环保持自环）。根能沿树边到达所有点，各子树又能通过返祖边绕回父侧，因而所有点互相可达。演示在求桥完成后才添加箭头，并分别验证从根可达所有点、所有点可达根；有桥时不把候选方向冒充可行方案。</li>
<li><b>边双划分</b>：屏蔽已确认的桥，再遍历尚未编号的点；每次遍历到的连通块就是一个边双。分量内任意两点有两条边不相交的路径，删任一单边仍连通，但不同路径可以共用点。</li>
<li><b>缩成桥树</b>：每个边双缩为一个点，内部边丢弃，每条桥只保留一条分量间无向边并给两端度数加一。若分量间存在环，环上的边就不是桥，矛盾；因此连通输入缩点后一定是树。未删桥就直接把普通连通块缩成一点，会丢掉需要的信息。</li>
<li><b>最少加边消桥</b>：缩点树只有一个点时本来无桥，答案为 $0$；否则设度为 $1$ 的叶子数为 $L$。每个叶分量都要获得新边的一个端点，而一条新边至多照顾两个叶子，故至少需要 $\\lceil L/2\\rceil$ 条。按 DFS 顺序列出叶子，将前半与相隔半圈的叶子配对，奇数时复用一个叶子，就能让每条树边被新形成的环覆盖，达到下界。演示显示配对和对应的原图端点，允许新增重边，与 P2860 一致；不是任意贪心把相邻叶子配在一起。不连通图的缩点是森林，不能不加条件套用此处公式。</li>
</ol>
<p>设 $n,m$ 为点数、输入无向边数，$b$ 为桥数。求桥、定向与双向可达验证、删桥分量、缩点及叶子配对各为 $O(n+m)$ 时间，总核心存储为 $O(n+m)$（包含最坏 $O(n)$ 递归栈）。按 P1656 要求将桥按端点排序输出另需 $O(b\\log(b+1))$；网页保存历史快照和绘图的成本不计入模板复杂度。C++ 源码支持边权，本页不提供边权输入；定向验证和加边方案是教学补充，不是源码逐句执行。</p>`,
  boundsNote: `连通无向无权图，1 ≤ n ≤ ${MAX_N}，0 ≤ m ≤ ${MAX_M}；每行恰为 <code>u v</code>，允许重边、自环。空边只在 n=1 时合法。最少加边与 P2860 一样允许新增重边；不接受不连通输入。`,
  inputs: [
    { type: "number", id: "n", label: "节点数 n", min: 1, max: MAX_N, value: 6 },
    { type: "textarea", id: "edges", label: "无向无权边（每行 u v）", rows: 8, value: DEFAULT_EDGES, hint: "每一行是一条独立编号的无向边，不填写边权" },
  ],
  problems: [
    { name: "洛谷 P1656 · 炸铁路", url: "https://www.luogu.com.cn/problem/P1656", tpl: true, desc: "按端点编号顺序输出全部桥，对应第一阶段；本文件的 solve 正在解决此题。", submissionUrl: "https://www.luogu.com.cn/record/304746995" },
    { name: "Codeforces CF118E · Bertown roads", url: "https://codeforces.com/problemset/problem/118/E", tpl: true, desc: "连通无向图无桥时构造强连通定向，有桥则无解，对应第二阶段；原题输出格式需另行适配。", submissionUrl: "https://codeforces.com/contest/118/submission/395355670" },
    { name: "洛谷 P2860 · Redundant Paths G", url: "https://www.luogu.com.cn/problem/P2860", tpl: true, desc: "删桥划分边双、缩成树，数叶子求最少加边数，对应第三阶段及最后的叶子配对；原图保证连通，允许新建重边。", submissionUrl: "https://www.luogu.com.cn/record/304745792" },
    { name: "HDU4738 · 带权割边应用", url: "https://vjudge.net/problem/HDU-4738", tpl: false, desc: "源码注释保留的带权割边应用：还需输入边权并按原题处理特殊情况；本页只演示无权结构，不演示最小桥权。" },
    { name: "洛谷 P8436 · 边双连通分量", url: "https://www.luogu.com.cn/problem/P8436", tpl: false, desc: "源码注释保留的边双分量模板；原题还允许不连通图，需遍历所有连通块，本页按用户要求仅接受连通输入。" },
  ],
  recommended: [],
  parse(raw) {
    const n = Number(raw.n);
    if (!Number.isInteger(n) || n < 1 || n > MAX_N) return { ok: false, error: `n 必须为 1~${MAX_N} 的整数。` };
    const edges = [];
    for (const line of String(raw.edges || "").split(/\n/).map((s) => s.trim()).filter(Boolean)) {
      const values = line.split(/\s+/).map(Number);
      if (values.length !== 2 || values.some((u) => !Number.isSafeInteger(u) || u < 1 || u > n)) return { ok: false, error: `每条边需两个 1~n 的整数 u v，不填写边权：${line}` };
      edges.push({ u: values[0], v: values[1] });
    }
    if (edges.length > MAX_M) return { ok: false, error: `演示边数不能超过 ${MAX_M}。` };
    const adj = Array.from({ length: n + 1 }, () => []);
    edges.forEach(({ u, v }) => { adj[u].push(v); adj[v].push(u); });
    const seen = new Set([1]), queue = [1];
    for (let i = 0; i < queue.length; i++) for (const v of adj[queue[i]]) if (!seen.has(v)) { seen.add(v); queue.push(v); }
    if (seen.size !== n) return { ok: false, error: "本板块仅接受连通图：请将所有节点连接起来，再求强连通定向和 P2860 最少加边数。" };
    return { ok: true, value: { n, edges } };
  },
  randomExample() {
    const n = 4 + Math.floor(Math.random() * 5), edges = [];
    for (let u = 2; u <= n; u++) edges.push(`${u} ${1 + Math.floor(Math.random() * (u - 1))}`);
    if (Math.random() < 0.5) { // 一个大环保证有机会直接展示成功定向，而不总是随机树。
      edges.length = 0;
      for (let u = 1; u <= n; u++) edges.push(`${u} ${u === n ? 1 : u + 1}`);
    }
    for (let i = 0, k = Math.floor(Math.random() * 5); i < k; i++) edges.push(`${1 + Math.floor(Math.random() * n)} ${1 + Math.floor(Math.random() * n)}`);
    return { n, edges: edges.join("\n") };
  },
  teachingExample() { return { n: 6, edges: POSITIVE_EDGES }; },

  *run({ n, edges }) {
    const adj = Array.from({ length: n + 1 }, () => []);
    edges.forEach(({ u, v }, id) => { adj[u].push({ v, id }); adj[v].push({ v: u, id }); });
    const dfn = Array(n + 1).fill(0), low = Array(n + 1).fill(0), parent = Array(n + 1).fill(0), parentEdge = Array(n + 1).fill(-1);
    const bridge = Array(edges.length).fill(false), tested = Array(edges.length).fill(false), kinds = Array(edges.length).fill("unseen"), directions = Array(edges.length).fill(null);
    const bcc = Array(n + 1).fill(0), members = [], treeEdges = [], degree = [0], leaves = [], added = [], stack = [], verified = [[], []];
    let tim = 0, group = 1, strong = null, treeReady = false, treePos = new Map(), treeHeight = 0, minimum = null;
    const snapshot = (phase, note, { node = 0, edge = -1, event = null, done = false, result = null } = {}) => ({
      n, edges, phase, group, note, done, result, focusNode: node, focusEdge: edge, event,
      dfn: dfn.slice(), low: low.slice(), parent: parent.slice(), parentEdge: parentEdge.slice(), bridge: bridge.slice(), tested: tested.slice(), kinds: kinds.slice(),
      directions: directions.map((d) => d ? [...d] : null), strong, stack: stack.slice(), verified: verified.map((a) => a.slice()), bcc: bcc.slice(), members: members.map((a) => a.slice()),
      treeEdges: treeEdges.map((e) => ({ ...e })), degree: degree.slice(), treeReady, treePos, treeHeight, leaves: leaves.slice(), added: added.map((a) => ({ ...a })), minimum,
    });
    yield snapshot("init", "四阶段依次进行；E# 是输入边编号，不是边权。先从节点 1 建 DFS 树，尚未计算的桥标记保持待定。");
    function* dfs(u, p, pe) {
      parent[u] = p; parentEdge[u] = pe; dfn[u] = low[u] = ++tim; stack.push(u);
      yield snapshot("dfs-enter", `进入 ${u}：dfn=low=${tim}，父边为 ${pe < 0 ? "无" : `E${pe + 1}`}。`, { node: u });
      for (const { v, id } of adj[u]) {
        if (id === pe) {
          yield snapshot("parent-edge", `跳过父边 E${id + 1} 的反向邻接项；其它连向父节点的重边不会被跳过。`, { node: u, edge: id });
        } else if (!dfn[v]) {
          kinds[id] = "tree";
          yield snapshot("tree-edge", `沿树边 E${id + 1}：${u}—${v} 进入新子树；此时不能提前判桥。`, { node: u, edge: id });
          yield* dfs(v, u, id);
          const old = low[u]; low[u] = Math.min(low[u], low[v]);
          yield snapshot("backtrack", `${v} 子树完成：low[${u}]=min(${old},low[${v}]=${low[v]})=${low[u]}。`, { node: u, edge: id });
          tested[id] = true; bridge[id] = low[v] > dfn[u];
          yield snapshot("bridge-check", `检查 E${id + 1}：low[${v}]=${low[v]} ${bridge[id] ? ">" : "≤"} dfn[${u}]=${dfn[u]}，${bridge[id] ? "无法绕回父侧，确认是桥" : "存在绕行，不是桥"}。`, { node: v, edge: id, event: { u, v, id, isBridge: bridge[id] } });
        } else if (u === v || dfn[v] < dfn[u]) {
          if (tested[id]) continue; // 自环的两个邻接项只处理一次。
          kinds[id] = u === v ? "loop" : "back"; tested[id] = true;
          const old = low[u]; low[u] = Math.min(low[u], dfn[v]);
          yield snapshot("back-edge", `${u === v ? "自环" : "非父返祖边"} E${id + 1}：low[${u}]=min(${old},dfn[${v}]=${dfn[v]})=${low[u]}；该边不是桥。`, { node: u, edge: id });
        }
      }
      stack.pop();
      yield snapshot("dfs-return", `退出 ${u}，将已完成的 low 值交给父节点。`, { node: u });
    }
    yield* dfs(1, 0, -1);
    yield snapshot("bridges-complete", `求桥完成，共 ${bridge.filter(Boolean).length} 条；下面才判断强连通定向。`);

    group = 2; strong = !bridge.some(Boolean);
    yield snapshot("orientation-check", strong ? "输入连通且无桥，存在强连通定向；开始逐条构造。" : "存在桥，无强连通定向：桥无论朝哪侧定向，都阻断另一方向。不会输出伪方案。");
    if (strong) {
      for (let id = 0; id < edges.length; id++) {
        const { u, v } = edges[id];
        directions[id] = kinds[id] === "tree" ? parentEdge[v] === id ? [u, v] : [v, u] : dfn[u] >= dfn[v] ? [u, v] : [v, u];
        const [a, b] = directions[id];
        yield snapshot("orient-edge", `E${id + 1} 是${KINDS[kinds[id]]}，定向 ${a}→${b}：${kinds[id] === "tree" ? "树边从父到子" : u === v ? "自环方向不改变可达性" : "返祖边从后代回到祖先"}。`, { edge: id, node: a });
      }
      for (let pass = 0; pass < 2; pass++) {
        const graph = Array.from({ length: n + 1 }, () => []);
        directions.forEach(([a, b]) => graph[pass ? b : a].push(pass ? a : b));
        const queue = [1], seen = new Set(queue); verified[pass].push(1);
        yield snapshot("orientation-verify", pass ? "反向图从根出发：验证所有点都能回到原图的根。" : "沿定向边从根出发：验证根能到达所有点。", { node: 1 });
        for (let head = 0; head < queue.length; head++) for (const v of graph[queue[head]]) if (!seen.has(v)) {
          seen.add(v); queue.push(v); verified[pass].push(v);
          yield snapshot("orientation-verify", `${pass ? "反向" : "正向"}验证到达 ${v}，已覆盖 ${seen.size}/${n} 个点。`, { node: v });
        }
      }
      yield snapshot("orientation-complete", "正向与反向均覆盖所有点，强连通定向构造并验证完成。");
    }

    group = 3;
    yield snapshot("bcc-start", "保留原图结构、屏蔽桥，开始逐个遍历尚未归类的节点；桥不会被当作分量内部边。");
    function* flood(u, c) {
      bcc[u] = c; members[c - 1].push(u); stack.push(u);
      yield snapshot("bcc-enter", `将节点 ${u} 归入 C${c}，沿非桥边继续扩展。`, { node: u });
      for (const { v, id } of adj[u]) {
        if (bridge[id]) yield snapshot("bcc-skip", `屏蔽桥 E${id + 1}（${u}—${v}），不能跨它并入 C${c}。`, { node: u, edge: id });
        else if (!bcc[v]) yield* flood(v, c);
      }
      stack.pop();
    }
    for (let u = 1; u <= n; u++) if (!bcc[u]) { members.push([]); degree.push(0); yield* flood(u, members.length); }
    yield snapshot("bcc-complete", `边双划分完成，共 ${members.length} 个分量；下面逐条检查原边，构建缩点树。`);
    const skeleton = edges.flatMap(({ u, v }, id) => bridge[id] ? [{ u: bcc[u], v: bcc[v], id }] : []);
    ({ pos: treePos, height: treeHeight } = treeLayout(members.length, skeleton));
    for (let id = 0; id < edges.length; id++) {
      const { u, v } = edges[id], a = bcc[u], b = bcc[v];
      if (a === b) yield snapshot("contract-internal", `E${id + 1} 两端都在 C${a}，收进分量内部，不加入缩点树。`, { edge: id });
      else {
        treeEdges.push({ u: a, v: b, id }); degree[a]++; degree[b]++;
        yield snapshot("contract-edge", `桥 E${id + 1} 变为 C${a}—C${b}，两端度数各加 1；只加入一次无向边。`, { edge: id });
      }
    }
    treeReady = true;
    yield snapshot("tree-complete", `${members.length} 个边双由 ${treeEdges.length} 条桥连接，缩点树完成；内部边不重复计度数。`);

    group = 4;
    const treeAdj = Array.from({ length: members.length + 1 }, () => []);
    treeEdges.forEach(({ u, v }) => { treeAdj[u].push(v); treeAdj[v].push(u); });
    function* visitLeaves(u, p) {
      if (degree[u] === 1) leaves.push(u);
      yield snapshot("leaf-count", `C${u} 的度数是 ${degree[u]}，${degree[u] === 1 ? `计为叶子，目前 L=${leaves.length}` : "不是度为 1 的叶子"}。`, { node: members[u - 1][0] });
      for (const v of treeAdj[u]) if (v !== p) yield* visitLeaves(v, u);
    }
    const root = degree.findIndex((d, i) => i > 0 && d > 1);
    yield* visitLeaves(root > 0 ? root : 1, 0);
    minimum = Math.ceil(leaves.length / 2);
    yield snapshot("augment-bound", minimum ? `每条新边至多提供两个叶子端点，至少需 ceil(${leaves.length}/2)=${minimum} 条；开始按 DFS 叶序跨半圈配对。` : "缩点树只有一个点，度数为 0，本来无桥，不需要添加边。");
    for (let i = 0; i < minimum; i++) {
      const a = leaves[i], b = leaves[(i + minimum) % leaves.length];
      const u = members[a - 1][0], v = members[b - 1][0]; added.push({ a, b, u, v });
      yield snapshot("augment-pair", `配对 C${a} 与 C${b}：在原图加 ${u}—${v}，为两分量之间的树路径补成环${leaves.length % 2 && i === minimum - 1 ? "；奇数个叶子复用一个端点" : ""}。`);
    }
    const bridges = edges.flatMap(({ u, v }, id) => bridge[id] ? [{ u: Math.min(u, v), v: Math.max(u, v), id }] : []).sort((a, b) => a.u - b.u || a.v - b.v);
    const result = [
      `【1. 割边】共 ${bridges.length} 条`, ...bridges.map(({ u, v, id }) => `${u} ${v}（E${id + 1}）`), ...(bridges.length ? [] : ["无割边"]),
      "", "【2. 无向图重定向为强连通图】", strong ? "存在方案（正反向可达性已验证）" : "不存在方案：原图有桥",
      ...(strong ? directions.map(([u, v], i) => `E${i + 1}：${u} → ${v}`) : []),
      "", `【3. 边双连通分量】共 ${members.length} 个`, ...members.map((nodes, i) => `C${i + 1} = {${nodes.slice().sort((a, b) => a - b).join(", ")}}`),
      "", `【4. 边双缩点树】${members.length} 个点，${treeEdges.length} 条边`, ...treeEdges.map(({ u, v, id }) => `C${u} — C${v}（原桥 E${id + 1}）`),
      "", "【5. 最少加边使原图无桥】", `叶子数 L = ${leaves.length}；最少加边数 = ${minimum}`,
      ...(added.length ? ["一组最优加边方案（允许重边）：", ...added.map(({ u, v }) => `${u} ${v}`)] : ["原图已无桥，无需加边"]),
    ].join("\n");
    yield snapshot("complete", "割边、强连通定向、边双/缩点树和最少加边方案已按顺序完成；各项结果见下方输出。", { done: true, result });
  },

  render(s, stage) {
    stage.clear(); stage.setWidth(960); stage.setHeight(500);
    stage.caption("Tarjan-割边与边双连通分量");
    drawChipRow(stage, { items: ["1 求割边", "2 强连通定向", "3 边双与缩点", "4 最少加边"], x: 28, y: 38, chipW: 218, chipH: 24, label: (v) => v, active: (_v, i) => i + 1 === s.group });
    const treeBottom = Math.max(470, s.treeHeight + 15);
    stage.ensureHeight(treeBottom + 50);
    el("rect", { x: 20, y: 80, width: 530, height: 390, rx: 8, fill: "#f8fafc", stroke: "#e2e8f0" }, stage.root);
    el("rect", { x: 570, y: 80, width: 370, height: treeBottom - 80, rx: 8, fill: "#f8fafc", stroke: "#e2e8f0" }, stage.root);
    label(stage, s.group === 2 && s.strong ? "原图 → 逐条定向（箭头才表示已定向）" : "原无向图：红色为已确认的桥", 38, 103);
    label(stage, "边双缩点树：无向边；紫色虚线为新增边", 586, 103, 10.5);
    const pos = circularLayout(s.n, { cx: 285, cy: 270, r: 128, w: 550, h: 470, padY: 30, labelPad: 22 });
    const curves = edgeCurves(s.edges);
    s.edges.forEach((edge, id) => {
      const direction = s.group === 2 && s.strong ? s.directions[id] : null;
      const a = pos.get(direction ? direction[0] : edge.u), b = pos.get(direction ? direction[1] : edge.v);
      const reverse = direction && direction[0] !== edge.u;
      const color = s.focusEdge === id ? "#9333ea" : s.bridge[id] ? "#dc2626" : s.kinds[id] === "tree" ? "#16a34a" : s.kinds[id] === "back" ? "#d97706" : "#94a3b8";
      drawEdge(stage, a.x, a.y, b.x, b.y, { directed: !!direction, curve: curves[id] * (reverse ? -1 : 1), nodeR: 17, color, width: s.bridge[id] || s.focusEdge === id ? 2.8 : 1.7, label: false, edgeIndex: id, loopSide: a.x < 285 ? -1 : 1 });
    });
    for (let u = 1; u <= s.n; u++) {
      const p = pos.get(u), color = s.bcc[u] ? COLORS[(s.bcc[u] - 1) % COLORS.length] : "#ffffff";
      el("circle", { cx: p.x, cy: p.y, r: 17, fill: color, stroke: u === s.focusNode ? "#9333ea" : "#64748b", "stroke-width": u === s.focusNode ? 3 : 1.5 }, stage.root);
      label(stage, u, p.x, p.y + 4, 13, "#1f2937", "middle");
      label(stage, s.bcc[u] ? `C${s.bcc[u]}` : s.dfn[u] ? `${s.dfn[u]}/${s.low[u]}` : "未访", p.x, p.y + 31, 10, "#64748b", "middle");
    }
    label(stage, "点下方：dfn/low → 分量编号；完整数据与边编号见下表", 38, 454, 10.5);
    if (!s.treePos.size) label(stage, s.group < 3 ? "完成前两阶段后再显示边双缩点树" : "正在删桥划分边双，暂不提前显示缩点边", 586, 250, 10.5);
    else {
      s.treeEdges.forEach(({ u, v, id }) => { const a = s.treePos.get(u), b = s.treePos.get(v); drawEdge(stage, a.x, a.y, b.x, b.y, { nodeR: 14, color: s.focusEdge === id ? "#9333ea" : "#dc2626", width: 2, label: false }); });
      s.added.forEach(({ a, b }, i) => { const p = s.treePos.get(a), q = s.treePos.get(b); drawEdge(stage, p.x, p.y, q.x, q.y, { nodeR: 14, curve: 42 + i * 5, color: "#9333ea", dash: "5 4", width: 2, label: false }); });
      for (const [c, p] of s.treePos) {
        el("circle", { cx: p.x, cy: p.y, r: 14, fill: COLORS[(c - 1) % COLORS.length], stroke: s.leaves.includes(c) ? "#9333ea" : "#64748b", "stroke-width": 2 }, stage.root);
        label(stage, `C${c}`, p.x, p.y + 4, 10.5, "#1f2937", "middle");
      }
    }
    let y = treeBottom + 24;
    const write = (text, size = 11, fill = "#475569") => { y += drawWrappedText(stage, text, 32, y, { maxWidth: 884, baseSize: size, lineHeight: 18, fill, conservative: true }).height + 10; };
    write(s.note, 12, "#334155");
    write(`DFS 调用栈：${s.stack.join(" → ") || "空"}；当前功能：${s.group}/4；强连通定向：${s.strong === null ? "待判断" : s.strong ? "可行" : "无解"}。`);
    if (s.verified[0].length) write(`定向验证：根可到达 {${s.verified[0].join(",")}}；可回到根 {${s.verified[1].join(",") || "待验"}}。`);
    drawGrid(stage, { x: 28, y, rows: 4, cols: s.n, cellW: 62, cellH: 28, rowW: 72, colLabel: (i) => `${i + 1}`, rowLabel: (i) => ["dfn", "low", "父节点", "边双编号"][i],
      get: (r, i) => r === 0 ? s.dfn[i + 1] || "—" : r === 1 ? s.low[i + 1] || "—" : r === 2 ? s.parent[i + 1] || "根/未访" : s.bcc[i + 1] ? `C${s.bcc[i + 1]}` : "—", role: (_r, i) => i + 1 === s.focusNode ? "query" : "base" });
    y += 152;
    if (s.members.length) {
      write(s.members.map((nodes, i) => `C${i + 1}={${nodes.join(",")}}`).join("   "));
      if (s.treePos.size) write(`缩点树度数${s.treeReady ? "（已完成）" : "（逐边累加中）"}：${s.degree.slice(1).map((d, i) => `C${i + 1}=${d}`).join("；")}。`);
    }
    if (s.treeReady) write(`缩点树叶子（DFS 顺序）：${s.leaves.map((c) => `C${c}`).join(", ") || "尚未统计/无叶子"}；L=${s.leaves.length}；最少加边：${s.minimum ?? "待计算"}。`);
    if (s.added.length) write(`已添加：${s.added.map(({ u, v, a, b }) => `${u}—${v}（C${a}—C${b}）`).join("；")}。`, 11, "#7e22ce");
    label(stage, "输入边台账：E# 为边编号，不是权值；未完成判定用“待定”", 32, y, 11); y += 10;
    for (let part = 0; part < 2; part++) {
      const start = part * 10, rows = Math.min(10, s.edges.length - start);
      if (rows <= 0) continue;
      drawGrid(stage, { x: part ? 498 : 28, y, rows, cols: 4, rowW: 42, cellW: 94, cellH: 27,
        colLabel: (i) => ["原边", "DFS 类型", "是否桥", "已定方向"][i], rowLabel: (i) => `E${start + i + 1}`,
        get: (row, col) => { const id = start + row, edge = s.edges[id]; return col === 0 ? `${edge.u}—${edge.v}` : col === 1 ? KINDS[s.kinds[id]] : col === 2 ? s.tested[id] ? s.bridge[id] ? "是" : "否" : "待定" : s.directions[id] ? s.directions[id].join("→") : s.strong === false ? "无全图方案" : "—"; },
        role: (row, _col) => start + row === s.focusEdge ? "query" : s.bridge[start + row] ? "result" : "base" });
    }
    stage.ensureHeight(y + 20 + Math.min(10, s.edges.length) * 27 + 26);
  },
};
