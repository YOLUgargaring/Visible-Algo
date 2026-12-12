// 板块：高斯消元（求解线性方程组）。
// 忠实映射 C++ 模板（数学/高斯消元求线性方程组.cpp）：
//   高斯-约旦消元：选主元 → 归一化 → 消去其余行；返回 1=唯一解 / 0=无穷多解 / -1=无解。

import { drawGrid } from "../core/scenes.js";
import { mathNote, mathFields } from "../core/math-scenes.js";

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
<li><b>思想</b>：交换两行、某行乘非零数、某行加上另一行的倍数，都是保持解集不变的初等行变换。归一化后的主元列消去其它行，相当于逐步把耦合的方程解开；自由元来自没有主元的列，矛盾来自全零系数却非零的右端。</li>
<li><b>浮点边界</b>：演示用 $\\varepsilon=10^{-9}$ 作近零判断（C++ 模板为 long double 与 $10^{-8}$），不是精确代数判定。列主元能改善稳定性，但不能保证病态矩阵或极端量级输入的解与秩判断准确；显示保留两位小数，内部不按显示值舍入。</li>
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

  teachingExample() { return { n: 3, mat: "0 2 1 5\n2 1 -1 0\n1 -1 2 6" }; },

  render(snap, stage) {
    stage.clear();
    stage.setHeight(300);
    const { n, a, roles } = snap;
    stage.caption("初等行变换保持解集：选主元 → 换行 → 归一化 → 消元");
    drawGrid(stage, { x: 120, y: 70, rows: n, cols: n + 1, cellW: 96, cellH: 34, headH: 24, rowW: 40,
      rowLabel: (i) => `${i + 1}`, colLabel: (j) => (j < n ? `x${j + 1}` : "b"),
      get: (i, j) => (Math.abs(a[i][j]) < 1e-9 ? "0" : a[i][j].toFixed(2)),
      role: (i, j) => roles[`${i},${j}`] || "base" });
    const phaseName = { init: "初始矩阵", "pivot-select": "选择主元", "column-skip": "跳过零列", "row-swap": "交换行", normalize: "归一化", eliminate: "消元", classify: "解的分类", "read-solution": "读取唯一解", complete: "完成" };
    const y = mathFields(stage, [["已接受主元数", snap.pivotCount], ["近零阈值 EPS", EPS], ["当前阶段", phaseName[snap.phase]]], 70 + 24 + n * 34 + 22);
    mathNote(stage, snap.note, y + 8);
  },

  *run(v) {
    const { n, a: A } = v;
    const a = A.map((r) => r.slice());
    const where = new Array(n).fill(-1);
    let phase = "init", event = null;
    const mk = (note, roles = {}, done = false, result = null) => ({ n, phase, event: event && { ...event,
      before: event.before?.slice() ?? null, pivotValues: event.pivotValues?.slice() ?? null },
      where: where.slice(), pivotCount: where.filter((x) => x >= 0).length, a: a.map((r) => r.slice()), roles, note, done, result });
    const rowRoles = (target, pivot = null) => {
      const roles = {};
      for (let j = 0; j <= n; j++) { if (pivot != null) roles[`${pivot},${j}`] = "active"; roles[`${target},${j}`] = "mark"; }
      return roles;
    };

    yield mk("初始增广矩阵。", {});
    let row = 0;
    for (let col = 0; col < n && row < n; col++) {
      let pivot = row;
      for (let i = row + 1; i < n; i++) if (Math.abs(a[i][col]) > Math.abs(a[pivot][col])) pivot = i;
      event = { row, col, pivot, value: a[pivot][col] }; phase = "pivot-select";
      yield mk(`第 ${col + 1} 列在未使用行中选 |a| 最大者：第 ${pivot + 1} 行，值 ${a[pivot][col]}。`, { [`${pivot},${col}`]: "query" });
      if (Math.abs(a[pivot][col]) < EPS) {
        phase = "column-skip"; yield mk(`本列候选主元都接近 0，跳过此列；它可能对应自由元。`); continue;
      }
      if (pivot !== row) {
        [a[pivot], a[row]] = [a[row], a[pivot]]; phase = "row-swap";
        yield mk(`R${row + 1} ↔ R${pivot + 1}：交换两条方程，解集不变；尚未做归一化。`, rowRoles(row, pivot));
      }
      where[col] = row;
      const div = a[row][col];
      event = { row, col, div, before: a[row].slice() };
      for (let j = 0; j <= n; j++) a[row][j] /= div;
      phase = "normalize";
      yield mk(`R${row + 1} ← R${row + 1} / (${div})：整行（含右端常数）除以非零主元，使主元变成 1。`, rowRoles(row));
      for (let i = 0; i < n; i++) {
        if (i === row || Math.abs(a[i][col]) < EPS) continue;
        const mult = a[i][col];
        event = { row, col, target: i, mult, before: a[i].slice(), pivotValues: a[row].slice() };
        for (let j = 0; j <= n; j++) a[i][j] -= mult * a[row][j];
        phase = "eliminate";
        yield mk(`消元系数 λ=a[${i + 1}][${col + 1}]=${mult}；R${i + 1} ← R${i + 1} − (${mult})·R${row + 1}，同时更新整行和右端常数。`, rowRoles(i, row));
      }
      row++;
    }
    phase = "classify"; event = null;
    yield mk(`消元结束，得到 ${row} 个主元；先检查矛盾行，再判断自由元。`);

    for (let i = 0; i < n; i++) {
      let allZero = true;
      for (let j = 0; j < n; j++) if (Math.abs(a[i][j]) >= EPS) { allZero = false; break; }
      if (allZero && Math.abs(a[i][n]) >= EPS) {
        phase = "complete"; yield mk("按 EPS 判断出现 0 = 非零，方程组无解。", rowRoles(i), true, "-1（无解）");
        return;
      }
    }
    if (row < n) {
      phase = "complete"; yield mk("无矛盾行，但主元数少于未知数个数，存在自由元，无穷多解。", {}, true, "0（无穷多解）");
      return;
    }
    const ans = [];
    for (let col = 0; col < n; col++) {
      const v = Math.abs(a[where[col]][n]) < EPS ? 0 : a[where[col]][n]; phase = "read-solution";
      ans.push(`x${col + 1} = ${v.toFixed(2)}`);
      yield mk(`读出唯一解 x${col + 1} = ${v.toFixed(2)}。`, { [`${where[col]},${n}`]: "result" });
    }
    phase = "complete"; yield mk("按 EPS 判断为唯一解。", {}, true, ans.join("\n"));
  },
};
