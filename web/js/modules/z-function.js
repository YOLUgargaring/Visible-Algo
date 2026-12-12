import {
  TEXT_LIMIT, PATTERN_LIMIT, parseStringPair, randomStringPair,
  startStringScene, stringStatus, drawStringStrip,
} from "../core/string-matching-scene.js";

function boxLabel({ l, r }) {
  return l > r ? "空盒" : `[${l + 1}, ${r + 1}]`;
}

function xorWeight(values) {
  return values.reduce((weight, value, i) => weight ^ (BigInt(i + 1) * BigInt(value + 1)), 0n).toString();
}

function* runExKmp({ text, pattern }) {
  const z = Array(pattern.length).fill(null), lcp = Array(text.length).fill(null);
  const step = (pass, phase, note, {
    index = null, box = null, length = 0, reference = null, overlap = 0,
    comparison = null, written = null, weights = null, result = null,
  } = {}) => ({
    text, pattern, z: z.slice(), lcp: lcp.slice(),
    pass, phase, index, box, length, reference, overlap, comparison, written, weights,
    note, done: result !== null, result,
  });

  function* scan(target, pass, start, values, box) {
    const self = pass === "z";
    const targetName = self ? "b" : "a";
    for (let index = start; index < target.length; index++) {
      const entry = `${pass}[${index + 1}]`;
      const overlap = Math.max(0, box.r - index + 1);
      const reference = overlap > 0 ? index - box.l : null;
      const copy = reference !== null && z[reference] < overlap;
      let length = copy ? z[reference] : overlap;
      if (copy) {
        yield step(pass, "copy",
          `盒内对应的 z[${reference + 1}] = ${length} 小于盒内余量 ${overlap}，失配点仍在盒内，可以直接得到 ${entry}。`,
          { index, box, length, reference, overlap });
      } else {
        yield step(pass, "seed", reference === null
          ? `位置 ${index + 1} 在盒外，从长度 0 开始比较。`
          : `z[${reference + 1}] 至少为 ${overlap}。先确认盒内的 ${overlap} 位，再从盒的右侧继续比较。`,
          { index, box, length, reference, overlap });
        while (length < pattern.length && index + length < target.length) {
          const at = index + length;
          const equal = target[at] === pattern[length];
          yield step(pass, "compare", equal
            ? `b[${length + 1}] 与 ${targetName}[${at + 1}] 相同，匹配可延长至 ${length + 1}。`
            : `b[${length + 1}] 与 ${targetName}[${at + 1}] 不同，当前的最长公共前缀长度为 ${length}。`,
            { index, box, length, comparison: { target: self ? "pattern" : "text", at, prefix: length, equal } });
          if (!equal) break;
          length++;
        }
      }

      values[index] = length;
      const end = index + length - 1;
      const previous = box;
      if (end > box.r) box = { l: index, r: end };
      let change = "保留当前 Z-box。";
      if (box !== previous) {
        change = length > 0 ? `右端推进，Z-box 更新为 ${boxLabel(box)}。` : "该位置匹配长度为 0，右端推进到当前位置前一位，此时盒为空。";
      }
      yield step(pass, "write", `写入 ${entry} = ${length}。${change}`, { index, box, length, written: index });
    }
  }

  z[0] = pattern.length;
  const firstBox = { l: 0, r: 0 };
  yield step("z", "z-start", `b 与自身的最长公共前缀就是整个 b，故 z[1] = ${pattern.length}。从 b 的第二位开始维护 Z-box。`,
    { index: 0, box: firstBox, length: pattern.length, written: 0 });
  yield* scan(pattern, "z", 1, z, firstBox);

  const emptyBox = { l: 0, r: -1 };
  yield step("lcp", "lcp-start", "现在扫描 a 的每个后缀。重新从空盒开始，盒内位置依然查 b 的 z 数组。",
    { index: 0, box: emptyBox });
  yield* scan(text, "lcp", 0, lcp, emptyBox);

  const weights = { z: xorWeight(z), lcp: xorWeight(lcp) };
  yield step("result", "complete", "两个数组已完成。按题意对每个位置的 i × (值 + 1) 异或归约，先输出 z 的权值，再输出 lcp 的权值。",
    { weights, result: `${weights.z}\n${weights.lcp}` });
}

function renderExKmp(frame, stage) {
  const { pass, text, pattern, z, lcp, box, index, length, reference, overlap, comparison, written, weights } = frame;
  const self = pass === "z";
  const title = self ? "阶段 1 · b 的 Z 函数" : pass === "lcp" ? "阶段 2 · a 的后缀与 b 的 LCP" : "Z 函数与跨串 LCP";
  let y = startStringScene(stage, title, [
    ["active", "已匹配"], ["mark", "比较"], ["query", "盒／来源"], ["update", "写入"],
  ]);
  if (frame.phase === "z-start") {
    y = stringStatus(stage, y, `整串与自身相同 · z[1] = ${pattern.length}`, { weight: 600 });
  } else if (box) {
    y = stringStatus(stage, y, `Z-box ${boxLabel(box)} · 处理 ${pass}[${index + 1}] · 当前匹配长度 ${length}`);
  }
  if (reference !== null) {
    const action = frame.phase === "copy" ? "直接复制" : `先取 ${overlap}，从盒外延长`;
    y = stringStatus(stage, y, `复用 z[${reference + 1}] = ${z[reference]} · 盒内余量 ${overlap} · ${action}`, { weight: 600 });
  }
  if (comparison) {
    const { at, prefix, equal } = comparison;
    y = stringStatus(stage, y, `b[${prefix + 1}] = ${pattern[prefix]}，${self ? "b" : "a"}[${at + 1}] = ${(self ? pattern : text)[at]} · ${equal ? "相同" : "不同"}`,
      { weight: 600 });
  }
  if (weights) {
    y = stringStatus(stage, y, `z 权值 = ${weights.z} · lcp 权值 = ${weights.lcp}`, { weight: 600 });
  }
  const targetRole = i => {
    if (i >= index && i < index + length) return "active";
    if (box && i >= box.l && i <= box.r) return "query";
    return "base";
  };
  y = drawStringStrip(stage, y + 5, {
    label: "参考串 b · 下行为 z", text: pattern, values: z,
    charRole(i) {
      if (comparison && (i === comparison.prefix || (self && i === comparison.at))) return "mark";
      if (i < length) return "active";
      return self ? targetRole(i) : "base";
    },
    valueRole: i => self && i === written ? "update" : i === reference ? "query" : z[i] === null ? "dim" : "base",
  });
  if (!self) {
    y = drawStringStrip(stage, y, {
      label: "被扫描串 a · 下行为 lcp", text, values: lcp,
      charRole: i => comparison?.at === i ? "mark" : targetRole(i),
      valueRole: i => i === written ? "update" : lcp[i] === null ? "dim" : "base",
    });
  }
  stage.setHeight(y);
}

