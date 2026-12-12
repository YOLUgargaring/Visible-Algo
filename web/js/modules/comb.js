// 板块：普通组合数（阶乘 + 逆元预处理）。
// 忠实映射 C++ 模板（数学/普通组合数计算.cpp）：
//   fac[] 阶乘、invfc[] 阶乘逆元；费马小定理求 invfc[n]，倒推得到全部逆元；C(n,r)=fac[n]·invfc[r]·invfc[n-r]。
// 注：原模板 mod 为大质数（998244353/1e9+7）；本演示用小质数便于展示（仍要求质数以使用费马小定理）。

import { drawGrid } from "../core/scenes.js";
import { mathNote, mathFields } from "../core/math-scenes.js";

const MAX_N = 20;
const MAX_MOD = 1_000_000_000;

function isPrime(n) {
  if (n < 2) return false;
  if (n % 2 === 0) return n === 2;
  for (let d = 3; d * d <= n; d += 2) if (n % d === 0) return false;
  return true;
}

export default {
  id: "comb",
  name: "普通组合数",
  category: "数学",
  codeFile: "数学/普通组合数计算.cpp",

  summary: "模质数 p 且 N<p：O(N+log p) 预处理阶乘与阶乘逆元，O(1) 查询组合数。",

  principle: `组合数 $C(n,r)\\bmod p$ 的阶乘逆元法要求 $p$ 为质数，且最大预处理下标 $N&lt;p$；否则阶乘可能为 $0$，不能用费马小定理求逆元。
<ul>
<li><b>阶乘</b>：$fac[i]=fac[i-1]×i\\bmod p$。</li>
<li><b>逆元</b>：由费马小定理 $invfc[N]=fac[N]^{p-2}\\bmod p$，再倒推 $invfc[i]=invfc[i+1]×(i+1)\\bmod p$。含一次快速幂，预处理时间为 $O(N+\\log p)$；只有把模数视为常数才简写为 $O(N)$。</li>
<li><b>查询</b>：$\\binom{n}{r}\\equiv fac[n]\\cdot invfc[r]\\cdot invfc[n-r]\\pmod p$，每次 $O(1)$。</li>
<li><b>倒推的依据</b>：由 $fac[i+1]=fac[i](i+1)$，两边取逆得到 $fac[i]^{-1}=(i+1)fac[i+1]^{-1}$。因此仅需求出末项的一次逆元，就能线性回填整张表，而不是为每个阶乘分别快速幂。</li>
</ul>`,
  boundsNote: `mod：一个质数（默认 101，原模板用大质数 998244353）；N：预处理上限 ≤ ${MAX_N} 且 N &lt; mod；查询：每行 <code>n r</code>，0 ≤ r ≤ n ≤ N。`,

  inputs: [
    { type: "number", id: "mod", label: "模数 mod（质数）", min: 2, max: MAX_MOD, value: 101 },
    { type: "number", id: "N", label: "预处理上限 N", min: 1, max: MAX_N, value: 10 },
    { type: "textarea", id: "queries", label: "查询（每行 n r）", rows: 3, value: "5 2\n10 3", hint: "计算 C(n,r) mod mod" },
  ],

  problems: [
    { name: "洛谷 B3717 · 组合数问题", url: "https://www.luogu.com.cn/problem/B3717", tpl: true },
  ],
  recommended: [],

  parse(raw) {
    const mod = Number(raw.mod);
    if (!Number.isSafeInteger(mod) || mod < 2 || mod > MAX_MOD || !isPrime(mod)) return { ok: false, error: `mod 需为 2~${MAX_MOD} 的质数。` };
    const N = Number(raw.N);
    if (!Number.isSafeInteger(N) || N < 1 || N > MAX_N) return { ok: false, error: `N 需在 1~${MAX_N}。` };
    if (N >= mod) return { ok: false, error: `阶乘逆元预处理要求 N < mod（当前 N=${N}, mod=${mod}）。` };
    const queries = [];
    for (const line of String(raw.queries || "").split(/\n/).map((x) => x.trim()).filter(Boolean)) {
      const p = line.split(/\s+/).map(Number);
      if (p.length !== 2 || p.some((v) => !Number.isSafeInteger(v))) return { ok: false, error: `查询应为 "n r"：${line}` };
      if (p[0] < 0 || p[0] > N || p[1] < 0 || p[1] > p[0]) return { ok: false, error: `查询非法：${line}` };
      queries.push({ n: p[0], r: p[1] });
    }
    return { ok: true, value: { mod, N, queries: queries.length ? queries : [{ n: N, r: 0 }] } };
  },

  randomExample() {
    const N = 8;
    return { mod: 101, N, queries: `${N} ${Math.floor(Math.random() * (N + 1))}` };
  },

  teachingExample() { return { mod: 11, N: 6, queries: "6 2\n6 0\n0 0" }; },

  render(snap, stage) {
    stage.clear();
    stage.setHeight(320);
    const { N, fac, invfc, roles } = snap;
    stage.caption("阶乘 fac[] 与阶乘逆元 invfc[]（模 mod）");
    drawGrid(stage, { x: 60, y: 70, rows: 1, cols: N + 1, cellW: 58, cellH: 34, headH: 24, rowW: 70,
      rowLabel: () => "fac", colLabel: (j) => `${j}`, get: (i, j) => fac[j] ?? "—", role: (i, j) => roles[`f${j}`] || "base" });
    drawGrid(stage, { x: 60, y: 150, rows: 1, cols: N + 1, cellW: 58, cellH: 34, headH: 24, rowW: 70,
      rowLabel: () => "invfc", colLabel: (j) => `${j}`, get: (i, j) => invfc[j] ?? "—", role: (i, j) => roles[`i${j}`] || "base" });
    const phaseName = { init: "初始化", factorial: "阶乘递推", "inverse-anchor": "末项求逆", "inverse-backfill": "逆阶乘倒推", query: "组合数查询", complete: "完成" };
    const y = mathFields(stage, [["模数 p（质数）", snap.mod], ["当前阶段", phaseName[snap.phase]], ["当前下标", snap.index]], 234);
    mathNote(stage, snap.note, y + 8);
  },

  *run(v) {
    const { mod, N, queries } = v;
    const MOD = BigInt(mod);
    const fac = new Array(N + 1).fill(null);
    const invfc = new Array(N + 1).fill(null);
    const qpow = (a, b) => { let r = 1n, x = ((a % MOD) + MOD) % MOD, e = BigInt(b); while (e) { if (e & 1n) r = (r * x) % MOD; x = (x * x) % MOD; e >>= 1n; } return r; };
    let phase = "init", index = null;
    const mk = (note, roles = {}, done = false, result = null) => ({ mod, N, phase, index, fac: fac.slice(), invfc: invfc.slice(), roles, note, done, result });

    fac[0] = 1n;
    yield mk("初始化 fac[0]=1；— 表示尚未计算，不能将其误认为零。", { f0: "update" });
    for (let i = 1; i <= N; i++) {
      fac[i] = (fac[i - 1] * BigInt(i)) % MOD; phase = "factorial"; index = i;
      yield mk(`fac[${i}]=fac[${i - 1}]×${i} mod ${mod}=${fac[i - 1]}×${i} mod ${mod}=${fac[i]}。`, { [`f${i - 1}`]: "active", [`f${i}`]: "update" });
    }
    invfc[N] = qpow(fac[N], mod - 2); phase = "inverse-anchor"; index = N;
    yield mk(`费马小定理求 invfc[${N}] = fac[${N}]^(mod-2) = ${fac[N]}^${mod - 2} mod ${mod} = ${invfc[N]}。`, { [`i${N}`]: "active" });
    for (let i = N - 1; i >= 0; i--) {
      invfc[i] = (invfc[i + 1] * BigInt(i + 1)) % MOD; phase = "inverse-backfill"; index = i;
      yield mk(`invfc[${i}]=invfc[${i + 1}]×${i + 1} mod ${mod}=${invfc[i + 1]}×${i + 1} mod ${mod}=${invfc[i]}；与 fac[${i}] 相乘模 p 为 1。`, { [`i${i + 1}`]: "active", [`i${i}`]: "update", [`f${i}`]: "active" });
    }

    const results = [];
    for (const q of queries) {
      const ans = fac[q.n] * invfc[q.r] % MOD * invfc[q.n - q.r] % MOD;
      results.push(`C(${q.n},${q.r}) = ${ans}`);
      phase = "query"; index = null;
      yield mk(`C(${q.n},${q.r}) = fac[${q.n}]·invfc[${q.r}]·invfc[${q.n - q.r}] = ${fac[q.n]}·${invfc[q.r]}·${invfc[q.n - q.r]} mod ${mod} = ${ans}`, { [`f${q.n}`]: "query", [`i${q.r}`]: "query", [`i${q.n - q.r}`]: "query" });
    }
    phase = "complete";
    yield mk("完成；所有查询只读取已预处理的三个表项。", {}, true, results.join("\n"));
  },
};
