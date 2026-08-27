// 板块：线性质数筛（欧拉筛）。
// 忠实映射 C++ 模板（数学/线性质数筛-欧拉筛.cpp）：
//   每个合数只被它的最小质因数筛掉一次；同时维护 spf（最小质因数）。

import { Stage, drawArray } from "../core/scenes.js";

const MAX_N = 48;

export default {
  id: "sieve",
  name: "欧拉筛",
  category: "数学",
  codeFile: "数学/线性质数筛-欧拉筛.cpp",

  summary: "线性复杂度筛出 [1,n] 的所有质数：每个合数只被其最小质因数筛一次。",

  principle: `欧拉筛（线性筛）在 $O(n)$ 内求出 $[1,n]$ 的质数与每个数的最小质因数 $spf$。
<ul>
<li>遍历 $i=2..n$：若 $isprime[i]$ 为真，则 $i$ 是质数，加入质数表。</li>
<li>对每个质数 $p$（不超过 $i$ 的最小质因数）：标记 $i×p$ 为合数，$spf[i×p]=p$；一旦 $i$ 能被 $p$ 整除就停止（保证每个合数只被最小质因数筛一次）。</li>
</ul>`,
  boundsNote: `n：2 ≤ n ≤ ${MAX_N}。`,

  inputs: [
    { type: "number", id: "n", label: "n（筛 [1,n]）", min: 2, max: MAX_N, value: 30 },
  ],

  problems: [
    { name: "洛谷 P3383 · 线性筛素数", url: "https://www.luogu.com.cn/problem/P3383", tpl: true },
  ],
  recommended: [],

  parse(raw) {
    const n = Number(raw.n);
    if (!Number.isInteger(n) || n < 2 || n > MAX_N) return { ok: false, error: `n 必须是 2~${MAX_N} 的整数。` };
    return { ok: true, value: { n } };
  },

  randomExample() {
    return { n: 24 + Math.floor(Math.random() * 12) };
  },

  render(snap, stage) {
    stage.clear();
    stage.setHeight(300);
    const { n, isprime, roles, prime } = snap;
    stage.caption("绿色=质数，灰色=合数，黄色=本轮标记");
    const values = Array.from({ length: n }, (_, i) => i + 1);
    const grid = drawArray(stage, {
      y: 90,
      values,
      cellW: 30,
      cellH: 30,
      gap: 6,
      rowGap: 12,
      role: (_, i) => roles[i + 1] || (isprime[i + 1] ? "update" : "dim"),
    });
    const primeY = 90 + grid.height + 34;
    stage.ensureHeight(primeY + 24);
    stage.caption(`当前质数表：${prime.join("、") || "（空）"}`, primeY);
  },

  *run(v) {
    const { n } = v;
    const isprime = new Array(n + 1).fill(true);
    isprime[0] = isprime[1] = false;
    const spf = new Array(n + 1).fill(0);
    const prime = [];
    const mk = (note, roles = {}, done = false, result = null) => ({ n, isprime: isprime.slice(), prime: prime.slice(), roles, note, done, result });

    yield mk("初始化：2..n 标记为质数（0、1 除外）。", {});
    for (let i = 2; i <= n; i++) {
      if (isprime[i]) { spf[i] = i; prime.push(i); yield mk(`${i} 是质数，加入质数表（spf[${i}]=${i}）。`, { [i]: "update" }); }
      for (let j = 0; j < prime.length; j++) {
        const p = prime[j];
        const product = i * p;
        if (product > n) break;
        isprime[product] = false;
        spf[product] = p;
        yield mk(`${product} = ${i}×${p} 是合数，spf[${product}]=${p}。`, { [product]: "mark", [i]: "active" });
        if (i % p === 0) break;
      }
    }
    yield mk("完成。", {}, true, `质数（1~${n}）：${prime.join("、")}`);
  },
};
