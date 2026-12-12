import { drawArray, drawCell, drawWrappedText, el, fitText, ROLE_COLORS } from "./scenes.js";

const PAD = 16, GAP = 10;
const SEGMENT = {
  left: { label: "左端", role: "active" },
  full: { label: "整块", role: "query" },
  right: { label: "右端", role: "active" },
  single: { label: "同块", role: "active" },
};

const interval = ({ l, r }) => `[${l}, ${r}]`;

function line(stage, y, value, weight = 400) {
  return y + drawWrappedText(stage, value, PAD, y, {
    maxWidth: stage.w - 2 * PAD, baseSize: 13, lineHeight: 19, conservative: true, fill: "#334155", weight,
  }).height;
}

function fittedText(stage, text, x, y, width, { fill = "#334155", size = 12, weight = 400, right = false } = {}) {
  const formatted = fitText(text, width, { baseSize: size, pad: 1, compressAt: 1.08 });
  el("text", { x, y, fill, "font-weight": weight, "text-anchor": right ? "end" : "start", ...formatted.attrs }, stage.root)
    .textContent = formatted.value;
}

function operationLabel({ op, mode, opIndex, totalOps }) {
  const index = `操作 ${opIndex + 1} / ${totalOps}`;
  if (op.opt === 0) return mode === "stable"
    ? `${index} · ${interval(op)} 逐项开方取整`
    : `${index} · ${interval(op)} 各项加 ${op.c}`;
  if (mode === "sorted") return `${index} · ${interval(op)} 中严格小于 ${op.c} 的最大值`;
  return `${index} · ${interval(op)} 求和${mode === "sum" ? `，取模 ${op.c + 1}` : ""}`;
}

function rangeLabel(parts) {
  if (parts.length === 1) return `同块 ${interval(parts[0])} · 逐项处理`;
  const middle = parts.length > 2
    ? `中间完整块 [${parts[1].l}, ${parts.at(-2).r}] · ${parts.length - 2} 块` : "中间完整块为空";
  return `左端 ${interval(parts[0])} · ${middle} · 右端 ${interval(parts.at(-1))}`;
}

function drawBlocks(stage, y, s) {
  const available = stage.w - 2 * PAD;
  const minWidth = Math.max(145, 42 * s.blockSize + 20);
  const columns = Math.min(s.blocks.length, Math.max(1, Math.floor((available + GAP) / (minWidth + GAP))));
  const width = Math.min(288, (available - (columns - 1) * GAP) / columns);
  const compact = columns === 1 && stage.w < 420;
  const height = compact ? 80 : 106;
  const rowGap = compact ? 7 : GAP;
  for (const [index, block] of s.blocks.entries()) {
    const { id, l, r, assigned, tag, sum, verified, stable, sorted, dirty } = block;
    const x = PAD + index % columns * (width + GAP);
    const top = y + Math.floor(index / columns) * (height + rowGap);
    const part = s.parts.find(item => item.block === id);
    const selected = id === s.active;
    const color = ROLE_COLORS[selected ? "mark" : part ? SEGMENT[part.kind].role : "dim"];
    el("rect", {
      x, y: top, width, height, rx: 8, fill: assigned ? "#fff" : "#f8fafc",
      stroke: color.stroke, "stroke-width": selected ? 2 : 1.25,
    }, stage.root);
    fittedText(stage, `块 ${id} · [${l}, ${r}]`, x + 8, top + 17, width * .66 - 8, { weight: 600 });
    if (part || !assigned) {
      fittedText(stage, part ? SEGMENT[part.kind].label : "待划入", x + width - 8, top + 17, width * .32,
        { fill: color.text, right: true, size: 11, weight: 600 });
    }
    const step = (width - 16 + 4) / s.blockSize;
    for (let i = l; i <= r; i++) {
      const inside = part && i >= part.l && i <= part.r;
      const role = i === s.index ? "mark" : inside ? SEGMENT[part.kind].role : assigned ? "base" : "dim";
      drawCell(stage, x + 8 + (i - l) * step, top + (compact ? 33 : 35),
        step - 4, compact ? 26 : 30, s.values[i - 1], role, i);
    }
    const noteWidth = (width - 16) / (compact ? 2 : 1);
    const note = (value, row, fill, weight = 400) => {
      const col = compact ? row : 0;
      const baseline = compact ? 72 : 81 + row * 16;
      fittedText(stage, value, x + 8 + col * noteWidth, top + baseline, noteWidth - 3, { fill, weight });
    };
    if (s.mode !== "stable") {
      note(`tag = ${tag}`, 0, tag === 0 ? "#64748b" : "#1d4ed8", 600);
    }
    if (s.mode === "sorted") {
      note(dirty ? "有序副本待重排" : sorted === null ? "有序副本待构建" : "有序副本已就绪", 1, dirty ? "#b45309" : "#475569");
    } else {
      const label = sum === null ? "sum 待计算" : `sum = ${sum}${dirty ? "（旧值）" : ""}`;
      note(label, s.mode === "stable" ? 0 : 1, dirty ? "#b45309" : "#475569", 600);
    }
    if (s.mode === "stable") {
      const label = dirty ? "stable 待重构" : stable ? "stable = true" : verified ? "stable = false" : "stable = false（待检查）";
      note(label, 1, stable ? "#15803d" : "#64748b", 600);
    }
  }
  return y + Math.ceil(s.blocks.length / columns) * (height + rowGap);
}

