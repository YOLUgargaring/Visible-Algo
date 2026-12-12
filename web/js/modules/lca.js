// 板块：LCA（倍增 / RMQ / Tarjan / 重链剖分 四合一）。
// 忠实映射 C++ 模板：倍增法、RMQ 在线法、Tarjan 离线法、重链剖分法。

import { el, drawGrid, drawWrappedText, ROLE_COLORS } from "../core/scenes.js";
import { hierarchyLayout } from "../core/layout.js";
import { runHeavyLightLca, renderHeavyLight } from "../core/heavy-light.js";

const MAX_N = 12;
const FILES = {
  bin: "图论/LCA-倍增法.cpp",
  rmq: "图论/LCA-RMQ在线法.cpp",
  tarjan: "图论/LCA-Tarjan离线法.cpp",
  hld: "图论/LCA-重链剖分法.cpp",
};
const PHASE_LABELS = { init: "初始化", "bin-enter": "DFS 进入", "bin-build": "构建祖先表", "bin-query": "开始询问", "bin-lift": "深度对齐", "bin-jump": "同步上跳", "bin-hold": "保留位置", "bin-answer": "确定 LCA", "rmq-enter": "欧拉序进入", "rmq-return": "欧拉序回退", "rmq-build": "构建 ST", "rmq-query": "比较两段", "rmq-answer": "确定 LCA", "tarjan-enter": "DFS 进入", "tarjan-finish": "子树完成", "tarjan-union": "合并子树", "tarjan-wait": "暂存询问", "tarjan-answer": "离线答询问", "tarjan-return": "DFS 返回", complete: "完成" };

function buildTree(n, edges, root) {
  const adj = Array.from({ length: n + 1 }, () => []);
  for (const e of edges) { adj[e.u].push(e.v); adj[e.v].push(e.u); }
  // 这里只建立静态布局关系；可播放的深度、祖先表、欧拉序在 run 中逐步求出。
  const children = new Map(), parent = new Map(), st = [root];
  parent.set(root, 0);
  const visited = new Set([root]);
  while (st.length) {
    const u = st.pop();
    for (const v of adj[u]) {
      if (visited.has(v)) continue;
      visited.add(v);
      parent.set(v, u);
      if (!children.has(u)) children.set(u, []);
      children.get(u).push(v);
      st.push(v);
    }
  }
  return { children, parent };
}

