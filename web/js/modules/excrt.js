// 板块：扩展中国剩余定理 EXCRT（模数不互质）。
// 忠实映射 C++ 模板（数学/EXCRT求解同余方程组-模数不互质的情况.cpp）：
//   两两合并同余方程：ans + k·M 代入新方程，用 exgcd 解 k。

import { Stage, el } from "../core/scenes.js";

export default {
  id: "excrt",
  name: "EXCRT",
  category: "数学",
  codeFile: "数学/EXCRT求解同余方程组-模数不互质的情况.cpp",

  summary: "求解模数不一定互质的同余方程组（扩展中国剩余定理）。",

  principle: `EXCRT 两两合并方程，不要求模数互质。
<ul>
<li>当前解为 $x≡ans\\pmod M$，合并新方程 $x≡A\\pmod m$：令 $x=ans+k×M$，代入得 $k×M≡A-ans\\pmod m$。</li>
<li>用 exgcd 解出 $k$（若无解则方程组无解），更新 $ans$ 与 $M=lcm(M,m)$。</li>
</ul>`,
  boundsNote: `方程：每行 <code>m a</code>（x ≡ a mod m）；方程数 2~8，中间值 ≤ 10⁹。`,

  inputs: [
    { type: "textarea", id: "eqs", label: "方程（每行 m a）", rows: 4, value: "4 2\n6 4", hint: "模数可不互质" },
  ],

  problems: [
    { name: "洛谷 P4777 · EXCRT（模数不互质）", url: "https://www.luogu.com.cn/problem/P4777", tpl: true },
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
    const gcd = (a, b) => { a = BigInt(a); b = BigInt(b); while (b) [a, b] = [b, a % b]; return a; };
    let period = 1n;
    for (const m of mods) {
      const g = gcd(period, m);
      period = (period / g) * BigInt(m);
      if (period > 1_000_000_000n) return { ok: false, error: "合并后的最小公倍数过大（≤1e9）。" };
    }
    return { ok: true, value: { mods, rems } };
  },

  randomExample() {
    const groups = [
      [4, 6], [6, 10], [8, 12, 15], [9, 15, 14],
      [10, 14, 9], [12, 18, 25], [8, 20, 15], [6, 10, 15],
    ];
    const mods = groups[Math.floor(Math.random() * groups.length)];
    const x = 1 + Math.floor(Math.random() * 200);
    const eqs = mods.map((m) => `${m} ${x % m}`).join("\n");
    return { eqs };
  },

  render(snap, stage) {
    stage.clear();
    stage.setHeight(300);
    const { mods, rems, log } = snap;
    stage.caption("EXCRT：两两合并同余方程");
    log.forEach((line, idx) => {
      el("text", { x: 480, y: 60 + idx * 28, "text-anchor": "middle", fill: "#374151", "font-size": 13 }, stage.root).textContent = line;
    });
  },

  *run(v) {
    const { mods, rems } = v;
    const exgcd = (a, b) => { if (b === 0n) return [a, 1n, 0n]; const [g, x1, y1] = exgcd(b, a % b); return [g, y1, x1 - (a / b) * y1]; };
    let ans = BigInt(rems[0]), M = BigInt(mods[0]);
    const log = [`初始：x ≡ ${ans} (mod ${M})`];
    const mk = (note, done = false, result = null) => ({ mods, rems, log: log.slice(), note, done, result });

    yield mk("从第一个方程开始，逐步合并。", false);
    for (let i = 1; i < mods.length; i++) {
      const A = BigInt(rems[i]), m = BigInt(mods[i]);
      const diff = ((A - ans) % m + m) % m;
      const [g, x] = exgcd(M, m);
      log.push(`合并 x ≡ ${A} (mod ${m})：解 k·${M} ≡ ${diff} (mod ${m})，gcd=${g}`);
      if (diff % g !== 0n) {
        yield mk("无解（gcd 不能整除差值）。", true, "-1（无解）");
        return;
      }
      const m2 = m / g;
      const k = (((x % m2) + m2) % m2) * (diff / g) % m2;
      ans += k * M;
      M *= m2;
      ans = ((ans % M) + M) % M;
      log.push(`得到 x ≡ ${ans} (mod ${M})`);
      yield mk(`第 ${i} 个方程合并完成：x ≡ ${ans} (mod ${M})。`, false);
    }
    yield mk("完成。", true, `x = ${ans} (mod ${M})`);
  },
};
