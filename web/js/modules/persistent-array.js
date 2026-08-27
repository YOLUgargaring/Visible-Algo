// 板块：可持久化数组（主席数组）。
// 忠实映射 C++ 模板（数据结构/可持久化数组-历史版本数组单点修改,单点查询,区间和查询.cpp）：
//   用可持久化线段树做「路径复制」——单点修改时只克隆根到叶路径上的 O(log n) 个节点，
//   其余子树与旧版本共享；新版本 = 新根 + 克隆路径。copyFrom 为 O(1)（复用根）。

import { Stage, el, drawCell, drawChipRow } from "../core/scenes.js";
import { layoutPersist } from "../core/seg.js";

const MAX_N = 10;
const MAX_ABS = 1_000_000;

export default {
  id: "persistent-array",
  name: "可持久化数组",
  category: "数据结构",
  codeFile: "数据结构/可持久化数组-历史版本数组单点修改,单点查询,区间和查询.cpp",

  summary: "支持历史版本的单点修改/查询/区间和，每次修改只新建 O(log n) 个节点，其余共享。",

  principle: `可持久化数组用可持久化线段树保存每个历史版本。核心是「路径复制」：
<ul>
<li><b>版本 = 根节点</b>：每个版本只存一个根，指向一棵线段树。</li>
<li><b>单点修改</b>：沿根到目标叶子的路径，克隆经过的每个节点（clone 后只改路径上的一个分支），路径之外仍指向旧版本的子树。因此每次修改只新建 $O(\\log n)$ 个节点，其余全部共享。</li>
<li><b>复制版本</b>：直接让新版本的根指向旧版本根，$O(1)$ 完成。</li>
<li><b>查询</b>：从指定版本的根出发做单点/区间查询，与普通线段树一致。</li>
</ul>`,
  boundsNote: `n：1 ≤ n ≤ ${MAX_N}；a[i]、val：整数且绝对值 ≤ ${MAX_ABS}；操作：<code>u ver pos val</code> 从 ver 版本单点改、<code>q ver pos</code> 单点查、<code>s ver l r</code> 区间和、<code>c ver</code> 复制版本；ver 需为已存在版本号；操作数 ≤ 20。`,

  inputs: [
    { type: "number", id: "n", label: "数组长度 n", min: 1, max: MAX_N, value: 6 },
    { type: "text", id: "a", label: "初始数组（空格分隔）", value: "3 1 4 1 5 9" },
    { type: "textarea", id: "ops", label: "操作（每行一条）", rows: 5, value: "u 0 3 10\nq 1 3\ns 1 2 5\nc 1\nu 2 6 8", hint: "u ver pos val 改 | q ver pos 查 | s ver l r 区间和 | c ver 复制" },
  ],

  problems: [
    { name: "洛谷 P3919 · 可持久化数组", url: "https://www.luogu.com.cn/problem/P3919", tpl: true },
    { name: "AtCoder ABC453-G · 历史版本区间和", url: "https://atcoder.jp/contests/abc453/tasks/abc453_g", tpl: true },
  ],
  recommended: [],

  parse(raw) {
    const n = Number(raw.n);
    if (!Number.isInteger(n) || n < 1 || n > MAX_N) return { ok: false, error: `n 必须是 1~${MAX_N} 的整数。` };
    const toks = String(raw.a || "").trim().split(/\s+/).filter(Boolean).map(Number);
    if (toks.length !== n || toks.some((value) => !Number.isSafeInteger(value) || Math.abs(value) > MAX_ABS)) return { ok: false, error: `数组需给 ${n} 个整数，且每个值绝对值不超过 ${MAX_ABS}（当前 ${toks.length} 个）。` };
    const a = new Array(n + 1);
    for (let i = 0; i < n; i++) a[i + 1] = toks[i];
    const ops = [];
    let verCount = 1;
    for (const line of String(raw.ops || "").split(/\n/).map((s) => s.trim()).filter(Boolean)) {
      const p = line.split(/\s+/);
      const num = (s) => { const v = Number(s); return Number.isSafeInteger(v) ? v : null; };
      const bad = () => ({ ok: false, error: `无法识别的操作：${line}` });
      if (p[0] === "u" && p.length === 4) {
        const ver = num(p[1]), pos = num(p[2]), val = num(p[3]);
        if (ver == null || pos == null || val == null || ver < 0 || ver >= verCount) return { ok: false, error: `版本号、位置或新值非法：${line}` };
        if (pos < 1 || pos > n) return { ok: false, error: `位置非法：${line}` };
        if (Math.abs(val) > MAX_ABS) return { ok: false, error: `新值绝对值不能超过 ${MAX_ABS}：${line}` };
        ops.push({ t: "update", ver, pos, val });
        verCount++;
      } else if (p[0] === "q" && p.length === 3) {
        const ver = num(p[1]), pos = num(p[2]);
        if (ver == null || pos == null || ver < 0 || ver >= verCount) return { ok: false, error: `版本号或位置非法：${line}` };
        if (pos < 1 || pos > n) return { ok: false, error: `位置非法：${line}` };
        ops.push({ t: "query", ver, pos });
      } else if (p[0] === "s" && p.length === 4) {
        const ver = num(p[1]), l = num(p[2]), r = num(p[3]);
        if (ver == null || l == null || r == null || ver < 0 || ver >= verCount) return { ok: false, error: `版本号或区间非法：${line}` };
        if (l < 1 || r > n || l > r) return { ok: false, error: `区间非法：${line}` };
        ops.push({ t: "sum", ver, l, r });
      } else if (p[0] === "c" && p.length === 2) {
        const ver = num(p[1]);
        if (ver == null || ver < 0 || ver >= verCount) return { ok: false, error: `版本号非法：${line}` };
        ops.push({ t: "copy", ver });
        verCount++;
      } else return bad();
    }
    if (ops.length > 20) return { ok: false, error: "操作数过多（≤20）。" };
    return { ok: true, value: { n, a, ops } };
  },

  randomExample() {
    const n = 5 + Math.floor(Math.random() * 4);
    const a = [];
    for (let i = 0; i < n; i++) a.push(Math.floor(Math.random() * 20) - 8);
    const ops = [];
    let verCount = 1;
    for (let i = 0; i < 4; i++) {
      const ver = Math.floor(Math.random() * verCount);
      const pos = 1 + Math.floor(Math.random() * n);
      ops.push(`u ${ver} ${pos} ${Math.floor(Math.random() * 20) - 8}`);
      verCount++;
      if (Math.random() < 0.4) { const l = 1 + Math.floor(Math.random() * n); const r = l + Math.floor(Math.random() * (n - l + 1)); ops.push(`s ${verCount - 1} ${l} ${r}`); }
    }
    return { n, a: a.join(" "), ops: ops.join("\n") };
  },

  render(snap, stage) {
    stage.clear();
    stage.setWidth(960);
    stage.setHeight(430);
    const { n, nodes, roots, arrays, curVer } = snap;
    // 版本 chips
    const chipLayout = drawChipRow(stage, { items: roots, active: (_item, v) => v === curVer });
    const contentY = 46 + Math.max(0, chipLayout.height - 22) + 10;
    // 当前版本数组
    const arr = arrays[curVer];
    const cellW = Math.min(44, (stage.w - 60 - (n - 1) * 8) / n);
    const totalW = n * cellW + (n - 1) * 8;
    const x0 = (stage.w - totalW) / 2;
    for (let i = 1; i <= n; i++) drawCell(stage, x0 + (i - 1) * (cellW + 8), contentY, cellW, 30, arr[i], "dim", `[${i}]`);

    // 当前版本树
    const layout = layoutPersist(roots[curVer], nodes, n, contentY + 84);
    const { X, Y, SEG } = layout;
    stage.ensureSize(layout.requiredWidth, layout.requiredHeight);
    for (const [idx, [l, r]] of SEG) {
      if (l === r) continue;
      for (const c of [nodes[idx].left, nodes[idx].right]) {
        if (c && SEG.has(c)) el("line", { x1: X.get(idx), y1: Y.get(idx) + 20, x2: X.get(c), y2: Y.get(c) - 20, stroke: "#cbd5e1", "stroke-width": 1.4 }, stage.root);
      }
    }
    for (const [idx, [l, r]] of SEG) {
      const isNew = curVer > 0 && nodes[idx].ver === curVer;
      const role = isNew ? "update" : "base";
      const c = { base: "#ffffff", update: "#dcfce7" }[role];
      const stroke = isNew ? "#16a34a" : "#cbd5e1";
      const x = X.get(idx), y = Y.get(idx), w = 54, h = 40;
      el("rect", { x: x - w / 2, y: y - h / 2, width: w, height: h, rx: 7, fill: c, stroke, "stroke-width": 1.6 }, stage.root);
      el("text", { x, y: y - 7, "text-anchor": "middle", fill: "#64748b", "font-size": 10 }, stage.root).textContent = `[${l},${r}]`;
      el("text", { x, y: y + 8, "text-anchor": "middle", fill: "#1f2937", "font-size": 11.5, "font-weight": 600 }, stage.root).textContent = nodes[idx].value;
      if (isNew) el("text", { x, y: y - h / 2 - 4, "text-anchor": "middle", fill: "#16a34a", "font-size": 9 }, stage.root).textContent = "新建";
    }
  },

  *run(v) {
    const { n, a, ops } = v;
    const nodes = [{ left: 0, right: 0, value: 0, ver: -1 }]; // 0 号哨兵
    const roots = [], arrays = [];

    function newNode(left, right, value, ver) { nodes.push({ left, right, value, ver }); return nodes.length - 1; }
    function cloneNode(pre) { nodes.push({ ...nodes[pre] }); return nodes.length - 1; }

    function build(l, r) {
      if (l === r) return newNode(0, 0, a[l], 0);
      const md = (l + r) >> 1;
      const left = build(l, md), right = build(md + 1, r);
      return newNode(left, right, nodes[left].value + nodes[right].value, 0);
    }
    function leafValues(rootIdx) {
      const out = new Array(n + 1);
      (function dfs(idx, l, r) {
        if (l === r) { out[l] = nodes[idx].value; return; }
        const md = (l + r) >> 1;
        dfs(nodes[idx].left, l, md); dfs(nodes[idx].right, md + 1, r);
      })(rootIdx, 1, n);
      return out;
    }
    function update(preIdx, l, r, pos, value, ver) {
      const idx = cloneNode(preIdx);
      nodes[idx].ver = ver;
      if (l === r) { nodes[idx].value = value; return idx; }
      const md = (l + r) >> 1;
      if (pos <= md) nodes[idx].left = update(nodes[preIdx].left, l, md, pos, value, ver);
      else nodes[idx].right = update(nodes[preIdx].right, md + 1, r, pos, value, ver);
      nodes[idx].value = nodes[nodes[idx].left].value + nodes[nodes[idx].right].value;
      return idx;
    }

    const mk = (note, curVer, done = false, result = null) => ({
      n, nodes: nodes.map((x) => ({ ...x })), roots: roots.slice(), arrays: arrays.slice(), curVer, note, done, result,
    });

    roots.push(build(1, n));
    arrays.push(a.slice());
    yield mk("构建版本 0：初始数组建成整棵线段树（叶子存值、内部存区间和）。", 0);

    const results = [];
    for (let k = 0; k < ops.length; k++) {
      const op = ops[k];
      if (op.t === "update") {
        const newRoot = update(roots[op.ver], 1, n, op.pos, op.val, roots.length);
        roots.push(newRoot);
        arrays.push(leafValues(newRoot));
        yield mk(`操作 ${k + 1}：从版本 v${op.ver} 把位置 ${op.pos} 改为 ${op.val}，路径复制 O(log n) 个节点（绿色=新建），生成版本 v${roots.length - 1}。`, roots.length - 1);
      } else if (op.t === "copy") {
        roots.push(roots[op.ver]);
        arrays.push(arrays[op.ver].slice());
        yield mk(`操作 ${k + 1}：复制版本 v${op.ver}（O(1)，新根直接指向旧根），生成版本 v${roots.length - 1}。`, roots.length - 1);
      } else if (op.t === "query") {
        const val = arrays[op.ver][op.pos];
        results.push(`query(v${op.ver}, ${op.pos}) = ${val}`);
        yield mk(`操作 ${k + 1}：查询版本 v${op.ver} 的位置 ${op.pos} = ${val}。`, op.ver);
      } else if (op.t === "sum") {
        const rootIdx = roots[op.ver];
        let sum = 0;
        (function dfs(idx, l, r) {
          if (op.r < l || op.l > r) return;
          if (op.l <= l && r <= op.r) { sum += nodes[idx].value; return; }
          const md = (l + r) >> 1;
          dfs(nodes[idx].left, l, md); dfs(nodes[idx].right, md + 1, r);
        })(rootIdx, 1, n);
        results.push(`sum(v${op.ver}, ${op.l}..${op.r}) = ${sum}`);
        yield mk(`操作 ${k + 1}：查询版本 v${op.ver} 的区间 [${op.l},${op.r}] 和 = ${sum}。`, op.ver);
      }
    }
    yield mk("全部操作完成。", roots.length - 1, true, results.join("\n"));
  },
};
