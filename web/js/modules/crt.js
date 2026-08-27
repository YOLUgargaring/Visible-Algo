// 板块：中国剩余定理 CRT（模数互质）。
// 忠实映射 C++ 模板（数学/CRT求解同余方程组-模数互质的情况.cpp）：
//   all = ∏m；Mi = all/mi；求 Mi 在模 mi 下的逆元；ans = Σ(a_i·Mi·inv) mod all。

import { Stage, drawGrid, el } from "../core/scenes.js";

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
<li><b>答案</b>：$x=∑_{i=1}^{t}a_i×M_i×inv_i\\bmod all$。</li>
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

  render(snap, stage) {
    stage.clear();
    stage.setHeight(320);
    const { mods, rems, Mi, inv, contrib, roles } = snap;
    const display = (value) => value == null ? "—" : value;
    stage.caption("CRT：x = Σ(a_i · Mi · inv_i) mod all");
    drawGrid(stage, { x: 90, y: 60, rows: mods.length, cols: 5, cellW: 150, cellH: 30, headH: 24, rowW: 0,
      rowLabel: () => "", colLabel: (j) => ["m_i", "a_i", "Mi", "inv(Mi)", "a·Mi·inv"][j],
      get: (i, j) => display([mods[i], rems[i], Mi[i], inv[i], contrib[i]][j]),
      role: (i, j) => roles[`${i},${j}`] || "base" });
    const all = mods.reduce((a, b) => a * b, 1);
    el("text", { x: 480, y: 60 + 24 + mods.length * 30 + 26, "text-anchor": "middle", fill: "#1f2937", "font-size": 14, "font-weight": 700 }, stage.root).textContent = `all = ${all}`;
  },

  *run(v) {
    const { mods, rems } = v;
    const exgcd = (a, b) => { if (b === 0n) return [a, 1n, 0n]; const [g, x1, y1] = exgcd(b, a % b); return [g, y1, x1 - (a / b) * y1]; };
    const all = mods.reduce((a, b) => a * BigInt(b), 1n);
    const Mi = new Array(mods.length).fill(null);
    const inv = new Array(mods.length).fill(null);
    const contrib = new Array(mods.length).fill(null);
    let ans = 0n;
    const mk = (note, roles = {}, done = false, result = null) => ({ mods, rems, Mi: Mi.slice(), inv: inv.slice(), contrib: contrib.slice(), roles, note, done, result });

    yield mk(`all = 各模数之积 = ${all}。`, {});
    for (let i = 0; i < mods.length; i++) {
      const m = BigInt(mods[i]);
      const M = all / m;
      const [g, x] = exgcd(M, m);
      const iv = ((x % m) + m) % m;
      const c = BigInt(rems[i]) * M * iv;
      Mi[i] = M; inv[i] = iv; contrib[i] = c;
      ans += c;
      yield mk(`方程 ${i + 1}：M=${M}，inv(M mod ${m})=${iv}，贡献 a·M·inv=${rems[i]}×${M}×${iv}=${c}。`, { [`${i},2`]: "active", [`${i},3`]: "active", [`${i},4`]: "active" });
    }
    const result = ((ans % all) + all) % all;
    yield mk("完成。", {}, true, `x = ${result} (mod ${all})`);
  },
};
