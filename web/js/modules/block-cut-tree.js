// P4630：沿用作者 AC 代码的 buildRST -> 逐树 BFS -> 贡献 DP -> 乘 2。
// 临时 C++ 仅作设计参考；本模块不加载、复制或依赖该文件。
import { el, drawGrid, drawWrappedText, ROLE_COLORS } from "../core/scenes.js";
import { hierarchyLayout } from "../core/layout.js";

export const BLOCK_CUT_PRINCIPLE = String.raw`<h3>圆方树应用：P4630 铁人两项</h3>
<p><b>从点双到森林：</b>保留原图每个顶点作为圆点；给每个点双 $B_i$ 新建方点 $n+i$，把它与 $B_i$ 中的全部圆点连接。只在圆点和方点之间连边，割点自然成为多个点双共享的连接点。连通原图得到一棵树，不连通图得到森林。本模板还为孤立点建立单点点双和对应方点，因此总节点数至多 $2n$。图中<b>实线为圆方树边，虚线为原图边</b>；虚线仅供对照，不参与树的遍历。图形约定参考 <a href="https://oi-wiki.org/graph/block-forest/" target="_blank" rel="noopener noreferrer">OI Wiki 圆方树图例</a>。</p>
<p><b>为什么赋负权：</b>P4630 统计有序三元组 $(s,c,f)$，三点互异，且存在一条从 $s$ 经过 $c$ 到 $f$ 的简单路径。固定不同的端点 $s,f$，圆方树路径经过的各点双中，除两个端点外的圆点恰好都是可选中转点；这里统计的是所有可行简单路径的点集并，不是只选一条路径。令圆点 $w=-1$、方点 $w=|B_i|$，则路径点权和恰好抵消相邻点双重复的割点并去掉两个端点，等于合法 $c$ 的数量。</p>
<p><b>从端点对转为节点贡献：</b>不枚举全部端点对，而计算每个圆方树节点 $u$ 被多少条圆点端点路径经过，并乘以 $w[u]$。按作者提供的 AC 代码，先对每棵树做 BFS 得到本连通块圆点数 $C$，恢复访问标记后再 DFS。$cnt[v]$ 表示子树中的圆点数，方点本身不作为端点。进入 $u$ 时，$sum$ 在圆点初始化为 1、方点为 0，圆点自身也可作为路径端点。</p>
<ul>
<li>每个孩子 $v$ 递归完成后，先累加 $w[u]\cdot sum\cdot cnt[v]$：一端来自已处理部分，另一端来自新孩子，两端路径经过 $u$；随后 $sum\gets sum+cnt[v]$，避免重复计算同一无序端点对。</li>
<li>处理完孩子，再累加 $w[u]\cdot sum\cdot(C-sum)$，覆盖本子树与父方向之间的端点对；然后才令 $cnt[u]=sum$。每棵树必须使用自己的 $C$，不能用全图 n。</li>
<li>所有森林的贡献相加后乘 2，表示交换起点和终点。圆点贡献为负，中间累计值也可能为负，这是扣除重复和端点的正常过程；最终结果非负。C++ 需要 64 位整数，网页限制下答案安全。</li>
</ul>
<p><b>复杂度：</b>Tarjan 为 $O(n+m)$ 时间、$O(n+m)$ 空间；圆方森林节点和边均为 $O(n)$，构造、BFS 和树形 DP 额外为 $O(n)$ 时间与空间，含最坏 $O(n)$ 的递归栈。全过程为 $O(n+m)$，不计网页回放与绘图。参考 C++ 模板提供点双与建树接口，P4630 的应用 DP 按作者本轮提供的 AC 代码设计。</p>`;

