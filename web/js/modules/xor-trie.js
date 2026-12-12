// 板块：01 异或字典树（XOR Trie）。
// 忠实映射 C++ 模板（数据结构/01异或字典树.cpp）：
//   按二进制从高到低逐位插入，节点 cnt 记录经过该前缀的数的个数；
//   queryMax 尽量走相反位、queryMin 尽量走相同位、queryLess 统计异或结果 < limit 的个数。
// 注：C++ 模板 H=30（31 位）；为便于展示，本可视化为 4 位（值域 0~15）。

import { Stage, el } from "../core/scenes.js";
import { edgeLabelPosition, hierarchyLayout } from "../core/layout.js";

const H = 3;                        // 最高位下标 → 4 位，值域 0..15
const MAXV = (1 << (H + 1)) - 1;

function bin(x) { return x.toString(2).padStart(H + 1, "0"); }

export default {
  id: "xor-trie",
  name: "01字典树",
  category: "数据结构",
  codeFile: "数据结构/01异或字典树.cpp",

  summary: "按位维护数字集合，支持插入/删除、与 x 异或的最大/最小值查询。",

  principle: `把每个数按二进制从高位到低位建成一棵二叉树：第 $i$ 层对应二进制的第 $i$ 位，向左走 $0$、向右走 $1$。节点 $cnt$ 表示经过该前缀的数字个数。
<ul>
<li><b>插入/删除</b>：沿 $x$ 的二进制位下钻，路径上每个节点的 $cnt$ 增减 $1$。</li>
<li><b>queryMax(x)</b>：从高位起尽量走与 $x$ 相反的位，使异或结果的这一位尽量为 $1$，逐位贪心得到最大 $x⊕y$。</li>
<li><b>queryMin(x)</b>：对称地尽量走与 $x$ 相同的位，得到最小 $x⊕y$。</li>
<li><b>queryLess(x,k)</b>：逐位比较 $x⊕y$ 与 $k$，统计异或结果严格小于 $k$ 的数字个数。</li>
</ul>`,
  boundsNote: `本可视化用 ${H + 1} 位（值域 0~${MAXV}，原模板 31 位）；操作：<code>+ x</code> 插入、<code>- x</code> 删除、<code>? x</code> 最大异或、<code>m x</code> 最小异或、<code>l x k</code> 统计异或 &lt; k 的个数；操作数 ≤ 40。`,

  inputs: [
    { type: "textarea", id: "ops", label: "操作（每行一条）", rows: 6, value: "+ 3\n+ 5\n+ 7\n? 6\nm 6\n- 5\n? 6", placeholder: "+ 3\n? 6", hint: "+ 插入 | - 删除 | ? 最大异或 | m 最小异或 | l x k 统计<k" },
  ],

  problems: [
    { name: "Codeforces CF706D · 最大异或查询", url: "https://codeforces.com/contest/706/problem/D", tpl: true },
    { name: "Codeforces CF817E · Choosing The Commander", url: "https://codeforces.com/contest/817/problem/E", tpl: false, desc: "源码注释应用：维护每个二进制分支的数量，查询与给定数异或小于阈值的元素个数；对应 queryLess，不是最大异或查询。" },
  ],
  recommended: [],

  parse(raw) {
    const ops = [];
    const count = new Map();
    for (const line of String(raw.ops || "").split(/\n/).map((s) => s.trim()).filter(Boolean)) {
      const p = line.split(/\s+/);
      const num = (s) => { const v = Number(s); return Number.isSafeInteger(v) ? v : null; };
      const x = num(p[1]);
      if (p[0] === "+" && p.length === 2 && Number.isSafeInteger(x) && x >= 0 && x <= MAXV) {
        ops.push({ t: "insert", x });
        count.set(x, (count.get(x) || 0) + 1);
      } else if (p[0] === "-" && p.length === 2 && Number.isSafeInteger(x) && x >= 0 && x <= MAXV) {
        if ((count.get(x) || 0) === 0) return { ok: false, error: `不能删除当前不存在的数字：${x}` };
        ops.push({ t: "erase", x });
        const left = count.get(x) - 1;
        if (left) count.set(x, left); else count.delete(x);
      } else if (p[0] === "?" && p.length === 2 && Number.isSafeInteger(x) && x >= 0 && x <= MAXV) ops.push({ t: "max", x });
      else if (p[0] === "m" && p.length === 2 && Number.isSafeInteger(x) && x >= 0 && x <= MAXV) ops.push({ t: "min", x });
      else if (p[0] === "l" && p.length === 3 && Number.isSafeInteger(x) && Number.isSafeInteger(num(p[2])) && x >= 0 && x <= MAXV && num(p[2]) >= 0 && num(p[2]) <= MAXV + 1) ops.push({ t: "less", x, k: num(p[2]) });
      else return { ok: false, error: `无法识别的操作（值域 0~${MAXV}）：${line}` };
    }
    if (!ops.length) return { ok: false, error: "请至少输入一条操作。" };
    if (ops.length > 40) return { ok: false, error: "操作数过多（≤40）。" };
    return { ok: true, value: { ops } };
  },

  randomExample() {
    const pool = [];
    for (let i = 0; i < 5; i++) pool.push(Math.floor(Math.random() * (MAXV + 1)));
    const ops = pool.map((x) => `+ ${x}`);
    ops.push(`? ${Math.floor(Math.random() * (MAXV + 1))}`);
    ops.push(`m ${Math.floor(Math.random() * (MAXV + 1))}`);
    return { ops: ops.join("\n") };
  },

  render(snap, stage) {
    stage.clear();
    stage.setWidth(960);
    stage.setHeight(410);
    const { ch0, ch1, cnt, path } = snap;
    const childrenOf = (node) => [ch0[node], ch1[node]].filter((x) => x != null);
    const pos = hierarchyLayout([0], childrenOf, { w: stage.w, h: stage.h, gapY: 64, minGapY: 42, minLeafSpan: 34, padX: 50, bottomPad: 34 });
    stage.ensureSize(pos.requiredWidth, pos.requiredHeight);
    const pathSet = new Set(path);

    // 边 + 边权标签（0/1）
    for (const [node, p] of pos) {
      for (const k of childrenOf(node)) {
        const kp = pos.get(k);
        const on = pathSet.has(node) && pathSet.has(k);
        el("line", { x1: p.x, y1: p.y, x2: kp.x, y2: kp.y, stroke: on ? "#3b82f6" : "#cbd5e1", "stroke-width": on ? 2.4 : 1.4 }, stage.root);
        const label = edgeLabelPosition(p, kp);
        el("text", { x: label.x, y: label.y, "text-anchor": label.anchor, fill: on ? "#1d4ed8" : "#94a3b8", "font-size": 10.5, "font-weight": on ? 700 : 400 }, stage.root)
          .textContent = ch0[node] === k ? "0" : "1";
      }
    }
    // 节点
    for (const [node, p] of pos) {
      const on = pathSet.has(node);
      const r = on ? 16 : 13;
      el("circle", { cx: p.x, cy: p.y, r, fill: on ? "#dbeafe" : "#ffffff", stroke: on ? "#3b82f6" : "#cbd5e1", "stroke-width": 1.6 }, stage.root);
      el("text", { x: p.x, y: p.y + 1, "text-anchor": "middle", "dominant-baseline": "middle", fill: on ? "#1d4ed8" : "#334155", "font-size": 11, "font-weight": 600 }, stage.root).textContent = cnt[node];
    }
    if (pos.has(0)) {
      const p0 = pos.get(0);
      el("text", { x: p0.x, y: p0.y - 20, "text-anchor": "middle", fill: "#94a3b8", "font-size": 11 }, stage.root).textContent = "根";
    }
  },

  *run(v) {
    const { ops } = v;
    // 节点池：0 为根；child 用数组存（复制快照时用 slice）
    const ch0 = [null], ch1 = [null], cnt = [0];
    const mk = (note, path = [], done = false, result = null) => ({
      H, ch0: ch0.slice(), ch1: ch1.slice(), cnt: cnt.slice(), path: path.slice(), note, done, result,
    });

    yield mk(`01 字典树初始只有根（空前缀）。每个圆内数字为 cnt = 经过该前缀的数字个数。`, [0]);
    const results = [];

    for (let k = 0; k < ops.length; k++) {
      const op = ops[k];
      if (op.t === "insert") {
        let node = 0; const path = [0];
        cnt[0]++;
        yield mk(`操作 ${k + 1}：插入 ${op.x}（${bin(op.x)}）。根 cnt++ → ${cnt[0]}。`, path);
        for (let i = H; i >= 0; i--) {
          const b = (op.x >> i) & 1;
          const arr = b ? ch1 : ch0;
          if (arr[node] == null) { arr[node] = ch0.length; ch0.push(null); ch1.push(null); cnt.push(0); }
          node = arr[node];
          cnt[node]++;
          path.push(node);
          yield mk(`第 ${i} 位 = ${b}，沿 ${b} 分支下钻，cnt[${node}]++ → ${cnt[node]}。`, path);
        }
      } else if (op.t === "erase") {
        let node = 0; const path = [0];
        let complete = true;
        for (let i = H; i >= 0; i--) {
          const b = (op.x >> i) & 1;
          const nxt = b ? ch1[node] : ch0[node];
          if (nxt == null || cnt[nxt] === 0) { complete = false; break; }
          node = nxt; path.push(node);
        }
        if (!complete) {
          yield mk(`删除 ${op.x} 失败：路径不存在，字典树保持不变。`, path);
          continue;
        }
        for (const nd of path) cnt[nd]--;
        yield mk(`操作 ${k + 1}：删除 ${op.x}（${bin(op.x)}），路径上 ${path.length} 个节点 cnt 各减 1。`, path);
      } else if (op.t === "max" || op.t === "min") {
        if (cnt[0] === 0) {
          results.push(`${op.t === "max" ? "queryMax" : "queryMin"}(${op.x}) = -1（空）`);
          yield mk(`字典树为空，${op.t === "max" ? "queryMax" : "queryMin"} 返回 -1。`, []);
          continue;
        }
        let node = 0; const path = [0]; let res = 0;
        yield mk(`操作 ${k + 1}：${op.t === "max" ? "queryMax" : "queryMin"}(${op.x} = ${bin(op.x)})：每步尽量走${op.t === "max" ? "相反" : "相同"}位。`, path);
        for (let i = H; i >= 0; i--) {
          const b = (op.x >> i) & 1;
          const prefer = op.t === "max" ? b ^ 1 : b;
          const preferArr = prefer ? ch1 : ch0;
          const otherArr = (prefer ^ 1) ? ch1 : ch0;
          let went;
          if (preferArr[node] != null && cnt[preferArr[node]] > 0) { node = preferArr[node]; went = prefer; }
          else { node = otherArr[node]; went = prefer ^ 1; }
          const xorBit = went ^ b;
          if (xorBit) res |= (1 << i);
          path.push(node);
          yield mk(`第 ${i} 位：x 的位=${b}，走位 ${went}，异或位=${xorBit}${xorBit ? `，res |= ${1 << i} → ${res}` : ""}。`, path);
        }
        results.push(`${op.t === "max" ? "queryMax" : "queryMin"}(${op.x}) = ${res}`);
        yield mk(`结果 = ${res}`, path);
      } else if (op.t === "less") {
        let node = 0; const path = [0]; let ans = 0;
        yield mk(`操作 ${k + 1}：统计与 ${op.x}（${bin(op.x)}）异或 < ${op.k} 的个数。`, path);
        for (let i = H; i >= 0; i--) {
          if (node == null) break;
          const xb = (op.x >> i) & 1;
          const lb = (op.k >> i) & 1;
          const xArr = xb ? ch1 : ch0, nxArr = xb ? ch0 : ch1;
          if (lb) {
            const add = xArr[node] != null ? cnt[xArr[node]] : 0;
            ans += add;
            node = nxArr[node] != null ? nxArr[node] : null;
            path.push(node == null ? -1 : node);
            yield mk(`第 ${i} 位：k 的位=1，同 x 的 ${xb} 分支（异或位 0）全部计入 ans += ${add}，再走 ${xb ^ 1} 分支继续比较。`, path.filter((x) => x >= 0));
          } else {
            node = xArr[node] != null ? xArr[node] : null;
            path.push(node == null ? -1 : node);
            yield mk(`第 ${i} 位：k 的位=0，只能走同 x 的 ${xb} 分支保持异或位 0。`, path.filter((x) => x >= 0));
          }
        }
        results.push(`count(xor < ${op.k}) = ${ans}`);
        yield mk(`统计结果 = ${ans}`, path.filter((x) => x >= 0));
      }
    }
    yield mk("全部操作完成。", [], true, results.join("\n"));
  },
};