export default {
  id: "lca",
  name: "LCA",
  category: "图论",
  codeFile: FILES.bin,
  codeFileFor: (raw) => FILES[raw.algo] || FILES.bin,

  summary: "最近公共祖先（LCA）：倍增 / RMQ / Tarjan / 重链剖分四种算法。",

  principle: `LCA 求树上两节点的最近公共祖先。
<ul>
<li><b>倍增法</b>：$fa[u][j]=fa[fa[u][j-1]][j-1]$，把一次长跳拆成两次半长跳。查询先按深度差的二进制位对齐；再从大到小尝试同步跳跃，只有两目标祖先不同才跳，避免越过 LCA。最后两节点的共同父节点就是答案。</li>
<li><b>RMQ 在线法</b>：DFS 进入节点与每次从孩子返回时都把当前节点加入欧拉序，共 $2n-1$ 项。两节点首次出现位置之间一定经过 LCA，且不会到它上方，因此该区间的最浅节点就是答案。ST 表合并两段长度 $2^k$ 的区间，以幂等的最小值运算处理重叠。</li>
<li><b>Tarjan 离线法</b>：询问先挂在两个端点上。DFS 完成一个孩子后，把其并查集代表连到当前父节点；本模板的代表元因此就是该块已回溯到的祖先。当前节点的子树全部完成后标黑，只在另一端也已完成时用 find 回答；“已完成”不等于刚进入 DFS。未完成的询问暂存等待，答案按原询问顺序输出。</li>
<li><b>重链剖分法</b>：第一遍 DFS 求父节点、深度、子树大小，选择子树最大的孩子为重儿子（相等时保留先访问者）；其余父子边为轻边。第二遍 DFS 先访问重儿子，使同一重链的 top 相同、dfn 连续，再让每个轻儿子开新链。查询时，若链顶不同，就让<b>链顶更深</b>的端点跳到该链顶的父节点，直到同链，再取较浅端点。不能只比较两端点本身的深度。每次上跳跨一条轻边，向下跨轻边时子树大小至少减半，因此只有 $O(\\log n)$ 次。两遍 DFS 共 $O(n)$ 时间、$O(n)$ 空间（含递归栈），每次查询 $O(\\log n)$。源码保留 dfn/rnk 供树上区间维护复用，单独求 LCA 也完整展示这一步。</li>
</ul>`,
  boundsNote: `n：1 ≤ n ≤ ${MAX_N}；树：n−1 条无向边（每行 <code>u v</code>）；root：根节点；查询：每行 <code>u v</code>，查询数 ≤ 20。`,

  inputs: [
    { type: "number", id: "n", label: "节点数 n", min: 1, max: MAX_N, value: 7 },
    { type: "number", id: "root", label: "根节点 root", min: 1, max: MAX_N, value: 1 },
    { type: "select", id: "algo", label: "算法", value: "bin", options: [{ value: "bin", label: "倍增法" }, { value: "rmq", label: "RMQ在线法" }, { value: "tarjan", label: "Tarjan离线法" }, { value: "hld", label: "重链剖分法" }] },
    { type: "textarea", id: "edges", label: "树边（每行 u v，共 n−1 条）", rows: 6, value: "1 2\n1 3\n2 4\n2 5\n3 6\n3 7", hint: "无向边" },
    { type: "textarea", id: "queries", label: "查询（每行 u v）", rows: 3, value: "4 5\n4 6\n5 7", hint: "求 u、v 的 LCA" },
  ],

  problems: [
    { name: "洛谷 P3379 · 最近公共祖先（LCA）", url: "https://www.luogu.com.cn/problem/P3379", tpl: true, codeFiles: Object.values(FILES), desc: "倍增、RMQ、Tarjan、重链剖分四份源码共用原题；Tarjan 离线处理全部询问，其余方法预处理后在线查询。" },
  ],
  recommended: [],

  parse(raw) {
    const n = Number(raw.n);
    if (!Number.isInteger(n) || n < 1 || n > MAX_N) return { ok: false, error: `n 必须是 1~${MAX_N} 的整数。` };
    const root = Number(raw.root);
    if (!Number.isInteger(root) || root < 1 || root > n) return { ok: false, error: `root 需在 1~${n}。` };
    const edges = [];
    for (const line of String(raw.edges || "").split(/\n/).map((x) => x.trim()).filter(Boolean)) {
      const p = line.split(/\s+/).map(Number);
      if (p.length !== 2 || p.some((v) => !Number.isSafeInteger(v))) return { ok: false, error: `边格式应为两个整数 "u v"：${line}` };
      if (p[0] < 1 || p[0] > n || p[1] < 1 || p[1] > n) return { ok: false, error: `节点编号非法：${line}` };
      edges.push({ u: p[0], v: p[1] });
    }
    if (edges.length !== n - 1) return { ok: false, error: `树应有 ${n - 1} 条边（当前 ${edges.length} 条）。` };
    const adj = Array.from({ length: n + 1 }, () => []);
    for (const { u, v } of edges) { adj[u].push(v); adj[v].push(u); }
    const seen = new Set([root]), stack = [root];
    while (stack.length) {
      const u = stack.pop();
      for (const v of adj[u]) if (!seen.has(v)) { seen.add(v); stack.push(v); }
    }
    if (seen.size !== n) return { ok: false, error: "树必须连通：请检查是否存在重复边、环或孤立节点。" };
    const queries = [];
    for (const line of String(raw.queries || "").split(/\n/).map((x) => x.trim()).filter(Boolean)) {
      const p = line.split(/\s+/).map(Number);
      if (p.length !== 2 || p.some((v) => !Number.isSafeInteger(v))) return { ok: false, error: `查询应为两个整数 "u v"：${line}` };
      if (p[0] < 1 || p[0] > n || p[1] < 1 || p[1] > n) return { ok: false, error: `节点编号非法：${line}` };
      queries.push({ u: p[0], v: p[1] });
    }
    if (queries.length > 20) return { ok: false, error: "查询数过多（≤20）。" };
    const algo = raw.algo || "bin";
    if (!Object.hasOwn(FILES, algo)) return { ok: false, error: "LCA 算法需为 bin、rmq、tarjan 或 hld。" };
    return { ok: true, value: { n, root, algo, edges, queries } };
  },

  randomExample() {
    const n = 7;
    const edges = [];
    for (let i = 2; i <= n; i++) edges.push(`${Math.max(1, i - 1 - Math.floor(Math.random() * 2))} ${i}`);
    const q = [];
    for (let i = 0; i < 3; i++) q.push(`${1 + Math.floor(Math.random() * n)} ${1 + Math.floor(Math.random() * n)}`);
    return { n, root: 1, edges: edges.join("\n"), queries: q.join("\n") };
  },

  teachingExample(raw = {}) {
    return { n: 10, root: 1, algo: raw.algo || "bin", edges: "1 2\n1 3\n2 4\n4 5\n5 8\n3 6\n6 7\n7 9\n7 10", queries: raw.algo === "hld" ? "8 10\n8 9\n8 2\n7 9\n4 4" : "8 9\n8 2\n7 9\n4 4" };
  },

  render(snap, stage) {
    if (snap.algo === "hld") { renderHeavyLight(snap, stage); return; }
    stage.clear();
    stage.setWidth(960);
    stage.setHeight(320);
    const { n, pos, treeEdges, depth, nodeRoles, euler, algo, fa, tableRoles, visit, dsu, stack, answers, queries } = snap;
    stage.ensureSize(pos.requiredWidth, pos.requiredHeight);
    stage.caption(`${{ bin: "倍增", rmq: "欧拉序 RMQ", tarjan: "Tarjan 离线" }[algo]} · ${PHASE_LABELS[snap.phase]}；根深度记为 0${algo === "bin" ? "，∅ 表示不存在的祖先" : ""}`);
    const pathEdges = new Set();
    for (const path of snap.paths) for (let i = 1; i < path.length; i++) pathEdges.add([path[i - 1], path[i]].sort((a, b) => a - b).join(","));
    for (const [u, v] of treeEdges) {
      const a = pos.get(u), b = pos.get(v);
      const active = pathEdges.has([u, v].sort((a, b) => a - b).join(","));
      el("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: active ? "#9333ea" : "#cbd5e1", "stroke-width": active ? 3 : 1.5 }, stage.root);
    }
    for (const [u, p] of pos) {
      const role = nodeRoles[u] || (depth[u] == null ? "dim" : "base");
      const color = ROLE_COLORS[role] || ROLE_COLORS.base;
      el("circle", { cx: p.x, cy: p.y, r: 17, fill: color.fill, stroke: color.stroke, "stroke-width": 2 }, stage.root);
      el("text", { x: p.x, y: p.y + 1, "text-anchor": "middle", "dominant-baseline": "middle", fill: "#1f2937", "font-size": 13, "font-weight": 700 }, stage.root).textContent = u;
      el("text", { x: p.x, y: p.y + 30, "text-anchor": "middle", fill: "#64748b", "font-size": 9.5 }, stage.root).textContent = algo === "tarjan" ? ["未访问", "DFS 中", "已完成"][visit[u]] : `dep=${depth[u] ?? "—"}`;
    }
    let y = Math.max(330, ...[...pos.values()].map((p) => p.y + 65));
    const note = drawWrappedText(stage, snap.note, 40, y, { maxWidth: 700, baseSize: 12, lineHeight: 18, fill: "#334155" });
    y += note.height + 26;
    if (algo === "bin") {
      const rows = fa[0].length;
      drawGrid(stage, { x: 32, y, rows, cols: n, rowW: 100, cellW: 62, cellH: 28,
        rowLabel: (j) => `fa[u][${j}] (2^${j})`, colLabel: (i) => `u=${i + 1}`,
        get: (j, i) => fa[i + 1][j] == null ? "—" : (fa[i + 1][j] || "∅"), role: (j, i) => tableRoles[`${i + 1},${j}`] || "base" });
      y += 20 + rows * 28 + 26;
    } else if (euler) {
      const m = euler.arr.length;
      if (m) {
        const hasSt = snap.rmqSt.length > 0;
        drawGrid(stage, { x: 28, y, rows: hasSt ? 3 : 2, cols: m, rowW: 120, cellW: 34, cellH: 28,
          rowLabel: (i) => ["欧拉序节点", "对应深度", `ST 最浅位置 j=${snap.rmqLevel}`][i], colLabel: (i) => `i${i}`,
          get: (row, i) => row === 0 ? euler.arr[i] : row === 1 ? euler.dep[i] : (snap.rmqSt[i]?.[snap.rmqLevel] ?? "—"),
          role: (row, i) => {
            if (row === 2) return tableRoles[`${i},${snap.rmqLevel}`] || "base";
            if (i === euler.selected) return "result";
            const hits = euler.blocks.map(([l, r]) => i >= l && i <= r);
            return hits[0] && hits[1] ? "query" : hits[0] ? "active" : hits[1] ? "mark" : euler.current === i ? "update" : "base";
          } });
        y += 20 + (hasSt ? 3 : 2) * 28 + 24;
      }
      drawGrid(stage, { x: 32, y, rows: 1, cols: n, rowW: 100, cellW: 62, cellH: 28, rowLabel: () => "first[u]", colLabel: (i) => `u=${i + 1}`,
        get: (_r, i) => euler.first[i + 1] < 0 ? "—" : euler.first[i + 1], role: (_r, i) => nodeRoles[i + 1] || "base" });
      y += 72;
      const legend = drawWrappedText(stage, "欧拉序：蓝/黄是查询的两段，紫色是重叠，红色是最浅位置；ST 存位置而非节点编号。", 40, y, { maxWidth: 700, baseSize: 11 });
      y += legend.height + 20;
    } else if (algo === "tarjan") {
      const line = drawWrappedText(stage, `DFS 调用栈：${stack.join(" → ") || "空"}；并查集父指针会随已完成子树合并而变化，不是原树父节点表。`, 40, y, { maxWidth: 700, baseSize: 11 });
      y += line.height + 12;
      drawGrid(stage, { x: 32, y, rows: 2, cols: n, rowW: 100, cellW: 62, cellH: 28, rowLabel: (i) => i === 0 ? "并查集 fa" : "DFS 状态", colLabel: (i) => `u=${i + 1}`,
        get: (row, i) => row === 0 ? dsu[i + 1] : ["未访", "处理中", "完成"][visit[i + 1]], role: (_r, i) => nodeRoles[i + 1] || "base" });
      y += 102;
    }
    if (queries.length) {
      const list = queries.map((q, i) => `#${i + 1} (${q.u},${q.v})=${answers[i] ?? "待答"}`).join("  ");
      y += drawWrappedText(stage, list, 40, y, { maxWidth: 700, baseSize: 11, lineHeight: 17 }).height + 12;
    }
    stage.ensureHeight(y + 20);
  },

  *run(v) {
    if (v.algo === "hld") { yield* runHeavyLightLca(v); return; }
    const { n, edges, root, queries, algo } = v;
    const { children, parent } = buildTree(n, edges, root);
    const depth = new Array(n + 1).fill(null);
    const treeEdges = [];
    for (let u = 1; u <= n; u++) if (parent.get(u)) treeEdges.push([parent.get(u), u]);
    const pos = hierarchyLayout([root], (u) => children.get(u) || [], { w: 960, h: 320, gapY: 64, minGapY: 52, minLeafSpan: 38, padX: 50, padY: 60, bottomPad: 60 });
    const levels = 1 + Math.floor(Math.log2(n));
    const fa = Array.from({ length: n + 1 }, (_, i) => new Array(levels).fill(i === 0 ? 0 : null));
    const visit = new Array(n + 1).fill(0), dsu = Array.from({ length: n + 1 }, (_, i) => i), stack = [];
    const answers = new Array(queries.length).fill(null);
    const euler = algo === "rmq" ? { arr: [], dep: [], first: new Array(n + 1).fill(-1), l: -1, r: -1, current: -1, selected: -1, blocks: [] } : null;
    let rmqSt = [], rmqLevel = 0;
    const chain = (u, to) => { const path = []; for (; u; u = parent.get(u)) { path.push(u); if (u === to) break; } return path; };
    const mk = (phase, note, nodeRoles = {}, extra = {}, done = false) => ({
      n, algo, pos, treeEdges, queries, depth: depth.slice(), nodeRoles, phase, note, done,
      result: done ? queries.map((q, i) => `LCA(${q.u},${q.v}) = ${answers[i]}`).join("\n") : null,
      fa: fa.map((row) => row.slice()), visit: visit.slice(), dsu: dsu.slice(), stack: stack.slice(), answers: answers.slice(),
      euler: euler ? { ...euler, arr: euler.arr.slice(), dep: euler.dep.slice(), first: euler.first.slice(), blocks: euler.blocks.map((block) => block.slice()) } : null,
      rmqSt: rmqSt.map((row) => row.slice()), rmqLevel, tableRoles: {}, paths: [], event: null, ...extra,
    });
    yield mk("init", `以 ${root} 为根；预处理与询问将分阶段展示。`);
    if (algo === "rmq") {
      function* dfs(u, d) {
        depth[u] = d;
        euler.first[u] = euler.arr.length;
        euler.current = euler.arr.length; euler.arr.push(u); euler.dep.push(d);
        yield mk("rmq-enter", `进入 ${u}：追加欧拉序位置 ${euler.current}，first[${u}]=${euler.first[u]}。`, { [u]: "active" });
        for (const v of children.get(u) || []) {
          yield* dfs(v, d + 1);
          euler.current = euler.arr.length; euler.arr.push(u); euler.dep.push(d);
          yield mk("rmq-return", `从 ${v} 返回 ${u}：再次追加 ${u}，记录这一步树上回退，而不改 first[${u}]。`, { [u]: "active", [v]: "mark" }, { paths: [[v, u]] });
        }
      }
      yield* dfs(root, 0);
      euler.current = -1;
      const M = euler.arr.length;
      const log = new Array(M + 1).fill(0);
      for (let i = 2; i <= M; i++) log[i] = log[i >> 1] + 1;
      const K = log[M] + 1;
      rmqSt = Array.from({ length: M }, () => new Array(K).fill(null));
      for (let i = 0; i < M; i++) rmqSt[i][0] = i;
      yield mk("rmq-build", `欧拉序共 ${M}=2n-1 项。ST 第 0 层存每个单点的位置。`);
      for (let j = 1; (1 << j) <= M; j++) {
        rmqLevel = j;
        const roles = {};
        for (let i = 0; i + (1 << j) <= M; i++) {
          const a = rmqSt[i][j - 1], b = rmqSt[i + (1 << (j - 1))][j - 1];
          rmqSt[i][j] = euler.dep[a] <= euler.dep[b] ? a : b;
          roles[`${i},${j}`] = "update";
        }
        yield mk("rmq-build", `构建 ST 第 ${j} 层：合并两段长度 2^${j - 1} 的最浅位置，覆盖长度 2^${j}。`, {}, { tableRoles: roles });
      }
      for (let id = 0; id < queries.length; id++) {
        const q = queries[id];
        let l = euler.first[q.u], r = euler.first[q.v];
        if (l > r) [l, r] = [r, l];
        const k = log[r - l + 1];
        const p = r - (1 << k) + 1, a = rmqSt[l][k], b = rmqSt[p][k];
        rmqLevel = k; euler.l = l; euler.r = r; euler.selected = -1;
        euler.blocks = [[l, l + (1 << k) - 1], [p, r]];
        const roles = { [`${l},${k}`]: "query", [`${p},${k}`]: "query" };
        yield mk("rmq-query", `询问 #${id + 1}：first 区间 [${l},${r}]，比较 ST[${l}][${k}]=${a}（深度 ${euler.dep[a]}）与 ST[${p}][${k}]=${b}（深度 ${euler.dep[b]}）。`, { [q.u]: "active", [q.v]: "query" }, { tableRoles: roles, event: { id, a, b } });
        euler.selected = euler.dep[a] <= euler.dep[b] ? a : b;
        const lca = euler.arr[euler.selected]; answers[id] = lca;
        yield mk("rmq-answer", `位置 ${euler.selected} 最浅，所对应节点 ${lca} 是 LCA。`, { [q.u]: "active", [q.v]: "query", [lca]: "result" }, { tableRoles: roles, event: { id, answer: lca } });
      }
    } else if (algo === "tarjan") {
      const find = (x) => dsu[x] === x ? x : (dsu[x] = find(dsu[x]));
      const qmap = new Map();
      queries.forEach((q, id) => {
        if (!qmap.has(q.u)) qmap.set(q.u, []);
        if (!qmap.has(q.v)) qmap.set(q.v, []);
        qmap.get(q.u).push({ v: q.v, id });
        qmap.get(q.v).push({ v: q.u, id });
      });
      function* dfs(u, d) {
        depth[u] = d; visit[u] = 1; stack.push(u);
        yield mk("tarjan-enter", `DFS 进入 ${u}，状态为处理中；此时还不能仅因它被访问过就回答询问。`, { [u]: "active" });
        for (const v of children.get(u) || []) {
          yield* dfs(v, d + 1);
          dsu[v] = u;
          yield mk("tarjan-union", `子树 ${v} 已完成并回到 ${u}：并查集 fa[${v}]=${u}，这块的代表移到父节点。`, { [u]: "update", [v]: "mark" }, { event: { child: v, parent: u }, paths: [[v, u]] });
        }
        visit[u] = 2;
        yield mk("tarjan-finish", `${u} 的所有孩子均完成，标为已完成（黑色状态），检查挂在该点的询问。`, { [u]: "update" });
        for (const { v: w, id } of qmap.get(u) || []) {
          if (answers[id] != null) continue;
          if (visit[w] !== 2) {
            yield mk("tarjan-wait", `询问 #${id + 1} (${u},${w}) 暂存：另一端 ${w} 还未完成子树。`, { [u]: "query", [w]: "mark" }, { event: { id, u, v: w } });
          } else {
            const path = [w];
            while (dsu[path.at(-1)] !== path.at(-1)) path.push(dsu[path.at(-1)]);
            answers[id] = find(w);
            yield mk("tarjan-answer", `询问 #${id + 1} 两端均已完成：find(${w}) 沿 ${path.join(" → ")} 得到 ${answers[id]}，即 LCA。`, { [u]: "query", [w]: "query", [answers[id]]: "result" }, { event: { id, u, v: w, answer: answers[id], findPath: path } });
          }
        }
        stack.pop();
        yield mk("tarjan-return", `结束 ${u} 的 DFS，返回父节点；随后才进行子树合并。`, { [u]: "mark" });
      }
      yield* dfs(root, 0);
    } else {
      function* dfs(u, f, d) {
        depth[u] = d; fa[u][0] = f;
        yield mk("bin-enter", `访问 ${u}：深度 ${d}，直接父节点 fa[${u}][0]=${f}。`, { [u]: "active" }, { tableRoles: { [`${u},0`]: "update" } });
        for (let j = 1; j < levels; j++) {
          const mid = fa[u][j - 1]; fa[u][j] = fa[mid][j - 1];
          yield mk("bin-build", `fa[${u}][${j}] = fa[fa[${u}][${j - 1}]][${j - 1}] = fa[${mid}][${j - 1}] = ${fa[u][j]}：两次半长跳合为一次。`, { [u]: "active" }, { tableRoles: { [`${u},${j - 1}`]: "mark", [`${mid},${j - 1}`]: "mark", [`${u},${j}`]: "update" } });
        }
        for (const v of children.get(u) || []) yield* dfs(v, u, d + 1);
      }
      yield* dfs(root, 0, 0);
      for (let id = 0; id < queries.length; id++) {
        const q = queries[id];
        let u = q.u, v = q.v;
        if (depth[u] < depth[v]) [u, v] = [v, u];
        const d = depth[u] - depth[v];
        yield mk("bin-query", `询问 #${id + 1} (${q.u},${q.v})：较深者 ${u}，深度差 ${d}，按其二进制位向上跳。`, { [u]: "active", [v]: "query" }, { event: { id, u, v } });
        for (let j = 0; j < levels; j++) if ((d >> j) & 1) {
          const from = u; u = fa[u][j];
          yield mk("bin-lift", `${from} 向上跳 2^${j}=${1 << j} 层到 ${u}；另一端 ${v} 不动。`, { [from]: "mark", [u]: "active", [v]: "query" }, { paths: [chain(from, u)], tableRoles: { [`${from},${j}`]: "query" }, event: { id, j, from, to: u, other: v } });
        }
        if (u !== v) for (let j = levels - 1; j >= 0; j--) {
          const a = fa[u][j], b = fa[v][j];
          if (a !== b) {
            const fromU = u, fromV = v; u = a; v = b;
            yield mk("bin-jump", `第 ${j} 层祖先 ${a} 与 ${b} 不同，同步跳跃仍在 LCA 下方：${fromU}→${u}，${fromV}→${v}。`, { [u]: "active", [v]: "query" }, { paths: [chain(fromU, u), chain(fromV, v)], tableRoles: { [`${fromU},${j}`]: "query", [`${fromV},${j}`]: "query" }, event: { id, j, fromU, fromV, toU: u, toV: v } });
          } else if (a) {
            yield mk("bin-hold", `第 ${j} 层祖先相同（${a}），这一跳会到达或越过 LCA，暂不跳，继续试更短距离。`, { [u]: "active", [v]: "query", [a]: "mark" }, { tableRoles: { [`${u},${j}`]: "mark", [`${v},${j}`]: "mark" }, event: { id, j, u, v, ancestor: a } });
          }
        }
        const lca = u === v ? u : fa[u][0]; answers[id] = lca;
        yield mk("bin-answer", u === v ? `两端已重合，LCA=${lca}。` : `两端 ${u}、${v} 的直接父节点相同，LCA=${lca}。`, { [q.u]: "active", [q.v]: "query", [lca]: "result" }, { paths: [chain(u, lca), chain(v, lca)], event: { id, answer: lca } });
      }
    }
    yield mk("complete", "全部询问完成；结果按输入顺序列出。", {}, {}, true);
  },
};