const PHASE = {
  "rst-start": "保留原图圆点", "rst-square": "新建点双方点", "rst-link": "逐条连接成员", "rst-ready": "圆方森林构建完成",
  "weight-circles": "圆点赋权 −1", "weight-square": "方点赋点双大小", "weight-ready": "计数权值准备完成", "rst-path-idea": "解释一对端点的路径权值",
  "bfs-start": "本棵树开始 BFS", "bfs-pop": "统计圆点", "bfs-enqueue": "沿实线入队", "bfs-done": "得到本连通块圆点数", "bfs-reset": "恢复访问标记",
  "dp-enter": "DFS 进入并初始化 sum", "dp-descend": "递归处理孩子", "dp-child-preview": "计算孩子方向贡献", "dp-child-add": "提交孩子方向贡献",
  "dp-merge": "合并孩子圆点数", "dp-parent-preview": "计算父方向贡献", "dp-parent-add": "提交父方向贡献", "dp-finish": "提交 cnt 并返回",
  "component-done": "本棵树完成", "double": "端点有序化乘 2", complete: "P4630 求解完成",
};
const label = (u, n) => u <= n ? String(u) : `B${u - n}(#${u})`;

function forestLayout(n, components) {
  const tree = Array.from({ length: n + components.length + 1 }, () => []);
  components.forEach((b, i) => b.vertices.forEach((u) => { tree[u].push(n + i + 1); tree[n + i + 1].push(u); }));
  const children = tree.map(() => []), seen = new Set(), roots = [];
  for (let u = 1; u < tree.length; u++) if (!seen.has(u)) {
    roots.push(u); seen.add(u); const queue = [u];
    for (const x of queue) for (const v of tree[x]) if (!seen.has(v)) { seen.add(v); children[x].push(v); queue.push(v); }
  }
  // 完整成员关系只用于静态布局；可见的方点/实线由 run 实际创建，绝不提前展示。
  return hierarchyLayout(roots, (u) => children[u], { w: 960, h: 400, gapY: 76, minGapY: 76, minLeafSpan: 64, padX: 60, padY: 100, bottomPad: 64 });
}

function pathExample(n, tree, weight, components) {
  for (let s = 1; s <= n; s++) {
    const parent = Array(tree.length).fill(-1), queue = [s]; parent[s] = 0;
    for (const u of queue) for (const v of tree[u]) if (parent[v] < 0) { parent[v] = u; queue.push(v); }
    const f = queue.filter((u) => u <= n && u !== s).at(-1);
    if (!f) continue;
    const path = []; for (let u = f; u; u = parent[u]) path.push(u); path.reverse();
    const candidates = [...new Set(path.filter((u) => u > n).flatMap((u) => components[u - n - 1].vertices))].filter((u) => u !== s && u !== f);
    return { s, f, path, candidates, value: path.reduce((sum, u) => sum + weight[u], 0) };
  }
  return null;
}

