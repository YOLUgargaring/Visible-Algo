import { drawCell } from "../core/scenes.js";
import { startStringScene, stringStatus, drawStringStrip } from "../core/string-matching-scene.js";

const BASE = 131n, BITS = 64;
const MAX_WORDS = 8, MAX_LENGTH = 20;
const PAD = 16;
const CLASSIFICATION = {
  new: { label: "新串", role: "update" },
  repeat: { label: "重复", role: "dim" },
  collision: { label: "同哈希异串", role: "query" },
};

function* runHash({ words }) {
  const buckets = new Map(), processed = [];
  let count = 0;
  for (const [wordIndex, word] of words.entries()) {
    const h = ["0"], powers = ["1"];
    let hash = 0n, power = 1n;
    const step = (phase, note, arithmetic = null) => ({
      word, wordIndex, total: words.length, i: h.length - 1, h: h.slice(), powers: powers.slice(), arithmetic,
      processed: processed.slice(), count, bucketCount: buckets.size, phase, note, done: false, result: null,
    });
    yield step("init", `开始计算第 ${wordIndex + 1} 个字符串 ${word}，从 h[0] = 0、p[0] = 1 开始。`);
    for (let i = 0; i < word.length; i++) {
      const ascii = word.charCodeAt(i);
      const rawHash = hash * BASE + BigInt(ascii + 1);
      const rawPower = power * BASE;
      const hashCarry = Number(rawHash >> 64n), powerCarry = Number(rawPower >> 64n);
      hash = BigInt.asUintN(BITS, rawHash);
      power = BigInt.asUintN(BITS, rawPower);
      h.push(String(hash));
      powers.push(String(power));
      const wrap = hashCarry || powerCarry ? "本步发生自然溢出，写入低 64 位。" : "计算结果可直接写入 64 位。";
      yield step("prefix", `读入第 ${i + 1} 位 ${word[i]}，编码为 ${ascii} + 1 = ${ascii + 1}。${wrap}`, {
        ascii, rawHash: String(rawHash), rawPower: String(rawPower), hashCarry, powerCarry,
      });
    }

    const digest = String(hash);
    let bucket = buckets.get(digest);
    let kind = "new";
    if (bucket) {
      kind = bucket.has(word) ? "repeat" : "collision";
    } else {
      bucket = new Set();
      buckets.set(digest, bucket);
    }
    if (kind !== "repeat") {
      bucket.add(word);
      count++;
    }
    processed.push({ word, digest, kind });
    const action = {
      new: "找到新的整串哈希，记入一种。",
      repeat: "哈希命中后核对原串，确认重复。",
      collision: "哈希相同，核对后发现原串不同，仍单独计数。",
    }[kind];
    yield step("classify", `h[${word.length}] = ${digest}。${action}目前共有 ${count} 种字符串。`);
  }

  yield {
    word: "", wordIndex: null, total: words.length, i: 0, h: [], powers: [], arithmetic: null,
    processed: processed.slice(), count, bucketCount: buckets.size, phase: "complete", done: true, result: String(count),
    note: `全部字符串处理完毕，共 ${count} 种。按 P3370 的格式输出这个数。`,
  };
}

function drawTable(stage, y, headers, widths, rows) {
  const drawRow = (values, role) => {
    let x = PAD;
    for (const [i, value] of values.entries()) {
      drawCell(stage, x, y, widths[i], 27, value, role);
      x += widths[i] + 5;
    }
    y += 33;
  };
  drawRow(headers, "dim");
  for (const { values, role } of rows) drawRow(values, role);
  return y;
}

function drawPrefixLedger(stage, y, { h, powers, i }) {
  const narrow = stage.w < 405;
  const first = Math.max(0, h.length - (narrow ? 3 : 5));
  y = stringStatus(stage, y, `前缀数组 · 下标 ${first}～${i}`, { weight: 600 });
  const rows = h.slice(first).map((value, j) => {
    const index = first + j;
    return { values: [index, value, powers[index]], role: index === i ? "update" : "base" };
  });
  const room = stage.w - 2 * PAD;
  if (!narrow) {
    const numeric = (Math.min(room, 650) - 52) / 2;
    return drawTable(stage, y - 7, ["i", "h[i] · 前缀哈希", "p[i] · 131 的幂"], [42, numeric, numeric], rows);
  }
  for (const { values: [index, digest, power], role } of rows) {
    drawCell(stage, PAD, y, 28, 45, index, role);
    drawCell(stage, PAD + 33, y, room - 33, 21, `h[${index}]  ${digest}`, role);
    drawCell(stage, PAD + 33, y + 24, room - 33, 21, `p[${index}]  ${power}`, role);
    y += 51;
  }
  return y;
}

