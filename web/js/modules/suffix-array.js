// 板块：后缀数组（朴素排序 + 倍增）。
// 当前网页只演示后缀排序和 SA 构建过程，不实现模板注释中的循环同构、
// height 查询或不同子串个数计算。

import { drawCell, drawWrappedText, el, wrapText } from "../core/scenes.js";

function makePairs(rank, sa, gap, n) {
  return sa.map((index) => ({
    index,
    first: rank[index] ?? 0,
    second: index + gap <= n ? (rank[index + gap] ?? 0) : 0,
  }));
}

function phaseTitle(phase) {
  return ({
    init: "初始化",
    pair: "生成二元组",
    sort: "按二元组排序",
    rank: "重新编号",
    complete: "构建完成",
  })[phase] || phase || "运行中";
}

export default {
  id: "suffix-array",
  name: "后缀数组",
  category: "字符串",
  codeFile: "字符串/后缀数组SA-朴素排序倍增法.cpp",

  summary: "按倍增法逐轮排序所有后缀并构建后缀数组 SA；当前演示暂不包含循环同构和不同子串统计。",

  principle: `后缀数组 $SA$ 是所有后缀按字典序排序后的起始位置序列。
<ul>
<li>第 $i$ 个后缀记为 $T_i=s[i..n]$，$SA[k]=i$ 表示 $T_i$ 是字典序第 $k$ 小的后缀。</li>
<li>先按首字符给出初始 $rank[i]$。倍增到长度 $2^k$ 时，用二元组 $(rank[i],rank[i+2^k])$ 表示后缀的前半段和后半段；越过字符串末尾的排名视为 $0$。</li>
<li>按二元组字典序排序后，相邻二元组相同的后缀属于同一个等价类，并重新编号为下一轮的 $rank$；令 $k$ 逐轮加一，直到覆盖整个字符串。</li>
</ul>
<p>网页演示会逐帧展示二元组生成、排序、重新编号和最终 $SA$。模板中的循环同构、$height$ 数组以及不同子串个数计算暂不在本板块实现。</p>`,
  boundsNote: "s：仅支持小写字母，长度 1~12（演示）。本板块只输出按 1 起始编号的后缀数组 SA。",

  inputs: [
    { type: "text", id: "s", label: "字符串 s", value: "banana" },
  ],

  problems: [
    { name: "洛谷 P3809 · 后缀排序（模板题）", url: "https://www.luogu.com.cn/problem/P3809", tpl: true },
    { name: "洛谷 P4051 · 字符加密", url: "https://www.luogu.com.cn/problem/P4051", tpl: false, desc: "源码注释应用：复制字符串后按后缀顺序筛取循环同构；当前网页只展示后缀排序与 SA 构建，暂未演示循环同构。" },
    { name: "SPOJ SUBST1 · New Distinct Substrings", url: "https://vjudge.net/problem/SPOJ-SUBST1", tpl: false, desc: "源码注释应用：由 SA 与 LCP/height 扣除相邻后缀的重复贡献；当前网页暂未演示 height 和不同子串统计。" },
  ],
  recommended: [],

  parse(raw) {
    const s = String(raw.s || "").trim();
    if (!/^[a-z]+$/.test(s)) return { ok: false, error: "s 需为非空小写字母串。" };
    if (s.length > 12) return { ok: false, error: "s 长度 ≤ 12（演示）。" };
    return { ok: true, value: { s } };
  },

  randomExample() {
    const samples = ["banana", "abracadabra", "mississippi", "ababaca", "cabbage", "aabaa"];
    return { s: samples[Math.floor(Math.random() * samples.length)] };
  },

  render(snap, stage) {
    stage.clear();
    stage.setWidth(960);
    stage.setHeight(620);

    const source = String(snap.s || "");
    const n = source.length;
    const sa = Array.isArray(snap.sa) ? snap.sa : [];
    const ranks = Array.isArray(snap.ranks) ? snap.ranks : [];
    const pairs = new Map((snap.pairs || []).map((item) => [item.index, item]));
    const order = new Map(sa.map((index, position) => [index, position + 1]));
    const active = new Set(snap.active || []);
    const sorted = new Set(snap.sorted || []);
    const currentPhase = phaseTitle(snap.phase);

    stage.caption("后缀排序与 SA 构建（" + currentPhase + "）", 22);

    const sourceCellW = Math.min(54, 820 / Math.max(1, n));
    const sourceX = (960 - n * sourceCellW) / 2;
    el("text", { x: 28, y: 58, fill: "#94a3b8", "font-size": 10.5 }, stage.root).textContent = "s";
    for (let i = 0; i < n; i++) {
      const index = i + 1;
      const role = active.has(index) ? "active" : "base";
      drawCell(stage, sourceX + i * sourceCellW, 38, sourceCellW - 4, 28, source[i], role);
      el("text", {
        x: sourceX + i * sourceCellW + (sourceCellW - 4) / 2,
        y: 78,
        "text-anchor": "middle",
        fill: "#94a3b8",
        "font-size": 10,
      }, stage.root).textContent = String(index);
    }
    el("text", { x: 28, y: 98, fill: "#64748b", "font-size": 10.5 }, stage.root).textContent =
      "当前轮次：gap=" + String(snap.gap ?? 0) + "，二元组覆盖长度 " + String(Math.max(1, (snap.gap ?? 0) * 2));

    const columns = [
      { x: 28, w: 70, label: "rank[i]" },
      { x: 98, w: 62, label: "起点 i" },
      { x: 160, w: 280, label: "后缀 T_i" },
      { x: 440, w: 90, label: "当前序号" },
      { x: 530, w: 190, label: "二元组" },
      { x: 720, w: 212, label: "本轮状态" },
    ];
    const headerY = 112;
    const dataY = 142;
    const rowH = 31;
    for (const column of columns) drawCell(stage, column.x, headerY, column.w, 27, column.label, "dim");

    for (let i = 1; i <= n; i++) {
      const pair = pairs.get(i) || { first: 0, second: 0 };
      const rowRole = active.has(i) ? "active" : (sorted.has(i) ? "update" : "base");
      const status = snap.phase === "pair"
        ? "生成 rank 二元组"
        : snap.phase === "sort"
          ? "按二元组排序"
          : snap.phase === "rank"
            ? "重新编号"
            : snap.phase === "complete"
              ? "已完成"
              : "等待处理";
      const y = dataY + (i - 1) * rowH;
      drawCell(stage, columns[0].x, y, columns[0].w, rowH, String(ranks[i - 1] ?? 0), rowRole);
      drawCell(stage, columns[1].x, y, columns[1].w, rowH, String(i), rowRole);
      drawCell(stage, columns[2].x, y, columns[2].w, rowH, "T" + i + " = " + source.slice(i - 1), rowRole);
      drawCell(stage, columns[3].x, y, columns[3].w, rowH, String(order.get(i) ?? 0), rowRole);
      drawCell(stage, columns[4].x, y, columns[4].w, rowH, "(" + pair.first + ", " + pair.second + ")", rowRole);
      drawCell(stage, columns[5].x, y, columns[5].w, rowH, status, rowRole);
    }

    let cursorY = dataY + n * rowH + 24;
    el("text", { x: 28, y: cursorY + 18, fill: "#475569", "font-size": 11.5, "font-weight": 700 }, stage.root).textContent =
      snap.phase === "init" ? "当前索引顺序（待排序）" : "当前 SA 顺序（从小到大）";
    const saGap = 5;
    const saX = 150;
    const saW = Math.min(60, (782 - Math.max(0, n - 1) * saGap) / Math.max(1, n));
    for (let i = 0; i < sa.length; i++) {
      const index = sa[i];
      const role = snap.done ? "result" : (active.has(index) ? "active" : "update");
      drawCell(stage, saX + i * (saW + saGap), cursorY, saW, 32, String(index), role, "#" + (i + 1));
    }
    cursorY += 58;

    const sortedText = sa.map((index, position) => (position + 1) + "." + index + "=" + source.slice(index - 1)).join("   ");
    const sortedLines = wrapText("字典序后缀：" + (sortedText || "—"), { maxWidth: 904, baseSize: 10.5 });
    el("text", { x: 28, y: cursorY, fill: "#475569", "font-size": 11.5, "font-weight": 700 }, stage.root).textContent = "按字典序查看后缀";
    drawWrappedText(stage, "字典序后缀：" + (sortedText || "—"), 28, cursorY + 17, {
      maxWidth: 904, baseSize: 10.5, lineHeight: 14, fill: "#64748b",
    });
    cursorY += 28 + sortedLines.length * 14;

    const noteLines = wrapText("过程：" + String(snap.note || ""), { maxWidth: 860, baseSize: 11.5 });
    const meta = "第 " + String(snap.round ?? 0) + " 轮；等价类数量=" + String(snap.classes ?? 0) +
      "；后缀数组按 1 起始编号。";
    const metaLines = wrapText(meta, { maxWidth: 860, baseSize: 10.5 });
    const legend = "蓝色表示当前正在处理的后缀，绿色表示本轮已完成排序，红色表示最终 SA 输出。";
    const legendLines = wrapText(legend, { maxWidth: 860, baseSize: 10.5 });
    const finalLine = snap.done && snap.result ? "最终输出：" + String(snap.result).split("\n")[0] : "";
    const finalLines = finalLine ? wrapText(finalLine, { maxWidth: 860, baseSize: 10.5 }) : [];
    const panelY = cursorY + 14;
    const panelH = 18 + noteLines.length * 15 + 4 + metaLines.length * 14 + 4 +
      legendLines.length * 14 + (finalLines.length ? 10 + finalLines.length * 14 : 0) + 12;
    stage.setHeight(Math.max(620, panelY + panelH + 18));

    el("rect", { x: 28, y: panelY, width: 904, height: panelH, rx: 8, fill: "#f8fafc", stroke: "#e2e8f0" }, stage.root);
    let textY = panelY + 22;
    drawWrappedText(stage, "过程：" + String(snap.note || ""), 46, textY, {
      maxWidth: 860, baseSize: 11.5, lineHeight: 15, fill: "#334155", weight: 600,
    });
    textY += noteLines.length * 15 + 4;
    drawWrappedText(stage, meta, 46, textY, { maxWidth: 860, baseSize: 10.5, lineHeight: 14 });
    textY += metaLines.length * 14 + 4;
    drawWrappedText(stage, legend, 46, textY, { maxWidth: 860, baseSize: 10.5, lineHeight: 14 });
    if (finalLines.length) {
      textY += legendLines.length * 14 + 10;
      drawWrappedText(stage, finalLine, 46, textY, {
        maxWidth: 860, baseSize: 10.5, lineHeight: 14, fill: "#b91c1c", weight: 700,
      });
    }
    stage.ensureHeight(panelY + panelH + 18);
  },

  *run(v) {
    const { s } = v;
    const n = s.length;
    let sa = Array.from({ length: n }, (_, index) => index + 1);
    let rank = new Array(n + 1).fill(0);
    const alphabet = [...new Set([...s])].sort();
    const initialRank = new Map(alphabet.map((char, index) => [char, index + 1]));
    for (let i = 1; i <= n; i++) rank[i] = initialRank.get(s[i - 1]) ?? 0;

    let pairs = [];
    let round = 0;
    let classes = alphabet.length;

    const makeSuffixes = () => {
      const order = new Map(sa.map((index, position) => [index, position + 1]));
      return Array.from({ length: n }, (_, offset) => {
        const index = offset + 1;
        return {
          index,
          text: s.slice(index - 1),
          rank: rank[index] ?? 0,
          order: order.get(index) ?? 0,
        };
      });
    };

    const mk = (note, extra = {}, done = false, result = null) => ({
      s,
      phase: extra.phase || "init",
      round: extra.round ?? round,
      gap: extra.gap ?? 0,
      classes: extra.classes ?? classes,
      sa: sa.slice(),
      ranks: rank.slice(1),
      pairs: pairs.map((item) => ({ index: item.index, first: item.first, second: item.second })),
      suffixes: makeSuffixes(),
      active: (extra.active || []).slice(),
      sorted: (extra.sorted || []).slice(),
      note,
      done,
      result,
    });

    yield mk("初始化：为每个后缀记录起点，并按首字符建立初始 rank；下一步开始倍增排序。", {
      phase: "init", active: [], sorted: [],
    });

    for (let gap = 1; gap < n; gap *= 2) {
      round++;
      pairs = makePairs(rank, sa, gap, n);
      yield mk(
        "第 " + round + " 轮：用 (rank[i], rank[i+" + gap + "]) 表示长度 " + (gap * 2) +
        " 的比较关键字，越过末尾的第二项补 0。",
        { phase: "pair", gap, round, active: sa, sorted: [] },
      );

      const pairOf = (index) => ({
        first: rank[index] ?? 0,
        second: index + gap <= n ? (rank[index + gap] ?? 0) : 0,
      });
      sa = sa.slice().sort((left, right) => {
        const a = pairOf(left), b = pairOf(right);
        return a.first - b.first || a.second - b.second || left - right;
      });
      yield mk(
        "第 " + round + " 轮：按二元组字典序排序，得到当前后缀顺序 SA=[" + sa.join(", ") + "]。",
        { phase: "sort", gap, round, active: sa, sorted: sa },
      );

      const nextRank = new Array(n + 1).fill(0);
      classes = 0;
      for (let i = 0; i < sa.length; i++) {
        const current = pairOf(sa[i]);
        const previous = i ? pairOf(sa[i - 1]) : null;
        if (!previous || current.first !== previous.first || current.second !== previous.second) classes++;
        nextRank[sa[i]] = classes;
      }
      rank = nextRank;
      yield mk(
        "第 " + round + " 轮：扫描相邻二元组，相同者共享 rank；本轮得到 " + classes + " 个等价类。",
        { phase: "rank", gap, round, classes, active: sa, sorted: sa },
      );
    }

    const result = "SA = " + sa.join(" ") + "\n" +
      sa.map((index, position) => (position + 1) + ". " + index + ": " + s.slice(index - 1)).join("\n");
    yield mk("后缀数组 SA 构建完成：所有后缀已经按字典序排列。", {
      phase: "complete",
      gap: n > 1 ? 2 ** Math.max(0, round - 1) : 0,
      round,
      active: sa,
      sorted: sa,
      classes,
    }, true, result);
  },
};