export function createBlockCutMode(base) {
  return {
    id: "block-cut-tree", name: "圆方树运用例题（P4630）", codeFile: base.codeFile, principle: BLOCK_CUT_PRINCIPLE,
    inputs: [
      { type: "number", id: "n", label: "原图节点数 n", min: 1, max: 12, value: 6 },
      { type: "textarea", id: "edges", label: "P4630 无向边（每行 u v）", rows: 7, value: "1 2\n2 3\n3 1\n3 4\n4 5\n5 6\n6 4", hint: "简单无向无权图，可不连通；不输入圆方树边、点权或查询" },
    ],
    boundsNote: `演示来源：<a href="https://www.luogu.com.cn/problem/P4630" target="_blank" rel="noopener noreferrer">P4630 · 铁人两项</a>。n=1~12、边数≤20，原题为无自环、无重边的简单无向图。统计三点互异且存在 s→c→f 简单路径的有序三元组数。不连通图逐棵圆方树处理；无边和孤立点合法。`,
    parse(raw) {
      const p = base.parse(raw); if (!p.ok) return p;
      if (p.value.ignoredLoops) return { ok: false, error: "P4630 使用简单图，不接受自环；原割点/点双模式仍按源码忽略自环。" };
      const seen = new Set();
      for (const { u, v } of p.value.edges) {
        const key = `${Math.min(u, v)},${Math.max(u, v)}`;
        if (seen.has(key)) return { ok: false, error: `P4630 使用简单图，边 ${u}-${v} 重复（反向输入也算同一条边）。` };
        seen.add(key);
      }
      return p;
    },
    randomExample() {
      const n = 5 + Math.floor(Math.random() * 4), edges = [];
      for (let u = 1; u <= n; u++) for (let v = u + 1; v <= n; v++) if (edges.length < 20 && Math.random() < .32) edges.push(`${u} ${v}`);
      return { n, edges: edges.join("\n") };
    },
    teachingExample() { return { n: 9, edges: "1 2\n2 3\n3 1\n3 4\n4 5\n5 3\n5 6\n7 8" }; },
    *run(v) {
      let last = null;
      for (const s of base.run(v)) {
        last = s;
        yield { ...s, section: "tarjan", contextTitle: "圆方树 P4630 · 前置 Tarjan", phase: s.done ? "tarjan-ready" : s.phase, done: false, result: null,
          note: s.done ? "割点和全部点双已从同一次 DFS 得到；接下来按每个点双的成员逐条构建圆方森林。" : s.note };
      }
      const { n, edges } = v, components = last.components, totalNodes = n + components.length, pos = forestLayout(n, components);
      const tree = Array.from({ length: totalNodes + 1 }, () => []), created = Array.from({ length: totalNodes + 1 }, (_, u) => u > 0 && u <= n), rstEdges = [];
      const weight = Array(totalNodes + 1).fill(null), cnt = Array(totalNodes + 1).fill(null), sum = Array(totalNodes + 1).fill(null), visited = Array(totalNodes + 1).fill(false);
      const dpState = Array(totalNodes + 1).fill(0), parent = Array(totalNodes + 1).fill(0), pairs = Array(totalNodes + 1).fill(0), contribution = Array(totalNodes + 1).fill(0);
      const ledger = [], stack = [], completed = [];
      let focus = 0, total = 0, answer = null, componentSize = 0, componentRoot = 0, queue = [], queueHead = 0, members = [], example = null;
      const mk = (phase, note, event = null, done = false) => ({
        n, edges, components, cut: last.cut, totalNodes, pos, section: "rst", phase, note, done, result: done ? String(answer) : null,
        tree: tree.map((a) => a.slice()), created: created.slice(), rstEdges: rstEdges.map((e) => ({ ...e })), weight: weight.slice(), cnt: cnt.slice(), sum: sum.slice(), visited: visited.slice(),
        dpState: dpState.slice(), parent: parent.slice(), pairs: pairs.slice(), contribution: contribution.slice(), ledger: ledger.map((e) => ({ ...e })),
        focus, total, answer, componentSize, componentRoot, queue: queue.slice(), queueHead, members: members.slice(), stack: stack.slice(), completed: completed.map((c) => ({ ...c })), example, event,
      });
      yield mk("rst-start", "保留全部原图顶点为圆点。虚线仅表示原图；实线边尚未创建，方点也未创建。");
      for (const [i, b] of components.entries()) {
        const id = n + i + 1; created[id] = true; focus = id;
        yield mk("rst-square", `为 B${i + 1}={${b.vertices.join(",")}} 新建方点 #${id}；接下来按源码成员顺序逐条连接。`);
        for (const u of b.vertices) {
          tree[id].push(u); tree[u].push(id); rstEdges.push({ u, v: id }); focus = id;
          yield mk("rst-link", `圆点 ${u} 属于 B${i + 1}：添加实线 ${u}—B${i + 1}（#${id}）。圆点可以连接多个所属点双方点。`, { kind: "link", u, v: id });
        }
      }
      focus = 0;
      yield mk("rst-ready", `已建 ${n} 个圆点、${components.length} 个方点和 ${rstEdges.length} 条实线。原图虚线保留作参照，遍历时只走实线。`);
      for (let u = 1; u <= n; u++) weight[u] = -1;
      yield mk("weight-circles", "全部圆点权值设为 −1：在路径权值和中抵消重复割点并扣除端点，不是原图输入的边权或点权。");
      for (const [i, b] of components.entries()) {
        focus = n + i + 1; weight[focus] = b.vertices.length;
        yield mk("weight-square", `B${i + 1} 含 ${b.vertices.length} 个原图顶点，方点 #${focus} 权值设为 ${weight[focus]}。`);
      }
      focus = 0;
      yield mk("weight-ready", "计数权值就绪：路径上的点双提供所有可用顶点，路径上的圆点负权抵消重复和两个端点。");
      example = pathExample(n, tree, weight, components);
      yield mk("rst-path-idea", example ? `只用端点 ${example.s}、${example.f} 解释权值：圆方树路径 ${example.path.map((u) => label(u, n)).join("→")} 的点权和为 ${example.value}，可选中转点 {${example.candidates.join(",")}}。总答案随后改用节点贡献 DP 求出。` : "每个连通块都只有一个原图圆点，没有不同且连通的端点对；仍完整执行逐树 BFS 与 DP。");
      function* dfs(u, fa) {
        visited[u] = true; parent[u] = fa; sum[u] = u <= n ? 1 : 0; dpState[u] = 1; stack.push(u); focus = u;
        yield mk("dp-enter", `进入 ${label(u, n)}：${u <= n ? "圆点自身可作端点，sum=1" : "方点不能作端点，sum=0"}；cnt 尚未提交。本树 C=${componentSize}。`);
        for (const w of tree[u]) if (w !== fa) {
          yield mk("dp-descend", `${label(u, n)} 先递归孩子 ${label(w, n)}，等 cnt[孩子] 完成后才计算跨部分的路径数。`, { kind: "descend", u, v: w });
          yield* dfs(w, u); focus = u;
          const left = sum[u], right = cnt[w], p = left * right, delta = weight[u] * p;
          yield mk("dp-child-preview", `孩子 ${label(w, n)} 返回：已处理圆点 ${left} × 孩子圆点 ${right} = ${p} 条无序端点路径；乘 w=${weight[u]}，本项贡献 ${delta}，尚未加入总量。`, { kind: "preview-child", u, v: w, left, right, pairs: p, delta });
          total += delta; pairs[u] += p; contribution[u] += delta;
          ledger.push({ u, v: w, kind: "child", left, right, pairs: p, delta, total });
          yield mk("dp-child-add", `提交孩子方向贡献：${weight[u]} × ${left} × ${right} = ${delta}；未乘 2 总量变为 ${total}。sum 仍为 ${sum[u]}。`, { kind: "child-contribution", u, v: w, left, right, pairs: p, delta });
          sum[u] += cnt[w];
          yield mk("dp-merge", `再合并圆点数：sum[${label(u, n)}] 从 ${left} 加上 cnt[${label(w, n)}]=${cnt[w]}，变为 ${sum[u]}，供下一个孩子使用。`, { kind: "merge", u, v: w });
        }
        focus = u;
        const left = sum[u], right = componentSize - sum[u], p = left * right, delta = weight[u] * p;
        yield mk("dp-parent-preview", `全部孩子完成：本子树圆点 ${left}，父方向圆点 C−sum=${componentSize}−${left}=${right}；本项 ${weight[u]}×${left}×${right}=${delta}。`, { kind: "preview-parent", u, left, right, pairs: p, delta });
        total += delta; pairs[u] += p; contribution[u] += delta;
        ledger.push({ u, v: fa, kind: "parent", left, right, pairs: p, delta, total });
        yield mk("dp-parent-add", `提交父方向贡献 ${delta}，未乘 2 总量=${total}；${right ? "覆盖子树内与子树外的端点对" : "没有父方向圆点，本项为 0"}。`, { kind: "parent-contribution", u, left, right, pairs: p, delta });
        cnt[u] = sum[u]; dpState[u] = 2; stack.pop();
        yield mk("dp-finish", `最后提交 cnt[${label(u, n)}]=${cnt[u]} 并返回；该点累计经过路径 ${pairs[u]} 条、加权贡献 ${contribution[u]}。`);
      }
      for (let root = 1; root <= totalNodes; root++) if (!visited[root]) {
        componentRoot = root; componentSize = 0; queue = [root]; queueHead = 0; members = []; visited[root] = true; focus = root;
        yield mk("bfs-start", `从 ${label(root, n)} 开始本棵树的 BFS；只统计圆点，方点不增加 C。`);
        while (queueHead < queue.length) {
          const u = queue[queueHead++]; members.push(u); focus = u;
          if (u <= n) componentSize++;
          yield mk("bfs-pop", `出队 ${label(u, n)}：${u <= n ? "是原图圆点，C 加 1" : "是方点，C 不变"}；当前已统计 C=${componentSize}，队列尚需处理。`);
          for (const w of tree[u]) if (!visited[w]) {
            visited[w] = true; queue.push(w);
            yield mk("bfs-enqueue", `沿实线 ${label(u, n)}—${label(w, n)} 首次发现邻点，标记并入队；不沿原图虚线扫描。`, { kind: "enqueue", u, v: w });
          }
        }
        yield mk("bfs-done", `本棵树的 BFS 完成，共 ${members.length} 个圆方树节点，其中圆点 C=${componentSize}；后续 DP 用此 C，而非全图 n=${n}。`);
        for (const u of members) visited[u] = false;
        queue = []; queueHead = 0; focus = root;
        yield mk("bfs-reset", "按 AC 代码恢复这棵树所有节点的访问标记，再从同一根进行贡献 DFS；其它已完成树的标记保留。");
        yield* dfs(root, 0);
        completed.push({ root, circles: componentSize }); focus = 0;
        yield mk("component-done", `根 ${label(root, n)} 所在树处理完毕，C=${componentSize}；保留已访问标记和累计贡献，继续寻找下一棵树。`);
      }
      answer = total * 2; focus = 0;
      yield mk("double", `全部无序端点对的合法中转点贡献为 ${total}；交换 s、f 形成两种有序三元组，${total}×2=${answer}。`);
      yield mk("complete", `P4630 答案为 ${answer}；三点互不相同，统计是否存在合法简单路径，不按不同路径重复计数。`, null, true);
    },
    render(s, stage) {
      if (s.section === "tarjan") { base.render(s, stage); return; }
      renderBlockCut(s, stage);
    },
  };
}

