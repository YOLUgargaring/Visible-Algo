// 板块：Lucas 定理（组合数模小质数）。
// 忠实映射 C++ 模板（数学/Lucas定理求解组合数模小质数p.cpp）：
//   C(n,r) mod p = C(n/p, r/p) · C(n%p, r%p) mod p（p 为质数），递归到 n,r < p 用阶乘+费马逆元。

import { drawGrid } from "../core/scenes.js";
import { mathNote, mathFields } from "../core/math-scenes.js";

const MAX_N = 1_000_000;

function isPrime(n) {
  if (n < 2) return false;
  if (n % 2 === 0) return n === 2;
  for (let d = 3; d * d <= n; d += 2) if (n % d === 0) return false;
  return true;
}

export default {
  id: "lucas",
  name: "Lucas定理",
  category: "数学",
  codeFile: "数学/Lucas定理求解组合数模小质数p.cpp",

  summary: "计算大 n 的组合数 C(n,r) 模一个小质数 p。",

  principle: `Lucas 定理要求 $p$ 为质数：$\\binom{n}{r}\\equiv\\prod_{j\\ge0}\\binom{n_j}{r_j}\\pmod p$，其中 $n_j、r_j$ 是 $n、r$ 在 $p$ 进制下的第 $j$ 位（位权 $p^j$）。若某位 $r_j>n_j$，该位组合数为 $0$，整个结果为 $0$。
<ul>
<li><b>为什么能按位拆分</b>：质数模下 $\\binom p j\\equiv0\\pmod p$（$0&lt;j&lt;p$），所以 $(1+x)^p\\equiv1+x^p\\pmod p$。将 $n$ 按 $p$ 进制展开，比较 $(1+x)^n$ 中 $x^r$ 的系数，恰好得到逐位组合数的乘积；某位选取数超过该位可用数时，系数为零。</li>
<li><b>Cmp(n,r)</b>：$n,r&lt;p$ 时用阶乘 $fac[]$ 与费马小定理逆元求 $C(n,r)\\bmod p$。</li>
<li><b>递归</b>：$\\binom{n}{r}\\equiv\\binom{\\lfloor n/p\\rfloor}{\\lfloor r/p\\rfloor}\\cdot Cmp(n\\bmod p,r\\bmod p)\\pmod p$。本实现先预处理一次阶乘表；每层用两次快速幂求逆元，令 $d=1+\\lfloor\\log_p(\\max(1,n))\\rfloor$，预处理 $O(p)$、查询 $O(d\\log p)$，空间 $O(p+d)$。</li>
</ul>`,
  boundsNote: `p：2~1000 的小质数（默认 7）；n、r：0 ≤ r ≤ n ≤ ${MAX_N}。`,

  inputs: [
    { type: "number", id: "p", label: "质数 p", min: 2, max: 1000, value: 7 },
    { type: "number", id: "n", label: "n", min: 0, max: MAX_N, value: 10 },
    { type: "number", id: "r", label: "r", min: 0, max: MAX_N, value: 3 },
  ],

  problems: [
    { name: "洛谷 P3807 · Lucas 定理", url: "https://www.luogu.com.cn/problem/P3807", tpl: true },
  ],
  recommended: [],

  parse(raw) {
    const p = Number(raw.p);
    if (!Number.isSafeInteger(p) || p < 2 || p > 1000 || !isPrime(p)) return { ok: false, error: "p 需为 2~1000 的质数。" };
    const n = Number(raw.n), r = Number(raw.r);
    if (!Number.isSafeInteger(n) || n < 0 || n > MAX_N || !Number.isSafeInteger(r) || r < 0 || r > n) return { ok: false, error: `需满足 0 ≤ r ≤ n ≤ ${MAX_N}。` };
    return { ok: true, value: { p, n, r } };
  },

  randomExample() {
    const primes = [3, 5, 7, 11, 13, 17, 19, 23, 29, 31];
    const p = primes[Math.floor(Math.random() * primes.length)];
    const n = p * (2 + Math.floor(Math.random() * 20)) + Math.floor(Math.random() * p);
    const r = 1 + Math.floor(Math.random() * n);
    return { p, n, r };
  },

  teachingExample() { return { p: 7, n: 10, r: 3 }; },

  render(snap, stage) {
    stage.clear();
    stage.setHeight(300);
    const { p, nDigits, rDigits, digit, terms, products } = snap;
    stage.caption(`p=${p}：n、r 按高位→低位排列，列标签为位权；紫色为当前递归处理位`);
    const digits = [nDigits.slice().reverse(), rDigits.slice().reverse()];
    drawGrid(stage, { x: 40, y: 54, rows: 2, cols: nDigits.length, cellW: 54, cellH: 34, headH: 20, rowW: 36,
      rowLabel: (i) => i === 0 ? "n" : "r", colLabel: (j) => `${p}^${nDigits.length - 1 - j}`,
      get: (i, j) => digits[i][j], role: (_i, j) => nDigits.length - 1 - j === digit ? "query" : "base" });
    let y = mathNote(stage, "递归先返回高位答案，再乘当前位：下表按高位→低位展示各位因子和累计积。— 表示尚未计算。", 158);
    drawGrid(stage, { x: 40, y, rows: 2, cols: nDigits.length, cellW: 54, cellH: 32, headH: 20, rowW: 72,
      rowLabel: (i) => i === 0 ? "逐位 C" : "累计积", colLabel: (j) => `${p}^${nDigits.length - 1 - j}`,
      get: (i, j) => (i === 0 ? terms : products)[nDigits.length - 1 - j] ?? "—",
      role: (_i, j) => nDigits.length - 1 - j === digit ? "active" : "base" });
    y += 20 + 64 + 20;
    if (snap.event) y = mathFields(stage, [["高位返回值", snap.event.highProduct],
      ["当前位因子", `C(${snap.event.nDigit},${snap.event.rDigit})=${snap.event.term}`], ["乘积 mod p", snap.event.product]], y);
    mathNote(stage, snap.note, y + 8);
  },

  *run(v) {
    const { p, n, r } = v;
    const fac = [1];
    for (let i = 1; i < p; i++) fac[i] = fac[i - 1] * i % p;
    const qpow = (a, b) => { let r2 = 1, x = a % p; while (b) { if (b & 1) r2 = r2 * x % p; x = x * x % p; b >>= 1; } return r2; };
    const inv = (x) => qpow(x, p - 2);
    const Cmp = (nn, rr) => (rr > nn ? 0 : fac[nn] * inv(fac[rr]) % p * inv(fac[nn - rr]) % p);
    const nDigits = [], rDigits = [];
    let nn = n, rr = r;
    while (nn > 0 || rr > 0) { nDigits.push(nn % p); rDigits.push(rr % p); nn = Math.floor(nn / p); rr = Math.floor(rr / p); }
    if (!nDigits.length) nDigits.push(0);
    if (!rDigits.length) rDigits.push(0);
    const log = [];
    let digit = null, event = null, phase = "init";
    const terms = new Array(nDigits.length).fill(null), products = terms.slice();
    const mk = (note, done = false, result = null) => ({ p, nDigits: nDigits.slice(), rDigits: rDigits.slice(),
      terms: terms.slice(), products: products.slice(), event: event && { ...event }, phase, log: log.slice(), digit, note, done, result });

    function* lucas(nn, rr, depth = 0) {
      if (rr === 0) {
        for (let j = depth; j < terms.length; j++) terms[j] = products[j] = 1;
        digit = depth < nDigits.length ? depth : null; phase = "base";
        yield mk(`C(${nn},0) = 1，剩余高位 r_j 均为 0，各位因子和高位乘积均为 1。`); return 1;
      }
      const a = yield* lucas(Math.floor(nn / p), Math.floor(rr / p), depth + 1);
      const b = Cmp(nn % p, rr % p);
      const prod = a * b % p;
      digit = depth; terms[depth] = b; products[depth] = prod; phase = b === 0 ? "digit-zero" : "digit-product";
      event = { highProduct: a, nDigit: nn % p, rDigit: rr % p, term: b, product: prod };
      log.push(`C(${nn},${rr}) ≡ C(${Math.floor(nn / p)},${Math.floor(rr / p)}) × C(${nn % p},${rr % p}) ≡ ${a} × ${b} ≡ ${prod} (mod ${p})`);
      yield mk(b === 0 ? `当前位 r_j=${rr % p} > n_j=${nn % p}，该位因子为 0，累计答案也为 0。`
        : `乘入第 ${depth} 位：高位结果 ${a} × 当前位 ${b} mod ${p} = ${prod}。`);
      return prod;
    }

    yield mk(`阶乘表 fac[0..${p - 1}] 已预处理。`, false);
    const ans = yield* lucas(n, r);
    digit = null; phase = "complete";
    yield mk("完成。", true, `C(${n},${r}) mod ${p} = ${ans}`);
  },
};
