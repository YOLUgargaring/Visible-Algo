// 板块：可持久化并查集（带回退到历史版本）。
// 忠实映射 C++ 模板（数据结构/可持久化并查集-带回退到历史版本的并查集.cpp）：
//   用可持久化数组（路径复制）存储每个元素的 parent/size：叶值 <0 表示根且 -value 为集合大小，
//   >0 表示父节点编号；按大小合并、不路径压缩（保证可持久化）；backTo 直接复制根 O(1)。
// 可视化展示「按版本」的 DSU 森林状态，回退即回到历史版本。

import { el, ROLE_COLORS, drawChipRow, drawArray, drawWrappedText } from "../core/scenes.js";
import { circularLayout } from "../core/layout.js";
import { PersistentValues, drawPersistentPair } from "../core/persistent.js";

const MAX_N = 9;

function arrow(stage, x1, y1, x2, y2, color) {
  const dx = x2 - x1, dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 1) return;
  const ux = dx / len, uy = dy / len, r = 19;
  const ex = x1 + ux * r, ey = y1 + uy * r;
  const ax = x2 - ux * r, ay = y2 - uy * r;
  el("line", { x1: ex, y1: ey, x2: ax, y2: ay, stroke: color, "stroke-width": 1.6 }, stage.root);
  el("polygon", {
    points: `${ax},${ay} ${ax - ux * 9 + uy * 4.5},${ay - uy * 9 - ux * 4.5} ${ax - ux * 9 - uy * 4.5},${ay - uy * 9 + ux * 4.5}`,
    fill: color,
  }, stage.root);
}

