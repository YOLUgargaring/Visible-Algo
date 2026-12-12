import { BLOCK_LIMITS, parseBlocks, runBlocks } from "../core/sqrt-decomposition.js";
import { renderBlocks } from "../core/sqrt-decomposition-scene.js";

const FILES = {
  sum: "数据结构/数列分块-区间加区间求和.cpp",
  sorted: "数据结构/数列分块-区间加与块内排序.cpp",
  stable: "数据结构/数列分块-区间渐进稳定处理与区间和查询.cpp",
};
const luogu = "https://www.luogu.com.cn";
const problemLink = id => `${luogu}/problem/${id}`;
const card = (mode, id, title, submission, tpl, desc) => ({
  name: `洛谷 ${id} · ${title}`, url: problemLink(id), submissionUrl: `${luogu}/record/${submission}`,
  codeFiles: [FILES[mode]], tpl, desc,
});

function randomBlocks(mode) {
  const pick = n => Math.floor(Math.random() * n);
  const n = 10 + pick(9);
  const values = Array.from({ length: n }, () => mode === "stable" ? pick(65) : pick(36) - 12).join(" ");
  if (mode === "stable") return { values, operations: `0 2 ${n - 1}\n1 1 ${n}\n0 2 ${n - 1}\n0 2 ${n - 1}\n1 2 ${n - 1}` };
  const c = mode === "sum" ? 6 + pick(15) : pick(20);
  return { values, operations: `0 2 ${n - 1} ${1 + pick(5)}\n0 5 6 ${-1 - pick(4)}\n1 2 ${n - 1} ${c}\n1 2 3 ${c}` };
}

function createMode({ id, name, type, problem, values, operations, usage, teaching }) {
  const columns = type === "stable" ? "opt l r" : "opt l r c";
  const valueRange = type === "stable" ? "0～2147483647" : "32 位有符号范围";
  return {
    id, name, codeFile: FILES[type],
    boundsNote: `演示题目 <a href="${problemLink(problem)}" target="_blank" rel="noopener noreferrer">洛谷 ${problem}</a>。${usage}网页操作行数可独立填写。`,
    inputs: [
      { type: "text", id: "values", label: "初始数组", value: values, hint: `1～${BLOCK_LIMITS.length} 个整数，空白分隔，取值在 ${valueRange} 内。` },
      { type: "textarea", id: "operations", label: `操作（每行 ${columns}）`, rows: 6, value: operations,
        hint: `1～${BLOCK_LIMITS.operations} 行，区间端点从 1 开始，满足 l ≤ r。` },
    ],
    parse: raw => parseBlocks(raw, type),
    run: input => runBlocks(input, type),
    render: renderBlocks,
    randomExample: () => randomBlocks(type),
    teachingExample: () => ({ ...teaching }),
  };
}