function drawClassifications(stage, y, processed) {
  const room = stage.w - 2 * PAD;
  if (stage.w >= 405) {
    const length = Math.min(room, 650);
    return drawTable(stage, y, ["字符串", "整串哈希", "处理结果"], [length * .38, length * .42 - 10, length * .2],
      processed.map(({ word, digest, kind }) => ({ values: [word, digest, CLASSIFICATION[kind].label], role: CLASSIFICATION[kind].role })));
  }
  for (const { word, digest, kind } of processed) {
    const { role, label } = CLASSIFICATION[kind];
    drawCell(stage, PAD, y, room, 23, `${word} · ${label}`, role);
    drawCell(stage, PAD, y + 27, room, 23, digest, role);
    y += 56;
  }
  return y;
}

function renderHash(frame, stage) {
  const { phase, word, wordIndex, total, i, count, bucketCount, arithmetic, processed } = frame;
  const title = phase === "complete" ? "字符串去重结果" : `第 ${wordIndex + 1} / ${total} 串 · 构建前缀哈希`;
  let y = startStringScene(stage, title, [
    ["active", "已入前缀"], ["mark", "当前字符"], ["update", "新值"], ["query", "碰撞"],
  ]);
  if (phase === "complete") {
    y = stringStatus(stage, y, `${total} 个输入 · ${bucketCount} 个不同哈希值 · ${count} 种字符串`, { weight: 600 });
    stage.setHeight(drawClassifications(stage, y - 7, processed) + 16);
    return;
  }

  y = drawStringStrip(stage, y, {
    label: "当前字符串", text: word,
    charRole: j => phase === "prefix" && j + 1 === i ? "mark" : j < i ? "active" : "base",
  });
  if (arithmetic) {
    const { ascii, rawHash, rawPower, hashCarry, powerCarry } = arithmetic;
    y = stringStatus(stage, y, `h[${i - 1}] × 131 + (${ascii} + 1) = ${rawHash}`);
    y = stringStatus(stage, y, `p[${i - 1}] × 131 = ${rawPower}`);
    if (hashCarry || powerCarry) {
      y = stringStatus(stage, y, `取低 64 位 · h 减去 ${hashCarry} × 2⁶⁴，p 减去 ${powerCarry} × 2⁶⁴`, { weight: 600, fill: "#9a510b" });
    }
  }
  if (phase === "classify") {
    const { label } = CLASSIFICATION[processed.at(-1).kind];
    y = stringStatus(stage, y, `入表核对 · ${label} · 已计 ${count} 种`, { weight: 600 });
  }
  stage.setHeight(drawPrefixLedger(stage, y, frame) + 16);
}