export default {
  id: "persistent-dsu",
  name: "可持久化并查集",
  category: "数据结构",
  codeFile: "数据结构/可持久化并查集-带回退到历史版本的并查集.cpp",

  summary: "并查集 + 历史版本：支持合并、回退到任意历史版本、连通性与集合大小查询。",

  principle: `可持久化并查集用「可持久化数组」保存每个元素的 parent/size，从而支持回退到历史版本。
<ul>
<li><b>存储</b>：叶值 $&lt;0$ 表示该点是根且 $-value$ 是集合大小；$>0$ 表示父节点编号。</li>
<li><b>按大小合并</b>：小集合的根指向大集合的根，并把大根的大小相加。本模板<b>不做路径压缩</b>，避免大量持久化写入或原地改动旧版本；按大小合并保证每个版本父链长 $O(\\log n)$。</li>
<li><b>回退 backTo(v)</b>：直接把新版本的根指向版本 $v$ 的根，$O(1)$。</li>
<li><b>查询</b>：find 沿父链走到根；same 比较两根；size 取 $-value$。每次读取父指针又要在持久化线段树中走 $O(\\log n)$，所以 find、合并、连通性与大小查询为 $O(\\log^2 n)$，不能只算父链一层对数。</li>
</ul>一次有效合并进行<b>两次路径复制写入</b>：先写小根的父指针，再写大根的负大小；两次完成才发布新版本根。网页上方的森林属于已提交版本，下方树中的草稿只用于观察写入。数组缓存仅用于绘图，find 实际逐次访问持久化树，复杂度不计网页快照与绘图成本。`,
  boundsNote: `n：1 ≤ n ≤ ${MAX_N}；操作：<code>u x y</code> 合并（基于最新版本）、<code>b ver</code> 回退到 ver、<code>q x y</code> 查询是否同集合、<code>s x</code> 查询集合大小；操作数 ≤ 20。`,

  inputs: [
    { type: "number", id: "n", label: "元素个数 n", min: 1, max: MAX_N, value: 6 },
    { type: "textarea", id: "ops", label: "操作（每行一条）", rows: 5, value: "u 1 2\nu 3 4\nu 2 4\nq 1 4\ns 1\nb 1\nq 1 3", hint: "u x y 合并 | b ver 回退 | q x y 同集合? | s x 大小" },
  ],

  problems: [
    { name: "洛谷 P3402 · 可持久化并查集", url: "https://www.luogu.com.cn/problem/P3402", tpl: true },
  ],
  recommended: [],

  parse(raw) {
    const n = Number(raw.n);
    if (!Number.isInteger(n) || n < 1 || n > MAX_N) return { ok: false, error: `n 必须是 1~${MAX_N} 的整数。` };
    const ops = [];
    let verCount = 1;
    for (const line of String(raw.ops || "").split(/\n/).map((s) => s.trim()).filter(Boolean)) {
      const p = line.split(/\s+/);
      const num = (s) => { const v = Number(s); return Number.isSafeInteger(v) ? v : null; };
      if (p[0] === "u" && p.length === 3) {
        const x = num(p[1]), y = num(p[2]);
        if (x == null || y == null || x < 1 || x > n || y < 1 || y > n) return { ok: false, error: `元素编号非法：${line}` };
        ops.push({ t: "union", x, y }); verCount++;
      } else if (p[0] === "b" && p.length === 2) {
        const ver = num(p[1]);
        if (ver == null || ver < 0 || ver >= verCount) return { ok: false, error: `版本号非法：${line}` };
        ops.push({ t: "back", ver }); verCount++;
      } else if (p[0] === "q" && p.length === 3) {
        const x = num(p[1]), y = num(p[2]);
        if (x == null || y == null || x < 1 || x > n || y < 1 || y > n) return { ok: false, error: `元素编号非法：${line}` };
        ops.push({ t: "query", x, y });
      } else if (p[0] === "s" && p.length === 2) {
        const x = num(p[1]);
        if (x == null || x < 1 || x > n) return { ok: false, error: `元素编号非法：${line}` };
        ops.push({ t: "size", x });
      } else return { ok: false, error: `无法识别的操作：${line}` };
    }
    if (ops.length > 20) return { ok: false, error: "操作数过多（≤20）。" };
    return { ok: true, value: { n, ops } };
  },

  randomExample() {
    const n = 5 + Math.floor(Math.random() * 4);
    const ops = [];
    let verCount = 1;
    for (let i = 0; i < 6; i++) {
      const x = 1 + Math.floor(Math.random() * n), y = 1 + Math.floor(Math.random() * n);
      ops.push(`u ${x} ${y}`); verCount++;
      if (Math.random() < 0.4) ops.push(`q ${x} ${y}`);
    }
    return { n, ops: ops.join("\n") };
  },

  teachingExample() {
    return { n: 6, ops: "u 1 2\nu 3 4\nu 2 4\nu 5 1\ns 5\nu 3 5\nb 1\nq 1 3\nq 1 2\ns 2" };
  },

  render(snap, stage) {
    stage.clear();
    stage.setWidth(960);
    stage.setWidth(960);
    stage.setHeight(460);
    stage.ensureWidth(snap.n * 94 + 56);
    const { n, val, versions, curVer, roles, nodes, roots, compareVer, draftRoot, event, freshFrom } = snap;
    const chips = drawChipRow(stage, { items: versions, active: (_item, v) => v === curVer });
    const top = 36 + chips.height;
    stage.caption(`已提交 v${curVer} 的并查集森林 · 父链不压缩；下方线段树保存 parent/size`, top);
    drawArray(stage, { y: top + 26, values: val.slice(1), cellW: 48, sub: (_v, i) => `[${i + 1}]` });
    const pos = circularLayout(n, { cx: stage.w / 2, cy: top + 188, r: 96, w: stage.w, h: top + 324 });
    // 父指针箭头
    for (let i = 1; i <= n; i++) {
      if (val[i] > 0) {
        const p = pos.get(i), pp = pos.get(val[i]);
        arrow(stage, p.x, p.y, pp.x, pp.y, roles[i] === "update" ? "#16a34a" : "#94a3b8");
      }
    }
    // 节点
    for (let i = 1; i <= n; i++) {
      const p = pos.get(i);
      const role = roles[i] || "base";
      const c = ROLE_COLORS[role] || ROLE_COLORS.base;
      const isRoot = val[i] < 0;
      const r = isRoot ? 19 : 17;
      el("circle", { cx: p.x, cy: p.y, r, fill: isRoot ? "#dbeafe" : c.fill, stroke: isRoot ? "#3b82f6" : c.stroke, "stroke-width": 1.8 }, stage.root);
      el("text", { x: p.x, y: p.y + 1, "text-anchor": "middle", "dominant-baseline": "middle", fill: "#1f2937", "font-size": 13, "font-weight": 700 }, stage.root).textContent = i;
      if (isRoot) el("text", { x: p.x, y: p.y + r + 11, "text-anchor": "middle", fill: "#1d4ed8", "font-size": 10.5 }, stage.root).textContent = `size=${-val[i]}`;
    }
    const bottom = drawPersistentPair(stage, { n, nodes, leftRoot: snap.compareRoot ?? roots[compareVer], rightRoot: draftRoot ?? roots[curVer],
      y: top + 366, leftLabel: snap.compareRoot == null ? `v${compareVer}` : "写1后的草稿", rightLabel: draftRoot == null ? `v${curVer}` : `草稿 v${roots.length}（写 ${snap.writePass}/2）`,
      sums: false, active: event.node ? [event.node] : [], freshFrom });
    const info = drawWrappedText(stage, snap.merge
      ? `按大小合并：小根 ${snap.merge.small}（${snap.merge.smallSize}）→ 大根 ${snap.merge.big}（${snap.merge.bigSize}）。写1：parent[${snap.merge.small}]=${snap.merge.big}；写2：value[${snap.merge.big}]=-${snap.merge.bigSize + snap.merge.smallSize}。只有两写完成才提交。`
      : "叶值 < 0：根与负大小；叶值 > 0：父节点。内部节点只存子指针（·）。回退和重复合并只复用根，不复制整棵树。",
    28, bottom + 24, { maxWidth: stage.w - 56 });
    stage.ensureHeight(bottom + info.height + 40);
  },

  *run(v) {
    const { n, ops } = v;
    const tree = new PersistentValues(new Array(n + 1).fill(-1), false), nodes = tree.nodes;
    const roots = [tree.root], versions = [tree.leaves(tree.root)];
    let curVer = 0, compareVer = 0, compareRoot = null, draftRoot = null, freshFrom = null, writePass = 0, merge = null;
    const mk = (phase, note, event = {}, roles = {}, done = false, result = null) => ({
      n, nodes: nodes.map((x) => ({ ...x })), roots: roots.slice(), val: versions[curVer].slice(),
      versions: versions.map((x) => x.slice()), curVer, compareVer, compareRoot, draftRoot, freshFrom, writePass,
      merge: merge && { ...merge }, event: structuredClone(event), roles: { ...roles }, phase, note, done, result,
    });
    function* find(x) {
      const path = [];
      while (true) {
        path.push(x);
        let value = 0;
        const roles = Object.fromEntries(path.map((p) => [p, "query"]));
        for (const e of tree.read(roots[curVer], x)) {
          value = e.total;
          yield mk(`find-${e.kind}`, e.kind === "visit" ? `find：读取 value[${x}]，在持久化数组中访问 #${e.node} [${e.l},${e.r}]。`
            : `读到 value[${x}]=${value}：${value < 0 ? `是根，集合大小 ${-value}` : `沿父链转向 ${value}`}。不做路径压缩。`, { ...e, element: x, path: path.slice() }, roles);
        }
        if (value < 0) return { root: x, size: -value, path };
        x = value;
      }
    }
    yield mk("build", "初始：线段树叶值均为 −1，每个元素自成大小为 1 的集合。");
    const results = [];
    for (let k = 0; k < ops.length; k++) {
      const op = ops[k];
      compareVer = curVer; compareRoot = null; freshFrom = null; merge = null; writePass = 0;
      if (op.t === "union") {
        const fx = yield* find(op.x), fy = yield* find(op.y);
        if (fx.root === fy.root) {
          roots.push(roots[curVer]); versions.push(versions[curVer].slice()); curVer++;
          yield mk("union-alias", `两元素已同集合：v${curVer} 复用根 #${roots[curVer]}，不分配树节点。`);
          continue;
        }
        let r1 = fx.root, r2 = fy.root, s1 = fx.size, s2 = fy.size;
        if (s1 < s2) { [r1, r2] = [r2, r1]; [s1, s2] = [s2, s1]; }
        merge = { big: r1, small: r2, bigSize: s1, smallSize: s2 }; freshFrom = nodes.length;
        yield mk("union-plan", `按大小合并：${s2} ≤ ${s1}，需要两次持久化单点写，再发布 v${roots.length}。`);
        let base = roots[curVer];
        for (const [pos, value] of [[r2, r1], [r1, -(s1 + s2)]]) {
          writePass++;
          if (writePass === 2) compareRoot = base;
          for (const e of tree.write(base, pos, value, roots.length)) {
            draftRoot = e.root;
            yield mk(`union-${e.kind}`, `写 ${writePass}/2：${e.kind === "clone" ? `复制 #${e.old} → #${e.node}，未走分支继续共享` : e.kind === "write" ? `叶 value[${pos}]：${e.before} → ${value}` : `回溯 #${e.node}，子指针已改接`}。当前仍未提交。`, { ...e, pass: writePass }, { [pos]: "update" });
          }
          base = draftRoot;
        }
        roots.push(draftRoot); versions.push(tree.leaves(draftRoot)); curVer++; draftRoot = null; compareRoot = null;
        yield mk("union-commit", `两次写入完成：v${curVer} 提交，大根 ${r1} 的大小为 ${s1 + s2}；旧根仍可查询。`, { ...merge, allocated: nodes.length - freshFrom });
      } else if (op.t === "back") {
        compareVer = op.ver;
        roots.push(roots[op.ver]); versions.push(versions[op.ver].slice()); curVer++;
        yield mk("back", `操作 ${k + 1}：v${curVer} 直接复用 v${op.ver} 的根 #${roots[curVer]}，O(1) 回退，不新建树节点。`);
      } else if (op.t === "query") {
        const fx = yield* find(op.x), fy = yield* find(op.y);
        const same = fx.root === fy.root;
        results.push(`${same ? "Y" : "N"}（${op.x}、${op.y} ${same ? "同" : "不同"}集合）`);
        yield mk("query-result", `操作 ${k + 1}：两根 ${fx.root}、${fy.root} ${same ? "相同" : "不同"} → ${same ? "是" : "否"}。`, { xRoot: fx.root, yRoot: fy.root, same });
      } else if (op.t === "size") {
        const fx = yield* find(op.x);
        results.push(`size(${op.x}) = ${fx.size}`);
        yield mk("size-result", `操作 ${k + 1}：根 ${fx.root} 的叶值为 ${-fx.size}，集合大小 = ${fx.size}。`, { answer: fx.size }, { [fx.root]: "query" });
      }
    }
    compareVer = curVer; compareRoot = null; freshFrom = null; merge = null;
    yield mk("complete", "全部操作完成。森林与持久化根均属于已提交的最新版本。", {}, {}, true, results.join("\n"));
  },
};
