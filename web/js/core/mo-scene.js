import { el, drawCell, drawChipRow, drawWrappedText, fitText } from "./scenes.js";

const MARGIN = 18;
const PHASE = {
  input: "登记原始顺序", "left-blocks": "按左块分组", "right-order": "奇偶块内排列右端点",
  "right-blocks": "按右块分组", "time-order": "块对内按时间排序",
  target: "选定目标查询", move: "移动窗口指针", apply: "执行修改", rollback: "撤回修改",
  answer: "写回原查询编号", complete: "按输入顺序输出",
};

function text(stage, value, x, y, { size = 13, fill = "#334155", weight = 500, width } = {}) {
  const fit = width ? fitText(value, width, { baseSize: size, pad: 6 }) : null;
  const attrs = { x, y, fill, "font-size": size, "font-weight": weight };
  if (fit) Object.assign(attrs, fit.attrs, { "text-anchor": "middle" });
  el("text", attrs, stage.root).textContent = fit?.value ?? value;
}

function drawWindow(stage, s, top) {
  const count = s.array.length, available = stage.w - MARGIN * 2;
  const gap = 4, columns = Math.min(count, Math.floor((available + gap) / 51));
  const width = Math.min(62, (available + gap) / columns - gap);
  const highlight = s.move?.p ?? s.change?.p;
  for (let start = 0; start < count; start += columns) {
    const y = top + (start / columns) * 72, end = Math.min(start + columns, count);
    const xAt = i => MARGIN + (i - start) * (width + gap);
    for (let i = start; i < end; i++) {
      const p = i + 1, inside = s.L <= p && p <= s.R;
      const pointer = [s.L === p ? "L" : "", s.R === p ? "R" : ""].filter(Boolean).join("/");
      const role = p === highlight ? "mark" : inside ? "active" : "base";
      drawCell(stage, xAt(i), y, width, 31, s.array[i], role);
      text(stage, pointer ? `${p} · ${pointer}` : String(p), xAt(i) + width / 2, y - 7,
        { size: 12, width, fill: pointer ? "#1d4ed8" : "#475569", weight: pointer ? 700 : 500 });
    }
    for (let i = start; i < end;) {
      const block = Math.floor((i + 1) / s.blockSize);
      const boundary = Math.min(end, (block + 1) * s.blockSize - 1);
      const left = xAt(i), right = xAt(boundary - 1) + width;
      const color = block % 2 ? "#7c3aed" : "#0e7490";
      el("line", { x1: left + 1, x2: right - 1, y1: y + 37, y2: y + 37, stroke: color, "stroke-width": 2 }, stage.root);
      text(stage, `块 ${block}`, (left + right) / 2, y + 52, { size: 11, width: right - left, fill: color });
      i = boundary;
    }
  }
  return top + (Math.ceil(count / columns) - 1) * 72 + 53;
}

function drawTable(stage, { title, x, y, width, headings, rows, activeColumn = -1, empty }) {
  text(stage, title, x, y, { size: 14, weight: 700 });
  const top = y + 10, height = 28 + 26 * Math.max(1, rows.length);
  el("rect", { x, y: top, width, height, rx: 6, fill: "#fff", stroke: "#cbd5e1" }, stage.root);
  const column = width / headings.length;
  const center = j => x + (j + .5) * column;
  headings.forEach((heading, j) => text(stage, heading, center(j), top + 18, {
    size: 12, width: column, weight: 700, fill: j === activeColumn ? "#6d28d9" : "#475569",
  }));
  if (!rows.length) text(stage, empty, x + width / 2, top + 47, { size: 12, width, fill: "#64748b" });
  rows.forEach(({ cells, emphasis }, i) => {
    const yy = top + 28 + i * 26;
    el("rect", {
      x: x + 1, y: yy, width: width - 2, height: 25,
      fill: emphasis === "current" ? "#dbeafe" : emphasis === "change" ? "#fef3c7" : i % 2 ? "#fff" : "#f1f5f9",
    }, stage.root);
    cells.forEach((value, j) => text(stage, String(value), center(j), yy + 17, {
      size: 12.5, width: column, weight: emphasis ? 700 : 500,
      fill: j === activeColumn ? "#6d28d9" : "#1e293b",
    }));
  });
  return top + height;
}

