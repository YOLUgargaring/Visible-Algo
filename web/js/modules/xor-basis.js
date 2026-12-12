// 板块：线性基（XOR Basis）—— 多模式。
// 忠实映射 C++ 模板（数据结构/线性基.cpp）的全部核心功能：
//   insert 高位到低位消元；insert(x,id) 带时间戳（pos[i] 记基向量来源位置）用于区间异或查询；
//   rebuild 三角化+压缩用于第 k 小；queryMax / queryMax(L) / queryKth(k,n)。
// 注：C++ 模板 H=61（64 位）；本可视化为 5 位（值域 0~31）便于展示。

import { Stage, drawCell, el } from "../core/scenes.js";

const H = 4;                       // 最高位下标 → 5 位，值域 0..31
const MAXV = (1 << (H + 1)) - 1;
function bin(x) { return x.toString(2).padStart(H + 1, "0"); }

// 画一行槽位（列 0 在最左），返回各列 x 坐标
function slotRow(stage, y, n, valueOf, labelOf, roleOf, subOf) {
  const cellW = 78, cellH = 46, gap = 12;
  const totalW = n * cellW + (n - 1) * gap;
  const x0 = (960 - totalW) / 2;
  const xs = [];
  for (let c = 0; c < n; c++) {
    const x = x0 + c * (cellW + gap);
    xs.push(x);
    drawCell(stage, x, y, cellW, cellH, valueOf(c), roleOf(c), labelOf(c));
    if (subOf) { const s = subOf(c); if (s) el("text", { x: x + cellW / 2, y: y + cellH + 11, "text-anchor": "middle", fill: "#94a3b8", "font-size": 10 }, stage.root).textContent = s; }
  }
  return xs;
}

// ---------- 模式 1：普通插入 + 最大异或和 ----------
function renderMax(snap, stage) {
  stage.clear();
  stage.setHeight(380);
  const { d, roles, cur, res } = snap;
  stage.caption("线性基：d[i] 存放最高位为 i 的基向量（二进制），∅ = 空");
  const xs = slotRow(stage, 210, H + 1, (c) => (d[H - c] === 0 ? "∅" : bin(d[H - c])), (c) => `bit ${H - c}`, (c) => roles[H - c] || "base");
  if (res != null) {
    const b = bin(res);
    for (let c = 0; c <= H; c++) drawCell(stage, xs[c], 92, 78, 34, b[c], "query", `2^${H - c}`);
  } else if (cur) {
    const b = bin(cur.x);
    for (let c = 0; c <= H; c++) drawCell(stage, xs[c], 92, 78, 34, b[c], H - c === cur.bit ? "active" : "dim", `2^${H - c}`);
  }
}
function* runMax(v) {
  const { nums } = v;
  const d = new Array(H + 1).fill(0);
  const mk = (note, roles = {}, cur = null, res = null, done = false, result = null) => ({ H, d: d.slice(), roles, cur: cur ? { ...cur } : null, res, note, done, result });
  yield mk("线性基初始为空。插入时从高位 bit 4 到低位逐位消元。", {}, null, null);
  for (let k = 0; k < nums.length; k++) {
    let x = nums[k];
    yield mk(`插入 ${x}（${bin(x)}）：从高位到低位扫描。`, {}, { x, bit: H });
    let inserted = false;
    for (let i = H; i >= 0; i--) {
      if (((x >> i) & 1) === 0) continue;
      if (d[i] === 0) { d[i] = x; yield mk(`第 ${i} 位为 1 且 d[${i}] 为空，存入 d[${i}] = ${x}（${bin(x)}）。`, { [i]: "update" }, { x, bit: i }); inserted = true; break; }
      const old = x; x ^= d[i];
      yield mk(`第 ${i} 位为 1 但 d[${i}] = ${d[i]}（${bin(d[i])}），消元 x = ${old} ^ ${d[i]} = ${x}（${bin(x)}）。`, { [i]: "active" }, { x, bit: i });
    }
    if (!inserted) yield mk(`x 被消为 0，${nums[k]} 可被已有基向量表示（线性相关），不加入。`, {}, null);
  }
  let res = 0;
  yield mk("求最大异或和：res 从 0 开始，从高位到低位 res = max(res, res ^ d[i])。", {}, null, 0);
  for (let i = H; i >= 0; i--) {
    if (d[i] === 0) continue;
    const nres = Math.max(res, res ^ d[i]);
    if (nres !== res) { res = nres; yield mk(`第 ${i} 位：res ^ d[${i}] 更大，res → ${res}。`, { [i]: "query" }, null, res); }
    else yield mk(`第 ${i} 位：res ^ d[${i}] 不更大，保持 res = ${res}。`, { [i]: "dim" }, null, res);
  }
  yield mk("完成。", {}, null, res, true, `最大异或和 = ${res}`);
}
function parseMax(raw) {
  const nums = String(raw.nums || "").trim().split(/\s+/).filter(Boolean).map(Number);
  if (!nums.length) return { ok: false, error: "请至少输入一个数。" };
  for (const x of nums) if (!Number.isInteger(x) || x < 0 || x > MAXV) return { ok: false, error: `数值需在 0~${MAXV} 内：${x}` };
  if (nums.length > 12) return { ok: false, error: "数字个数过多（≤12）。" };
  return { ok: true, value: { nums } };
}