export default {
  id: "string-hash", name: "字符串哈希", category: "字符串", codeFile: "字符串/字符串哈希-自然溢出哈希.cpp",
  summary: "逐字符构建前缀哈希和幂表，观察无符号 64 位自然溢出，再用整串哈希为字符串去重。",
  principle: String.raw`<p>P3370 要统计不同字符串的个数，区分大小写。把每个字符串视为以 $P=131$ 为底的多项式。模板把字符的无符号字节值加一，得到 $v(c)$。字符串下标从 1 开始，空前缀的哈希为 0。</p>
<h4>逐字符递推与自然溢出</h4>
$$h[0]=0,\qquad p[0]=1$$
$$h[i]=(h[i-1]P+v(s_i))\bmod 2^{64}$$
$$p[i]=(p[i-1]P)\bmod 2^{64}$$
<p>乘以 $P$ 会把已有字符的权重整体提高一位，随后加上新字符的编码。源码用 64 位无符号整数保留低 64 位，等价于对 $2^{64}$ 取模。网页用精确整数显示乘加中间值并标出截断的位置。</p>
<h4>子串查询和原题去重</h4>
<p>预处理后可从较长前缀减掉左侧部分的贡献，常数时间取得子串哈希。下式的乘法和减法都在模 $2^{64}$ 的意义下进行。源码的删除、替换和插入查询也可通过幂表调整权重。</p>
$$H(l,r)=h[r]-h[l-1]\,p[r-l+1]$$
<p>原题用整串哈希 $h[|s|]$ 归类。源码把哈希值放入集合，哈希值相同可能是同一个串，也可能是碰撞。网页在哈希命中后进一步核对原串，使两种情况都能正确计入不同字符串的总数。</p>
<h4>时间与空间</h4>
<p>长度为 $m$ 的字符串预处理用 $O(m)$ 时间和空间，单次区间哈希或单点编辑后的哈希用 $O(1)$。令 $L$ 为总字符数、$N$ 为字符串数、$M$ 为最长串长度。源码逐串更新哈希集合，期望总时间为 $O(L+N)$，哈希集合操作最坏可使时间达到 $O(L+N^2)$。空间上限为 $O(M+N)$，包含当前串的两张表和整串哈希集合。</p>`,
  boundsNote: `演示题目 <a href="https://www.luogu.com.cn/problem/P3370" target="_blank" rel="noopener noreferrer">洛谷 P3370 · 字符串哈希</a>。每行一个串，自动统计行数。教学样例含两个 64 位哈希相同的不同字符串。`,
  inputs: [
    { type: "textarea", id: "words", label: "字符串（每行一个）", rows: 5, value: "Algo2026Hash\nAlgo2026Hash\nalgo2026Hash\nVA42",
      hint: `1～${MAX_WORDS} 行，每串 1～${MAX_LENGTH} 个英文字母或数字，区分大小写。` },
  ],
  problems: [
    { name: "洛谷 P3370 · 字符串哈希", url: "https://www.luogu.com.cn/problem/P3370", submissionUrl: "https://www.luogu.com.cn/record/311949477", tpl: true,
      desc: "演示原题。逐步构建前缀哈希，使用整串哈希对输入归类并统计不同字符串的个数。" },
    { name: "洛谷 P4503 · 企鹅 QQ", url: "https://www.luogu.com.cn/problem/P4503", submissionUrl: "https://www.luogu.com.cn/record/311915675", tpl: false,
      desc: "对每个位置计算删除该字符后的哈希，在同一删除位置内将等值结果分组，统计恰好一位不同的串对。" },
    { name: "洛谷 P4407 · 电子字典", url: "https://www.luogu.com.cn/problem/P4407", submissionUrl: "https://www.luogu.com.cn/record/311948867", tpl: false,
      desc: "枚举插入、删除、替换一次后得到的候选并去重，再查询字典哈希表，统计编辑距离为 1 的单词。" },
    { name: "洛谷 P3501 · ANT-Antisymmetry", url: "https://www.luogu.com.cn/problem/P3501", submissionUrl: "https://www.luogu.com.cn/record/311899875", tpl: false,
      desc: "预处理原串与逐位取反后逆序的串。枚举偶数长度的中心，二分最大反对称半径，用子串哈希核对两侧。" },
  ],
  recommended: [],
  parse(raw) {
    const words = String(raw.words ?? "").split(/\r?\n/).map(word => word.trim()).filter(Boolean);
    if (!words.length || words.length > MAX_WORDS) return { ok: false, error: `请输入 1～${MAX_WORDS} 行字符串。` };
    for (const [i, word] of words.entries()) {
      if (!/^[A-Za-z0-9]+$/.test(word) || word.length > MAX_LENGTH) {
        return { ok: false, error: `第 ${i + 1} 个字符串应由 1～${MAX_LENGTH} 个英文字母或数字组成。` };
      }
    }
    return { ok: true, value: { words } };
  },
  run: runHash,
  render: renderHash,
  teachingExample() { return { words: "2000X000Lq\n0aXm0bMD00\n2000X000Lq" }; },
  randomExample() {
    const letters = "ABab019";
    const word = Array.from({ length: 9 + Math.floor(Math.random() * 5) }, () =>
      letters[Math.floor(Math.random() * letters.length)]).join("");
    return { words: [word, word + "a", word, word.slice(1)].join("\n") };
  },
};