export function renderMo(s, stage) {
  stage.clear();
  const measured = stage.container?.clientWidth;
  stage.setWidth(Math.min(860, measured > 0 ? Math.max(350, measured) : 860));
  const wide = stage.w >= 700;
  const textWidth = stage.w - MARGIN * 2;
  stage.caption(`${s.modified ? "带修莫队" : "普通莫队"} · ${PHASE[s.phase]}`);
  const line = (value, y, fill = "#334155") => drawWrappedText(stage, value, MARGIN, y, {
    maxWidth: textWidth, baseSize: 14, lineHeight: 21, fill, conservative: true, weight: 600,
  }).height;
  const currentRange = s.R < s.L ? "（空）" : "";
  const score = s.modified ? "不同色" : "频次平方和";
  const current = `当前 L=${s.L} · R=${s.R}${currentRange}${s.modified ? ` · T=${s.T}` : ""}　 ${score}=${s.answer}`;
  let y = 49 + line(current, 49, "#1e3a8a");
  const { l, r, t, id } = s.current ?? {};
  y += line(s.current ? `目标 Q${id + 1} · [${l}, ${r}]${s.modified ? ` · t=${t}` : ""}　 块长 B=${s.blockSize}`
    : `块长 B=${s.blockSize} · 块号为 ⌊位置/B⌋`, y);
  y = drawWindow(stage, s, y + 9) + 22;

  const touched = new Set(s.move ? [s.move.value] : s.change?.inside ? [s.change.from, s.change.to] : []);
  const frequencies = new Map(s.frequencies.map(({ value, count }) => [value, count]));
  for (const value of touched) if (!frequencies.has(value)) frequencies.set(value, 0);
  text(stage, "窗口频次", MARGIN, y, { size: 14, weight: 700 });
  if (frequencies.size) {
    y += 12 + drawChipRow(stage, {
      x: MARGIN, y: y + 10, items: [...frequencies].sort(([a], [b]) => a - b),
      chipW: 98, chipH: 24, gap: 7, rightPad: MARGIN,
      label: ([value, count]) => `${value} × ${count}`, active: ([value]) => touched.has(value),
    }).height;
  } else {
    text(stage, "空", MARGIN + 70, y, { size: 12, fill: "#64748b" });
    y += 4;
  }
  y += 24;

  const withTimeline = s.modified && s.modifications.length > 0;
  const sideBySide = withTimeline && wide;
  const available = sideBySide ? (textWidth - 18) * .55 : textWidth;
  const inInputOrder = s.phase === "input" || s.done;
  const queryRows = s.done ? s.queries.slice().sort((a, b) => a.id - b.id) : s.queries;
  const orderEnd = drawTable(stage, {
    x: MARGIN, y, width: available,
    title: s.done ? "答案 · 输入顺序" : inInputOrder ? "查询 · 输入顺序" : "查询 · 处理顺序",
    headings: s.modified ? ["查询", "区间", "左块", "右块", "t", "答案"] : ["查询", "区间", "左块", "块内 r", "答案"],
    activeColumn: ({ "left-blocks": 2, "right-order": 3, "right-blocks": 3, "time-order": 4 })[s.phase] ?? -1,
    empty: "本次输入没有查询",
    rows: queryRows.map(q => {
      const focused = s.sortFocus?.leftBlock === q.leftBlock
        && (s.sortFocus.rightBlock === null || s.sortFocus.rightBlock === q.rightBlock);
      const secondKey = s.modified ? [q.rightBlock, q.t] : [q.leftBlock % 2 ? "降序 ↓" : "升序 ↑"];
      return { cells: [`Q${q.id + 1}`, `[${q.l}, ${q.r}]`, q.leftBlock, ...secondKey, s.answers[q.id] ?? "—"],
        emphasis: s.current?.id === q.id || focused ? "current" : null };
    }),
  });
  let timeEnd = 0;
  if (withTimeline) {
    timeEnd = drawTable(stage, {
      x: sideBySide ? MARGIN + available + 18 : MARGIN, y: sideBySide ? y : orderEnd + 28,
      width: sideBySide ? textWidth - available - 18 : textWidth,
      title: `修改记录 · T=${s.T}`,
      headings: ["条目", "位置", "原改为", "交换槽", "状态"],
      rows: s.modifications.map((m, i) => ({
        cells: [`M${i + 1}`, m.p, m.color, m.stored, s.change?.index === i ? (s.phase === "apply" ? "执行" : "撤回") : i < s.T ? "已应用" : "未应用"],
        emphasis: s.change?.index === i ? "change" : null,
      })),
    });
  }
  stage.setHeight(Math.max(orderEnd, timeEnd) + 19);
}
