import { MO_LIMITS, parseMoInput, randomMoValues, runMo } from "../core/mo.js";
import { renderMo } from "../core/mo-scene.js";

const initial = "1 2 2 3 1 4 3 2 4 1 3 2";
const queries = "5 8\n1 9\n4 10\n2 5\n6 10\n3 4";

export default {
  id: "mo-normal", name: "普通莫队", category: "杂项", codeFile: "杂项与其它算法思想/普通莫队.cpp",
  summary: "离线重排区间查询，复用相邻窗口的频次，逐步求出每段的频次平方和。",
  principle: String.raw`<p>P2709 给出静态数组，要求对每个区间求所有值的出现次数平方和 $\sum_x c_x^2$。查询的答案与处理顺序无关，因此可先排序，再移动共用窗口 $[L,R]$。查询完成后把答案写回原编号。</p>
<h4>分块与奇偶排序</h4>
<p>将查询按左端点块号 $\lfloor l/B\rfloor$ 升序分组。源码从 1 开始编号，位置 $p$ 属于 $\lfloor p/B\rfloor$ 号块。同一左块内，偶数块让 $r$ 递增，奇数块让 $r$ 递减。右端点往返扫描，可以减少跨块时从一侧折回另一侧的移动。网页在排序键相同时保留输入先后。</p>
<h4>复用窗口频次</h4>
<p>从 $L=1,R=0$ 的空窗口开始。每次先向左、右扩张，再从左、右收缩。加入或移出一个值只改它的频次，因此只需更新这一项对平方和的贡献。</p>
$$
\begin{aligned}
\Delta_{\mathrm{add}}&=(c+1)^2-c^2=2c+1,\\
\Delta_{\mathrm{del}}&=(c-1)^2-c^2=1-2c.
\end{aligned}
$$
<h4>时间与空间</h4>
<p>设 $n$ 为数组长、$q$ 为查询数、$k$ 为输入值域上界。左端点在组内每次最多移动 $O(B)$，跨左块的前进合计只增加 $O(n)$。右端点在每个左块内单调，计入跨组切换每组至多 $O(n)$，至多 $O(n/B)$ 组。单步更新为 $O(1)$，加上排序、输入和频次表初始化，总时间为</p>
$$O(n+k+q\log(q+1)+qB+n^2/B).$$
<p>源码默认 $B=\max(1,\lfloor\sqrt n\rfloor)$。$q=\Theta(n)$ 时两项移动成本同阶，总时间为 $O(n\sqrt n+k)$。数组、频次表、查询及答案合计空间 $O(n+q+k)$。</p>
<h4>C++ 框架与策略类</h4>
<p><code>Mo_Normal&lt;Policy&gt;</code> 维护分块、排序、窗口指针和答案编号。<code>Policy</code> 提供答案类型 <code>Answer</code>、按位置调用的 <code>add(p)</code>、<code>del(p)</code> 和 <code>getAnswer()</code>。P2709 的策略维护次数平方和。换成 P1494 时可以复用窗口框架，策略维护相同值的对数 $\sum_x\binom{c_x}{2}$，再按区间长度求约分后的概率。</p>`,
  boundsNote: `演示题目 <a href="https://www.luogu.com.cn/problem/P2709" target="_blank" rel="noopener noreferrer">洛谷 P2709 · 小 B 的询问</a>。输入数组、值域上界 k 和各行查询 l r，自动统计 n 与查询数。区间端点从 1 开始，蓝色标记当前窗口，橙色标记本步操作的位置。`,
  inputs: [
    { type: "text", id: "values", label: "初始数组", value: initial, hint: `空白分隔，1～${MO_LIMITS.length} 个整数，值域 [1, k]。` },
    { type: "number", id: "k", label: "值域上界 k", value: 5, min: 1, max: MO_LIMITS.k, step: 1 },
    { type: "textarea", id: "queries", label: "查询（每行 l r）", value: queries, rows: 6, hint: `1～${MO_LIMITS.queries} 行，1 ≤ l ≤ r ≤ n。` },
  ],
  problems: [
    { name: "洛谷 P2709 · 小 B 的询问", url: "https://www.luogu.com.cn/problem/P2709", submissionUrl: "https://www.luogu.com.cn/record/310474080", tpl: true,
      desc: "演示原题。用奇偶块排序复用窗口，逐步维护区间频次平方和。" },
    { name: "洛谷 P1494 · 小 Z 的袜子", url: "https://www.luogu.com.cn/problem/P1494", submissionUrl: "https://www.luogu.com.cn/record/310470603", tpl: false,
      desc: "复用普通莫队框架，将统计量换成同色无序对数。对总对数约分，长度为 1 时输出 0/1。" },
  ],
  recommended: [],
  parse(raw) { return parseMoInput(raw, false); },
  run(input) { return runMo(input, { modified: false, contribution: c => c * c }); },
  render: renderMo,
  teachingExample() { return { values: "1 1 1 2 2 1 3 3 3", k: 3, queries: "4 5\n3 8\n2 2\n1 6\n3 3" }; },
  randomExample() {
    const n = 8 + Math.floor(Math.random() * 7);
    const endpoint = () => 1 + Math.floor(Math.random() * n);
    const ranges = Array.from({ length: 6 }, () => {
      const a = endpoint(), b = endpoint();
      return `${Math.min(a, b)} ${Math.max(a, b)}`;
    });
    return { values: randomMoValues(n, 5), k: 5, queries: ranges.join("\n") };
  },
};
