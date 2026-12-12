import { drawChipRow } from "../core/scenes.js";
import {
  TEXT_LIMIT, PATTERN_LIMIT, parseStringPair, randomStringPair,
  startStringScene, stringStatus, drawStringStrip,
} from "../core/string-matching-scene.js";

function* runKmp({ text, pattern }) {
  const border = Array(pattern.length).fill(null);
  const matches = [];
  let pass = "border", index = 1, length = 0;
  const step = (phase, note, {
    reference = null, comparison = null, written = null, result = null,
  } = {}) => ({
    text, pattern, border: border.slice(), matches: matches.slice(),
    pass, phase, index, length, reference, comparison, written, note, done: result !== null, result,
  });

  border[0] = 0;
  yield step("border-start", "长度为 1 的前缀只有空 border，写入 border[1] = 0。", { written: 0 });
  while (index < pattern.length) {
    const equal = pattern[index] === pattern[length];
    yield step("border-compare",
      `求 border[${index + 1}]，尝试把长度 ${length} 的 border 延长一位。`,
      { comparison: { target: "pattern", at: index, prefix: length, equal } });
    if (!equal && length > 0) {
      const reference = length - 1;
      length = border[reference];
      yield step("border-fallback",
        `两个字符不同。用 border[${reference + 1}] = ${length} 换成较短的候选，仍处理 t[${index + 1}]。`, { reference });
      continue;
    }
    if (equal) length++;
    const written = index;
    border[index++] = length;
    yield step("border-write", equal
      ? `字符相同，成功延长并写入 border[${written + 1}] = ${length}。`
      : `空 border 也无法延长，写入 border[${written + 1}] = 0。`, { written });
  }

  pass = "match";
  index = 0;
  length = 0;
  yield step("scan-start", "border 数组已完成。从主串第一位开始，复用模式串的 border 处理失配。");
  while (index < text.length) {
    const equal = text[index] === pattern[length];
    yield step("scan-compare", `已匹配 ${length} 个字符，比较主串的当前位置与模式串的下一位。`,
      { comparison: { target: "text", at: index, prefix: length, equal } });
    if (equal) {
      index++;
      length++;
      if (length === pattern.length) {
        const start = index - length + 1;
        matches.push(start);
        yield step("hit", `完整匹配覆盖主串 [${start}, ${index}]，记录起点 ${start}。`);
        const reference = length - 1;
        length = border[reference];
        yield step("overlap", `复用完整模式串的 border，保留 ${length} 个字符，继续寻找可能重叠的匹配。`, { reference });
      } else {
        yield step("scan-advance", `字符相同，已匹配长度增至 ${length}，主串指针前移一位。`);
      }
    } else if (length > 0) {
      const reference = length - 1;
      length = border[reference];
      yield step("scan-fallback", `失配后保留长度 ${length} 的公共部分，主串仍停在 s[${index + 1}] 重试。`, { reference });
    } else {
      index++;
      yield step("scan-skip", "已匹配长度为 0，跳过当前主串字符。");
    }
  }

  pass = "result";
  index = null;
  length = 0;
  yield step("complete", `共找到 ${matches.length} 处匹配。输出起点各占一行，末行是模式串的 border 数组。`,
    { result: [...matches, border.join(" ")].join("\n") });
}

function renderKmp(frame, stage) {
  const { text, pattern, border, matches, pass, index, length, comparison, reference, written } = frame;
  const building = pass === "border";
  const title = building ? "阶段 1 · 构建 border" : pass === "match" ? "阶段 2 · 单模式匹配" : "匹配结果";
  let y = startStringScene(stage, title, [
    ["active", "已匹配"], ["mark", "比较"], ["query", "回退来源"], ["update", "写入／命中"],
  ]);
  if (comparison) {
    const main = comparison.target === "text";
    const { at, prefix, equal } = comparison;
    y = stringStatus(stage, y, `${main ? "s" : "t"}[${at + 1}] = ${(main ? text : pattern)[at]}，t[${prefix + 1}] = ${pattern[prefix]} · ${equal ? "相同" : "不同"}`, { weight: 600 });
  } else if (reference !== null) {
    y = stringStatus(stage, y, `指针不动 · border[${reference + 1}] = ${length} · 匹配长度 ${reference + 1} → ${length}`, { weight: 600 });
  } else if (index !== null) {
    const end = building ? pattern.length : text.length;
    const cursor = index < end ? `下一位 ${building ? "t" : "s"}[${index + 1}]` : "已扫描到串末尾";
    y = stringStatus(stage, y, `${cursor} · 当前匹配长度 ${length}`);
  }
  y = drawStringStrip(stage, y + 5, {
    label: "模式串 t · 下行为 border", text: pattern, values: border,
    charRole(i) {
      if (comparison && (i === comparison.prefix || (building && i === comparison.at))) return "mark";
      if (frame.phase === "hit") return "update";
      if (i < length || (building && i >= index - length && i < index)) return "active";
      return "base";
    },
    valueRole: i => i === written ? "update" : i === reference ? "query" : border[i] === null ? "dim" : "base",
  });
  if (!building) {
    y = drawStringStrip(stage, y, {
      label: "主串 s", text,
      charRole(i) {
        if (comparison?.at === i) return "mark";
        if (frame.phase !== "hit" && i >= index - length && i < index) return "active";
        if (matches.some(start => i >= start - 1 && i < start - 1 + pattern.length)) return "update";
        return "base";
      },
    });
    y = stringStatus(stage, y, matches.length ? "匹配起点（从 1 开始）" : "匹配起点 · 暂无", { weight: 600 });
    y += drawChipRow(stage, {
      items: matches, x: 16, y: y - 8, rightPad: 16, chipW: 33, gap: 5,
      label: start => String(start), active: start => frame.phase === "hit" && start === matches.at(-1),
    }).height;
  }
  stage.setHeight(y + 12);
}

