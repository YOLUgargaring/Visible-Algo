// 板块：中国剩余定理 CRT（模数互质）。
// 忠实映射 C++ 模板（数学/CRT求解同余方程组-模数互质的情况.cpp）：
//   all = ∏m；Mi = all/mi；求 Mi 在模 mi 下的逆元；ans = Σ(a_i·Mi·inv) mod all。

import { drawGrid } from "../core/scenes.js";
import { modNorm, extendedGcd } from "../core/congruence.js";
import { mathFields, mathNote } from "../core/math-scenes.js";

export default {
  id: "crt",
  name: "CRT",
  category: "数学",
  codeFile: "数学/CRT求解同余方程组-模数互质的情况.cpp",

  summary: "求解模数两两互质的同余方程组（中国剩余定理）。",

  principle: `中国剩余定理（CRT）求 $x$ 满足 $x≡a_i\\pmod{m_i}$（$m_i$ 两两互质）。
<ul>
<li><b>$all$</b>：所有模数之积。</li>
<li><b>$M_i$</b>：$all/m_i$；用扩展欧几里得求 $M_i$ 在模 $m_i$ 下的逆元 $inv_i$。</li>
<li><b>选择性基底</b>：令 $e_i=M_i\\cdot inv_i$。因为 $M_i$ 含有其它所有模数，$e_i\\equiv0\\pmod{m_j}$（$j\\ne i$）；而逆元保证 $e_i\\equiv1\\pmod{m_i}$。每一项只负责自己的余数，不干扰其它方程。</li>
<li><b>叠加与验算</b>：$x=\\left(\\sum_{i=1}^{t}a_i e_i\\right)\\bmod all$，于是 $x\\bmod m_i=a_i$；解在模 $all$ 意义下唯一。先累加贡献，再归一化到 $[0,all)$。</li>
</ul>`,
  boundsNote: `方程：每行 <code>m a</code>（表示 x ≡ a mod m）；要求 m 两两互质，且乘积 ≤ 10⁹；方程数 2~8。`,

  inputs: [
    { type: "textarea", id: "eqs", label: "方程（每行 m a，x ≡ a mod m）", rows: 4, value: "3 2\n5 3\n7 2", hint: "模数两两互质" },
  ],

  problems: [
    { name: "洛谷 P1495 · CRT（模数互质）", url: "https://www.luogu.com.cn/problem/P1495", tpl: true },
  ],
  recommended: [],

  parse(raw) {
    const mods = [], rems = [];
    for (const line of String(raw.eqs || "").split(/\n/).map((x) => x.trim()).filter(Boolean)) {
      const p = line.split(/\s+/).map(Number);
      if (p.length !== 2 || p.some((v) => !Number.isSafeInteger(v))) return { ok: false, error: `方程应为两个安全范围内的整数 "m a"：${line}` };
      if (p[0] < 2) return { ok: false, error: `模数需 ≥2：${line}` };
      mods.push(p[0]); rems.push(((p[1] % p[0]) + p[0]) % p[0]);
    }
    if (mods.length < 2 || mods.length > 8) return { ok: false, error: "方程数需为 2~8。" };
    let all = 1n;
    for (const m of mods) all *= BigInt(m);
    if (all > 1_000_000_000n) return { ok: false, error: "模数乘积过大（≤1e9）。" };
    const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };
    for (let i = 0; i < mods.length; i++) {
      for (let j = i + 1; j < mods.length; j++) {
        if (gcd(mods[i], mods[j]) !== 1) return { ok: false, error: `CRT 要求模数两两互质：${mods[i]} 与 ${mods[j]} 不互质。` };
      }
    }
    return { ok: true, value: { mods, rems } };
  },

  randomExample() {
    const pool = [3, 5, 7, 11, 13, 17, 19, 23, 29];
    const count = 2 + Math.floor(Math.random() * 3);
    const available = pool.slice();
    const mods = [];
    while (mods.length < count) {
      const index = Math.floor(Math.random() * available.length);
      mods.push(available.splice(index, 1)[0]);
    }
    const eqs = mods.map((m) => `${m} ${Math.floor(Math.random() * m)}`).join("\n");
    return { eqs };
  },

  teachingExample() { return { eqs: "3 2\n5 3\n7 2" }; },

  render(snap, stage) {
    stage.clear();
    stage.setHeight(320);
    const { mods, rems, Mi, inv, basis, contrib, roles, checks } = snap;
    const display = (value) => value == null ? "—" : value;
    stage.caption("CRT：构造只对一个方程生效的基底，再加权叠加");
    drawGrid(stage, { x: 60, y: 60, rows: mods.length, cols: 7, cellW: 120, cellH: 30, headH: 24, rowW: 0,
      rowLabel: () => "", colLabel: (j) => ["m_i", "a_i", "Mi", "inv(Mi)", "e_i=Mi·inv", "a_i·e_i", "验算 x mod m_i"][j],
      get: (i, j) => display([mods[i], rems[i], Mi[i], inv[i], basis[i], contrib[i], checks[i]][j]),
      role: (i, j) => roles[`${i},${j}`] || "base" });
    let y = 60 + 24 + mods.length * 30 + 18;
    y = mathFields(stage, [["所有模数之积 all", snap.all], ["已累加贡献（未取模）", snap.ans], ["最终归一化解", snap.solution]], y);
    if (snap.basisResidues) {
      y = mathNote(stage, `检查第 ${snap.current + 1} 个基底：自己的余数为 1，其它均为 0。`, y + 8);
      drawGrid(stage, { x: 60, y, rows: 1, cols: mods.length, cellW: 100, cellH: 30, headH: 23, rowW: 90,
        rowLabel: () => `e${snap.current + 1} mod`, colLabel: (j) => mods[j], get: (_i, j) => snap.basisResidues[j],
        role: (_i, j) => j === snap.current ? "update" : "dim" });
      y += 23 + 30 + 20;
    }
    mathNote(stage, snap.note, y + 8);
  },

  *run(v) {
    const { mods, rems } = v;
    const all = mods.reduce((a, b) => a * BigInt(b), 1n);
    const Mi = new Array(mods.length).fill(null);
    const inv = new Array(mods.length).fill(null);
    const contrib = new Array(mods.length).fill(null);
    const basis = new Array(mods.length).fill(null), checks = new Array(mods.length).fill(null);
    let ans = 0n, solution = null, current = null, basisResidues = null, phase = "init";
    const mk = (note, roles = {}, done = false, result = null) => ({ mods, rems, all, ans, solution, current, phase,
      Mi: Mi.slice(), inv: inv.slice(), basis: basis.slice(), contrib: contrib.slice(), checks: checks.slice(),
      basisResidues: basisResidues?.slice() ?? null, roles, note, done, result });

    yield mk(`all = 各模数之积 = ${all}。`, {});
    for (let i = 0; i < mods.length; i++) {
      current = i; basisResidues = null;
      const m = BigInt(mods[i]);
      const M = all / m;
      Mi[i] = M; phase = "basis-mi";
      yield mk(`Mi=all/m_i=${M}，它是其它每个模数的倍数。`, { [`${i},2`]: "active" });
      const [, x] = extendedGcd(M, m);
      inv[i] = modNorm(x, m); phase = "basis-inverse";
      yield mk(`求逆元：${M}·${inv[i]} mod ${m}=1，使当前方程的系数成为 1。`, { [`${i},3`]: "active" });
      basis[i] = M * inv[i]; basisResidues = mods.map((v) => basis[i] % BigInt(v)); phase = "basis-check";
      yield mk(`e_${i + 1}=${basis[i]}：逐模检查其“只在本位为 1”的性质。`, { [`${i},4`]: "update" });
      contrib[i] = BigInt(rems[i]) * basis[i]; ans += contrib[i]; phase = "accumulate";
      yield mk(`加权贡献 ${rems[i]}×${basis[i]}=${contrib[i]}；原始累加和变为 ${ans}。`, { [`${i},5`]: "active" });
    }
    solution = modNorm(ans, all); phase = "reduce"; current = null; basisResidues = null;
    yield mk(`把累加和 ${ans} 归一化到 [0,${all})，得到 ${solution}。`);
    for (let i = 0; i < mods.length; i++) {
      checks[i] = solution % BigInt(mods[i]); phase = "verify";
      yield mk(`验算：${solution} mod ${mods[i]}=${checks[i]}，等于目标余数 ${rems[i]}。`, { [`${i},6`]: "update" });
    }
    phase = "complete";
    yield mk("所有方程验算通过；解在模 all 意义下唯一。", {}, true, `x = ${solution} (mod ${all})`);
  },
};
