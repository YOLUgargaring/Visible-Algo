// 板块：二分图最大匹配（匈牙利 / Hopcroft-Karp 二合一）。
// 忠实映射 C++ 模板：图论/二分图最大匹配-匈牙利算法.cpp、二分图最大匹配-Hopcroft_Karp算法.cpp。

import { el, drawWrappedText, ROLE_COLORS } from "../core/scenes.js";
import { bipartiteLayout } from "../core/layout.js";
import { drawEdge, edgeCurves } from "../core/graph.js";

const MAX_N = 8;
const FILES = { hungarian: "图论/二分图最大匹配-匈牙利算法.cpp", hk: "图论/二分图最大匹配-Hopcroft_Karp算法.cpp" };
const PHASE_LABELS = { init: "初始化", "hk-bfs-start": "自由左点入队", "hk-bfs-pop": "BFS 扩展", "hk-bfs-layer": "建立下一层", "hk-layered": "分层完成", "hk-dfs-edge": "沿分层试探", "hk-dfs-matched": "沿匹配边回退", "hk-path-found": "找到完整增广路", "hk-augment": "整路翻转", "hk-dfs-dead": "分支无路", "hk-round-end": "本轮结束", "hungarian-start": "开始找增广路", "hungarian-search": "交替试探", "hungarian-path-found": "找到完整增广路", "hungarian-augment": "整路翻转", "hungarian-dead": "未找到增广路", complete: "完成" };