export default {
  id: "sqrt-decomposition", name: "数列分块", category: "数据结构", codeFile: FILES.sum,
  summary: "按平方根块长切分数组，端块逐项处理，中间整块使用块和、懒标记、有序副本或稳定状态。",
  principle: String.raw`<p>取块长 $B=\max(1,\lfloor\sqrt n\rfloor)$，共有 $K=\lceil n/B\rceil$ 块。位置 $i$ 属于 $\lfloor(i-1)/B\rfloor+1$ 号块。每块保存左右端点，最后一块的右端止于 $n$。</p>
<p>若区间两端同块，只处理这段一次。否则把区间分为左端块内的一段、中间若干完整块和右端块内的一段。源码统一把两个端块交给块内操作，恰好覆盖整个端块时也适用。每次只需逐项扫描至多两端所覆盖的元素，中间按块维护。</p>
<h4>P13979 · 区间加与区间和</h4>
<p>第 $b$ 块的实际元素值为 $a_i+\mathrm{tag}[b]$，$\mathrm{sum}[b]$ 保存含标记的实际块和。整块加 $d$ 时，tag 加 $d$，块和加 $d$ 乘本块长度。部分区间加只改选中的 $a_i$，再按修改项数增加块和。求和时，端块逐项加上 tag，中间直接读取块和。最终按 $c+1$ 取非负余数。建块用 $O(n)$，修改和查询均用 $O(B+K)$，空间 $O(n)$。</p>
<h4>P13978 · 区间加与块内前驱</h4>
<p>每块把原值 $a_i$ 复制到 $\mathrm{sorted}[b]$ 并排序。整块加只写 tag，因为整体平移保留大小关系。端块局部修改原值后，重新复制并排序整个块。找严格小于 $c$ 的最大值时，中间块在有序副本中二分第一个不小于 $c-\mathrm{tag}[b]$ 的位置。有前一项就加回 tag 得到候选，端块逐项比较后，再取所有候选的最大值。没有候选时输出 $-1$。</p>
<p>建块排序耗时 $O(n\log(B+1))$。修改最多重排两个端块，耗时 $O(B\log(B+1)+K)$。查询在中间整块二分，耗时 $O(B+K\log(B+1))$。有序副本与原数组合计空间 $O(n)$。</p>
<h4>P13980 · 反复开方后的稳定块</h4>
<p>区间修改为 $a_i\gets\lfloor\sqrt{a_i}\rfloor$。非负整数的固定点为 0 和 1。一块所有值均进入固定点后，将 $\mathrm{stable}[b]$ 设为 true，之后整块与端块开方都可直接跳过。初始建块只算和。开方后用 rebuild 扫描该块全部元素，包括本次未开方的部分，重新计算块和与 stable。</p>
<p>单次开方最坏 $O(n)$，查询用 $O(B+K)$。设 $M$ 为初始最大值，$D=O(1+\log\log(M+2))$ 是单个数达到稳定所需的最多开方次数。每个中间块最多经历 $D$ 次有效整块开方，初始即稳定的块还可能扫描一次来确认。计入端块重构与逐块检查，$q$ 次操作的总时间为 $O(n(D+1)+q(B+K))$，空间 $O(n)$。</p>`,
  problems: [
    card("sum", "P13979", "数列分块入门 4", 311310345, true, "演示原题。整块维护加值标记和实际块和，查询对 c+1 取非负余数。"),
    card("sorted", "P13978", "数列分块入门 3", 311308445, true, "演示原题。块内排序后用 lower_bound 找严格小于阈值的最大值。"),
    card("stable", "P13980", "数列分块入门 5", 311314353, true, "演示原题。区间开方取整，重构时重算块和并登记稳定块。"),
    card("sum", "P13976", "数列分块入门 1", 310845032, false, "沿用区间加标记，单点查询只需读 a[r] 加所在块的 tag。"),
    card("sorted", "P13977", "数列分块入门 2", 310859781, false, "阈值为 c²，通过 lower_bound 的位置统计严格小于阈值的项数。"),
    card("sorted", "P2801", "教主的魔法", 310910365, false, "通过 lower_bound 找首个达到阈值的位置，用副本长度减该下标统计符合项数。"),
    card("stable", "P4145", "上帝造题的七分钟 2 / 花神游历各国", 311175970, false, "沿用区间开方和求和，输入可能给出反向端点，先把两端排成升序。"),
  ],
  recommended: [],
  modes: [
    createMode({
      id: "sqrt-range-sum", name: "区间加区间求和", type: "sum", problem: "P13979",
      values: "4 -2 3 5 -7 6 -1 4 3 2 -6 1 8 -3",
      operations: "0 2 13 3\n0 5 6 -2\n1 2 13 6\n1 6 8 8\n0 13 14 -15\n1 13 14 9",
      usage: "0 l r c 表示各项加 c。1 l r c 输出区间和对 c+1 取模的非负余数，查询的 c ≥ 0。",
      teaching: { values: "1 -4 3 6 -8 5 2 0 -5", operations: "0 2 8 4\n0 5 6 -6\n1 2 8 5\n0 8 9 -8\n1 8 9 6" },
    }),
    createMode({
      id: "sqrt-sorted-blocks", name: "区间加与块内排序", type: "sorted", problem: "P13978",
      values: "9 2 5 7 2 5 8 3 8 1 4 6 9 -1",
      operations: "0 2 13 4\n0 5 6 -6\n1 2 13 8\n1 2 13 -10\n1 4 6 12",
      usage: "0 l r c 表示各项加 c。1 l r c 查询严格小于 c 的最大值，无前驱时输出 −1。",
      teaching: { values: "8 3 1 3 7 3 5 3 2", operations: "0 2 8 2\n0 5 6 -4\n1 2 8 5\n1 2 8 0\n1 4 6 12" },
    }),
    createMode({
      id: "sqrt-stable", name: "区间渐进稳定处理与区间和查询", type: "stable", problem: "P13980",
      values: "16 2 9 1 0 2 81 16 2 4 25 1 9 0",
      operations: "0 2 13\n1 2 13\n0 2 13\n0 2 13\n1 1 14\n0 5 6\n1 4 6",
      usage: "0 l r 表示逐项开方并向下取整。1 l r 输出区间和。",
      teaching: { values: "16 9 4 0 1 2 81 16 0", operations: "0 2 8\n0 2 8\n0 2 8\n1 2 8\n1 1 9" },
    }),
  ],
};
