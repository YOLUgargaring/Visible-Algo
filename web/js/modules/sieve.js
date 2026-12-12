// 板块：线性质数筛（欧拉筛）。
// 忠实映射 C++ 模板（数学/线性质数筛-欧拉筛.cpp）：
//   每个合数只被它的最小质因数筛掉一次；同时维护 spf（最小质因数）。

import { drawArray } from "../core/scenes.js";
import { mathFields, mathNote } from "../core/math-scenes.js";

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
<li><b>为何停止</b>：当 $p=spf[i]$ 后，再取更大的质数 $q$，$iq$ 的最小质因数仍是 $p$，应由 $(iq/p)\\times p$ 那一轮标记，而不是这里。每个合数 $x$ 恰由 $i=x/spf[x]$ 和 $p=spf[x]$ 产生，故总标记次数为 $O(n)$。尚未遍历到且未被划去的数只是“待定”，不是已确认质数。</li>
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

  teachingExample() { return { n: 30 }; },

  render(snap, stage) {
    stage.clear();
    stage.setHeight(300);
    const { n, status, roles, prime, spf } = snap;
    stage.caption("白色=待定，绿色=已确认质数，灰色=合数/1，黄色=本轮筛去");
    const values = Array.from({ length: n }, (_, i) => i + 1);
    const grid = drawArray(stage, {
      y: 70,
      values,
      cellW: 30,
      cellH: 30,
      gap: 6,
      rowGap: 12,
      role: (_, i) => roles[i + 1] || (status[i + 1] === "prime" ? "update" : status[i + 1] === "unknown" ? "base" : "dim"),
    });
    let y = mathNote(stage, "最小质因数 spf（下标与上方数字相同；— 表示尚未知）：", 70 + grid.height + 24);
    const spfGrid = drawArray(stage, { y, values: values.map((x) => spf[x] || "—"), cellW: 30, cellH: 30, gap: 6, rowGap: 12,
      sub: (_v, i) => `${i + 1}`, role: (_v, i) => roles[i + 1] || "base" });
    y += spfGrid.height + 26;
    y = mathFields(stage, [["外层 i", snap.i], ["当前质数 p", snap.p], ["尝试的 i·p", snap.product]], y);
    y = mathNote(stage, `当前质数表：${prime.join("、") || "（空）"}`, y + 8);
    mathNote(stage, snap.note, y + 8);
  },

  *run(v) {
    const { n } = v;
    const isprime = new Array(n + 1).fill(true);
    isprime[0] = isprime[1] = false;
    const spf = new Array(n + 1).fill(0);
    const status = new Array(n + 1).fill("unknown"); status[0] = status[1] = "excluded";
    const prime = [];
    let currentI = null, currentP = null, product = null, phase = "init";
    const mk = (note, roles = {}, done = false, result = null) => ({ n, phase, i: currentI, p: currentP, product,
      isprime: isprime.slice(), status: status.slice(), spf: spf.slice(), prime: prime.slice(), roles, note, done, result });

    yield mk("初始化：2..n 尚未确认；isprime 中的 true 只是未被筛去的候选标记。", {});
    for (let i = 2; i <= n; i++) {
      currentI = i; currentP = product = null; phase = "visit";
      yield mk(`扫描 i=${i}：${isprime[i] ? "此前未被筛去，因此是质数" : `已知最小质因数 ${spf[i]}`}。`, { [i]: "active" });
      if (isprime[i]) { spf[i] = i; status[i] = "prime"; prime.push(i); phase = "prime"; yield mk(`${i} 是质数，加入质数表（spf[${i}]=${i}）。`, { [i]: "update" }); }
      for (let j = 0; j < prime.length; j++) {
        const p = prime[j];
        currentP = p; product = i * p;
        if (product > n) { phase = "range-stop"; yield mk(`${i}×${p}=${product}>${n}；后续质数更大，结束本轮。`, { [i]: "active" }); break; }
        isprime[product] = false;
        spf[product] = p; status[product] = "composite"; phase = "mark";
        yield mk(`${product} = ${i}×${p} 是合数，spf[${product}]=${p}。`, { [product]: "mark", [i]: "active" });
        if (i % p === 0) { phase = "factor-stop"; yield mk(`${i} mod ${p}=0：已到 i 的最小质因数；停止，避免用非最小因子重复筛。`, { [i]: "active", [product]: "mark" }); break; }
      }
    }
    currentI = currentP = product = null; phase = "complete";
    yield mk("完成，每个合数恰标记一次。", {}, true, `质数（1~${n}）：${prime.join("、")}`);
  },
};