// ---------- 模式 2：带时间戳插入 + 区间（后缀）最大异或 ----------
function renderRange(snap, stage) {
  stage.clear();
  stage.setHeight(380);
  const { d, pos, roles, cur, res, L } = snap;
  stage.caption("线性基（带时间戳）：d[i] 记基向量、pos[i] 记其来源位置");
  const xs = slotRow(stage, 210, H + 1,
    (c) => (d[H - c] === 0 ? "∅" : bin(d[H - c])),
    (c) => `bit ${H - c}`,
    (c) => {
      const i = H - c;
      if (roles[i]) return roles[i];
      if (L != null && d[i] !== 0) return pos[i] >= L ? "query" : "dim";
      return "base";
    },
    (c) => (d[H - c] !== 0 ? `pos=${pos[H - c]}` : null));
  if (res != null) { const b = bin(res); for (let c = 0; c <= H; c++) drawCell(stage, xs[c], 92, 78, 34, b[c], "query", `2^${H - c}`); }
  else if (cur) { const b = bin(cur.x); for (let c = 0; c <= H; c++) drawCell(stage, xs[c], 92, 78, 34, b[c], H - c === cur.bit ? "active" : "dim", `2^${H - c}`); }
}
function* runRange(v) {
  const { nums, queries } = v;
  const d = new Array(H + 1).fill(0), pos = new Array(H + 1).fill(0);
  const mk = (note, roles = {}, cur = null, res = null, L = null, done = false, result = null) => ({ H, d: d.slice(), pos: pos.slice(), roles, cur: cur ? { ...cur } : null, res, L, note, done, result });
  yield mk(`按顺序插入 ${nums.join(", ")}（位置 1..${nums.length}）。pos[i] 记录该基向量来自的最晚位置。`, {});
  const results = [];
  for (let k = 0; k < nums.length; k++) {
    let x = nums[k], id = k + 1;
    yield mk(`插入 ${x}（位置 ${id}）：带时间戳消元。`, {}, { x, bit: H });
    for (let i = H; i >= 0; i--) {
      if (((x >> i) & 1) === 0) continue;
      if (d[i] === 0) { d[i] = x; pos[i] = id; yield mk(`第 ${i} 位：d[${i}] 为空，存入 d[${i}]=${x}（${bin(x)}），pos[${i}]=${id}。`, { [i]: "update" }, { x, bit: i }); break; }
      if (pos[i] < id) {
        const oldPos = pos[i], oldX = x;
        [pos[i], id] = [id, pos[i]]; [d[i], x] = [x, d[i]];
        yield mk(`第 ${i} 位：原 pos=${oldPos} 更早，交换——新值 ${oldX} 占据 d[${i}]（pos=${pos[i]}），旧基向量 ${x} 继续参与消元。`, { [i]: "active" }, { x, bit: i });
      }
      const old = x; x ^= d[i];
      yield mk(`第 ${i} 位：继续消元 x = ${old} ^ ${d[i]} = ${x}（${bin(x)}）。`, { [i]: "active" }, { x, bit: i });
    }
  }
  for (let q = 0; q < queries.length; q++) {
    const L = queries[q];
    let res = 0;
    yield mk(`查询区间 [${L},${nums.length}]（位置 ≥ ${L}）的最大异或：只使用 pos[i] ≥ ${L} 的基向量。`, {}, null, 0, L);
    for (let i = H; i >= 0; i--) {
      if (d[i] === 0 || pos[i] < L) continue;
      const nres = Math.max(res, res ^ d[i]);
      if (nres !== res) { res = nres; yield mk(`第 ${i} 位（pos=${pos[i]}≥${L}）：res ^ d[${i}] 更大，res → ${res}。`, { [i]: "query" }, null, res, L); }
      else yield mk(`第 ${i} 位（pos=${pos[i]}≥${L}）：不更大，保持 res = ${res}。`, { [i]: "dim" }, null, res, L);
    }
    results.push(`区间[${L},${nums.length}]最大异或 = ${res}`);
    yield mk(`结果 = ${res}`, {}, null, res, L);
  }
  yield mk("完成。", {}, null, null, null, true, results.join("\n"));
}
function parseRange(raw) {
  const nums = String(raw.nums || "").trim().split(/\s+/).filter(Boolean).map(Number);
  if (!nums.length) return { ok: false, error: "请至少输入一个数。" };
  for (const x of nums) if (!Number.isInteger(x) || x < 0 || x > MAXV) return { ok: false, error: `数值需在 0~${MAXV} 内：${x}` };
  if (nums.length > 12) return { ok: false, error: "数字个数过多（≤12）。" };
  const queries = String(raw.queries || "").trim().split(/\s+/).filter(Boolean).map(Number);
  for (const L of queries) if (!Number.isInteger(L) || L < 1 || L > nums.length) return { ok: false, error: `查询位置需在 1~${nums.length}：${L}` };
  if (queries.length > 12) return { ok: false, error: "查询过多（≤12）。" };
  return { ok: true, value: { nums, queries: queries.length ? queries : [1] } };
}