export default {
  id: "kmp", name: "前缀函数-KMP", category: "字符串", codeFile: "字符串/前缀函数KMP.cpp",
  summary: "先构建模式串的最长相等真前后缀，再用 border 回退继续匹配主串，并保留重叠命中。",
  principle: String.raw`<p>给定主串 $s$ 和模式串 $t$，P3375 要求找出 $t$ 在 $s$ 中的全部出现位置，并输出 $t$ 的前缀函数。以下下标从 1 开始。</p>
<h4>如何构建 border</h4>
<p>$\mathrm{border}[i]$ 是 $t[1\ldots i]$ 的最长相等<strong>真前缀与真后缀</strong>的长度。真前后缀不能取整个串，所以 $\mathrm{border}[1]=0$。处理第 $i$ 位时，先用上一位的 border 长度 $j$，比较 $t[i]$ 与 $t[j+1]$。相同就把长度扩展为 $j+1$。</p>
<p>如果失配，能延长的更短候选也必须是这段已匹配前缀的后缀。于是沿 $j\gets\mathrm{border}[j]$ 找次长候选，保持 $i$ 不动。直到比较成功，或者 $j=0$ 时仍失配并写入 0。C++ 使用从 0 开始的下标，对应的回退读取 <code>border[j-1]</code>。</p>
<h4>利用 border 扫描主串</h4>
<p>保持 $t$ 的前 $j$ 位等于主串已扫描部分的长度为 $j$ 的后缀。比较主串下一位和 $t[j+1]$。失配时沿同一条 border 链缩短 $j$，主串指针留在原位。匹配满 $m=|t|$ 位后，记录位置 $i-m+1$（$i$ 是命中的末位），再令 $j=\mathrm{border}[m]$，使重叠出现也能被找出。</p>
<h4>时间与空间</h4>
<p>每次成功比较让 $j$ 至多增加 1，每次非零回退都让 $j$ 严格变小。建表的总增量至多 $m$，扫描的总增量至多 $n=|s|$，所以构建与匹配分别用 $O(m)$ 和 $O(n)$ 时间。border 表用 $O(m)$ 空间，若保存全部 $k$ 个命中位置，需另计 $O(k)$。C++ 构造时复制两串并为命中预留 $n$ 个位置，实际存储上界为 $O(n+m)$。</p>`,
  boundsNote: `演示题目 <a href="https://www.luogu.com.cn/problem/P3375" target="_blank" rel="noopener noreferrer">洛谷 P3375 · KMP</a>。分别输入主串和模式串，图中位置从 1 开始。每个匹配起点独占一行，末行输出 border 数组。`,
  inputs: [
    { type: "text", id: "text", label: "主串 s", value: "ABABABACABABACABA", hint: `1～${TEXT_LIMIT} 个大写英文字母。` },
    { type: "text", id: "pattern", label: "模式串 t", value: "ABABACA", hint: `1～${PATTERN_LIMIT} 个大写英文字母。` },
  ],
  problems: [
    { name: "洛谷 P3375 · KMP", url: "https://www.luogu.com.cn/problem/P3375", submissionUrl: "https://www.luogu.com.cn/record/312306122", tpl: true,
      desc: "演示原题。构建模式串的 border，输出所有出现位置和 border 数组。" },
    { name: "洛谷 P4391 · Radio Transmission", url: "https://www.luogu.com.cn/problem/P4391", submissionUrl: "https://www.luogu.com.cn/record/312249776", tpl: false,
      desc: "设串长为 m，使用 m−border[m] 求最短周期，最后一轮重复可以截断。" },
  ],
  recommended: [],
  parse(raw) { return parseStringPair(raw, { alphabet: /^[A-Z]+$/, letters: "大写英文字母", textLabel: "主串 s", patternLabel: "模式串 t" }); },
  run: runKmp,
  render: renderKmp,
  teachingExample() { return { text: "ABABABA", pattern: "ABA" }; },
  randomExample() { return randomStringPair("ABC"); },
};