function renderBlockCut(s, stage) {
  stage.clear(); stage.setWidth(960); stage.setHeight(s.pos.requiredHeight + 100); stage.ensureWidth(s.pos.requiredWidth);
  stage.caption(`圆方树应用 · P4630 · ${PHASE[s.phase]}`);
  const write = (t, y, size = 11, color = "#475569") => drawWrappedText(stage, t, 28, y, { maxWidth: stage.w - 56, baseSize: size, lineHeight: 17, conservative: true, fill: color }).height;
  write(s.phase === "rst-path-idea" && s.example ? "实线：圆方树，虚线：原图。紫色实线路径连接 s、f；绿色圆点可作中转点（也可能位于这条树路径之外）。" : "实线：圆方树成员边（参与 BFS/DP）；虚线：原图圆点之间的边（仅参照）。圆点为原顶点，方点 Bᵢ 为点双；两类边允许重叠。", 48, 10.5);
  const activeEdge = s.event && "v" in s.event ? [s.event.u, s.event.v].sort((a, b) => a - b).join(",") : "";
  for (const e of s.edges) {
    const a = s.pos.get(e.u), b = s.pos.get(e.v);
    el("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: "#94a3b8", "stroke-width": 1.5, "stroke-dasharray": "5 4", opacity: .7, "data-kind": "original-edge" }, stage.root);
  }
  const idea = s.phase === "rst-path-idea" ? s.example : null;
  for (const e of s.rstEdges) {
    const a = s.pos.get(e.u), b = s.pos.get(e.v), selected = activeEdge === [e.u, e.v].sort((x, y) => x - y).join(",");
    const pathEdge = idea && idea.path.some((u, i) => i && ((u === e.u && idea.path[i - 1] === e.v) || (u === e.v && idea.path[i - 1] === e.u)));
    el("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: selected || pathEdge ? "#9333ea" : "#2563eb", "stroke-width": selected || pathEdge ? 3.4 : 2, "data-kind": "rst-edge" }, stage.root);
  }
  for (let u = 1; u <= s.totalNodes; u++) if (s.created[u]) {
    const p = s.pos.get(u), role = u === s.focus ? "query" : idea?.candidates.includes(u) ? "update" : s.dpState[u] === 2 ? "update" : s.phase.startsWith("bfs-") && s.visited[u] ? "mark" : u <= s.n && s.cut[u] ? "result" : "base", c = ROLE_COLORS[role];
    if (u <= s.n) el("circle", { cx: p.x, cy: p.y, r: 18, fill: c.fill, stroke: c.stroke, "stroke-width": 2.2 }, stage.root);
    else el("rect", { x: p.x - 19, y: p.y - 19, width: 38, height: 38, rx: 2, fill: role === "base" ? "#fff7ed" : c.fill, stroke: role === "base" ? "#ea580c" : c.stroke, "stroke-width": 2.2 }, stage.root);
    el("text", { x: p.x, y: p.y + 1, "text-anchor": "middle", "dominant-baseline": "middle", "font-size": 12, "font-weight": 700, fill: c.text }, stage.root).textContent = u <= s.n ? u : `B${u - s.n}`;
    el("rect", { x: p.x - 30, y: p.y + 24, width: 60, height: 17, rx: 3, fill: "#fff", opacity: .94 }, stage.root);
    el("text", { x: p.x, y: p.y + 36, "text-anchor": "middle", "font-size": 10, fill: "#64748b" }, stage.root).textContent = `#${u} w=${s.weight[u] ?? "—"}`;
  }
  let y = Math.max(s.pos.requiredHeight, ...[...s.pos.values()].map((p) => p.y + 65));
  y += write(s.note, y, 12, "#334155") + 18;
  y += write(`未乘 2 累计值 A=${s.total}${s.answer === null ? "" : `；有序三元组答案 2A=${s.answer}`}。负的中间项表示圆点扣除，不代表负的方案数。`, y, 12, s.total < 0 ? "#b91c1c" : "#15803d") + 12;
  y += write(`本棵树根：${s.componentRoot ? label(s.componentRoot, s.n) : "待选"}；圆点 C=${s.componentSize}${s.phase.startsWith("bfs-") && s.phase !== "bfs-done" && s.phase !== "bfs-reset" ? "（BFS 统计中）" : ""}；待处理队列：${s.queue.slice(s.queueHead).map((u) => label(u, s.n)).join(" → ") || "空"}`, y) + 8;
  y += write(`DFS 调用栈：${s.stack.map((u) => label(u, s.n)).join(" → ") || "空"}；方点不计入 cnt，cnt 在节点返回时才提交。`, y) + 14;
  const table = (ids, title) => {
    y += write(title, y, 11, "#334155") + 6;
    drawGrid(stage, { x: 28, y, rows: 6, cols: ids.length, rowW: 112, cellW: 65, cellH: 27, colLabel: (j) => ids[j] <= s.n ? `u=${ids[j]}` : `B${ids[j] - s.n} #${ids[j]}`, rowLabel: (r) => ["计数权值 w", "本点 sum", "已提交 cnt", "累计路径数", "累计贡献", "访问状态"][r],
      get: (r, j) => { const u = ids[j]; return !s.created[u] ? "—" : r === 0 ? s.weight[u] ?? "—" : r === 1 ? s.sum[u] ?? "—" : r === 2 ? s.cnt[u] ?? "—" : r === 3 ? s.pairs[u] : r === 4 ? s.contribution[u] : s.phase.startsWith("bfs-") ? s.visited[u] ? s.members.includes(u) ? "已统计" : "已入队" : "未访" : ["未访", "递归中", "完成"][s.dpState[u]]; },
      role: (_r, j) => ids[j] === s.focus ? "query" : s.dpState[ids[j]] === 2 ? "update" : "base" });
    y += 204;
  };
  table(Array.from({ length: s.n }, (_, i) => i + 1), "圆点状态：原图顶点可作为路径端点");
  table(Array.from({ length: s.components.length }, (_, i) => s.n + i + 1), "方点状态：对应点双，不作为路径端点");
  y += write(`贡献账本（最近 6 笔 / 共 ${s.ledger.length} 笔；上表保留每个节点的全部累计）：`, y, 11, "#334155") + 6;
  for (const e of s.ledger.slice(-6)) y += write(`${label(e.u, s.n)} ${e.kind === "child" ? `合入 ${label(e.v, s.n)}` : "父方向"}：${s.weight[e.u]} × ${e.left} × ${e.right} = ${e.delta}；A=${e.total}`, y, 11, e.delta < 0 ? "#b91c1c" : "#15803d") + 6;
  if (!s.ledger.length) y += write("尚无已提交贡献。先完成建树、赋权与本棵树圆点计数。", y) + 6;
  stage.ensureHeight(y + 24);
}
