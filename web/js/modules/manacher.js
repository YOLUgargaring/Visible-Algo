import { startStringScene, stringStatus, drawStringStrip } from "../core/string-matching-scene.js";

const MAX_LENGTH = 20;

function* runManacher({ text }) {
  let transformed = "#", p = [];
  let i = null, center = 0, right = 0, radius = 0;
  let best = { center: 0, start: 0, length: 0, text: "" };
  const step = (phase, note, {
    sourceIndex = null, mirror = null, comparison = null, previousRight = null, result = null,
  } = {}) => ({
    text, transformed, p: p.slice(), i, center, right, radius, best,
    sourceIndex, mirror, comparison, previousRight, phase, note, done: result !== null, result,
  });

  yield step("prepare", "先放一个 #，然后依次追加原字符与 #。这样字符中心和字符之间的中心都能用同一套规则处理。");
  for (const [sourceIndex, ch] of [...text].entries()) {
    transformed += ch + "#";
    yield step("transform", `读入原串第 ${sourceIndex + 1} 位 ${ch}，追加 ${ch}#。`, { sourceIndex });
  }

  p = Array(transformed.length).fill(null);
  p[0] = p[p.length - 1] = 0;
  yield step("scan-start", "转换完成。首尾两个 # 的半径为 0，从下标 1 开始逐个计算中心的半径。");

  for (i = 1; i < transformed.length - 1; i++) {
    radius = 0;
    if (i <= right) {
      const mirror = 2 * center - i;
      const limit = right - i;
      radius = Math.min(limit, p[mirror]);
      yield step("seed", `以中心 C = ${center} 找到镜像 j = ${mirror}。p[j] = ${p[mirror]}，距右界还有 ${limit} 位，先确认半径 ${radius}。`, { mirror });
    } else {
      yield step("seed", `中心 i = ${i} 在最右回文之外，从半径 0 开始。`);
    }
    let stop = "已到转换串的边界。";
    while (i - radius - 1 >= 0 && i + radius + 1 < transformed.length) {
      const left = i - radius - 1, nextRight = i + radius + 1;
      const equal = transformed[left] === transformed[nextRight];
      yield step("compare", equal
        ? `t[${left}] 与 t[${nextRight}] 相同，半径可以增至 ${radius + 1}。`
        : `t[${left}] 与 t[${nextRight}] 不同，停止扩展。`,
        { comparison: { left, right: nextRight, equal } });
      if (!equal) {
        stop = "外侧两个字符失配。";
        break;
      }
      radius++;
    }

    p[i] = radius;
    const previousRight = right;
    if (i + radius > right) {
      center = i;
      right = i + radius;
    }
    const newBest = radius > best.length;
    if (newBest) {
      const start = Math.floor((i - radius) / 2);
      best = { center: i, start, length: radius, text: text.slice(start, start + radius) };
    }
    const boundary = right > previousRight ? `右界由 ${previousRight} 推进到 ${right}，中心改为 ${center}。` : "";
    const record = newBest ? `最长回文更新为 ${best.text}，长度 ${best.length}。` : "";
    yield step("write", `${stop}写入 p[${i}] = ${radius}。${boundary}${record}`, { previousRight });
  }
  i = null;
  radius = 0;
  yield step("complete", `最长回文为 ${best.text}，长度 ${best.length}。按 P3805 的格式输出长度。`, { result: String(best.length) });
}

function renderManacher(frame, stage) {
  const { text, transformed, phase, p, i, center, right, radius, best, sourceIndex, mirror, comparison, previousRight } = frame;
  const preparing = p.length === 0;
  const complete = phase === "complete";
  const title = preparing ? "阶段 1 · 插入分隔符 #" : complete ? "最长回文结果" : "阶段 2 · 维护 p 数组";
  let y = startStringScene(stage, title, [
    ["active", "已匹配"], ["mark", "比较位"], ["query", "镜像／最右回文"], ["update", "写入"],
  ]);
  if (preparing || complete) {
    const highlight = j => j >= best.start && j < best.start + best.length;
    y = drawStringStrip(stage, y, {
      label: "原串 s · 位置从 1 开始", text,
      charRole: j => complete && highlight(j) ? "update" : j === sourceIndex ? "mark" : "base",
    });
  }
  if (preparing) {
    y = drawStringStrip(stage, y, {
      label: "转换串 t · 下标从 0 开始", text: transformed, indexBase: 0,
      charRole: j => sourceIndex !== null && j >= transformed.length - 2 ? "update" : "base",
    });
    stage.setHeight(y);
    return;
  }

  const boxLeft = center - p[center];
  if (!complete) {
    const movement = previousRight !== null && right > previousRight ? ` · 右界 ${previousRight} → ${right}` : "";
    y = stringStatus(stage, y, `最右回文 [${boxLeft}, ${right}] · C = ${center} · R = ${right}${movement}`);
    if (i !== null) y = stringStatus(stage, y, `中心 i = ${i} · 当前半径 ${radius}`);
    if (mirror !== null) {
      y = stringStatus(stage, y, `镜像 j = ${mirror} · min(p[${mirror}] = ${p[mirror]}, R − i = ${right - i}) = ${radius}`, { weight: 600 });
    }
    if (comparison) {
      const { left, right, equal } = comparison;
      y = stringStatus(stage, y, `t[${left}] = ${transformed[left]}，t[${right}] = ${transformed[right]} · ${equal ? "相同" : "不同"}`, { weight: 600 });
    }
  }
  y = drawStringStrip(stage, y + 3, {
    label: "转换串 t · 下行为 p · 下标从 0 开始",
    text: transformed,
    values: p.map((value, j) => j === i ? radius : value),
    indexBase: 0,
    charRole(j) {
      if (complete) return Math.abs(j - best.center) <= best.length ? "update" : "base";
      if (j === i || j === comparison?.left || j === comparison?.right) return "mark";
      if (j === mirror || j === right) return "query";
      if (i !== null && Math.abs(j - i) <= radius) return "active";
      return j >= boxLeft && j <= right ? "query" : "base";
    },
    valueRole(j) {
      if (j === i) return phase === "write" ? "update" : "mark";
      if (j === mirror) return "query";
      if (complete && j === best.center) return "update";
      return p[j] === null ? "dim" : "base";
    },
  });
  if (best.length) {
    y = stringStatus(stage, y, `最长回文 ${best.text} · 原串位置 [${best.start + 1}, ${best.start + best.length}] · 长度 ${best.length}`, { weight: 600 });
  }
  stage.setHeight(y + 12);
}

