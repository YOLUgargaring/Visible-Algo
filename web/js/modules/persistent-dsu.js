// 板块：可持久化并查集（带回退到历史版本）。
// 忠实映射 C++ 模板（数据结构/可持久化并查集-带回退到历史版本的并查集.cpp）：
//   用可持久化数组（路径复制）存储每个元素的 parent/size：叶值 <0 表示根且 -value 为集合大小，
//   >0 表示父节点编号；按大小合并、不路径压缩（保证可持久化）；backTo 直接复制根 O(1)。
// 可视化展示「按版本」的 DSU 森林状态，回退即回到历史版本。

import { Stage, el, ROLE_COLORS, drawChipRow } from "../core/scenes.js";
import { circularLayout } from "../core/layout.js";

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
<li><b>按大小合并</b>：小集合的根指向大集合的根，并把大根的大小相加。因可持久化需要，<b>不做路径压缩</b>（路径压缩会大量改动 parent，破坏版本共享）。</li>
<li><b>回退 backTo(v)</b>：直接把新版本的根指向版本 $v$ 的根，$O(1)$。</li>
<li><b>查询</b>：find 沿父链走到根；same 比较两根；size 取 $-value$。</li>
</ul>`,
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

  render(snap, stage) {
    stage.clear();
    stage.setWidth(960);
    stage.setHeight(460);
    const { n, val, versions, curVer, roles } = snap;
    drawChipRow(stage, { items: versions, active: (_item, v) => v === curVer });
    const pos = circularLayout(n, { cx: 480, cy: 260, r: 165 });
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
  },

  *run(v) {
    const { n, ops } = v;
    const val = new Array(n + 1).fill(-1);
    const versions = [val.slice()];
    const mk = (note, curVer, roles = {}, done = false, result = null) => ({
      n, val: val.slice(), versions: versions.slice(), curVer, roles, note, done, result,
    });
    const pathRoles = (p1, p2) => { const r = {}; for (const i of p1) r[i] = "query"; for (const i of p2) r[i] = "query"; return r; };
    function find(x) { const path = [x]; let p = x; while (val[p] > 0) { p = val[p]; path.push(p); } return { root: p, path }; }

    yield mk("初始：每个元素自成一个大小为 1 的集合（根节点值为 −1）。", 0);

    const results = [];
    for (let k = 0; k < ops.length; k++) {
      const op = ops[k];
      if (op.t === "union") {
        const fx = find(op.x), fy = find(op.y);
        yield mk(`操作 ${k + 1}：合并 ${op.x}、${op.y}。find(${op.x}) 沿父链 ${fx.path.join("→")} 到根 ${fx.root}；find(${op.y}) 到根 ${fy.root}。`, versions.length - 1, pathRoles(fx.path, fy.path));
        if (fx.root === fy.root) {
          versions.push(val.slice());
          yield mk(`两元素已在同一集合，无需合并（新版本 = 当前状态拷贝）。`, versions.length - 1);
          continue;
        }
        let r1 = fx.root, r2 = fy.root, s1 = -val[r1], s2 = -val[r2];
        if (s1 < s2) { [r1, r2] = [r2, r1]; [s1, s2] = [s2, s1]; }
        val[r2] = r1;
        const newVer = versions.length;
        versions.push(val.slice());
        yield mk(`按大小合并：小根 ${r2}（大小 ${s2}）指向大根 ${r1}（大小 ${s1}），先写入待完成版本 v${newVer}。`, newVer, { [r2]: "update" });
        val[r1] = -(s1 + s2);
        versions[newVer] = val.slice();
        yield mk(`大根 ${r1} 大小更新为 ${s1}+${s2}=${s1 + s2}，完成版本 v${newVer}。`, newVer, { [r1]: "mark" });
      } else if (op.t === "back") {
        for (let i = 1; i <= n; i++) val[i] = versions[op.ver][i];
        versions.push(val.slice());
        yield mk(`操作 ${k + 1}：回退到版本 v${op.ver}（复制根 O(1)），生成版本 v${versions.length - 1}。`, versions.length - 1);
      } else if (op.t === "query") {
        const fx = find(op.x), fy = find(op.y);
        const same = fx.root === fy.root;
        results.push(`${same ? "Y" : "N"}（${op.x}、${op.y} ${same ? "同" : "不同"}集合）`);
        yield mk(`操作 ${k + 1}：查询 ${op.x}、${op.y} 是否同一集合 → ${same ? "是" : "否"}。`, versions.length - 1, pathRoles(fx.path, fy.path));
      } else if (op.t === "size") {
        const fx = find(op.x);
        const sz = -val[fx.root];
        results.push(`size(${op.x}) = ${sz}`);
        yield mk(`操作 ${k + 1}：${op.x} 所在集合大小 = ${sz}。`, versions.length - 1, { [fx.root]: "query" });
      }
    }
    yield mk("全部操作完成。", versions.length - 1, {}, true, results.join("\n"));
  },
};
