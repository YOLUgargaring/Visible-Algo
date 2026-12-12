// 板块：树状数组（Fenwick Tree）—— P0 参照实现，验证整套框架。
// 忠实映射 C++ 模板（数据结构/树状数组.cpp，model=1 区间和）的算法思想：
//   build 用「i + lowbit(i)」父子关系在线性时间内建树；
//   update 沿 p += lowbit(p) 向上累加；query 沿 p -= lowbit(p) 累加前缀和。

import { Stage, drawCell, drawArc } from "../core/scenes.js";

function lowbit(x) { return x & (-x); }

const MAX_N = 16;
const MAX_ABS = 1_000_000;

export default {
  id: "fenwick",
  name: "树状数组",
  category: "数据结构",
  codeFile: "数据结构/树状数组.cpp",

  summary: "单点更新、前缀/区间求和的数据结构，两种操作均为 O(log n)。",

  principle: `树状数组（Fenwick Tree / BIT）用数组 $tree[]$ 维护前缀信息。核心是
$$lowbit(x)=x\\mathbin{\\&}(-x)$$
即 $x$ 的二进制最低位 $1$ 所代表的值。
<ul>
<li><b>建树 build</b>：利用「每个下标 $i$ 的父节点是 $i+lowbit(i)$」的父子关系，把 $a[i]$ 累加到 $tree[i]$，再把 $tree[i]$ 向上传播给父节点，一次遍历 $O(n)$ 完成。</li>
<li><b>单点更新 update(p,d)</b>：$a[p]$ 变化会影响所有覆盖到 $p$ 的区间，因此沿 $p\\leftarrow p+lowbit(p)$ 不断跳到父节点，逐个累加 $d$，共 $O(\\log n)$ 个节点。</li>
<li><b>前缀查询 query(p)</b>：求 $[1,p]$ 的和，沿 $p\\leftarrow p-lowbit(p)$ 把不重叠的区间和累加起来，同样 $O(\\log n)$。</li>
<li><b>区间查询</b>：$query(l,r)=query(r)-query(l-1)$，用两次前缀和相减得到。</li>
</ul>`,
  boundsNote: `n：1 ≤ n ≤ ${MAX_N}；初始数组 a[i]、更新量 d：整数且绝对值 ≤ ${MAX_ABS}（初始数组留空视为全 0）；操作：每行 <code>1 p d</code>（单点更新 a[p] += d）或 <code>2 l r</code>（查询区间和 [l, r]），1 ≤ p, l, r ≤ n，操作数 ≤ 40。`,

  inputs: [
    { type: "number", id: "n", label: "数组长度 n", min: 1, max: MAX_N, value: 8 },
    { type: "text", id: "a", label: "初始数组（空格分隔，留空=全0）", value: "3 1 4 1 5 9 2 6", placeholder: "3 1 4 1 5 9 2 6" },
    { type: "textarea", id: "ops", label: "操作序列（每行一条）", rows: 5, value: "1 3 2\n2 2 5\n1 1 3\n2 1 8", placeholder: "1 3 2\n2 2 5", hint: "1 p d = 单点更新；2 l r = 区间查询" },
  ],

  problems: [
    { name: "洛谷 P3374 · 单点更新与区间和查询", url: "https://www.luogu.com.cn/problem/P3374", tpl: true },
    { name: "洛谷 P1908 · 逆序对", url: "https://www.luogu.com.cn/problem/P1908", tpl: false, desc: "源码注释应用：离散化后用频数 BIT 统计已出现的较大数；需额外排序/离散化，当前网页只展示加法树状数组。" },
    { name: "AtCoder ABC185 F · Range Xor Query", url: "https://atcoder.jp/contests/abc185/tasks/abc185_f", tpl: false, desc: "源码注释应用：将聚合改为异或，利用异或自身为逆元得到区间查询；当前网页演示加法版本，不自动切换异或。" },
  ],
  recommended: [],

  // ---------- 输入解析 ----------
  parse(raw) {
    const n = Number(raw.n);
    if (!Number.isInteger(n) || n < 1 || n > MAX_N) {
      return { ok: false, error: `n 必须是 1~${MAX_N} 的整数。` };
    }
    // 初始数组
    const a = new Array(n + 1).fill(0);
    const tokens = String(raw.a || "").trim().split(/\s+/).filter(Boolean).map(Number);
    if (tokens.length && (tokens.length !== n || tokens.some((value) => !Number.isSafeInteger(value) || Math.abs(value) > MAX_ABS))) {
      return { ok: false, error: `初始数组应给 ${n} 个整数（当前 ${tokens.length} 个），或留空表示全 0。` };
    }
    for (let i = 0; i < tokens.length; i++) a[i + 1] = tokens[i];

    // 操作
    const ops = [];
    const lines = String(raw.ops || "").split(/\n/).map((s) => s.trim()).filter(Boolean);
    for (const line of lines) {
      const parts = line.split(/\s+/).map(Number);
      if (parts.some((value) => !Number.isSafeInteger(value))) return { ok: false, error: `操作参数必须是整数：${line}` };
      if (parts[0] === 1 && parts.length === 3) {
        if (parts[1] < 1 || parts[1] > n) return { ok: false, error: `更新位置 p 越界：${line}` };
        if (Math.abs(parts[2]) > MAX_ABS) return { ok: false, error: `更新量 d 的绝对值不能超过 ${MAX_ABS}：${line}` };
        ops.push({ t: "update", p: parts[1], d: parts[2] });
      } else if (parts[0] === 2 && parts.length === 3) {
        if (parts[1] < 1 || parts[2] > n || parts[1] > parts[2]) return { ok: false, error: `查询区间非法：${line}` };
        ops.push({ t: "query", l: parts[1], r: parts[2] });
      } else {
        return { ok: false, error: `无法识别的操作：${line}（应为 "1 p d" 或 "2 l r"）` };
      }
    }
    if (ops.length > 40) return { ok: false, error: "操作数过多（≤40）。" };
    return { ok: true, value: { n, a, ops } };
  },

  // ---------- 随机示例 ----------
  randomExample() {
    const n = 6 + Math.floor(Math.random() * 5); // 6..10
    const a = [];
    for (let i = 0; i < n; i++) a.push(Math.floor(Math.random() * 20) - 8);
    const ops = [];
    const m = 4 + Math.floor(Math.random() * 3);
    for (let i = 0; i < m; i++) {
      if (Math.random() < 0.5) {
        ops.push(`1 ${1 + Math.floor(Math.random() * n)} ${Math.floor(Math.random() * 10) - 4}`);
      } else {
        const l = 1 + Math.floor(Math.random() * n);
        const r = l + Math.floor(Math.random() * (n - l + 1));
        ops.push(`2 ${l} ${r}`);
      }
    }
    return { n, a: a.join(" "), ops: ops.join("\n") };
  },

  // ---------- 渲染 ----------
  render(snap, stage) {
    stage.clear();
    stage.setHeight(420);
    const { n, tree, a, arcs, roles } = snap;

    // 布局：居中的一行格子
    const cellW = Math.min(54, (stage.w - 120 - (n - 1) * 10) / n);
    const cellH = 46;
    const gap = 10;
    const totalW = n * cellW + (n - 1) * gap;
    const x0 = (stage.w - totalW) / 2;
    const yA = 74;    // 原数组行
    const yT = 250;   // tree 行
    const cx = (i) => x0 + (i - 1) * (cellW + gap) + cellW / 2;
    const left = (i) => x0 + (i - 1) * (cellW + gap);

    stage.caption("上行：当前数组 a；下行：tree（更新沿高亮路径逐格传播）");
    // 当前数组（每帧独立保存），更新中间帧的 tree 尚在逐格传播。
    for (let i = 1; i <= n; i++) {
      drawCell(stage, left(i), yA, cellW, cellH - 8, a[i] == null ? "0" : a[i], "dim", `a[${i}]`);
    }
    // 边（i → i+lowbit(i)）：连接 tree 格子顶部；两端同角色（同一条更新/查询路径）时高亮
    for (const e of arcs) {
      const on = roles[e.from] && roles[e.from] === roles[e.to];
      drawArc(stage, cx(e.from), yT, cx(e.to), yT, {
        color: on ? "#3b82f6" : "#94a3b8",
        active: on,
      });
    }
    // tree 行
    for (let i = 1; i <= n; i++) {
      const role = roles[i] || "base";
      drawCell(stage, left(i), yT, cellW, cellH, tree[i], role, `tree[${i}]`);
    }
  },

  // ---------- 运行（生成快照序列） ----------
  *run(v) {
    const { n, a, ops } = v;
    const values = a.slice();
    const tree = new Array(n + 1).fill(0);
    const arcs = [];
    for (let i = 1; i <= n; i++) { const p = i + lowbit(i); if (p <= n) arcs.push({ from: i, to: p }); }

    const mk = (note, roles = {}, done = false, result = null) => ({
      n, a: values.slice(), tree: tree.slice(), arcs, roles, note, done, result,
    });
    const pathRoles = (path, role) => { const r = {}; for (const i of path) r[i] = role; return r; };
    const updatePath = (p) => { const arr = []; for (let i = p; i <= n; i += lowbit(i)) arr.push(i); return arr; };
    const queryPath = (p) => { const arr = []; for (let i = p; i > 0; i -= lowbit(i)) arr.push(i); return arr; };

    // 1) 建树（O(n)，父子关系传播）
    yield mk("初始化：tree[1..n] 全为 0。", {});
    for (let i = 1; i <= n; i++) {
      tree[i] += a[i];
      const p = i + lowbit(i);
      let note = `build：tree[${i}] 累加原数组 a[${i}] = ${a[i]} → ${tree[i]}`;
      const roles = { [i]: "update" };
      if (p <= n) {
        tree[p] += tree[i];
        roles[p] = "mark";
        note += `；tree[${i}] 向上传播给父节点 tree[${p}] += ${tree[i]} → ${tree[p]}`;
      }
      yield mk(note, roles);
    }

    // 2) 依次执行操作
    const results = [];
    for (let k = 0; k < ops.length; k++) {
      const op = ops[k];
      if (op.t === "update") {
        const path = updatePath(op.p);
        values[op.p] += op.d;
        yield mk(`操作 ${k + 1}：单点更新 a[${op.p}] += ${op.d}，需要更新路径 ${path.join(" → ")}。`, pathRoles(path, "update"));
        for (const i of path) {
          tree[i] += op.d;
          yield mk(`tree[${i}] += ${op.d} → ${tree[i]}`, { [i]: "active" });
        }
      } else {
        const { l, r } = op;
        let pr = 0, s2 = 0;
        const prPath = queryPath(r);
        yield mk(`操作 ${k + 1}：查询 [${l},${r}]。先求前缀和 prefix(${r})，覆盖路径 ${prPath.join(" → ")}。`, pathRoles(prPath, "query"));
        for (const i of prPath) { pr += tree[i]; yield mk(`prefix(${r}) 累加 tree[${i}] = ${tree[i]}，当前和 = ${pr}`, { [i]: "query" }); }
        if (l > 1) {
          const plPath = queryPath(l - 1);
          yield mk(`再求 prefix(${l - 1})：覆盖路径 ${plPath.join(" → ")}。`, pathRoles(plPath, "query"));
          for (const i of plPath) { s2 += tree[i]; yield mk(`prefix(${l - 1}) 累加 tree[${i}] = ${tree[i]}，当前和 = ${s2}`, { [i]: "query" }); }
        }
        const ans = pr - s2;
        results.push(`query(${l}, ${r}) = ${pr} - ${s2} = ${ans}`);
        yield mk(`区间和 = prefix(${r}) - prefix(${l - 1}) = ${pr} - ${s2} = ${ans}`, { [l]: "result", [r]: "result" });
      }
    }
    yield mk("全部操作执行完毕。", {}, true, results.join("\n"));
  },
};
