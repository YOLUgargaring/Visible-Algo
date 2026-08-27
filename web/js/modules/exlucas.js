// 板块：扩展 Lucas 定理（组合数模小模数，模数不必为质数）。
// 忠实映射 C++ 模板（数学/扩展Lucas定理求解组合数模小模数.cpp）：
//   把模数分解为质数幂 p^k，分别算 C(n,r) mod p^k，再用 CRT 合并。

import { Stage, el } from "../core/scenes.js";

const MAX_N = 1_000_000;

export default {
  id: "exlucas",
  name: "扩展Lucas",
  category: "数学",
  codeFile: "数学/扩展Lucas定理求解组合数模小模数.cpp",

  summary: "计算组合数 C(n,r) 模一个小整数（模数不必为质数）。",

  principle: `扩展 Lucas 处理模数为任意小整数的情况：
<ul>
<li><b>质数幂分解</b>：$mod=∏_{i}p_i^{k_i}$。</li>
<li><b>逐项求值</b>：对每个 $p^k$，算 $n!、r!、(n-r)!$ 去掉质因子 $p$ 后的部分（factorialWithoutPrime），结合 $p$ 的指数（countPrime）得到 $C(n,r)\\bmod p^k$。</li>
<li><b>CRT 合并</b>：把各质数幂下的结果用 exCRT 合并成 $C(n,r)\\bmod mod$。</li>
</ul>`,
  boundsNote: `mod：一个小整数（≥2，默认 6）；n、r：0 ≤ r ≤ n ≤ ${MAX_N}。`,

  inputs: [
    { type: "number", id: "mod", label: "模数 mod", min: 2, value: 6 },
    { type: "number", id: "n", label: "n", min: 0, value: 5 },
    { type: "number", id: "r", label: "r", min: 0, value: 2 },
  ],

  problems: [
    { name: "洛谷 P4720 · 扩展 Lucas", url: "https://www.luogu.com.cn/problem/P4720", tpl: true },
  ],
  recommended: [],

  parse(raw) {
    const mod = Number(raw.mod);
    if (!Number.isInteger(mod) || mod < 2 || mod > 100000) return { ok: false, error: "mod 需为 2~100000 的整数。" };
    const n = Number(raw.n), r = Number(raw.r);
    if (!Number.isSafeInteger(n) || n < 0 || n > MAX_N || !Number.isSafeInteger(r) || r < 0 || r > n) return { ok: false, error: `需满足 0 ≤ r ≤ n ≤ ${MAX_N}。` };
    return { ok: true, value: { mod, n, r } };
  },

  randomExample() {
    const mods = [6, 8, 10, 12, 15, 18, 20, 24, 30, 36, 45, 60, 72, 90];
    const mod = mods[Math.floor(Math.random() * mods.length)];
    const n = 8 + Math.floor(Math.random() * 25);
    const r = 1 + Math.floor(Math.random() * (n - 1));
    return { mod, n, r };
  },

  render(snap, stage) {
    stage.clear();
    stage.setHeight(300);
    const { factors, log } = snap;
    stage.caption(`mod 分解：${factors.map(([p, k]) => `${p}^${k}`).join(" × ") || "1"}`);
    log.forEach((line, idx) => {
      el("text", { x: 480, y: 90 + idx * 30, "text-anchor": "middle", fill: "#374151", "font-size": 13 }, stage.root).textContent = line;
    });
  },

  *run(v) {
    const { mod, n, r } = v;
    const log = [];
    const factors = [];
    const mk = (note, done = false, result = null) => ({
      factors: factors.map(([p, k]) => [p, k]),
      log: log.slice(),
      note,
      done,
      result,
    });

    const exgcd = (a, b) => { if (b === 0) return [a, 1, 0]; const [g, x1, y1] = exgcd(b, a % b); return [g, y1, x1 - Math.floor(a / b) * y1]; };
    const inv = (a, m) => { const [g, x] = exgcd(a, m); return ((x % m) + m) % m; };
    const qpow = (a, b, p) => { let r2 = 1, x = a % p; while (b) { if (b & 1) r2 = r2 * x % p; x = x * x % p; b >>= 1; } return r2; };
    const countPrime = (x, p) => { let c = 0; while (x) { c += Math.floor(x / p); x = Math.floor(x / p); } return c; };
    function factorialWithoutPrime(x, p, pk) {
      if (x === 0) return 1;
      let block = 1;
      for (let i = 2; i <= pk; i++) if (i % p) block = block * i % pk;
      let r2 = qpow(block, Math.floor(x / pk), pk);
      for (let i = 2; i <= x % pk; i++) if (i % p) r2 = r2 * i % pk;
      return r2 * factorialWithoutPrime(Math.floor(x / p), p, pk) % pk;
    }
    const combPP = (nn, rr, p, pk) => {
      if (rr > nn) return 0;
      const a = factorialWithoutPrime(nn, p, pk);
      const b = factorialWithoutPrime(rr, p, pk);
      const c = factorialWithoutPrime(nn - rr, p, pk);
      const exp = countPrime(nn, p) - countPrime(rr, p) - countPrime(nn - rr, p);
      return a * inv(b, pk) % pk * inv(c, pk) % pk * qpow(p, exp, pk) % pk;
    };
    const merge = (remainder, module) => {
      let ans = remainder[0], M = module[0];
      for (let i = 1; i < remainder.length; i++) {
        const diff = ((remainder[i] - ans) % module[i] + module[i]) % module[i];
        const [g, x] = exgcd(M, module[i]);
        const m2 = module[i] / g;
        const k = (((x % m2) + m2) % m2) * (diff / g) % m2;
        ans += k * M; M *= m2; ans = ((ans % M) + M) % M;
      }
      return [ans, M];
    };

    if (r > n || mod === 1) { yield mk("r>n 或 mod=1，结果为 0。", true, "C(n,r) mod mod = 0"); return; }

    // 分解 mod
    let rest = mod;
    const rem = [], mods = [];
    for (let p = 2; p * p <= rest; p++) {
      if (rest % p === 0) {
        let pk = 1;
        let exponent = 0;
        while (rest % p === 0) { pk *= p; rest /= p; exponent++; }
        const val = combPP(n, r, p, pk);
        rem.push(val); mods.push(pk);
        factors.push([p, exponent]);
        log.push(`${p}^${exponent}：C(${n},${r}) mod ${pk} = ${val}`);
        yield mk(`质数幂 ${p}^${exponent} 下的结果 = ${val}。`, false);
      }
    }
    if (rest > 1) {
      const val = combPP(n, r, rest, rest);
      rem.push(val); mods.push(rest);
      factors.push([rest, 1]);
      log.push(`${rest}^1：C(${n},${r}) mod ${rest} = ${val}`);
      yield mk(`质数 ${rest} 下的结果 = ${val}。`, false);
    }
    const [ans] = merge(rem, mods);
    yield mk("CRT 合并各质数幂结果。", true, `C(${n},${r}) mod ${mod} = ${ans}`);
  },
};
