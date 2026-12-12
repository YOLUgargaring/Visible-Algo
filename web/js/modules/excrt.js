// 板块：扩展中国剩余定理 EXCRT（模数不互质）。
// 忠实映射 C++ 模板（数学/EXCRT求解同余方程组-模数不互质的情况.cpp）：
//   两两合并同余方程：ans + k·M 代入新方程，用 exgcd 解 k。

import { drawGrid } from "../core/scenes.js";
import { congruenceSteps } from "../core/congruence.js";
import { congruencePanel, mathNote } from "../core/math-scenes.js";

export default {
  id: "excrt",
  name: "EXCRT",
  category: "数学",
  codeFile: "数学/EXCRT求解同余方程组-模数不互质的情况.cpp",

  summary: "求解模数不一定互质的同余方程组（扩展中国剩余定理）。",

  principle: `EXCRT 两两合并方程，不要求模数互质。
<ul>
<li>当前解为 $x≡ans\\pmod M$，合并新方程 $x≡A\\pmod m$：令 $x=ans+k×M$，代入得 $k×M≡A-ans\\pmod m$。</li>
<li>令 $g=\\gcd(M,m)$。左边一定是 $g$ 的倍数，因此有解当且仅当 $g\\mid(A-ans)$；不成立时两个余数条件冲突。</li>
<li>同时除以 $g$ 后，$M/g$ 与 $m/g$ 互质；若 $m/g&gt;1$，用 exgcd 求逆元并计算 $k\\equiv\\frac{A-ans}{g}(M/g)^{-1}\\pmod{m/g}$。若 $m/g=1$，新条件已被旧解包含，直接取 $k=0$，无需模 1 逆元。</li>
<li>新周期 $M'=\\operatorname{lcm}(M,m)=M(m/g)$；新解 $ans'=(ans+kM)\\bmod M'$。提交后仍满足已合并的所有方程，继续合并下一条。</li>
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

  teachingExample() { return { eqs: "4 2\n6 4\n8 6\n3 1" }; },

  render(snap, stage) {
    stage.clear();
    stage.setHeight(300);
    stage.caption("EXCRT：代入 → 判断可解 → 约去 gcd → 解 k → 提交新周期");
    const y = congruencePanel(stage, snap, 58);
    drawGrid(stage, { x: 60, y, rows: snap.mods.length, cols: 3, cellW: 250, cellH: 25, headH: 23, rowW: 0,
      rowLabel: () => "", colLabel: (j) => ["模数 m", "目标余数 a", "最终 ans mod m"][j],
      get: (i, j) => [snap.mods[i], snap.rems[i], snap.checks[i] ?? "—"][j],
      role: (i) => i === snap.merge?.index ? "active" : i < snap.prefix ? "update" : "base" });
    mathNote(stage, snap.note, y + 23 + snap.mods.length * 25 + 24);
  },

  *run(v) {
    const { mods, rems } = v;
    const iterator = congruenceSteps(mods, rems), log = [];
    let last = null, next;
    while (!(next = iterator.next()).done) {
      last = next.value; log.push(last.note);
      yield { ...last, mods, rems, log: log.slice(), done: false, result: null };
    }
    const { ok, ans, M } = next.value;
    yield { ...last, mods, rems, log: log.slice(), phase: "complete", note: ok ? "完成，逐条验算通过。" : "方程组无解，停止合并。", done: true,
      result: ok ? `x = ${ans} (mod ${M})` : "-1（无解）" };
  },
};