export default {
  id: "z-function", name: "Z函数-扩展KMP", category: "字符串", codeFile: "字符串/Z函数扩展KMP.cpp",
  summary: "用 Z-box 求参考串的 Z 函数，再复用 Z 数组求它与另一字符串各后缀的最长公共前缀。",
  principle: String.raw`<p>P5410 给出两个小写字母串 $a,b$。设 $n=|a|$、$m=|b|$，下标从 1 开始。$\mathrm{LCP}$ 指两个字符串的最长公共前缀长度。</p>
$$z[i]=\mathrm{LCP}(b,b[i\ldots m])$$
$$\mathrm{lcp}[i]=\mathrm{LCP}(b,a[i\ldots n])$$
<h4>计算参考串的 Z 函数</h4>
<p>按照本题约定，$z[1]=m$。从第二位开始计算，维护已处理位置所达到的最右匹配盒 $[L,R]$。若盒非空，盒内字符正好等于 $b$ 的长度为 $R-L+1$ 的前缀。若待求位置 $i$ 在盒内，令 $k=i-L+1$ 指向盒对应的前缀位置，$d=R-i+1$ 为盒中剩余长度。</p>
<ul>
<li>$z[k]&lt;d$ 时，$z[k]$ 后的首个失配仍落在盒内，可直接写入 $z[i]=z[k]$。</li>
<li>$z[k]\ge d$ 时，只能确认盒内的 $d$ 位，从盒的右侧继续比较。若 $i$ 在盒外，初始匹配长度为 0。</li>
</ul>
<p>比较结束后，若匹配的右端 $i+z[i]-1$ 超过 $R$，就用这段匹配更新盒。</p>
<h4>扩展到另一字符串</h4>
<p>清空盒后扫描 $a$。此时 $[L,R]$ 位于 $a$，但它仍等于 $b$ 的一段前缀，所以盒内对照继续读 $b$ 的 $z[k]$。从边界继续时则比较 $a$ 的后缀和 $b$ 的前缀。每轮写入 $\mathrm{lcp}[i]$ 并按同一规则维护右端。P5410 按顺序输出两个数组各自的权值，符号 $\bigoplus$ 表示逐项异或。</p>
$$W(v)=\bigoplus_{i=1}^{|v|} i\cdot(v[i]+1)$$
<h4>时间与空间</h4>
<p>盒内已知部分用常数时间复用。每个位置最多产生一次失败的显式比较，成功的显式比较都发生在旧右端之外，推动新右端前进。两轮分别花 $O(m)$、$O(n)$ 时间，计算权值也只需各扫描一次数组。两个数组和输入合计占 $O(n+m)$ 空间。</p>`,
  boundsNote: `演示题目 <a href="https://www.luogu.com.cn/problem/P5410" target="_blank" rel="noopener noreferrer">洛谷 P5410 · 扩展 KMP/exKMP（Z 函数）</a>。先输入 a，再输入参考串 b。图中位置从 1 开始，展示完整 z 和 lcp 数组，输出区按题意给出两行异或权值。`,
  inputs: [
    { type: "text", id: "text", label: "被扫描串 a", value: "zaabcaabaaabcaabxaaaz", hint: `1～${TEXT_LIMIT} 个小写英文字母。` },
    { type: "text", id: "pattern", label: "参考串 b", value: "aabcaabxaaaz", hint: `1～${PATTERN_LIMIT} 个小写英文字母。` },
  ],
  problems: [
    { name: "洛谷 P5410 · 扩展 KMP/exKMP（Z 函数）", url: "https://www.luogu.com.cn/problem/P5410", submissionUrl: "https://www.luogu.com.cn/record/312306167", tpl: true,
      desc: "演示原题。计算 b 的 Z 数组与 b 对 a 每个后缀的 LCP，再分别计算异或权值。" },
    { name: "Codeforces CF126B · Password", url: "https://codeforces.com/problemset/problem/126/B", submissionUrl: "https://codeforces.com/contest/126/submission/399902748", tpl: false,
      desc: "用 Z 数组筛出同时为前缀和后缀的长度，再找一次严格位于串内的相同子串，取最长解。" },
  ],
  recommended: [],
  parse(raw) { return parseStringPair(raw, { alphabet: /^[a-z]+$/, letters: "小写英文字母", textLabel: "被扫描串 a", patternLabel: "参考串 b" }); },
  run: runExKmp,
  render: renderExKmp,
  teachingExample() { return { text: "aaaabaa", pattern: "aaaaa" }; },
  randomExample() { return randomStringPair("abc"); },
};
