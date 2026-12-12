// 板块：扩展 Lucas 定理（组合数模小模数，模数不必为质数）。
// 忠实映射 C++ 模板（数学/扩展Lucas定理求解组合数模小模数.cpp）：
//   把模数分解为质数幂 p^k，分别算 C(n,r) mod p^k，再用 CRT 合并。

import { drawGrid } from "../core/scenes.js";
import { extendedGcd, modNorm, congruenceSteps } from "../core/congruence.js";
import { mathFields, mathNote, congruencePanel } from "../core/math-scenes.js";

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
<li><b>分离不可逆的因子</b>：令 $v_p(x!)=\\sum_{j\\ge1}\\lfloor x/p^j\\rfloor$，$U(x)$ 为 $x!$ 中每个整数去掉全部质因子 $p$ 后的乘积（模 $Q=p^k$）。组合数中 $p$ 的指数为 $E=v_p(n!)-v_p(r!)-v_p((n-r)!)$。若 $E\\ge k$，结果直接为 $0$；否则 $C(n,r)\\equiv U(n)U(r)^{-1}U(n-r)^{-1}p^E\\pmod Q$。这些 $U$ 均与 $p$ 互质，所以可以求逆，不能直接对原阶乘求逆。</li>
<li><b>递归求去因子阶乘</b>：不含 $p$ 的数按长度 $Q$ 分块。设 $B=\\prod_{1\\le i\\le Q,\\ p\\nmid i}i$，$T(x)=\\prod_{1\\le i\\le x\\bmod Q,\\ p\\nmid i}i$，则 $U(x)\\equiv B^{\\lfloor x/Q\\rfloor}T(x)U(\\lfloor x/p\\rfloor)\\pmod Q$，$U(0)=1$。最后一项继续处理原来是 $p$ 倍数的那些整数，不能直接丢弃。</li>
<li><b>CRT 合并</b>：把各质数幂下的结果用 exCRT 合并成 $C(n,r)\\bmod mod$。</li>
</ul><b>当前实现的代价</b>：设 $P=mod$、$Q_i=p_i^{k_i}$，$t$ 为不同质因子数，$d_i=1+\\lfloor\\log_{p_i}(\\max(1,n))\\rfloor$。factorialWithoutPrime 每层递归都会重新扫描至多 $Q_i$ 个数，另有快速幂；不是只对 $n$ 做一次线性遍历。可用保守总时间界 $O(\\sqrt P+\\sum_i(Q_i+\\log(n+1))d_i+t\\log P)$。不存长度为 $P$ 的阶乘数组；计入递归 exgcd 后额外空间为 $O(t+\\max_i d_i+\\log P)$。缓存整块积等优化可减少重复扫描，但当前模板未采用。`,
  boundsNote: `mod：2~100000 的小整数（默认 6）；n、r：0 ≤ r ≤ n ≤ ${MAX_N}。`,

  inputs: [
    { type: "number", id: "mod", label: "模数 mod", min: 2, max: 100000, value: 6 },
    { type: "number", id: "n", label: "n", min: 0, max: MAX_N, value: 5 },
    { type: "number", id: "r", label: "r", min: 0, max: MAX_N, value: 2 },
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

  teachingExample() { return { mod: 72, n: 10, r: 2 }; },

  render(snap, stage) {
    stage.clear();
    stage.setHeight(320);
    const { factors, factorRows, index } = snap;
    stage.caption(`mod 分解：${factors.map(([p, k]) => `${p}^${k}`).join(" × ") || "尚未分解"}`);
    drawGrid(stage, { x: 60, y: 56, rows: factorRows.length, cols: 5, cellW: 162, cellH: 28, headH: 23, rowW: 0,
      rowLabel: () => "", colLabel: (j) => ["质数 p", "指数 k", "模数 Q=p^k", "组合数的 p 指数 E", "C(n,r) mod Q"][j],
      get: (i, j) => { const row = factorRows[i]; return [row.p, row.k, row.pk, row.exp ?? "—", row.result ?? "—"][j]; },
      role: (i) => i === index ? "active" : "base" });
    let y = 56 + 23 + factorRows.length * 28 + 24;
    if (snap.mergeState) {
      y = congruencePanel(stage, snap.mergeState, y);
    } else if (index != null) {
      const row = factorRows[index];
      y = mathFields(stage, [["当前质数幂 Q", row.pk], ["p 的指数 E / 阈值 k", `${row.exp ?? "—"} / ${row.k}`],
        ["恢复因子 p^E mod Q", row.power]], y);
      if (snap.phase.startsWith("valuation")) {
        y = mathNote(stage, "Legendre 求和：每一层分别数出 n!、r!、(n−r)! 中多出的一层 p 因子。", y + 8);
        drawGrid(stage, { x: 60, y, rows: snap.valuation.length, cols: 6, cellW: 135, cellH: 24, headH: 23, rowW: 0,
          rowLabel: () => "", colLabel: (j) => ["p^j", "⌊n/p^j⌋", "⌊r/p^j⌋", "⌊(n−r)/p^j⌋", "本层差", "累计 E"][j],
          get: (i, j) => { const a = snap.valuation[i]; return [a.divisor, a.n, a.r, a.s, a.part, a.total][j]; } });
        y += 23 + snap.valuation.length * 24 + 20;
      }
      if (snap.phase.startsWith("unit-")) {
        y = mathNote(stage, "展开 U(n)：整块积 B、尾段积 T 与下一层 U(⌊x/p⌋) 相乘；只展开这一条代表递归链。", y + 8);
        drawGrid(stage, { x: 36, y, rows: snap.units.length, cols: 8, cellW: 110, cellH: 25, headH: 23, rowW: 0,
          rowLabel: () => "", colLabel: (j) => ["x", "整块数 ⌊x/Q⌋", "尾段长 x mod Q", "B", "B^块数 mod Q", "T", "下一层 U", "U(x)"][j],
          get: (i, j) => { const a = snap.units[i]; return [a.x, a.blocks, a.tail, a.block, a.blockPower, a.tailProduct, a.child, a.value][j] ?? "—"; },
          role: (i) => i === snap.unitDepth ? "active" : "base" });
        y += 23 + snap.units.length * 25 + 20;
      }
      if (row.unitN != null) y = mathFields(stage, [["U(n)", row.unitN], ["U(r) / 逆元", `${row.unitR} / ${row.invR ?? "—"}`],
        ["U(n−r) / 逆元", `${row.unitS} / ${row.invS ?? "—"}`]], y);
    }
    mathNote(stage, snap.note, y + 8);
  },

  *run(v) {
    const { mod, n, r } = v;
    const log = [], factors = [], factorRows = [];
    let phase = "init", index = null, valuation = [], units = [], unitDepth = null, mergeState = null;
    const mk = (note, done = false, result = null) => ({ mod, n, r, phase, index, unitDepth,
      factors: factors.map(([p, k]) => [p, k]), factorRows: factorRows.map((a) => ({ ...a })),
      valuation: valuation.map((a) => ({ ...a })), units: units.map((a) => ({ ...a })), mergeState,
      log: log.slice(), note, done, result });
    const inv = (a, m) => Number(modNorm(extendedGcd(BigInt(a), BigInt(m))[1], BigInt(m)));
    const qpow = (a, b, p) => { let r2 = 1, x = a % p; while (b) { if (b & 1) r2 = r2 * x % p; x = x * x % p; b >>= 1; } return r2; };
    const parts = (x, p, pk) => {
      let block = 1;
      for (let i = 2; i <= pk; i++) if (i % p) block = block * i % pk;
      let tailProduct = 1;
      for (let i = 2; i <= x % pk; i++) if (i % p) tailProduct = tailProduct * i % pk;
      return { x, blocks: Math.floor(x / pk), tail: x % pk, block,
        blockPower: qpow(block, Math.floor(x / pk), pk), tailProduct, child: null, value: null };
    };
    function factorialWithoutPrime(x, p, pk) {
      if (x === 0) return 1;
      const a = parts(x, p, pk);
      return a.blockPower * a.tailProduct % pk * factorialWithoutPrime(Math.floor(x / p), p, pk) % pk;
    }
    function* traceUnit(x, p, pk, depth = 0) {
      unitDepth = depth;
      if (x === 0) {
        units.push({ x: 0, blocks: 0, tail: 0, block: null, blockPower: 1, tailProduct: 1, child: null, value: 1 });
        phase = "unit-base"; yield mk("递归到 U(0)=1，开始逐层回代。"); return 1;
      }
      const a = parts(x, p, pk); units.push(a); phase = "unit-split";
      yield mk(`U(${x})：${a.blocks} 个整块，尾段长度 ${a.tail}；尚需 U(${Math.floor(x / p)})。`);
      a.child = yield* traceUnit(Math.floor(x / p), p, pk, depth + 1);
      a.value = a.blockPower * a.tailProduct % pk * a.child % pk;
      unitDepth = depth; phase = "unit-return";
      yield mk(`回代 U(${x})=${a.blockPower}×${a.tailProduct}×${a.child} mod ${pk}=${a.value}。`);
      return a.value;
    }
    yield mk("先分解模数；质数幂下不能直接对含 p 的阶乘求逆。");
    const addFactor = (p, k, pk) => {
      factors.push([p, k]); factorRows.push({ p, k, pk, exp: null, power: null,
        unitN: null, unitR: null, unitS: null, invR: null, invS: null, result: null });
    };
    let rest = mod;
    for (let p = 2; p * p <= rest; p++) {
      if (rest % p === 0) {
        let pk = 1, k = 0;
        while (rest % p === 0) { pk *= p; rest /= p; k++; }
        addFactor(p, k, pk); phase = "factor";
        yield mk(`分出 ${p}^${k}=${pk}；剩余因子 ${rest}。`);
      }
    }
    if (rest > 1) {
      addFactor(rest, 1, rest); phase = "factor"; yield mk(`剩余质因子 ${rest}，质数幂分解完成。`);
    }
    for (index = 0; index < factorRows.length; index++) {
      const row = factorRows[index], { p, k, pk } = row;
      valuation = []; units = []; unitDepth = null; phase = "valuation-start";
      yield mk(`当前模 ${pk}：先数组合数中质因子 ${p} 的总指数。`);
      let nn = n, rr = r, ss = n - r, divisor = 1, exp = 0;
      while (nn > 0) {
        nn = Math.floor(nn / p); rr = Math.floor(rr / p); ss = Math.floor(ss / p); divisor *= p;
        const part = nn - rr - ss; exp += part;
        valuation.push({ divisor, n: nn, r: rr, s: ss, part, total: exp });
        phase = "valuation-add"; yield mk(`p^j=${divisor}：本层差 ${nn}−${rr}−${ss}=${part}，累计 E=${exp}。`);
      }
      row.exp = exp; row.power = qpow(p, exp, pk); phase = "valuation-done";
      yield mk(`E=${exp}${exp >= k ? ` ≥ ${k}，组合数含有整个模数因子，结果为 0` : ` < ${k}，还需计算可逆的去因子部分`}。`);
      if (exp >= k) {
        // 教学端提前返回零；源码即使继续求单位部分也会乘上零，结果相同。
        row.result = 0; phase = "prime-power-zero";
        yield mk(`p^E 被 ${pk} 整除，省略不影响答案的单位部分；此分支不能把原阶乘当成可逆数。`);
      } else {
        row.unitN = yield* traceUnit(n, p, pk);
        row.unitR = factorialWithoutPrime(r, p, pk); row.unitS = factorialWithoutPrime(n - r, p, pk);
        row.invR = inv(row.unitR, pk); row.invS = inv(row.unitS, pk); phase = "unit-inverses";
        yield mk(`另两条阶乘用相同递归合并展示：${row.unitR}·${row.invR} mod ${pk}=1，${row.unitS}·${row.invS} mod ${pk}=1。`);
        row.result = row.unitN * row.invR % pk * row.invS % pk * row.power % pk; phase = "prime-power-result";
        yield mk(`C(${n},${r}) ≡ ${row.unitN}×${row.invR}×${row.invS}×${row.power} ≡ ${row.result} (mod ${pk})。`);
      }
      log.push(`${p}^${k}：C(${n},${r}) mod ${pk} = ${row.result}`);
    }
    index = null; units = []; valuation = []; unitDepth = null;
    const iterator = congruenceSteps(factorRows.map((a) => a.pk), factorRows.map((a) => a.result));
    let next;
    while (!(next = iterator.next()).done) {
      mergeState = next.value; phase = `crt-${mergeState.phase}`;
      yield mk(`各质数幂两两互质，合并其余数。${mergeState.note}`);
    }
    phase = "complete";
    yield mk("各质数幂下的结果及最终同余验算完成。", true, `C(${n},${r}) mod ${mod} = ${next.value.ans}`);
  },
};
