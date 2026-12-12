// CF896C：按有序颜色段执行四类操作，快照完整复制以支持回放。
import { drawArray, drawCell, drawWrappedText } from "../core/scenes.js";

export function generateODT({ n, m, seed, vmax }) {
  const rnd = () => { const ret = seed; seed = (seed * 7 + 13) % 1000000007; return ret; };
  const a = Array.from({ length: n }, () => rnd() % vmax + 1);
  const ops = [];
  for (let i = 0; i < m; i++) {
    const op = rnd() % 4 + 1;
    let l = rnd() % n + 1, r = rnd() % n + 1;
    if (l > r) [l, r] = [r, l];
    const x = rnd() % (op === 3 ? r - l + 1 : vmax) + 1;
    const y = op === 4 ? rnd() % vmax + 1 : 0;
    ops.push({ op, l, r, x, y });
  }
  return { n, a, ops };
}

const opText = (q) => ["", "区间加", "区间赋值", "区间第 k 小", "区间次幂和"][q.op] +
  "：" + [q.op, q.l, q.r, q.x, ...(q.op === 4 ? [q.y] : [])].join(" ");

function randomExample() {
  // 拒绝不含四类操作的种子；生成规则本身仍与原题完全相同。
  for (let attempt = 0; attempt < 100; attempt++) {
    const raw = { n: 8 + Math.floor(Math.random() * 9), m: 16, seed: Math.floor(Math.random() * 1000000007), vmax: 5 + Math.floor(Math.random() * 16) };
    if (new Set(generateODT(raw).ops.map((q) => q.op)).size === 4) return raw;
  }
  return { n: 10, m: 40, seed: 7, vmax: 9 };
}
const initial = randomExample();

