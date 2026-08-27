// 板块：高斯消元（求解线性方程组）。
// 忠实映射 C++ 模板（数学/高斯消元求线性方程组.cpp）：
//   高斯-约旦消元：选主元 → 归一化 → 消去其余行；返回 1=唯一解 / 0=无穷多解 / -1=无解。

import { Stage, drawGrid } from "../core/scenes.js";

const MAX_N = 4;
const EPS = 1e-9;

export default {
  id: "gauss",
  name: "高斯消元",
  category: "数学",
  codeFile: "数学/高斯消元求线性方程组.cpp",

  summary: "高斯-约旦消元求解 n 元线性方程组，判断唯一解 / 无穷多解 / 无解。",

  principle: `高斯-约旦消元把增广矩阵化为「每列至多一个主元 $1$」的形式：
<ul>
<li><b>选主元</b>：当前列中 $|a_{ij}|$ 最大的行作为主元行（避免除以 $0$、减小误差）。</li>
<li><b>归一化</b>：主元行整行除以主元，使主元变 $1$。</li>
<li><b>消去</b>：用主元行把其它行的当前列消为 $0$。</li>
<li>最后若出现 $0=非零$ 则无解；主元数不足则无穷多解；否则唯一解。</li>
</ul>`,
  boundsNote: `n：1 ≤ n ≤ ${MAX_N}；增广矩阵：每行 n+1 个实数（前 n 个为系数，最后 1 个为右端常数）。`,

  inputs: [
    { type: "number", id: "n", label: "未知数个数 n", min: 1, max: MAX_N, value: 2 },
    { type: "textarea", id: "mat", label: "增广矩阵（每行 n+1 个数）", rows: 3, value: "1 1 3\n1 -1 1", hint: "系数 + 右端常数" },
  ],

  problems: [
    { name: "洛谷 P2455 · 高斯消元（线性方程组）", url: "https://www.luogu.com.cn/problem/P2455", tpl: true },
  ],
  recommended: [],

  parse(raw) {
    const n = Number(raw.n);
    if (!Number.isInteger(n) || n < 1 || n > MAX_N) return { ok: false, error: `n 需在 1~${MAX_N}。` };
    const rows = String(raw.mat || "").split(/\n/).map((x) => x.trim()).filter(Boolean);
    if (rows.length !== n) return { ok: false, error: `需给 ${n} 行（当前 ${rows.length} 行）。` };
    const a = [];
    for (const line of rows) {
      const p = line.split(/\s+/).map(Number);
      if (p.length !== n + 1 || p.some((value) => !Number.isFinite(value))) return { ok: false, error: `每行需 ${n + 1} 个有限数值：${line}` };
      a.push(p);
    }
    return { ok: true, value: { n, a } };
  },

  randomExample() {
    const n = 2 + Math.floor(Math.random() * 3);
    const matrix = [];
    for (let i = 0; i < n; i++) {
      const row = [];
      for (let j = 0; j < n; j++) {
        if (j < i) row.push(0);
        else if (j === i) row.push(2 + Math.floor(Math.random() * 4));
        else row.push(Math.floor(Math.random() * 7) - 3);
      }
      row.push(Math.floor(Math.random() * 15) - 7);
      matrix.push(row);
    }
    return { n, mat: matrix.map((row) => row.join(" ")).join("\n") };
  },

  render(snap, stage) {
    stage.clear();
    stage.setHeight(300);
    const { n, a, roles } = snap;
    drawGrid(stage, { x: 120, y: 70, rows: n, cols: n + 1, cellW: 96, cellH: 34, headH: 24, rowW: 40,
      rowLabel: (i) => `${i + 1}`, colLabel: (j) => (j < n ? `x${j + 1}` : "b"),
      get: (i, j) => (Math.abs(a[i][j]) < 1e-9 ? "0" : a[i][j].toFixed(2)),
      role: (i, j) => roles[`${i},${j}`] || "base" });
  },

  *run(v) {
    const { n, a: A } = v;
    const a = A.map((r) => r.slice());
    const mk = (note, roles = {}, done = false, result = null) => ({ n, a: a.map((r) => r.slice()), roles, note, done, result });

    yield mk("初始增广矩阵。", {});
    let row = 0;
    const where = new Array(n).fill(-1);
    for (let col = 0; col < n && row < n; col++) {
      let pivot = row;
      for (let i = row + 1; i < n; i++) if (Math.abs(a[i][col]) > Math.abs(a[pivot][col])) pivot = i;
      if (Math.abs(a[pivot][col]) < EPS) continue;
      [a[pivot], a[row]] = [a[row], a[pivot]];
      where[col] = row;
      const div = a[row][col];
      for (let j = col; j <= n; j++) a[row][j] /= div;
      yield mk(`选主元（列 ${col + 1}，行 ${row + 1}），归一化使主元为 1。`, { [`${row},${col}`]: "active" });
      for (let i = 0; i < n; i++) {
        if (i === row || Math.abs(a[i][col]) < EPS) continue;
        const mult = a[i][col];
        for (let j = col; j <= n; j++) a[i][j] -= mult * a[row][j];
        yield mk(`消去第 ${i + 1} 行的第 ${col + 1} 列。`, { [`${i},${col}`]: "mark", [`${row},${col}`]: "active" });
      }
      row++;
    }

    for (let i = 0; i < n; i++) {
      let allZero = true;
      for (let j = 0; j < n; j++) if (Math.abs(a[i][j]) >= EPS) { allZero = false; break; }
      if (allZero && Math.abs(a[i][n]) >= EPS) {
        yield mk("出现 0 = 非零，方程组无解。", {}, true, "-1（无解）");
        return;
      }
    }
    if (row < n) {
      yield mk("主元数少于未知数个数，存在自由元，无穷多解。", {}, true, "0（无穷多解）");
      return;
    }
    const ans = [];
    for (let col = 0; col < n; col++) {
      const v = a[where[col]][n];
      ans.push(`x${col + 1} = ${v.toFixed(2)}`);
      yield mk(`读出唯一解 x${col + 1} = ${v.toFixed(2)}。`, { [`${where[col]},${n}`]: "result" });
    }
    yield mk("唯一解。", {}, true, ans.join("\n"));
  },
};
