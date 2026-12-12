import { MO_LIMITS, parseMoInput, randomMoValues, runMo } from "../core/mo.js";
import { renderMo } from "../core/mo-scene.js";

const initial = "1 2 2 3 1 4 3 2 4 1 3 2";
const operations = "Q 6 9\nR 6 2\nQ 1 4\nR 2 5\nQ 2 4\nQ 1 7\nR 6 1\nQ 3 8\nQ 5 11";

export default {
  id: "mo-modifiable", name: "带修莫队", category: "杂项", codeFile: "杂项与其它算法思想/带修莫队.cpp",
  summary: "把查询放到对应的数组版本，移动 L、R 与时间 T，执行或撤回改色来维护区间不同颜色数。",
  principle: String.raw`<p>P1903 混合区间颜色数查询和单点改色。读取操作时，为查询 $[l,r]$ 附上时间戳 $t$，即它之前的修改数量。当前状态用 $(L,R,T)$ 表示，数组恰好应用前 $T$ 条修改，频次表统计这个版本的 $[L,R]$。</p>
<h4>以块对约束移动</h4>
<p>对每个查询使用三个升序键 $(\lfloor l/B\rfloor,\lfloor r/B\rfloor,t)$。前两项确定左右块，第三项让 $T$ 在同一个块对内只向前。换块对后，下一条查询可能出现在更早的时间，需要撤回已应用的修改。网页在三项键都相同时保留输入先后。</p>
<h4>先移动窗口，再切换时间</h4>
<p>初始 $L=1,R=0,T=0$。在当前版本上先扩张、再收缩窗口，抵达目标端点后才调节 $T$。执行时取第 $T+1$ 条修改，再令 $T$ 增一。撤回时取第 $T$ 条修改的逆操作，再将已应用条数减一。两者都把 $a_p$ 与修改槽里的值交换，使槽中保存下一次反向操作要还原的值。修改点在窗口内时先移除旧色贡献、交换、再加入新色。点在窗口外时只交换，频次保持。</p>
<p>一个颜色的贡献为 $[c_x&gt;0]$。频次由 0 变成 1 时答案加一，由 1 变成 0 时减一。端点和时间都到达目标后，把答案写回查询的原编号。</p>
<h4>为什么取 $B=\Theta(n^{2/3})$</h4>
<p>记 $q$ 为查询数、$u$ 为修改数，$1\le B\le n$。$L$ 在同一左块内每次移动 $O(B)$，跨左块的前进合计 $O(n)$。对 $R$，同一块对内每次摆动 $O(B)$，在一个左块内跨右块的位移合计 $O(n)$，换左块时也至多跳 $O(n)$。因此空间指针合计移动 $O(qB+n^2/B)$。</p>
<p>时间指针进入每个非空块对时至多跳 $u$ 步，组内递增又至多走 $u$ 步。非空块对数不超过查询数和块对总数，时间移动为</p>
$$O\!\left(u\min\{q,(\lfloor n/B\rfloor+1)^2\}\right).$$
<p>当查询和修改数量都与 $n$ 同阶时，用 $u(n/B)^2$ 估计时间移动，平衡 $qB$ 与 $u(n/B)^2$ 得 $B\asymp (un^2/q)^{1/3}=\Theta(n^{2/3})$。此时两项均为 $O(n^{5/3})$，$n^2/B=O(n^{4/3})$。这说明源码默认块长的依据，查询与修改数量失衡时可按完整费用估计调参。</p>
<p>每次端点移动或时间切换为 $O(1)$。总时间另计排序 $O(q\log(q+1))$ 和读入、频次表初始化 $O(n+q+u+C)$。空间为 $O(n+q+u+C)$，其中 $C$ 是源码按颜色值直接索引的频次表长度，P1903 策略为 $10^6+5$。</p>
<h4>C++ 框架与策略类</h4>
<p><code>Mo_Modifiable&lt;Policy&gt;</code> 负责登记时间戳、三键排序、移动指针和恢复答案顺序。策略类定义 <code>Answer</code> 与 <code>add</code>、<code>del</code>、<code>getAnswer</code>，还用 <code>applyModify(p, v, L, R)</code> 实现可逆交换。修改槽 <code>v</code> 按引用传入，同一接口可以前进和回退。P2464 需要让查询记录带上待统计的编码，并让取答案按该编码读取频次。</p>`,
  boundsNote: `演示题目 <a href="https://www.luogu.com.cn/problem/P1903" target="_blank" rel="noopener noreferrer">洛谷 P1903 · 数颜色</a>。输入初始颜色和按发生顺序排列的操作，自动统计 n 与操作数。蓝色标记当前窗口，橙色标记本步处理的位置和修改记录。`,
  inputs: [
    { type: "text", id: "values", label: "初始颜色", value: initial,
      hint: `空白分隔，1～${MO_LIMITS.length} 个整数，颜色为 1～${MO_LIMITS.color}。` },
    { type: "textarea", id: "operations", label: "操作（每行 Q l r 或 R p c）", value: operations, rows: 9,
      hint: `1～${MO_LIMITS.operations} 行。Q 查询区间不同颜色数，R 把位置 p 改为颜色 c。下标从 1 开始。` },
  ],
  problems: [
    { name: "洛谷 P1903 · 数颜色", url: "https://www.luogu.com.cn/problem/P1903", submissionUrl: "https://www.luogu.com.cn/record/310992894", tpl: true,
      desc: "演示原题。将查询附上修改时间，复用窗口与版本，维护不同颜色数。" },
    { name: "洛谷 P2464 · 郁闷的小 J", url: "https://www.luogu.com.cn/problem/P2464", submissionUrl: "https://www.luogu.com.cn/record/310992779", tpl: false,
      desc: "在带修莫队查询中附上目标编码，离散化大值域并读取该编码在窗口中的频次。" },
  ],
  recommended: [],
  parse(raw) { return parseMoInput(raw, true); },
  run(input) { return runMo(input, { modified: true, contribution: c => Number(c > 0) }); },
  render: renderMo,
  teachingExample() {
    return { values: "1 1 2 2 3 3 4 1000000", operations: "Q 5 8\nR 2 1\nQ 2 2\nR 5 4\nQ 2 6\nR 5 1000000\nQ 1 5\nQ 5 8" };
  },
  randomExample() {
    const modifiedOperations = operations.replace(/^R (\d+) \d+$/gm, (_, p) => `R ${p} ${randomMoValues(1, 5)}`);
    return { values: randomMoValues(12, 5), operations: modifiedOperations };
  },
};