// ---------- 模式 3：rebuild + 第 k 小异或和 ----------
function renderKth(snap, stage) {
  stage.clear();
  stage.setHeight(380);
  const { d, cnt, roles, k, phase } = snap;
  const compressed = ["compressed", "query", "complete"].includes(phase);
  stage.caption(compressed
    ? `线性基已压缩：秩 cnt=${cnt}，${cnt ? `d[0..${cnt - 1}] 按最高位递增` : "没有非零基向量"}`
    : `线性基·${phase === "rebuild" ? "rebuild 消去低位" : "插入消元"}：d[i] 仍按最高位 i 存储，∅ = 空`);
  const xs = slotRow(stage, 210, compressed ? cnt : H + 1,
    (c) => { const value = d[compressed ? c : H - c]; return value === 0 ? "∅" : bin(value); },
    (c) => compressed ? `d[${c}]` : `bit ${H - c}`,
    (c) => roles[compressed ? c : H - c] || "base");
  if (k != null) {
    for (let c = 0; c < cnt; c++) {
      const bit = (k.adjusted >> c) & 1;
      drawCell(stage, xs[c], 92, 78, 34, String(bit), bit ? "query" : "dim", `k 位${c}`);
    }
  }
}
function* runKth(v) {
  const { nums, queries } = v;
  const n = nums.length;
  const d = new Array(H + 1).fill(0);
  let cnt = 0;
  let phase = "insert";
  const mk = (note, roles = {}, k = null, done = false, result = null) => ({ H, d: d.slice(), cnt, roles, k, phase, note, done, result });

  yield mk(`插入 ${nums.join(", ")}，并统计秩 cnt。`, {});
  for (const x of nums) {
    let y = x;
    for (let i = H; i >= 0; i--) {
      if (((y >> i) & 1) === 0) continue;
      if (d[i] === 0) { d[i] = y; cnt++; yield mk(`插入 ${x}：d[${i}] 为空，存入 ${y}（${bin(y)}），cnt=${cnt}。`, { [i]: "update" }); break; }
      const old = y; y ^= d[i]; yield mk(`插入 ${x}：消元 ${old} ^ ${d[i]} = ${y}（${bin(y)}）。`, { [i]: "active" });
    }
  }
  // rebuild
  phase = "rebuild";
  yield mk(`rebuild：对每个 d[i]，用低位基向量消掉它的低位 1（三角化）。`, {});
  for (let i = 0; i <= H; i++) {
    for (let j = i - 1; j >= 0; j--) {
      if ((d[i] >> j) & 1) { d[i] ^= d[j]; yield mk(`d[${i}] 含位 ${j}，d[${i}] ^= d[${j}] → ${bin(d[i])}。`, { [i]: "active", [j]: "mark" }); }
    }
  }
  let id = 0;
  for (let i = 0; i <= H; i++) {
    if (d[i]) { [d[id], d[i]] = [d[i], d[id]]; id++; }
  }
  phase = "compressed";
  yield mk(cnt ? `压缩：把非零基向量移到 d[0..${cnt - 1}]。` : "压缩完成：没有非零基向量，秩为 0；非空子序列只能异或得到 0。", {});
  // queries
  phase = "query";
  const results = [];
  for (const kk of queries) {
    const canZero = cnt < n;
    const all = (1 << cnt) - (canZero ? 0 : 1);
    if (kk > all) { results.push(`第${kk}小 = -1（超出范围）`); yield mk(`k=${kk} > 结果总数 ${all}，返回 -1。`, {}, { k: kk, adjusted: kk, canZero }); continue; }
    let adj = canZero ? kk - 1 : kk;
    yield mk(`第 ${kk} 小：canZero=${canZero}（cnt=${cnt}${canZero ? " < " : " = "}n=${n}），结果总数 all=${all}，k 调整为 ${adj}。`, {}, { k: kk, adjusted: adj, canZero });
    let res = 0;
    for (let i = 0; i < cnt; i++) {
      if ((adj >> i) & 1) { res ^= d[i]; yield mk(`k 的第 ${i} 位为 1，res ^= d[${i}] = ${bin(d[i])} → ${res}。`, { [i]: "query" }, { k: kk, adjusted: adj, canZero }); }
    }
    results.push(`第${kk}小 = ${res}`);
    yield mk(`第 ${kk} 小异或和 = ${res}`, {}, { k: kk, adjusted: adj, canZero });
  }
  phase = "complete";
  yield mk("完成。", {}, null, true, results.join("\n"));
}
function parseKth(raw) {
  const nums = String(raw.nums || "").trim().split(/\s+/).filter(Boolean).map(Number);
  if (!nums.length) return { ok: false, error: "请至少输入一个数。" };
  for (const x of nums) if (!Number.isInteger(x) || x < 0 || x > MAXV) return { ok: false, error: `数值需在 0~${MAXV} 内：${x}` };
  if (nums.length > 12) return { ok: false, error: "数字个数过多（≤12）。" };
  const queries = String(raw.queries || "").trim().split(/\s+/).filter(Boolean).map(Number);
  for (const k of queries) if (!Number.isInteger(k) || k < 1) return { ok: false, error: `k 需为正整数：${k}` };
  if (queries.length > 12) return { ok: false, error: "查询过多（≤12）。" };
  return { ok: true, value: { nums, queries: queries.length ? queries : [1] } };
}

