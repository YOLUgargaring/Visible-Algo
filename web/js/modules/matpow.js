// 板块：矩阵快速幂。
// 忠实映射 C++ 模板（数学/矩阵快速幂.cpp）：
//   矩阵乘法 + 快速幂（二进制分解指数）。注：原模板 mod=1e9+7；本演示用小模数便于展示。

import { Stage, drawCell } from "../core/scenes.js";

const MAX_N = 4;
const MAX_K = 1_000_000;
const MAX_MOD = 1_000_000_000;
const MAX_ENTRY = 1_000_000_000;

export default {
  id: "matpow",
  name: "矩阵快速幂",
  category: "数学",
  codeFile: "数学/矩阵快速幂.cpp",

  summary: "O(n³ log k) 计算矩阵的 k 次幂（模 mod）。",

  principle: `矩阵快速幂 = 矩阵乘法 + 快速幂。把指数 $k$ 按二进制分解：
<ul>
<li>$ans$ 初始为单位矩阵 $I$，$base$ 初始为 $A$。</li>
<li>循环：若 $k$ 的最低位为 $1$，则 $ans\\leftarrow ans×base$；随后 $base\\leftarrow base×base$（平方），$k$ 右移一位。</li>
<li>结束的 $ans$ 即 $A^k$。</li>
</ul>`,
  boundsNote: `n：1 ≤ n ≤ ${MAX_N}；k：0 ≤ k ≤ ${MAX_K}；mod：2~${MAX_MOD}；矩阵元素：每行 n 个整数且绝对值 ≤ ${MAX_ENTRY}。`,

  inputs: [
    { type: "number", id: "n", label: "矩阵阶数 n", min: 1, max: MAX_N, value: 2 },
    { type: "number", id: "k", label: "指数 k", min: 0, value: 3 },
    { type: "number", id: "mod", label: "模数 mod", min: 2, value: 1000 },
    { type: "textarea", id: "mat", label: "矩阵（每行 n 个整数）", rows: 3, value: "1 1\n1 0", hint: "n 行 n 列" },
  ],

  problems: [
    { name: "洛谷 P3390 · 矩阵快速幂", url: "https://www.luogu.com.cn/problem/P3390", tpl: true },
  ],
  recommended: [],

  parse(raw) {
    const n = Number(raw.n);
    if (!Number.isInteger(n) || n < 1 || n > MAX_N) return { ok: false, error: `n 需在 1~${MAX_N}。` };
    const k = Number(raw.k);
    if (!Number.isSafeInteger(k) || k < 0 || k > MAX_K) return { ok: false, error: `k 需为 0~${MAX_K} 的整数。` };
    const mod = Number(raw.mod);
    if (!Number.isSafeInteger(mod) || mod < 2 || mod > MAX_MOD) return { ok: false, error: `mod 需为 2~${MAX_MOD} 的整数。` };
    const rows = String(raw.mat || "").split(/\n/).map((x) => x.trim()).filter(Boolean);
    if (rows.length !== n) return { ok: false, error: `需给 ${n} 行矩阵（当前 ${rows.length} 行）。` };
    const mat = [];
    for (const line of rows) {
      const p = line.split(/\s+/).map(Number);
      if (p.length !== n || p.some((value) => !Number.isSafeInteger(value) || Math.abs(value) > MAX_ENTRY)) return { ok: false, error: `每行需 ${n} 个整数，且绝对值不超过 ${MAX_ENTRY}：${line}` };
      mat.push(p);
    }
    return { ok: true, value: { n, k, mod, mat } };
  },

  randomExample() {
    const n = 2;
    return { n, k: 2 + Math.floor(Math.random() * 4), mod: 1000, mat: `${Math.floor(Math.random() * 4)} ${Math.floor(Math.random() * 4)}\n${Math.floor(Math.random() * 4)} ${Math.floor(Math.random() * 4)}` };
  },

  render(snap, stage) {
    stage.clear();
    stage.setHeight(320);
    const { n, base, ans, roles } = snap;
    const cellW = 54, cellH = 32, rowW = 40, headH = 24;
    const gridW = rowW + n * cellW;
    const x0a = (stage.w - 2 * gridW - 40) / 2;
    const x0b = x0a + gridW + 40;
    stage.caption("左=base（当前底），右=ans（结果）");
    const drawMat = (x, M, prefix) => {
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          drawCell(stage, x + j * cellW, 70 + headH + i * cellH, cellW, cellH, String(M[i][j]), roles[`${prefix}${i},${j}`] || "base");
        }
      }
    };
    drawMat(x0a, base, "b");
    drawMat(x0b, ans, "a");
  },

  *run(v) {
    const { n, k, mod, mat } = v;
    const MOD = BigInt(mod);
    const mul = (X, Y) => {
      const Z = Array.from({ length: n }, () => new Array(n).fill(0n));
      for (let i = 0; i < n; i++) for (let kk = 0; kk < n; kk++) if (X[i][kk] !== 0n) for (let j = 0; j < n; j++) Z[i][j] = (Z[i][j] + X[i][kk] * Y[kk][j]) % MOD;
      return Z;
    };
    let base = mat.map((r) => r.map((x) => { const value = BigInt(x); return ((value % MOD) + MOD) % MOD; }));
    let ans = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1n : 0n)));
    const mk = (note, roles = {}, done = false, result = null) => ({ n, base: base.map((r) => r.slice()), ans: ans.map((r) => r.slice()), roles, note, done, result });

    yield mk("初始化：ans = I（单位矩阵），base = A。", {});
    let kk = k;
    let step = 0;
    while (kk) {
      step++;
      if (kk % 2 === 1) {
        ans = mul(ans, base);
        yield mk(`第 ${step} 步：k 最低位为 1，ans = ans × base。`, {}, false);
      }
      base = mul(base, base);
      const nextK = Math.floor(kk / 2);
      yield mk(`第 ${step} 步：base = base × base；k = ${kk} → ${nextK}。`, {}, false);
      kk = nextK;
    }
    const lines = ans.map((r) => r.join(" "));
    yield mk("完成。", {}, true, lines.join("\n"));
  },
};
