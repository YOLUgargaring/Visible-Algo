import { drawCell, drawWrappedText, el, ROLE_COLORS } from "./scenes.js";

export const TEXT_LIMIT = 32;
export const PATTERN_LIMIT = 16;

export function parseStringPair(raw, { alphabet, letters, textLabel, patternLabel }) {
  const text = String(raw.text ?? "").trim();
  const pattern = String(raw.pattern ?? "").trim();
  for (const [value, limit, label] of [[text, TEXT_LIMIT, textLabel], [pattern, PATTERN_LIMIT, patternLabel]]) {
    if (!alphabet.test(value) || value.length > limit) {
      return { ok: false, error: `${label}请输入 1～${limit} 个${letters}，中间不要留空格。` };
    }
  }
  return { ok: true, value: { text, pattern } };
}

export function randomStringPair(letters) {
  const pick = n => Math.floor(Math.random() * n);
  const word = length => Array.from({ length }, () => letters[pick(letters.length)]).join("");
  const fragment = word(2 + pick(3));
  const pattern = fragment.repeat(2) + word(1 + pick(2));
  return { text: word(2 + pick(4)) + fragment + pattern + word(2 + pick(4)) + fragment, pattern };
}

const PAD = 16;

export function startStringScene(stage, title, legend) {
  stage.clear();
  const measured = stage.container?.clientWidth;
  stage.setWidth(Math.min(860, measured > 0 ? Math.max(300, measured) : 860));
  stage.caption(title);
  let x = PAD;
  for (const [role, label] of legend) {
    const color = ROLE_COLORS[role];
    el("rect", { x, y: 39, width: 9, height: 9, rx: 2, fill: color.fill, stroke: color.stroke }, stage.root);
    el("text", { x: x + 14, y: 48, fill: color.text, "font-size": 12 }, stage.root).textContent = label;
    x += 24 + label.length * 12;
  }
  return 73;
}

export function stringStatus(stage, y, label, { weight = 400, fill = "#334155" } = {}) {
  const { height } = drawWrappedText(stage, label, PAD, y, {
    maxWidth: stage.w - 2 * PAD, baseSize: 13, lineHeight: 19, fill, weight, conservative: true,
  });
  return y + height;
}

// 每组包含下标、字符和可选的数组值，换行时始终保留这三者的对齐。
export function drawStringStrip(stage, y, { label, text, values = null, indexBase = 1, charRole, valueRole }) {
  el("text", { x: PAD, y, fill: "#334155", "font-size": 13, "font-weight": 600 }, stage.root).textContent = label;
  const width = 32, gap = 5, startY = y + 23;
  const columns = Math.max(1, Math.floor((stage.w - PAD * 2 + gap) / (width + gap)));
  const rowH = values ? 77 : 49;
  for (let i = 0; i < text.length; i++) {
    const x = PAD + i % columns * (width + gap);
    const top = startY + Math.floor(i / columns) * rowH;
    drawCell(stage, x, top, width, 26, text[i], charRole(i), i + indexBase);
    if (values) {
      drawCell(stage, x, top + 31, width, 25, values[i] ?? "—", valueRole(i));
    }
  }
  return startY + Math.ceil(text.length / columns) * rowH;
}