export default {
  id: "odt", name: "珂朵莉树·颜色段均摊", category: "数据结构",
  codeFile: "数据结构/颜色段均摊-珂朵莉树ODT.cpp",
  summary: "用有序的等值区间维护数组，演示 CF896C 的区间加、赋值、第 k 小和次幂和；效率依赖数据与操作分布。",
  principle: `<p>将数组压缩为按左端点排序的颜色段 $(l,r,v)$，表示区间内的值均为 $v$。先执行 $split(r+1)$，再执行 $split(l)$，让操作范围对应完整的若干段。</p>
<ul><li>区间加：遍历覆盖段，对每段的值加 $x$。</li>
<li>区间赋值：删除覆盖段，插入一个新区间；推平操作能减少碎片。</li>
<li>第 $k$ 小：收集 $(v,r-l+1)$，按值排序，再按出现次数扣减 $k$，不能把一段误当作一个元素。</li>
<li>次幂和：逐段累加 $(r-l+1) v^x \\bmod y$，每段使用带模快速幂。</li></ul>
<p><b>复杂度与局限：</b>下表针对 C++ 的有序集合实现，$S$ 为当前段数，$t$ 为本次覆盖段数，且 $t\\le S\\le n$。随机数据并且有足够的区间赋值推平时，通常能维持较少的段；这不是对任意数据成立的严格快速复杂度保证，也不能一概标为每次 $O(\\log n)$。对抗数据或缺少推平时，$t$ 可达 $n$，反复遍历可能产生 $O(mn)$ 级工作量，第 $k$ 小还需排序。</p>
<p>空间也应区分：有序集合占 $O(S)$（最坏 $O(n)$），第 $k$ 小另需 $O(t)$ 临时数组。本网页用数组模拟段集合并保存回放快照，其开销不等同于 C++ set。原模板 queryKth 提前返回，末尾 mergeLR 不可达，因此演示保留该查询的临时分段。</p>`,
  boundsNote: "按 CF896C 伪随机规则生成数据；同一 seed 可复现。演示范围 n=1~24，m=1~40，seed=0~1000000006，vmax=1~10⁹。随机示例会筛选包含四类操作的种子；手动指定种子不保证四类齐全。",
  inputs: [
    { type: "number", id: "n", label: "数组长度 n", min: 1, max: 24, value: initial.n },
    { type: "number", id: "m", label: "操作数 m", min: 1, max: 40, value: initial.m },
    { type: "number", id: "seed", label: "随机种子 seed", min: 0, max: 1000000006, value: initial.seed },
    { type: "number", id: "vmax", label: "随机值上限 vmax", min: 1, max: 1000000000, value: initial.vmax },
  ],
  problems: [
    { name: "Codeforces CF896C · Willem, Chtholly and Seniorious", url: "https://codeforces.com/problemset/problem/896/C", tpl: true, desc: "源码 solve 原题；当前演示按原题发生器生成数据，覆盖四项操作。随机有利条件不等于任意数据下的性能保证。" },
    { name: "洛谷 P1558 · 色板游戏", url: "https://www.luogu.com.cn/problem/P1558", tpl: false, desc: "源码注释应用：区间赋色后统计不同颜色，需增加颜色收集/位集；网页只演示 CF896C 四操作，不包含颜色种数查询。" },
    { name: "洛谷 P13983 · 数列分块入门 8", url: "https://www.luogu.com.cn/problem/P13983", tpl: false, desc: "源码注释应用：统计区间内等于指定值的元素个数再推平；需按段长计数，当前网页未演示该查询。" },
  ],
  recommended: [],
  randomExample,
  parse(raw) {
    const value = {};
    for (const [key, lo, hi] of [["n", 1, 24], ["m", 1, 40], ["seed", 0, 1000000006], ["vmax", 1, 1000000000]]) {
      const x = Number(raw[key]);
      if (String(raw[key] ?? "").trim() === "" || !Number.isSafeInteger(x) || x < lo || x > hi) return { ok: false, error: key + " 必须为 " + lo + "~" + hi + " 的整数。" };
      value[key] = x;
    }
    return { ok: true, value: generateODT(value) };
  },
  *run({ n, a, ops }) {
    let segments = [];
    for (let i = 0; i < n; i++) {
      if (segments.length && segments.at(-1).v === a[i]) segments.at(-1).r = i + 1;
      else segments.push({ l: i + 1, r: i + 1, v: a[i] });
    }
    const answers = [];
    let current = -1, active = [], pairs = [], detail = "", phase = "build";
    const mk = (note, done = false) => ({
      n, segments: segments.map((s) => ({ ...s })), ops: ops.map((q) => ({ ...q })),
      current, active: active.slice(), pairs: pairs.map((p) => ({ ...p })), detail,
      answers: answers.slice(), phase, note, done, result: done ? answers.join("\n") : null,
    });
    function* split(pos) {
      phase = "split";
      const i = segments.findIndex((s) => s.l <= pos && pos <= s.r);
      if (i < 0 || segments[i].l === pos) { yield mk("split(" + pos + ")：已在边界或位于 n+1，无需分裂。"); return; }
      const s = segments[i];
      segments.splice(i, 1, { l: s.l, r: pos - 1, v: s.v }, { l: pos, r: s.r, v: s.v });
      yield mk("split(" + pos + ")：将 [" + s.l + "," + s.r + "] 分成两段，数组值保持不变。");
    }
    function* merge(l, r) {
      phase = "merge";
      for (const boundary of [l, r + 1]) {
        const i = segments.findIndex((s) => s.l === boundary);
        if (i > 0 && segments[i - 1].v === segments[i].v) {
          const left = segments[i - 1], right = segments[i];
          segments.splice(i - 1, 2, { l: left.l, r: right.r, v: left.v });
          yield mk("mergeLR：合并边界 " + boundary + " 两侧相邻等值段。");
        }
      }
    }
    yield mk("随机数组已生成：合并连续相等的值，建立有序颜色段。");
    for (current = 0; current < ops.length; current++) {
      const q = ops[current];
      phase = "select"; pairs = []; active = []; detail = "";
      yield mk("操作 " + (current + 1) + " / " + ops.length + "：" + opText(q));
      yield* split(q.r + 1); yield* split(q.l);
      const covered = segments.filter((s) => s.l >= q.l && s.r <= q.r);
      active = covered.map((s) => s.l);
      phase = "cover";
      yield mk("覆盖 " + covered.length + " 个完整颜色段，共 " + (q.r - q.l + 1) + " 个元素。");
      if (q.op === 1) {
        phase = "add";
        for (const s of covered) {
          active = [s.l]; const old = s.v; s.v += q.x;
          yield mk("段 [" + s.l + "," + s.r + "]：" + old + " + " + q.x + " = " + s.v);
        }
      } else if (q.op === 2) {
        phase = "assign";
        const first = segments.findIndex((s) => s.l === q.l);
        segments.splice(first, covered.length, { l: q.l, r: q.r, v: q.x }); active = [q.l];
        yield mk("删除 " + covered.length + " 个旧段并插入 [" + q.l + "," + q.r + "]=" + q.x + "，完成区间推平。");
      } else if (q.op === 3) {
        phase = "collect";
        for (const s of covered) {
          active = [s.l]; pairs.push({ v: s.v, count: s.r - s.l + 1 });
          yield mk("收集值 " + s.v + "，出现次数 " + (s.r - s.l + 1) + "。");
        }
        pairs.sort((a, b) => a.v - b.v); phase = "sort";
        yield mk("按值排序 (值,次数)，开始寻找第 " + q.x + " 小。");
        let k = q.x; phase = "kth";
        for (const p of pairs) {
          detail = "剩余 k=" + k + "；当前值=" + p.v + "，次数=" + p.count;
          if (k <= p.count) { answers.push(String(p.v)); yield mk("k 落在当前计数范围内，答案 = " + p.v); break; }
          k -= p.count; yield mk("跳过 " + p.count + " 个元素，剩余 k=" + k + "。");
        }
      } else {
        let sum = 0n; const mod = BigInt(q.y);
        for (const s of covered) {
          active = [s.l]; phase = "power";
          let exp = q.x, base = BigInt(s.v) % mod, res = 1n % mod;
          while (exp > 0) {
            const bit = exp % 2;
            if (bit) res = res * base % mod;
            detail = "指数=" + exp + "，最低位=" + bit + "，base=" + base + "，res=" + res;
            yield mk("快速幂：" + (bit ? "最低位为 1，累乘当前 base。" : "最低位为 0，跳过累乘。"));
            base = base * base % mod; exp = Math.floor(exp / 2);
          }
          const len = s.r - s.l + 1, contribution = BigInt(len) * res % mod;
          sum = (sum + contribution) % mod; phase = "sum";
          detail = len + " × " + res + " mod " + q.y + " = " + contribution + "；累计=" + sum;
          yield mk("按段长度累加次幂贡献。");
        }
        answers.push(String(sum)); yield mk("本次区间次幂和答案 = " + sum);
      }
      if (q.op !== 3) yield* merge(q.l, q.r);
      active = []; phase = "complete-op";
      yield mk(q.op === 3 ? "查询返回：按原模板保留 split 产生的分段。" : "操作完成，左右边界等值段已尝试合并。");
    }
    current = -1; phase = "done"; detail = ""; pairs = [];
    yield mk("全部操作完成；下方按查询顺序汇总第 k 小与次幂和结果。", true);
  },
  render(snap, stage) {
    stage.clear(); stage.setWidth(960); stage.setHeight(460);
    stage.caption("珂朵莉树：有序颜色段 · " + snap.phase);
    let y = 48;
    const text = (value) => { const box = drawWrappedText(stage, value, 28, y, { maxWidth: 900, baseSize: 12, lineHeight: 18 }); y += box.height + 14; };
    text(snap.current >= 0 ? "操作 " + (snap.current + 1) + "：" + opText(snap.ops[snap.current]) : "CF896C 随机数组与操作序列");
    text("当前数组（下标从 1 开始，紫色为本次操作范围）");
    const values = new Array(snap.n);
    for (const s of snap.segments) for (let i = s.l; i <= s.r; i++) values[i - 1] = s.v;
    const q = snap.ops[snap.current];
    const array = drawArray(stage, { x: 28, y: y + 8, values, cellW: 100, cellH: 34, rowGap: 25,
      sub: (_, i) => i + 1, role: (_, i) => q && q.l <= i + 1 && i + 1 <= q.r ? "query" : "base" });
    y += array.height + 38;
    text("有序颜色段 S=" + snap.segments.length + "（按左端点排列；橙色为正在访问的段）");
    snap.segments.forEach((s, i) => {
      drawCell(stage, 28 + (i % 4) * 228, y + Math.floor(i / 4) * 44, 216, 32,
        "[" + s.l + "," + s.r + "] = " + s.v, snap.active.includes(s.l) ? "mark" : "base");
    });
    y += Math.ceil(snap.segments.length / 4) * 44 + 12;
    if (snap.pairs.length) text("(值,次数)：" + snap.pairs.map((p) => "(" + p.v + "," + p.count + ")").join(" → "));
    text("过程：" + snap.note);
    if (snap.detail) text(snap.detail);
    if (snap.answers.length) text("已得查询结果：" + snap.answers.join("，"));
    const start = Math.max(0, Math.min(snap.ops.length - 5, snap.current - 2));
    text("操作清单（随步骤滚动展示 " + (start + 1) + "~" + Math.min(start + 5, snap.ops.length) + " / " + snap.ops.length + "）：");
    snap.ops.slice(start, start + 5).forEach((op, offset) => {
      const i = start + offset;
      text((i === snap.current ? "▶ " : "") + (i + 1) + ". " + opText(op));
    });
    stage.ensureHeight(y + 12);
  },
};
