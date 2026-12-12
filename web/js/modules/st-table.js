// 板块：ST表（Sparse Table）—— 静态区间最值 RMQ（最大 + 最小两表）。
// 忠实映射 C++ 模板（数据结构/ST表.cpp）：logn 预处理 + 倍增表 mx/mn + 两段覆盖 O(1) 查询。

import { Stage, drawCell, el } from "../core/scenes.js";

const MAX_N = 12;
const MAX_ABS = 1_000;
function log2i(x) { return 31 - Math.clz32(x); } // floor(log2)，x≥1

export default {
  id: "st-table",
  name: "ST表",
  category: "数据结构",
  codeFile: "数据结构/ST表.cpp",

  summary: "静态区间最值（RMQ）查询：O(n log n) 预处理、O(1) 查询，同时维护最大与最小两表。",

  principle: `ST 表用倍增思想预处理所有「长度是 $2$ 的幂」的区间最值，最大、最小各维护一张表。
<ul>
<li><b>$logn$</b>：$logn[1]=0$、$logn[2]=1$、$logn[i]=logn[⌊i/2⌋]+1$，即 $⌊\\log_2 i⌋$。</li>
<li><b>建表</b>：$table[i][j]$ 表示从 $i$ 开始、长度 $2^j$ 的区间最值，由 $table[i][j-1]$ 与 $table[i+2^{j-1}][j-1]$ 两段合并（max 表取大、min 表取小）。</li>
<li><b>查询 $[l,r]$</b>：令 $k=⌊log₂(r-l+1)⌋$，用 $table[l][k]$ 与 $table[r-2^k+1][k]$ 两段覆盖整个区间（可重叠），$O(1)$ 得到答案。因为 max/min 满足幂等性，重复计算重叠部分不影响结果；区间和不能照搬这一查询方式。</li>
</ul>`,
  boundsNote: `n：1 ≤ n ≤ ${MAX_N}；a[i]：整数且绝对值 ≤ ${MAX_ABS}；查询：每行 <code>1 l r</code>（区间最大）或 <code>2 l r</code>（区间最小），1 ≤ l ≤ r ≤ n，查询数 ≤ 40。`,

  inputs: [
    { type: "number", id: "n", label: "数组长度 n", min: 1, max: MAX_N, value: 8 },
    { type: "text", id: "a", label: "数组（空格分隔）", value: "5 1 9 3 7 2 8 6" },
    { type: "textarea", id: "ops", label: "查询（每行一条）", rows: 4, value: "1 2 6\n2 1 8\n1 4 7", hint: "1 l r = 最大；2 l r = 最小" },
  ],

  problems: [
    { name: "洛谷 P3865 · ST表 区间最大值", url: "https://www.luogu.com.cn/problem/P3865", tpl: true },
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
    for (const line of String(raw.ops || "").split(/\n/).map((s) => s.trim()).filter(Boolean)) {
      const p = line.split(/\s+/).map(Number);
      if ((p[0] !== 1 && p[0] !== 2) || p.length !== 3 || p.some((value) => !Number.isSafeInteger(value))) return { ok: false, error: `查询应为三个安全整数 "1 l r"(max) 或 "2 l r"(min)：${line}` };
      if (p[1] < 1 || p[2] > n || p[1] > p[2]) return { ok: false, error: `区间非法：${line}` };
      ops.push({ t: p[0] === 1 ? "max" : "min", l: p[1], r: p[2] });
    }
    if (ops.length > 40) return { ok: false, error: "查询数过多（≤40）。" };
    return { ok: true, value: { n, a, ops } };
  },

  randomExample() {
    const n = 6 + Math.floor(Math.random() * 5);
    const a = [];
    for (let i = 0; i < n; i++) a.push(Math.floor(Math.random() * 20) - 8);
    const ops = [];
    const m = 3 + Math.floor(Math.random() * 2);
    for (let i = 0; i < m; i++) {
      const l = 1 + Math.floor(Math.random() * n);
      const r = l + Math.floor(Math.random() * (n - l + 1));
      ops.push(`${Math.random() < 0.5 ? 1 : 2} ${l} ${r}`);
    }
    return { n, a: a.join(" "), ops: ops.join("\n") };
  },

  render(snap, stage) {
    stage.clear();
    const { n, Jmax, mx, mn, roles } = snap;
    const cellW = 46, cellH = 28, rowW = 40, headH = 22, gap = 56;
    const gridW = (Jmax + 1) * cellW;
    const totalW = rowW + gridW + gap + rowW + gridW;
    const x0a = (stage.w - totalW) / 2 + rowW;
    const x0b = x0a + gridW + gap + rowW;
    const y0 = 74;
    stage.setHeight(Math.max(360, y0 + headH + n * cellH + 40));
    stage.caption("ST表：左=最大值表 mx，右=最小值表 mn（行=起点 i，列=长度 2^j）");

    const drawGrid = (x0, table, prefix, title) => {
      el("text", { x: x0 + gridW / 2 - rowW / 2, y: y0 - 8, "text-anchor": "middle", fill: "#64748b", "font-size": 12, "font-weight": 600 }, stage.root).textContent = title;
      for (let j = 0; j <= Jmax; j++) {
        el("text", { x: x0 + j * cellW + cellW / 2, y: y0 + headH / 2 + 4, "text-anchor": "middle", fill: "#64748b", "font-size": 11 }, stage.root).textContent = `2^${j}`;
      }
      for (let i = 1; i <= n; i++) {
        el("text", { x: x0 - 14, y: y0 + headH + (i - 1) * cellH + cellH / 2 + 1, "text-anchor": "middle", fill: "#94a3b8", "font-size": 10.5 }, stage.root).textContent = `i=${i}`;
        for (let j = 0; j <= Jmax; j++) {
          const valid = i + (1 << j) - 1 <= n;
          const role = roles[`${prefix},${i},${j}`] || (valid ? "base" : "dim");
          const val = valid ? String(table[i][j]) : "";
          drawCell(stage, x0 + j * cellW, y0 + headH + (i - 1) * cellH, cellW, cellH, val, role);
        }
      }
    };
    drawGrid(x0a, mx, "mx", "最大值表 mx");
    drawGrid(x0b, mn, "mn", "最小值表 mn");
  },

  *run(v) {
    const { n, a, ops } = v;
    const Jmax = log2i(n);
    const mx = [], mn = [];
    for (let i = 0; i <= n; i++) { mx[i] = new Array(Jmax + 1).fill(null); mn[i] = new Array(Jmax + 1).fill(null); }
    const mk = (note, roles = {}, done = false, result = null) => ({
      n, Jmax, mx: mx.map((r) => r.slice()), mn: mn.map((r) => r.slice()), roles, note, done, result,
    });

    yield mk("初始化：两表的第 0 列（长度 2^0=1）即原数组。", {});
    for (let i = 1; i <= n; i++) {
      mx[i][0] = mn[i][0] = a[i];
      yield mk(`table[${i}][0] = a[${i}] = ${a[i]}（mx、mn 相同）`, { [`mx,${i},0`]: "update", [`mn,${i},0`]: "update" });
    }
    for (let j = 1; j <= Jmax; j++) {
      const len = 1 << j;
      for (let i = 1; i + len - 1 <= n; i++) {
        const mid = i + (1 << (j - 1));
        mx[i][j] = Math.max(mx[i][j - 1], mx[mid][j - 1]);
        mn[i][j] = Math.min(mn[i][j - 1], mn[mid][j - 1]);
        yield mk(
          `table[${i}][${j}]：mx = max(${mx[i][j - 1]}, ${mx[mid][j - 1]}) = ${mx[i][j]}；mn = min(${mn[i][j - 1]}, ${mn[mid][j - 1]}) = ${mn[i][j]}`,
          { [`mx,${i},${j - 1}`]: "mark", [`mx,${mid},${j - 1}`]: "mark", [`mx,${i},${j}`]: "active", [`mn,${i},${j - 1}`]: "mark", [`mn,${mid},${j - 1}`]: "mark", [`mn,${i},${j}`]: "active" }
        );
      }
    }

    const results = [];
    for (let k = 0; k < ops.length; k++) {
      const { t, l, r } = ops[k];
      const s = log2i(r - l + 1);
      const p = r - (1 << s) + 1;
      const tab = t === "max" ? mx : mn;
      const prefix = t === "max" ? "mx" : "mn";
      const ans = t === "max" ? Math.max(tab[l][s], tab[p][s]) : Math.min(tab[l][s], tab[p][s]);
      results.push(`${t}(${l}, ${r}) = ${ans}`);
      yield mk(`查询 [${l},${r}] 的${t === "max" ? "最大" : "最小"}值：k = ⌊log2(${r - l + 1})⌋ = ${s}，用 table[${l}][${s}] 与 table[${p}][${s}] 两段覆盖。`, { [`${prefix},${l},${s}`]: "query", [`${prefix},${p},${s}`]: "query" });
      yield mk(`结果 = ${t === "max" ? "max" : "min"}(${tab[l][s]}, ${tab[p][s]}) = ${ans}`, { [`${prefix},${l},${s}`]: "result", [`${prefix},${p},${s}`]: "result" });
    }
    yield mk("全部查询完成。", {}, true, results.join("\n"));
  },
};