export default {
  id: "bipartite",
  name: "二分图匹配",
  category: "图论",
  codeFile: FILES.hungarian,
  codeFileFor: (raw) => FILES[raw.algo] || FILES.hungarian,

  summary: "二分图最大匹配：匈牙利算法 / Hopcroft-Karp 算法。",

  principle: `二分图最大匹配：在左右两部分节点之间找尽可能多「两两不共享端点」的边。
<ul>
<li><b>交替路与增广</b>：未匹配边从左到右，匹配边从右到左；从自由左点走到自由右点的交替路是增广路。把整条路上的匹配/非匹配关系翻转，新加边比删除边多一条，匹配数恰好 $+1$。没有增广路时匹配最大。</li>
<li><b>匈牙利算法</b>：依次为自由左点 DFS 找增广路；经过已匹配右点时，尝试把原来的左点重新安排。</li>
<li><b>Hopcroft-Karp</b>：所有自由左点作为 BFS 的第 $0$ 层；经过一个右点及其匹配边到下个左点，层数 $+1$，自由右点对应虚拟终点 NIL。DFS 只走层数恰好加一且到最短终点层的路，一轮寻找多条不共享端点的最短增广路，再重新分层。这里的层数以“左点到左点”为一步，若 NIL 层数为 $d$，实际增广路有 $2d-1$ 条边。</li>
</ul>`,
  boundsNote: `L、R：1 ≤ L,R ≤ ${MAX_N}；边：每行 <code>u v</code>（左点 u → 右点 v），边数 ≤ 30。`,

  inputs: [
    { type: "number", id: "L", label: "左部点数 L", min: 1, max: MAX_N, value: 3 },
    { type: "number", id: "R", label: "右部点数 R", min: 1, max: MAX_N, value: 3 },
    { type: "select", id: "algo", label: "算法", value: "hungarian", options: [{ value: "hungarian", label: "匈牙利算法" }, { value: "hk", label: "Hopcroft-Karp" }] },
    { type: "textarea", id: "edges", label: "边（每行 u v，左→右）", rows: 5, value: "1 1\n1 2\n2 1\n2 3\n3 2", hint: "左点 u 连右点 v" },
  ],

  problems: [
    { name: "洛谷 P2756 · 飞行员配对方案问题", url: "https://www.luogu.com.cn/problem/P2756", tpl: true, codeFiles: [FILES.hungarian], desc: "匈牙利源码原题；除最大匹配数外还需输出配对方案，原题左右点编号需转换。" },
    { name: "Library Checker · Matching on Bipartite Graph", url: "https://judge.yosupo.jp/problem/bipartitematching", tpl: true, codeFiles: [FILES.hk], desc: "Hopcroft–Karp 源码原题；左右部独立编号且从 0 开始，要求输出匹配边，不能直接照用网页的 1 起始输入。" },
  ],
  recommended: [],

  parse(raw) {
    const L = Number(raw.L), R = Number(raw.R);
    if (!Number.isInteger(L) || L < 1 || L > MAX_N) return { ok: false, error: `L 需在 1~${MAX_N}。` };
    if (!Number.isInteger(R) || R < 1 || R > MAX_N) return { ok: false, error: `R 需在 1~${MAX_N}。` };
    const edges = [];
    for (const line of String(raw.edges || "").split(/\n/).map((x) => x.trim()).filter(Boolean)) {
      const p = line.split(/\s+/).map(Number);
      if (p.length !== 2 || p.some((value) => !Number.isSafeInteger(value))) return { ok: false, error: `边格式应为两个安全整数 "u v"：${line}` };
      if (p[0] < 1 || p[0] > L || p[1] < 1 || p[1] > R) return { ok: false, error: `编号非法：${line}` };
      edges.push({ u: p[0], v: p[1] });
    }
    if (edges.length > 30) return { ok: false, error: "边数过多（≤30）。" };
    const algo = raw.algo || "hungarian";
    if (!Object.hasOwn(FILES, algo)) return { ok: false, error: "匹配算法需为 hungarian 或 hk。" };
    return { ok: true, value: { L, R, algo, edges } };
  },

  randomExample() {
    const L = 3 + Math.floor(Math.random() * 3), R = L;
    const edges = [];
    for (let u = 1; u <= L; u++) for (let v = 1; v <= R; v++) if (Math.random() < 0.4) edges.push(`${u} ${v}`);
    return { L, R, algo: "hungarian", edges: edges.join("\n") };
  },

  teachingExample(raw = {}) {
    return { L: 3, R: 3, algo: raw.algo || "hk", edges: "1 1\n1 2\n2 1\n3 3" };
  },

  render(snap, stage) {
    stage.clear();
    stage.setWidth(960);
    const { L, R, edges, nodeRoles, edgeRoles, matched, algo, dist, path } = snap;
    const graphHeight = Math.max(400, 140 + 64 * (Math.max(L, R) - 1));
    stage.setHeight(graphHeight);
    const pos = bipartiteLayout(L, R, { w: stage.w, h: graphHeight, leftX: 220, rightX: 740, padY: 54, nodeR: 16 });
    stage.caption(algo === "hk" ? "HK 交替图：未匹配边 L→R，匹配边 R→L；紫色为尝试，黄色为沿匹配边回退" : "增广路：从自由左点出发，紫色为未匹配边，黄色为需要改配的已有匹配边");
    const graphEdges = edges.map((e) => ({ u: e.u, v: L + e.v }));
    const curves = edgeCurves(graphEdges);
    edges.forEach((e, idx) => {
      const a = pos.get(e.u), b = pos.get(L + e.v);
      const role = edgeRoles[idx] || "base";
      const c = ROLE_COLORS[role] || ROLE_COLORS.base;
      const reverse = algo === "hk" && snap.matchEdges.includes(idx);
      drawEdge(stage, reverse ? b.x : a.x, reverse ? b.y : a.y, reverse ? a.x : b.x, reverse ? a.y : b.y, {
        color: c.stroke, directed: true, nodeR: 16, curve: reverse ? -curves[idx] : curves[idx],
        width: role === "update" ? 2.6 : 1.4, opacity: role === "dim" ? 0.48 : 0.9, label: false,
      });
    });
    for (let u = 1; u <= L; u++) {
      const p = pos.get(u);
      const role = nodeRoles[u] || "base";
      const c = ROLE_COLORS[role] || ROLE_COLORS.base;
      el("circle", { cx: p.x, cy: p.y, r: 16, fill: c.fill, stroke: c.stroke, "stroke-width": 2 }, stage.root);
      el("text", { x: p.x, y: p.y + 1, "text-anchor": "middle", "dominant-baseline": "middle", fill: c.text, "font-size": 12, "font-weight": 700 }, stage.root).textContent = `L${u}`;
      el("text", { x: 182, y: p.y + 4, "text-anchor": "end", fill: "#64748b", "font-size": 11 }, stage.root).textContent = `${algo === "hk" ? `d=${dist[u] ?? "∞"} ` : ""}${matched[u] ? `配 R${matched[u]}` : "自由"}`;
    }
    for (let j = 1; j <= R; j++) {
      const p = pos.get(L + j);
      const role = nodeRoles[L + j] || "base";
      const c = ROLE_COLORS[role] || ROLE_COLORS.base;
      el("circle", { cx: p.x, cy: p.y, r: 16, fill: c.fill, stroke: c.stroke, "stroke-width": 2 }, stage.root);
      el("text", { x: p.x, y: p.y + 1, "text-anchor": "middle", "dominant-baseline": "middle", fill: c.text, "font-size": 12, "font-weight": 700 }, stage.root).textContent = `R${j}`;
      el("text", { x: 778, y: p.y + 4, fill: "#64748b", "font-size": 11 }, stage.root).textContent = snap.matchR[j] ? `配 L${snap.matchR[j]}` : "自由";
    }
    let y = graphHeight + 22;
    for (const line of [
      `阶段：${PHASE_LABELS[snap.phase]}；匹配数 ${snap.count}${algo === "hk" ? `；BFS 轮次 ${snap.round}；最短 NIL 层 ${snap.shortest ?? "∞"}；本轮已增广 ${snap.roundGained} 条` : ""}`,
      snap.note,
      ...(algo === "hk" ? [`BFS 队列：${snap.queue.map((u) => `L${u}`).join(" → ") || "空"}`] : []),
      `当前交替路：${path.length ? [`L${path[0].u}`, ...path.map((step) => step.forward ? `R${step.v}` : `L${step.u}`)].join(" → ") : "无"}`,
      ...snap.roundHistory.filter((item) => item.paths.length).map((item) => `第 ${item.round} 轮：最短 NIL 层 ${item.shortest}，完成 ${item.paths.length} 条增广路：${item.paths.map((p) => [`L${p[0].u}`, ...p.map((step) => step.forward ? `R${step.v}` : `L${step.u}`)].join("→")).join("；")}`),
    ]) y += drawWrappedText(stage, line, 40, y, { maxWidth: 700, baseSize: 12, lineHeight: 18, fill: "#334155" }).height + 10;
    stage.ensureHeight(y + 18);
  },

  *run(v) {
    const { L, R, edges, algo } = v;
    const adj = Array.from({ length: L + 1 }, () => []);
    edges.forEach((e, idx) => adj[e.u].push({ v: e.v, idx }));
    const matchL = new Array(L + 1).fill(0); // 左点匹配的右点
    const matchR = new Array(R + 1).fill(0); // 右点匹配的左点
    const INF = 1e9, dist = new Array(L + 1).fill(INF), roundHistory = [];
    let count = 0, round = 0, roundGained = 0, queue = [], path = [];
    const edgeOfMatch = (u, right) => adj[u].find((edge) => edge.v === right).idx;
    const mk = (phase, note, nodeRoles = {}, event = null, done = false) => {
      const edgeRoles = {};
      for (let u = 1; u <= L; u++) if (matchL[u]) edgeRoles[edgeOfMatch(u, matchL[u])] = "update";
      for (const step of path) edgeRoles[step.idx] = phase.endsWith("augment") ? (step.forward ? "update" : "dim") : step.forward ? "query" : "mark";
      const matchEdges = [];
      for (let u = 1; u <= L; u++) if (matchL[u]) matchEdges.push(edgeOfMatch(u, matchL[u]));
      return { L, R, algo, edges, nodeRoles, edgeRoles, matched: matchL.slice(), matchR: matchR.slice(), matchEdges, phase, note, done,
        result: done ? `最大匹配 = ${count}` : null, count, round, roundGained, dist: dist.map((d) => d === INF ? null : d), shortest: dist[0] === INF ? null : dist[0], queue: queue.slice(), path: path.map((step) => ({ ...step })), event,
        roundHistory: roundHistory.map((item) => ({ ...item, paths: item.paths.map((p) => p.map((step) => ({ ...step }))) })) };
    };
    // 整条路径先找到，再原子翻转。每一个可播放快照都保持合法匹配，
    // 不把递归回溯时“右点暂时被两个左点占用”的半更新状态暴露出来。
    const augment = (p) => {
      path = p;
      for (const step of p) if (!step.forward) { matchL[step.u] = 0; matchR[step.v] = 0; }
      for (const step of p) if (step.forward) { matchL[step.u] = step.v; matchR[step.v] = step.u; }
      count++; roundGained++;
      if (algo === "hk") roundHistory.at(-1).paths.push(p.map((step) => ({ ...step })));
    };
    if (algo === "hk") {
      function* bfs() {
        queue = [];
        for (let u = 1; u <= L; u++) { dist[u] = matchL[u] ? INF : 0; if (!matchL[u]) queue.push(u); }
        dist[0] = INF;
        yield mk("hk-bfs-start", "所有自由左点同时以第 0 层入队；NIL 尚不可达。");
        while (queue.length) {
          const u = queue.shift();
          if (dist[u] < dist[0]) {
            yield mk("hk-bfs-pop", `取出 L${u}，层数 ${dist[u]}，考察相邻右点。`, { [u]: "active" });
            for (const { v, idx } of adj[u]) {
              const last = matchR[v];
              if (dist[last] === INF) {
                dist[last] = dist[u] + 1; if (last) queue.push(last);
                path = [{ u, v, idx, forward: true }];
                if (last) path.push({ u: last, v, idx: edgeOfMatch(last, v), forward: false });
                yield mk("hk-bfs-layer", last ? `L${u}→R${v}→L${last}：经过匹配边到达下一左层，dist[L${last}]=${dist[last]}。` : `L${u}→自由右点 R${v}：发现最短终点层 NIL=${dist[0]}（实际 ${2 * dist[0] - 1} 条边）。`, { [u]: "active", [L + v]: "query" }, { u, v, next: last, layer: dist[last] });
              }
            }
          }
        }
        path = [];
        roundHistory.at(-1).shortest = dist[0] === INF ? null : dist[0];
        yield mk("hk-layered", dist[0] === INF ? "BFS 无法到达自由右点：不存在增广路，当前匹配已最大。" : `分层完成：NIL=${dist[0]}，DFS 只寻找这一最短层的交替路。`);
        return dist[0] !== INF;
      }
      function* dfs(u, prefix = []) {
        for (const { v, idx } of adj[u]) {
          const last = matchR[v];
          if (dist[last] !== dist[u] + 1) continue;
          path = [...prefix, { u, v, idx, forward: true }];
          yield mk("hk-dfs-edge", `DFS 从 L${u} 走向 R${v}：目标左层/NIL 必须为 ${dist[u] + 1}。`, { [u]: "active", [L + v]: "query" });
          if (!last) { yield mk("hk-path-found", "到达自由右点，找到完整的最短增广路；下一步整体翻转。 "); return path; }
          path = [...path, { u: last, v, idx: edgeOfMatch(last, v), forward: false }];
          yield mk("hk-dfs-matched", `R${v} 已匹配 L${last}，沿黄色匹配边反向走到下一左层。`, { [last]: "active", [L + v]: "mark" });
          const found = yield* dfs(last, path);
          if (found) return found;
          path = prefix;
        }
        dist[u] = INF;
        yield mk("hk-dfs-dead", `L${u} 在当前分层图无路可走，dist 置为 ∞，本轮不再从此重复搜索。`, { [u]: "dim" });
        return null;
      }
      yield mk("init", "Hopcroft-Karp：先看所有自由左点的 BFS 分层，再看同轮的多条最短增广路。");
      while (true) {
        round++; roundGained = 0; path = [];
        roundHistory.push({ round, shortest: null, paths: [] });
        if (!(yield* bfs())) break;
        for (let u = 1; u <= L; u++) {
          if (matchL[u]) continue;
          path = [];
          const found = yield* dfs(u);
          if (found) { augment(found); yield mk("hk-augment", `整条交替路翻转：匹配数增加 1 到 ${count}，第 ${round} 轮已增广 ${roundGained} 条。`, {}, { added: found.filter((step) => step.forward).map((step) => step.idx), removed: found.filter((step) => !step.forward).map((step) => step.idx) }); }
        }
        path = [];
        yield mk("hk-round-end", `第 ${round} 轮结束，共增广 ${roundGained} 条；重新 BFS 才能寻找更长的增广路。`);
      }
    } else {
      const vis = new Array(R + 1).fill(false);
      function* dfs(u, prefix = []) {
        for (const { v, idx } of adj[u]) {
          if (vis[v]) continue;
          vis[v] = true;
          path = [...prefix, { u, v, idx, forward: true }];
          yield mk("hungarian-search", `左点 ${u} 考察右点 ${v}，${matchR[v] ? "需要让原匹配左点改配" : "找到自由右点"}。`, { [u]: "active", [L + v]: "query" });
          if (!matchR[v]) return path;
          const last = matchR[v];
          path = [...path, { u: last, v, idx: edgeOfMatch(last, v), forward: false }];
          const found = yield* dfs(last, path);
          if (found) return found;
          path = prefix;
        }
        return null;
      }
      yield mk("init", "匈牙利：依次为每个左点找增广路。");
      for (let u = 1; u <= L; u++) {
        vis.fill(false); path = [];
        yield mk("hungarian-start", `为自由左点 L${u} 找增广路。`, { [u]: "active" });
        const found = yield* dfs(u);
        if (found) { path = found; yield mk("hungarian-path-found", "已找到完整增广路，下一步整体翻转。"); augment(found); yield mk("hungarian-augment", `匹配数增加到 ${count}。`); }
        else yield mk("hungarian-dead", `左点 ${u} 找不到增广路。`, { [u]: "dim" });
      }
    }
    path = [];
    yield mk("complete", "没有剩余增广路，最大匹配完成。", {}, null, true);
  },
};
