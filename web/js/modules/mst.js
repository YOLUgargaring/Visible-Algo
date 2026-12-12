// 板块：最小生成树（Kruskal / Prim / Borůvka 三合一）。
// 忠实映射 C++ 模板：图论/Kruskal算法求解生成树.cpp、Prim算法求解生成树.cpp、Boruvka算法求解生成树.cpp。

import { drawWrappedText } from "../core/scenes.js";
import { circularLayout } from "../core/layout.js";
import { renderGraph } from "../core/graph.js";

const MAX_N = 8;
const FILES = {
  kruskal: "图论/Kruskal算法求解生成树.cpp",
  prim: "图论/Prim算法求解生成树.cpp",
  boruvka: "图论/Boruvka算法求解生成树.cpp",
};
const PHASE_LABELS = { init: "初始化", "prim-start": "建立起始割", "prim-pop": "弹出最轻候选", "prim-stale": "跳过过期候选", "prim-add": "安全边入树", "boruvka-round-start": "冻结本轮连通块", "boruvka-best": "更新最轻出边", "boruvka-choices": "本轮选边完成", "boruvka-skip": "跳过重复/成环边", "boruvka-merge": "合并连通块", "boruvka-round-end": "本轮合并完成", "kruskal-add": "选边入树", "kruskal-skip": "跳过成环边", complete: "完成" };

