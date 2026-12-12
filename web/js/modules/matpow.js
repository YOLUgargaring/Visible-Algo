// 板块：矩阵快速幂。
// 忠实映射 C++ 模板（数学/矩阵快速幂.cpp）：
//   矩阵乘法 + 快速幂（二进制分解指数）。注：原模板 mod=1e9+7；本演示用小模数便于展示。

import { drawCell, drawGrid } from "../core/scenes.js";
import { mathNote, mathFields } from "../core/math-scenes.js";

const MAX_N = 4;
const MAX_K = 1_000_000;
const MAX_MOD = 1_000_000_000;
const MAX_ENTRY = 1_000_000_000;

export default {
  id: "matpow",
  name: "矩阵快速幂",
  category: "数学",
  codeFile: "数学/矩阵快速幂.cpp",

  summary: "二进制快速幂计算 A^k（模 mod）；k=0 时返回单位矩阵。",

  principle: `矩阵快速幂 = 矩阵乘法 + 快速幂。把指数 $k$ 按二进制分解：
<ul>
<li>$ans$ 初始为单位矩阵 $I$，$base$ 初始为 $A$。</li>
<li>循环：若 $k$ 的最低位为 $1$，则 $ans\\leftarrow ans×base$；随后 $base\\leftarrow base×base$（平方），$k$ 右移一位。</li>
<li>结束的 $ans$ 即 $A^k$。</li>
<li><b>循环不变量</b>：每轮入口和提交后均有 $ans\\cdot base^{remaining}\\equiv A^{k_0}\\pmod{mod}$。第 $b$ 位的底为 $A^{2^b}$；若该位为 1 则取入答案，随后平方与右移一起恢复不变量。乘法的中间帧尚未提交这一整轮，不能把它当成新的循环入口。</li>
<li><b>矩阵乘法本身</b>：$C_{ij}=\\sum_{t=0}^{n-1}X_{it}Y_{tj}\\bmod mod$，即左矩阵一行与右矩阵一列的点积。乘法满足结合律，可以把相邻的相同底数合为平方；但一般不满足交换律，不能随意颠倒因子次序，演示始终计算 $ans\\cdot base$。每次乘法展开 $C_{00}$，其它格按同一规则批量计算，避免展开过多重复帧。</li>
<li><b>代价</b>：矩阵阶数为 $n$，每次乘法 $O(n^3)$，乘法次数 $O(\\log(k+1))$；计入初始化与输出，时间 $O(n^2+n^3\\log(k+1))$、额外空间 $O(n^2)$。这样也覆盖 $k=0$ 的单位矩阵情况。</li>
</ul>`,
  boundsNote: `n：1 ≤ n ≤ ${MAX_N}；k：0 ≤ k ≤ ${MAX_K}；mod：2~${MAX_MOD}；矩阵元素：每行 n 个整数且绝对值 ≤ ${MAX_ENTRY}。`,

  inputs: [
    { type: "number", id: "n", label: "矩阵阶数 n", min: 1, max: MAX_N, value: 2 },
    { type: "number", id: "k", label: "指数 k", min: 0, max: MAX_K, value: 3 },
    { type: "number", id: "mod", label: "模数 mod", min: 2, max: MAX_MOD, value: 1000 },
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

  teachingExample() { return { n: 2, k: 13, mod: 1000, mat: "1 1\n1 0" }; },

  render(snap, stage) {
    stage.clear();
    stage.setHeight(400);
    const { n, base, ans, roles } = snap;
    const cellW = 64, cellH = 34, gridW = n * cellW;
    const x0a = (stage.w / 2 - gridW) / 2, x0b = x0a + stage.w / 2;
    stage.caption(`原指数 ${snap.originalK} 的二进制（高→低）；蓝色为当前位，已处理位变灰`);
    const bits = snap.bits.slice().reverse();
    drawGrid(stage, { x: 40, y: 48, rows: 1, cols: bits.length, cellW: 40, cellH: 28, headH: 20, rowW: 72,
      rowLabel: () => "指数位", colLabel: (j) => `2^${bits.length - 1 - j}`, get: (_i, j) => bits[j],
      role: (_i, j) => bits.length - 1 - j === snap.bit && snap.remaining > 0 ? "active" : bits.length - 1 - j < snap.bit ? "dim" : "base" });
    stage.caption(`左=base（A^${snap.basePower}），右=ans（已取指数 ${snap.takenExponent}）`, 127);
    const drawMat = (x, M, prefix) => {
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          drawCell(stage, x + j * cellW, 144 + i * cellH, cellW, cellH, String(M[i][j]), roles[`${prefix}${i},${j}`] || "base");
        }
      }
    };
    drawMat(x0a, base, "b");
    drawMat(x0b, ans, "a");
    let y = mathFields(stage, [["剩余指数 remaining", snap.remaining], ["当前位 b / 位权 2^b", `${snap.bit} / ${snap.basePower}`], ["已取指数", snap.takenExponent]], 144 + n * cellH + 20);
    if (snap.multiplication) {
      const m = snap.multiplication;
      y = mathNote(stage, `${m.kind === "answer" ? "ans × base" : "base × base"}：只展开结果格 C[0][0]；蓝色/紫色标出行列，黄色为本次相乘的两个格。`, y + 8);
      y = mathFields(stage, [["点积当前 t", m.t], ["当前乘积项（取模前）", m.term], ["累计 C[0][0] mod mod", m.partial]], y);
      if (m.preview) {
        y = mathNote(stage, "乘积草稿（尚未写回上方矩阵）：", y + 8);
        drawGrid(stage, { x: (stage.w - n * cellW) / 2, y, rows: n, cols: n, cellW, cellH, headH: 20, rowW: 0,
          rowLabel: () => "", colLabel: (j) => j, get: (i, j) => m.preview[i][j], role: (i, j) => i === 0 && j === 0 ? "update" : "base" });
        y += 20 + n * cellH + 20;
      }
    }
    y = mathNote(stage, snap.boundary ? `轮间不变量成立：ans · base^${snap.remaining} ≡ A^${snap.originalK} (mod ${snap.mod})。`
      : "当前为本轮乘法中间态；完成底数平方与指数右移后，再恢复轮间不变量。", y + 8);
    mathNote(stage, snap.note, y + 8);
  },

  *run(v) {
    const { n, k, mod, mat } = v;
    const MOD = BigInt(mod);
    const copy = (X) => X.map((r) => r.slice());
    const mul = (X, Y) => {
      const Z = Array.from({ length: n }, () => new Array(n).fill(0n));
      for (let i = 0; i < n; i++) for (let kk = 0; kk < n; kk++) if (X[i][kk] !== 0n) for (let j = 0; j < n; j++) Z[i][j] = (Z[i][j] + X[i][kk] * Y[kk][j]) % MOD;
      return Z;
    };
    let base = mat.map((r) => r.map((x) => { const value = BigInt(x); return ((value % MOD) + MOD) % MOD; }));
    let ans = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1n : 0n)));
    const bits = k.toString(2).split("").reverse().map(Number);
    let remaining = k, bit = 0, takenExponent = 0, boundary = true, phase = "init", multiplication = null;
    const mk = (note, roles = {}, done = false, result = null) => ({ n, mod, originalK: k, remaining, bit, basePower: 2 ** bit, takenExponent,
      bits: bits.slice(), phase, boundary, base: copy(base), ans: copy(ans),
      multiplication: multiplication && { ...multiplication, left: copy(multiplication.left), right: copy(multiplication.right),
        terms: multiplication.terms.slice(), preview: multiplication.preview && copy(multiplication.preview) }, roles, note, done, result });
    function* multiply(X, Y, kind) {
      boundary = false;
      multiplication = { kind, left: copy(X), right: copy(Y), t: null, partial: 0n, term: null, terms: [], preview: null };
      const rowPrefix = kind === "answer" ? "a" : "b";
      const highlights = () => {
        const roles = {};
        for (let j = 0; j < n; j++) roles[`${rowPrefix}0,${j}`] = "active";
        for (let i = 0; i < n; i++) roles[`b${i},0`] = "query";
        if (multiplication.t != null) { roles[`${rowPrefix}0,${multiplication.t}`] = "mark"; roles[`b${multiplication.t},0`] = "mark"; }
        return roles;
      };
      phase = "multiply-start"; yield mk("先取左矩阵第 0 行与右矩阵第 0 列；乘积尚未写回。", highlights());
      for (let t = 0; t < n; t++) {
        multiplication.t = t; multiplication.term = X[0][t] * Y[t][0];
        multiplication.terms.push(multiplication.term);
        multiplication.partial = (multiplication.partial + multiplication.term) % MOD;
        phase = "multiply-term";
        yield mk(`点积第 ${t + 1} 项：${X[0][t]}×${Y[t][0]}=${multiplication.term}，累计模 ${mod} 为 ${multiplication.partial}。`, highlights());
      }
      const Z = mul(X, Y); multiplication.preview = Z; phase = "multiply-ready";
      yield mk(`C[0][0]=${multiplication.partial}；其它格按同行乘列规则算完，先显示草稿。`, highlights());
      return Z;
    }
    yield mk("初始化：ans = I（单位矩阵），base = A；指数为 0 时不做乘法，答案就是 I。", {});
    while (remaining) {
      phase = "bit-check";
      yield mk(`检查第 ${bit} 位：remaining=${remaining}，最低位为 ${remaining % 2}。`);
      if (remaining % 2 === 1) {
        ans = yield* multiply(ans, base, "answer"); takenExponent += 2 ** bit;
        multiplication = null; phase = "answer-commit";
        yield mk(`将 A^${2 ** bit} 乘入 ans，已取指数变为 ${takenExponent}；本轮尚未右移。`);
      }
      const nextBase = yield* multiply(base, base, "square");
      const oldRemaining = remaining;
      base = nextBase; remaining = Math.floor(remaining / 2); bit++;
      multiplication = null; boundary = true; phase = "bit-commit";
      yield mk(`同时提交 base 平方和指数右移：${oldRemaining} → ${remaining}；轮间不变量恢复。`);
    }
    const lines = ans.map((r) => r.join(" "));
    phase = "complete";
    yield mk("remaining=0，所有指数位已处理，ans 即所求矩阵。", {}, true, lines.join("\n"));
  },
};