function drawRawBlock(stage, y, s, { id, l, r }) {
  y = line(stage, y, `第 ${id} 块原值 a[i] · 格中实际值为 a[i] + tag`, 600);
  const raw = drawArray(stage, { x: PAD, y: y + 5, rightPad: PAD, values: s.base.slice(l - 1, r), cellW: 55,
    sub: (_, i) => l + i, role: (_, i) => l + i === s.index ? "mark" : "base" });
  return y + raw.height + 24;
}

function drawSortedDetail(stage, y, s, block) {
  const draft = s.work?.list;
  const { sorted, tag, dirty } = block;
  if (!draft && !sorted) return y;
  const search = s.search;
  if (search) {
    const narrow = stage.w < 405;
    const range = `有序下标 [${search.lo}, ${search.hi})`;
    if (narrow) {
      y = line(stage, y, `二分阈值 c − tag = ${search.target}`, 600);
      y = line(stage, y, range);
    } else {
      y = line(stage, y, `二分阈值 ${s.op.c} − tag[${block.id}] = ${search.target} · ${range}`, 600);
    }
    if (search.mid !== null) {
      const mid = `mid = ${search.mid} · 值 ${sorted[search.mid]}`;
      const next = `下一轮 [${search.nextLo}, ${search.nextHi})`;
      if (narrow) {
        y = line(stage, y, mid);
        y = line(stage, y, next);
      } else {
        y = line(stage, y, `${mid} · ${next}`);
      }
    }
    if (s.phase === "search-result") {
      const candidate = search.candidate;
      if (candidate === null) {
        y = line(stage, y, "lower_bound = 0 · 该块没有候选");
      } else if (narrow) {
        y = line(stage, y, `lower_bound = ${search.lo} · 取前一位`);
        y = line(stage, y, `加回 tag 得候选 ${sorted[candidate] + tag}`);
      } else {
        y = line(stage, y, `lower_bound = ${search.lo} · 候选 ${sorted[candidate]} + ${tag} = ${sorted[candidate] + tag}`);
      }
    }
  } else {
    y = drawRawBlock(stage, y, s, block);
  }
  y = line(stage, y, draft ? "从原数组抄出的待排序副本" : dirty ? "旧有序副本 · 等待重排" : "有序副本 sorted · 下标从 0 开始", 600);
  const result = drawArray(stage, {
    x: PAD, y: y + 5, rightPad: PAD, values: draft || sorted, cellW: 55,
    sub: (_, i) => i, role: (_, i) => {
      if (search?.mid === i) return "mark";
      if (search?.candidate === i || s.phase === "sort-commit") return "update";
      if (search && search.lo <= i && i < search.hi) return "query";
      return dirty && !draft ? "dim" : "base";
    },
  });
  return y + result.height + 24;
}

export function renderBlocks(s, stage) {
  stage.clear();
  const measured = stage.container?.clientWidth;
  stage.setWidth(Math.min(860, measured > 0 ? Math.max(300, measured) : 860));
  const caption = s.op ? "区间处理" : s.phase === "complete" ? "最终数组" : "划分数组与建立块信息";
  stage.caption(caption);
  let y = line(stage, 51, `n = ${s.values.length} · 块长 B = ${s.blockSize} · 共 ${s.blocks.length} 块`, 600);
  if (s.phase === "prepare") {
    y = line(stage, y, "初始数组 · 准备按下标划分");
    const raw = drawArray(stage, { x: PAD, y: y + 5, rightPad: PAD, values: s.values, cellW: 53, sub: (_, i) => i + 1 });
    stage.setHeight(y + raw.height + 24);
    return;
  }
  if (s.op) {
    y = line(stage, y, operationLabel(s), 600);
    y = line(stage, y, rangeLabel(s.parts));
  }
  y = drawBlocks(stage, y - 5, s) + 7;
  const block = s.active === null ? null : s.blocks[s.active - 1];
  if (block && s.mode === "sorted") y = drawSortedDetail(stage, y, s, block);
  if (block && s.op && s.mode === "sum") y = drawRawBlock(stage, y, s, block);
  if (s.phase === "rebuild-scan") {
    y = line(stage, y, `重新遍历 ${interval(block)} · 到位置 ${s.index} · 草稿块和 ${s.work.total} · 已扫描项${s.work.fixed ? "均已稳定" : "仍有值大于 1"}`, 600);
  }
  if (s.phase === "skip") y = line(stage, y, `第 ${block.id} 块已经稳定 · 跳过开方`, 600);
  if (s.change) y = line(stage, y, `位置 ${s.index} 的实际值 ${s.change.old} → ${s.change.value}`, 600);
  if (s.phase === "answer") y = line(stage, y, `本次查询答案 ${s.answers.at(-1)}`, 600);
  else if (s.op?.opt === 1) {
    y = line(stage, y, s.mode === "sorted" ? `已找到的最大候选 ${s.acc ?? "—"}` : `区间和累计 ${s.acc}`, 600);
  }
  if (s.phase === "complete") y = line(stage, y, `处理完毕 · ${s.answers.length} 个查询结果`, 600);
  stage.setHeight(y + 9);
}
