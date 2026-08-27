// 板块：Lucas 定理（组合数模小质数）。
// 忠实映射 C++ 模板（数学/Lucas定理求解组合数模小质数p.cpp）：
//   C(n,r) mod p = C(n/p, r/p) · C(n%p, r%p) mod p（p 为质数），递归到 n,r < p 用阶乘+费马逆元。

import { Stage, el } from "../core/scenes.js";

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

  principle: `Lucas 定理：$C(n,r)\\bmod p=∏_{j≥0}C(n_j,r_j)\\bmod p$，其中 $n_j、r_j$ 是 $n、r$ 在 $p$ 进制下的各位数字。
<ul>
<li><b>Cmp(n,r)</b>：$n,r&lt;p$ 时用阶乘 $fac[]$ 与费马小定理逆元求 $C(n,r)\\bmod p$。</li>
<li><b>递归</b>：$C(n,r)=C(⌊n/p⌋,⌊r/p⌋)×Cmp(n\\bmod p,r\\bmod p)\\bmod p$。</li>
</ul>`,
  boundsNote: `p：一个小质数（默认 7）；n、r：0 ≤ r ≤ n ≤ ${MAX_N}。`,

  inputs: [
    { type: "number", id: "p", label: "质数 p", min: 2, value: 7 },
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

  render(snap, stage) {
    stage.clear();
    stage.setHeight(300);
    const { p, nDigits, rDigits, log } = snap;
    stage.caption(`n、r 的 p(${p}) 进制展开：n = ${nDigits.join(" ")}，r = ${rDigits.join(" ")}（高位→低位）`);
    log.forEach((line, idx) => {
      el("text", { x: 480, y: 90 + idx * 30, "text-anchor": "middle", fill: "#374151", "font-size": 13 }, stage.root).textContent = line;
    });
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
    const mk = (note, done = false, result = null) => ({ p, nDigits: nDigits.slice(), rDigits: rDigits.slice(), log: log.slice(), note, done, result });

    function* lucas(nn, rr) {
      if (rr === 0) { yield mk(`C(${nn},0) = 1`); return 1; }
      const a = yield* lucas(Math.floor(nn / p), Math.floor(rr / p));
      const b = Cmp(nn % p, rr % p);
      const prod = a * b % p;
      log.push(`C(${nn},${rr}) = C(${Math.floor(nn / p)},${Math.floor(rr / p)}) × C(${nn % p},${rr % p}) = ${a} × ${b} = ${prod} (mod ${p})`);
      yield mk(`C(${nn},${rr}) mod ${p} = ${prod}`);
      return prod;
    }

    yield mk(`阶乘表 fac[0..${p - 1}] 已预处理。`, false);
    const ans = yield* lucas(n, r);
    yield mk("完成。", true, `C(${n},${r}) mod ${p} = ${ans}`);
  },
};
