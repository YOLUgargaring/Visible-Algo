// 板块：可持久化数组（主席数组）。
// 忠实映射 C++ 模板（数据结构/可持久化数组-历史版本数组单点修改,单点查询,区间和查询.cpp）：
//   用可持久化线段树做「路径复制」——单点修改时只克隆根到叶路径上的 O(log n) 个节点，
//   其余子树与旧版本共享；新版本 = 新根 + 克隆路径。copyFrom 为 O(1)（复用根）。

import { drawArray, drawChipRow, drawWrappedText } from "../core/scenes.js";
import { PersistentValues, drawPersistentPair } from "../core/persistent.js";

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
    { name: "AtCoder ABC453 G · Copy Query", url: "https://atcoder.jp/contests/abc453/tasks/abc453_g", tpl: false, desc: "源码注释应用：多数组根复制、单点修改和区间和；复用持久化节点池，但需为每个数组维护当前版本根并适配原题输入。" },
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

  teachingExample() {
    return { n: 6, a: "3 1 4 1 5 9", ops: "u 0 3 10\ns 1 2 5\nq 0 3\nc 1\nu 0 6 -2\ns 3 1 6\ns 2 1 6" };
  },

  render(snap, stage) {
    stage.clear();
    stage.setWidth(960);
    stage.setHeight(460);
    stage.ensureWidth(snap.n * 94 + 56);
    const { n, nodes, roots, arrays, curVer, compareVer, draftRoot, event, freshFrom } = snap;
    const chipLayout = drawChipRow(stage, { items: roots, active: (_item, v) => v === curVer });
    const contentY = 42 + chipLayout.height;
    drawArray(stage, { y: contentY, values: arrays[curVer].slice(1), cellW: 56, sub: (_v, i) => `[${i + 1}]` });
    const bottom = drawPersistentPair(stage, { n, nodes, leftRoot: roots[compareVer], rightRoot: draftRoot ?? roots[curVer],
      y: contentY + 116, leftLabel: `v${compareVer}`, rightLabel: draftRoot == null ? `v${curVer}` : `草稿 v${roots.length}（未提交）`,
      active: event.node ? [event.node] : [], pending: event.pending || [], freshFrom });
    const info = drawWrappedText(stage, draftRoot == null
      ? "上方数组属于已提交版本。内部节点存区间和；查询从版本根实际遍历，完全覆盖的区间直接累计。"
      : "逐层复制并改接一侧指针，另一侧 #编号不变即共享；标记“待回溯”的祖先尚未完成区间和汇总。旧版本保持不变。",
    28, bottom + 24, { maxWidth: stage.w - 56 });
    stage.ensureHeight(bottom + info.height + 40);
  },

  *run(v) {
    const { n, a, ops } = v;
    const tree = new PersistentValues(a), nodes = tree.nodes;
    const roots = [tree.root], arrays = [tree.leaves(tree.root)];
    let curVer = 0, compareVer = 0, draftRoot = null, freshFrom = null;
    const mk = (phase, note, event = {}, done = false, result = null) => ({
      n, nodes: nodes.map((x) => ({ ...x })), roots: roots.slice(), arrays: arrays.map((x) => x.slice()),
      curVer, compareVer, draftRoot, freshFrom, event: structuredClone(event), phase, note, done, result,
    });
    yield mk("build", "版本 0 建成：叶子存值、内部存区间和；每个版本只保存一个根指针。");
    const results = [];
    for (let k = 0; k < ops.length; k++) {
      const op = ops[k];
      if (op.t === "update") {
        compareVer = curVer = op.ver; freshFrom = nodes.length;
        const writer = tree.write(roots[op.ver], op.pos, op.val, roots.length);
        for (const e of writer) {
          draftRoot = e.root;
          yield mk(`update-${e.kind}`, e.kind === "clone" ? `复制 #${e.old} → #${e.node}，${e.l === e.r ? "已经到达目标叶子，接下来写入新值" : `只改通向位置 ${op.pos} 的分支，另一侧仍共享`}。`
            : e.kind === "write" ? `到达叶子 [${op.pos}]：${e.before} → ${op.val}。`
              : `回溯 #${e.node}：重新汇总左右孩子的区间和。`, e);
        }
        roots.push(draftRoot); arrays.push(tree.leaves(draftRoot)); curVer = roots.length - 1; draftRoot = null;
        yield mk("update-commit", `操作 ${k + 1}：提交 v${curVer}；只新建 ${nodes.length - freshFrom} 个路径节点，v${op.ver} 未改变。`, { from: op.ver, pos: op.pos });
      } else if (op.t === "copy") {
        compareVer = op.ver; freshFrom = nodes.length;
        roots.push(roots[op.ver]);
        arrays.push(arrays[op.ver].slice());
        curVer = roots.length - 1;
        yield mk("copy", `操作 ${k + 1}：v${curVer} 与 v${op.ver} 复用同一个根 #${roots[curVer]}，没有新建节点。`);
      } else {
        compareVer = curVer = op.ver; freshFrom = null;
        let answer = 0;
        const l = op.t === "query" ? op.pos : op.l, r = op.t === "query" ? op.pos : op.r;
        for (const e of tree.read(roots[curVer], l, r)) {
          answer = e.total;
          yield mk(`query-${e.kind}`, e.kind === "visit" ? `从 v${curVer} 的根向下：访问 #${e.node} [${e.l},${e.r}]。`
            : `完整覆盖 [${e.l},${e.r}]：读取 ${e.value}，累计答案 = ${e.total}。`, e);
        }
        results.push(op.t === "query" ? `query(v${curVer}, ${op.pos}) = ${answer}` : `sum(v${curVer}, ${l}..${r}) = ${answer}`);
        yield mk("query-result", `操作 ${k + 1}：查询结果 = ${answer}，未分配新节点。`, { answer });
      }
    }
    curVer = roots.length - 1; compareVer = curVer; freshFrom = null;
    yield mk("complete", "全部操作完成；历史版本的根和可达节点均保持不变。", {}, true, results.join("\n"));
  },
};