export default {
  id: "mst",
  name: "最小生成树",
  category: "图论",
  codeFile: FILES.kruskal,
  codeFileFor: (raw) => FILES[raw.algo] || FILES.kruskal,

  summary: "无向连通图的最小生成树（最小边权和）：Kruskal / Prim / Borůvka 三种算法。",

  principle: `最小生成树（MST）是无向连通图中连接所有节点且边权和最小的子图（一棵树）。
<ul>
<li><b>Kruskal</b>：边按权值升序，依次尝试加入——两端不同集合则加入（并查集维护），否则跳过（会成环）。</li>
<li><b>安全边 / 割性质</b>：把节点分成两侧，跨越这个割的最轻边可以安全地加入某棵最小生成树（不等于同权时每一条都必须选）。这是 Prim 和 Borůvka 每次选择的依据。</li>
<li><b>Prim</b>：维护已加入的节点集合 $S$，每次选跨越 $(S,V\\setminus S)$ 的最轻边。优先队列存从树内出发的候选边；某候选的另一端可能在之后已经入树，弹出时必须跳过这种过期项。</li>
<li><b>Borůvka</b>：冻结本轮开始时的连通块划分，各块选最轻出边；再依次加入候选并用并查集排除已连通边。同一条边可能被两个块选中，只加入一次。每个非孤立旧块都至少与另一个块合并，连通图中每轮块数至少减半，因而只需 $O(\\log n)$ 轮。</li>
</ul>`,
  boundsNote: `n：1 ≤ n ≤ ${MAX_N}；边：每行 <code>u v w</code>（无向，w≥1），边数 ≤ 20；三种算法结果一致。`,

  inputs: [
    { type: "number", id: "n", label: "节点数 n", min: 1, max: MAX_N, value: 5 },
    { type: "select", id: "algo", label: "算法", value: "kruskal", options: [{ value: "kruskal", label: "Kruskal" }, { value: "prim", label: "Prim" }, { value: "boruvka", label: "Borůvka" }] },
    { type: "textarea", id: "edges", label: "无向边（每行 u v w）", rows: 6, value: "1 2 1\n1 3 4\n2 3 2\n2 4 5\n3 4 3\n4 5 2\n3 5 6", hint: "u v w = 无向边" },
  ],

  problems: [
    { name: "洛谷 P3366 · 最小生成树", url: "https://www.luogu.com.cn/problem/P3366", tpl: true, codeFiles: Object.values(FILES), desc: "Kruskal、Prim、Borůvka 三份源码共用原题；网页可切换三种方法，提交时需适配题目输入输出。" },
  ],
  recommended: [],

  parse(raw) {
    const n = Number(raw.n);
    if (!Number.isInteger(n) || n < 1 || n > MAX_N) return { ok: false, error: `n 必须是 1~${MAX_N} 的整数。` };
    const best = new Map();
    for (const line of String(raw.edges || "").split(/\n/).map((x) => x.trim()).filter(Boolean)) {
      const p = line.split(/\s+/).map(Number);
      if (p.length !== 3 || p.some((v) => !Number.isSafeInteger(v))) return { ok: false, error: `边格式应为三个整数 "u v w"：${line}` };
      if (p[0] < 1 || p[0] > n || p[1] < 1 || p[1] > n) return { ok: false, error: `节点编号非法：${line}` };
      if (p[2] < 1) return { ok: false, error: `MST 演示要求边权 w≥1：${line}` };
      const a = Math.min(p[0], p[1]), b = Math.max(p[0], p[1]);
      const k = `${a},${b}`;
      if (!best.has(k) || p[2] < best.get(k)) best.set(k, p[2]);
    }
    const edges = [];
    for (const [k, w] of best) { const [a, b] = k.split(",").map(Number); edges.push({ u: a, v: b, w }); }
    if (edges.length > 20) return { ok: false, error: "边数过多（≤20）。" };
    const adj = Array.from({ length: n + 1 }, () => []);
    for (const { u, v } of edges) { adj[u].push(v); adj[v].push(u); }
    const seen = new Set([1]), stack = [1];
    while (stack.length) {
      const u = stack.pop();
      for (const v of adj[u]) if (!seen.has(v)) { seen.add(v); stack.push(v); }
    }
    if (seen.size !== n) return { ok: false, error: "MST 要求无向图连通：请补充连接所有节点的边。" };
    const algo = raw.algo || "kruskal";
    if (!Object.hasOwn(FILES, algo)) return { ok: false, error: "MST 算法需为 kruskal、prim 或 boruvka。" };
    return { ok: true, value: { n, algo, edges } };
  },

  randomExample() {
    const n = 5;
    const edges = [];
    for (let i = 2; i <= n; i++) edges.push(`${1 + Math.floor(Math.random() * (i - 1))} ${i} ${1 + Math.floor(Math.random() * 8)}`);
    for (let i = 1; i <= n; i++) for (let j = i + 1; j <= n; j++) if (Math.random() < 0.35) edges.push(`${i} ${j} ${1 + Math.floor(Math.random() * 8)}`);
    return { n, algo: "kruskal", edges: edges.join("\n") };
  },

  teachingExample(raw = {}) {
    const algo = raw.algo || "prim";
    return algo === "boruvka"
      ? { n: 6, algo, edges: "1 2 1\n3 4 1\n5 6 1\n2 3 7\n4 5 5\n1 6 20" }
      : { n: 5, algo, edges: "1 2 1\n1 3 4\n2 3 2\n2 4 5\n3 4 3\n4 5 2\n3 5 6" };
  },

  render(snap, stage) {
    stage.setWidth(960);
    stage.setHeight(420);
    renderGraph(stage, snap);
    stage.caption(`${snap.algo} · ${PHASE_LABELS[snap.phase]}；绿色为已选树边，黄色为候选边，紫色为当前考察边`);
    let y = 440;
    const edgeText = (idx) => { const e = snap.edges[idx]; return `#${idx + 1} ${e.u}-${e.v} (w=${e.w})`; };
    const lines = [`已选 ${snap.chosen.length} 条边；当前总权 ${snap.total}`, snap.note];
    if (snap.algo === "prim") {
      lines.push(`树内 S={${snap.inTree.map((inside, u) => inside ? u : null).filter((u) => u != null).join(",")}}；树外={${snap.inTree.slice(1).map((inside, i) => inside ? null : i + 1).filter((u) => u != null).join(",")}}`);
      lines.push(`割上的有效边：${snap.cutEdges.map(edgeText).join("；") || "无"}`);
      lines.push("优先队列按边权排序（这里只展示队列内容，不演示堆内部调整）：");
      lines.push(...snap.queue.map((e, i) => `${i + 1}. ${e.from}→${e.to}，${edgeText(e.idx)}${snap.inTree[e.to] ? "【已过期，弹出应跳过】" : "【树外候选】"}`));
      if (!snap.queue.length) lines.push("队列为空。");
    } else if (snap.algo === "boruvka") {
      lines.push(`第 ${snap.round} 轮；当前连通块数 ${snap.comps}；本轮开始时分组 ${snap.roundGroups.map((group) => `C${group.root}={${group.members.join(",")}}`).join("  ") || "尚未开始"}`);
      lines.push("本轮冻结的最轻出边表（合并期间仍保留旧块编号）：");
      lines.push(...snap.bestChoices.map((item) => `C${item.root} → ${item.edge < 0 ? "暂未选出" : edgeText(item.edge)}`));
      const groups = new Map();
      snap.components.slice(1).forEach((c, i) => { if (!groups.has(c)) groups.set(c, []); groups.get(c).push(i + 1); });
      lines.push(`合并后的当前分组：${[...groups].map(([c, members]) => `C${c}={${members.join(",")}}`).join("  ")}`);
    }
    for (const line of lines) y += drawWrappedText(stage, line, 40, y, { maxWidth: 700, baseSize: 12, lineHeight: 18, fill: "#334155" }).height + 9;
    stage.ensureHeight(y + 18);
  },

  *run(v) {
    const { n, edges } = v;
    const algo = v.algo || "kruskal";
    const pos = circularLayout(n, { cx: 480, cy: 205, r: 135, h: 420, padY: 38 });
    const mstSet = new Set(), inTree = new Array(n + 1).fill(false);
    let total = 0n, queue = [], components = Array.from({ length: n + 1 }, (_, i) => i), roundGroups = [], bestChoices = [], round = 0, comps = n;
    const mk = (phase, note, nodeRoles = {}, edgeRoles = {}, event = null, done = false) => {
      const cutEdges = edges.flatMap((e, i) => inTree[e.u] !== inTree[e.v] ? [i] : []);
      const labels = {}, roles = { ...nodeRoles }, baseEdges = base(mstSet);
      if (algo === "prim") {
        for (let u = 1; u <= n; u++) { labels[u] = inTree[u] ? "树内 S" : "树外"; if (!roles[u]) roles[u] = inTree[u] ? "update" : "dim"; }
        for (const i of cutEdges) if (!mstSet.has(i)) baseEdges[i] = "mark";
      } else if (algo === "boruvka") {
        for (let u = 1; u <= n; u++) labels[u] = `当前 C${components[u]}`;
        for (const choice of bestChoices) if (choice.edge >= 0 && !mstSet.has(choice.edge)) baseEdges[choice.edge] = "mark";
      }
      return { n, algo, pos, edges, directed: false, nodeRoles: roles, edgeRoles: { ...baseEdges, ...edgeRoles }, nodeLabels: labels,
        phase, note, done, result: done ? `MST 总权 = ${total}` : null, total: String(total), chosen: [...mstSet], inTree: inTree.slice(), cutEdges,
        queue: queue.slice().sort((a, b) => a.w - b.w || a.idx - b.idx).map((e) => ({ ...e })), components: components.slice(), roundGroups: roundGroups.map((group) => ({ ...group, members: group.members.slice() })), bestChoices: bestChoices.map((item) => ({ ...item })), round, comps, event };
    };
    const base = (mstSet) => { const r = {}; for (const i of mstSet) r[i] = "update"; return r; };

    if (algo === "prim") {
      const adj = Array.from({ length: n + 1 }, () => []);
      edges.forEach((e, idx) => { adj[e.u].push({ to: e.v, w: e.w, idx }); adj[e.v].push({ to: e.u, w: e.w, idx }); });
      inTree[1] = true;
      for (const e of adj[1]) if (!inTree[e.to]) queue.push({ ...e, from: 1 });
      yield mk("prim-start", "从节点 1 出发。黄色边跨越树内/树外的割，队列按权值取最小候选。", { 1: "active" });
      while (queue.length) {
        queue.sort((a, b) => a.w - b.w || a.idx - b.idx);
        const selected = queue.shift(), { w, to, idx, from } = selected;
        yield mk("prim-pop", `弹出候选 ${from}→${to}（权 ${w}）；先检查目标是否仍在树外。`, { [from]: "active", [to]: "query" }, { [idx]: "query" }, { ...selected, stale: inTree[to] });
        if (inTree[to]) { yield mk("prim-stale", `${to} 已通过更早的边入树：这条候选已过期，跳过，不能再计入总权。`, {}, { [idx]: "dim" }, selected); continue; }
        inTree[to] = true; mstSet.add(idx); total += BigInt(w); comps--;
        components = components.map((_c, u) => inTree[u] ? 1 : u);
        for (const e of adj[to]) if (!inTree[e.to]) queue.push({ ...e, from: to });
        yield mk("prim-add", `跨割最轻边 ${from}-${to} 安全加入；${to} 进入 S，刷新它通向树外的候选边。`, { [to]: "update" }, { [idx]: "query" }, selected);
      }
      yield mk("complete", "Prim 完成：所有节点已在 S 中，所有过期项也已处理。", {}, {}, null, true);
    } else if (algo === "boruvka") {
      const parent = Array.from({ length: n + 1 }, (_, i) => i);
      const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
      const size = new Array(n + 1).fill(1);
      yield mk("init", "Borůvka：先冻结本轮的连通块，再选边，最后判环合并。");
      while (comps > 1) {
        round++;
        components = components.map((_c, u) => find(u));
        const groups = new Map();
        for (let u = 1; u <= n; u++) { const c = components[u]; if (!groups.has(c)) groups.set(c, []); groups.get(c).push(u); }
        roundGroups = [...groups].map(([root, members]) => ({ root, members }));
        bestChoices = roundGroups.map(({ root }) => ({ root, edge: -1 }));
        const best = new Array(n + 1).fill(-1);
        yield mk("boruvka-round-start", `第 ${round} 轮开始：冻结 ${comps} 个连通块，扫描边为每块选择最轻出边。`);
        for (let i = 0; i < edges.length; i++) {
          const e = edges[i];
          const ru = components[e.u], rv = components[e.v];
          if (ru === rv) continue;
          const oldU = best[ru], oldV = best[rv];
          if (best[ru] === -1 || e.w < edges[best[ru]].w) best[ru] = i;
          if (best[rv] === -1 || e.w < edges[best[rv]].w) best[rv] = i;
          if (oldU !== best[ru] || oldV !== best[rv]) {
            bestChoices = roundGroups.map(({ root }) => ({ root, edge: best[root] }));
            yield mk("boruvka-best", `考察 ${e.u}-${e.v}（权 ${e.w}），更新 C${ru}/C${rv} 中能得到更小出边的表项。`, { [e.u]: "active", [e.v]: "query" }, { [i]: "query" }, { edge: i, ru, rv });
          }
        }
        const roundBefore = comps;
        yield mk("boruvka-choices", "本轮最轻出边表已固定。合并时若两端已连通就跳过，包括两个块重复选择同一边的情况。");
        let merged = false;
        for (const { root: c, edge } of bestChoices) {
          if (edge < 0) continue;
          const e = edges[edge];
          let a = find(e.u), b = find(e.v);
          if (a === b) { yield mk("boruvka-skip", `旧块 C${c} 选择的边 ${e.u}-${e.v} 两端已经连通，跳过重复或成环候选。`, {}, { [edge]: mstSet.has(edge) ? "update" : "dim" }, { root: c, edge }); continue; }
          const before = comps;
          if (size[a] < size[b]) [a, b] = [b, a]; parent[b] = a; size[a] += size[b]; comps--;
          mstSet.add(edge); total += BigInt(e.w);
          components = components.map((_value, u) => find(u));
          merged = true;
          yield mk("boruvka-merge", `加入旧块 C${c} 的最轻出边 ${e.u}-${e.v}（权 ${e.w}），当前连通块数 ${before}→${comps}。`, { [e.u]: "update", [e.v]: "update" }, { [edge]: "query" }, { root: c, edge, before, after: comps });
        }
        yield mk("boruvka-round-end", `第 ${round} 轮结束：${roundBefore} 个旧块合并为 ${comps} 个新块，下一轮基于新划分重新选边。`, {}, {}, { before: roundBefore, after: comps });
        if (!merged) break;
      }
      yield mk("complete", "Borůvka 完成：只剩一个连通块。", {}, {}, null, true);
    } else {
      // Kruskal
      const order = edges.map((e, i) => ({ e, i })).sort((a, b) => a.e.w - b.e.w);
      const parent = Array.from({ length: n + 1 }, (_, i) => i);
      const size = new Array(n + 1).fill(1);
      const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
      yield mk("init", "Kruskal：先把所有边按权值升序排序，依次考察。");
      for (const { e, i } of order) {
        const rx = find(e.u), ry = find(e.v);
        if (rx !== ry) {
          if (size[rx] < size[ry]) { parent[rx] = ry; size[ry] += size[rx]; } else { parent[ry] = rx; size[rx] += size[ry]; }
          mstSet.add(i); total += BigInt(e.w);
          comps--; components = components.map((_c, u) => find(u));
          yield mk("kruskal-add", `选边 ${e.u}-${e.v}（权 ${e.w}）：两端不同集合，加入生成树（总权 ${total}）。`, {}, { [i]: "query" });
        } else {
          yield mk("kruskal-skip", `跳过边 ${e.u}-${e.v}（权 ${e.w}）：两端已连通，加入会成环。`, {}, { [i]: "dim" });
        }
      }
      yield mk("complete", "Kruskal 完成。", {}, {}, null, true);
    }
  },
};