export default {
  id: "manacher", name: "Manacher算法", category: "字符串", codeFile: "字符串/Manacher算法求最长回文子串.cpp",
  summary: "插入分隔符统一奇偶中心，利用最右回文的镜像复用半径，求出最长回文子串。",
  principle: String.raw`<p>P3805 给定一个小写字母串，要求输出最长回文子串的长度。在两端和每两个字符之间插入 <code>#</code>，得到 $t$。原串的奇数长度回文以字符为中心，偶数长度回文以两个字符之间的 <code>#</code> 为中心。</p>
<h4>用最右回文初始化 p 数组</h4>
<p>沿用源码，从 0 开始给转换串编号。$p[i]$ 是以 $i$ 为中心、往任一侧最多扩展的步数，中心本身不计入。已经处理的回文中，保存右端最靠右的一段，其中心为 $C$，右端为 $R=C+p[C]$。</p>
<p>若 $i\le R$，由对称性找到 $j=2C-i$。镜像位置的半径可复用到右边界为止。若 $i&gt;R$，直接从 0 开始。</p>
$$p[i]\gets\min(p[j],R-i)$$
<h4>扩展、更新与还原</h4>
<p>从当前半径的外侧开始，比较 $t[i-p[i]-1]$ 与 $t[i+p[i]+1]$，字符相同便把半径加一，直到失配或遇到边界。若 $i+p[i]&gt;R$，用当前回文更新 $C$ 和 $R$。</p>
<p>扩展结束时回文的两端落在分隔符上，转换串的最大半径就是对应的原串回文长度。设最优中心和半径为 $c,p[c]$，则原串中从 0 开始的起点为 $\lfloor(c-p[c])/2\rfloor$。同长时模板保留先遇到的中心。画面同时给出子串和原串位置，原题输出长度。</p>
<h4>时间与空间</h4>
<p>镜像长度严格短于 $R-i$ 时，下一对字符仍在已知回文内，且由对称性可知会失配。其余成功的显式比较都推进了已知的最右端点，每个中心最多再产生一次失败比较。转换串长度为 $2n+1$，构建、扫描均为 $O(n)$，转换串和 $p$ 数组合计占 $O(n)$ 空间。</p>`,
  boundsNote: `演示题目 <a href="https://www.luogu.com.cn/problem/P3805" target="_blank" rel="noopener noreferrer">洛谷 P3805 · Manacher</a>。原串位置从 1 开始，转换串下标沿用源码，从 0 开始。`,
  inputs: [
    { type: "text", id: "text", label: "原串 s", value: "xabacabayabccbaz", hint: `1～${MAX_LENGTH} 个小写英文字母。` },
  ],
  problems: [
    { name: "洛谷 P3805 · Manacher", url: "https://www.luogu.com.cn/problem/P3805", submissionUrl: "https://www.luogu.com.cn/record/311871092", tpl: true,
      desc: "演示原题。计算各中心的 p 值，输出最长回文子串长度。" },
    { name: "Codeforces CF1326D2 · Prefix-Suffix Palindrome (Hard version)", url: "https://codeforces.com/problemset/problem/1326/D2", submissionUrl: "https://codeforces.com/contest/1326/submission/399688073", tpl: false,
      desc: "先保留两侧配对的相同字符，再用半径找剩余段中最长的回文前缀或后缀。" },
    { name: "洛谷 P3501 · ANT-Antisymmetry", url: "https://www.luogu.com.cn/problem/P3501", submissionUrl: "https://www.luogu.com.cn/record/311866251", tpl: false,
      desc: "用下标奇偶性翻转相应二进制位，把偶长反对称转为回文，再累加分隔符中心的 p 值除以 2。" },
  ],
  recommended: [],
  parse(raw) {
    const text = String(raw.text ?? "").trim();
    if (!/^[a-z]+$/.test(text) || text.length > MAX_LENGTH) return { ok: false, error: `请输入 1～${MAX_LENGTH} 个小写英文字母。` };
    return { ok: true, value: { text } };
  },
  run: runManacher,
  render: renderManacher,
  teachingExample() { return { text: "zabccbay" }; },
  randomExample() {
    const word = length => Array.from({ length }, () => "abcd"[Math.floor(Math.random() * 4)]).join("");
    const half = word(2 + Math.floor(Math.random() * 3));
    const middle = Math.random() < .5 ? "" : word(1);
    return { text: word(2) + half + middle + [...half].reverse().join("") + word(3) };
  },
};