export default {
  id: "xor-basis",
  name: "线性基",
  category: "数据结构",
  codeFile: "数据结构/线性基.cpp",

  summary: "用最少的基向量表示一组数的异或空间：最大异或和、区间最大异或、第 k 小。",

  principle: `线性基把若干个数压缩成 $O(B)$ 个「基向量」，使原集合任意子集的异或结果都能由基向量表出，其中 $B$ 是数值的位宽。
<ul>
<li><b>insert(x)</b>：高位到低位消元——位为 $1$ 且 $d[i]$ 为空则存入，否则令 $x\\leftarrow x⊕d[i]$。</li>
<li><b>insert(x,id) 带时间戳</b>：额外记录 $pos[i]$（该基向量来自的最晚位置）；若 $pos[i]$ 更早则交换，从而 queryMax($L$) 只用 $pos[i]≥L$ 的基向量，即可回答「后缀区间」的最大异或。</li>
<li><b>rebuild + queryKth</b>：rebuild 先消去各基向量的低位主元，再按最高位递增压缩到 $d[0..cnt-1]$，按编号的二进制位选择基向量即可依数值顺序枚举不同结果。本模块统计<b>非空子序列的不同异或值</b>：若 $cnt&lt;n$，存在非空选择异或为 $0$，第 $k$ 小使用编号 $k-1$；否则排除仅空集产生的 $0$，使用编号 $k$。</li>
</ul>`,
  problems: [
    { name: "洛谷 P3812 · 子序列最大异或和", url: "https://www.luogu.com.cn/problem/P3812", tpl: true },
    { name: "Codeforces CF1100F · Ivan and Burgers", url: "https://codeforces.com/problemset/problem/1100/F", tpl: false, desc: "源码注释应用：按右端点离线建立带时间戳线性基；网页区间模式固定当前前缀，只演示给定左端点的查询。" },
    { name: "Codeforces CF959F · Mahmoud and Ehab and yet another xor task", url: "https://codeforces.com/problemset/problem/959/F", tpl: false, desc: "源码注释应用：先判断目标能否表示，再由已插入数个数减秩计算方案数；网页未演示方案数接口。" },
    { name: "HDU 3949 · XOR", url: "https://vjudge.net/problem/HDU-3949", tpl: false, desc: "源码注释应用：rebuild 后查询非空子序列的不同异或值第 k 小；线性相关时包含 0，与网页第 k 小模式口径一致。" },
  ],
  recommended: [],

  modes: [
    {
      id: "max", name: "最大异或和",
      inputs: [
        { type: "textarea", id: "nums", label: "待插入的数（空格/换行分隔）", rows: 4, value: "3 5 7 9 14", placeholder: "3 5 7 9" },
      ],
      boundsNote: `本可视化用 ${H + 1} 位（值域 0~${MAXV}，原模板 64 位）；个数 ≤ 12。`,
      parse: parseMax, run: runMax, render: renderMax,
      randomExample() { const c = 3 + Math.floor(Math.random() * 4); return { nums: Array.from({ length: c }, () => Math.floor(Math.random() * (MAXV + 1))).join(" ") }; },
    },
    {
      id: "range", name: "区间最大异或（带时间戳）",
      inputs: [
        { type: "textarea", id: "nums", label: "按顺序插入的数（位置即 1,2,3,…）", rows: 3, value: "6 3 5", placeholder: "6 3 5" },
        { type: "textarea", id: "queries", label: "查询位置 L（每行一个，1≤L≤个数）", rows: 3, value: "1\n2\n3", placeholder: "1\n2" },
      ],
      boundsNote: `本可视化用 ${H + 1} 位（值域 0~${MAXV}）；查询 L 表示「只用位置 ≥ L 的元素」求最大异或（原模板为 64 位，配合离线可求任意区间）。`,
      parse: parseRange, run: runRange, render: renderRange,
      randomExample() { const c = 4; return { nums: Array.from({ length: c }, () => Math.floor(Math.random() * (MAXV + 1))).join(" "), queries: "1\n2" }; },
    },
    {
      id: "kth", name: "第 k 小异或和",
      inputs: [
        { type: "textarea", id: "nums", label: "待插入的数（空格/换行分隔）", rows: 3, value: "3 5 7", placeholder: "3 5 7" },
        { type: "textarea", id: "queries", label: "查询 k（每行一个正整数）", rows: 3, value: "1\n3", placeholder: "1" },
      ],
      boundsNote: `本可视化用 ${H + 1} 位（值域 0~${MAXV}，原模板 64 位）；查询非空子序列的不同异或值的第 k 小，线性相关时包含 0；k 需为正整数，超出范围返回 -1。`,
      parse: parseKth, run: runKth, render: renderKth,
      randomExample() { const c = 3 + Math.floor(Math.random() * 3); const nums = Array.from({ length: c }, () => Math.floor(Math.random() * (MAXV + 1))); return { nums: nums.join(" "), queries: "1" }; },
    },
  ],
};
