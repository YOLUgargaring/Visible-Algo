// 板块：后缀自动机 SAM（三种实现合一）。
// 忠实映射 C++ 模板（字符串/后缀自动机SAM.cpp 及稀疏边/哈希状压优化版）：
//   SAM 状态 = {len, link, 转移}；extend 增量构建；buildCnt 按 len 桶排序累加出现次数。
//   三种 C++ 实现仅在「转移表存储方式」上不同（map / 稀疏边 / 哈希状压），算法与可视化一致。

import { Stage, drawCurvedArrow, drawWrappedText, el, wrapText } from "../core/scenes.js";

const FILES = {
  map: "字符串/后缀自动机SAM.cpp",
  sparse: "字符串/后缀自动机SAM-稀疏边邻接优化版.cpp",
  hash: "字符串/后缀自动机SAM-哈希状压优化版.cpp",
};

function samLayout(siz) {
  const cols = Math.min(6, Math.max(3, Math.ceil(Math.sqrt(siz))));
  const rows = Math.ceil(siz / cols);
  const gapX = cols <= 1 ? 0 : 800 / (cols - 1);
  // 状态节点下方还有 endpos 类节点；保留最小层距，避免状态行之间相互覆盖。
  const gapY = rows <= 1 ? 0 : 86;
  const pos = new Map();
  for (let u = 0; u < siz; u++) {
    const row = Math.floor(u / cols), col = u % cols;
    pos.set(u, { x: 80 + col * gapX, y: 112 + row * gapY });
  }
  return { pos, rows, gapY, requiredHeight: 112 + Math.max(0, rows - 1) * gapY + 58 };
}

function drawSamArrow(stage, a, b, { color = "#cbd5e1", width = 1.3, dash = null, active = false, radius = 17 } = {}) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const length = Math.hypot(dx, dy);
  if (length < 1) return;
  const ux = dx / length, uy = dy / length;
  const x1 = a.x + ux * radius, y1 = a.y + uy * radius;
  const x2 = b.x - ux * radius, y2 = b.y - uy * radius;
  el("line", { x1, y1, x2, y2, stroke: color, "stroke-width": active ? 2.4 : width, "stroke-dasharray": dash, opacity: active ? 1 : 0.78 }, stage.root);
  const size = active ? 7 : 5.5;
  const px = -uy * size * 0.65, py = ux * size * 0.65;
  const bx = x2 - ux * size, by = y2 - uy * size;
  el("polygon", { points: `${x2},${y2} ${bx + px},${by + py} ${bx - px},${by - py}`, fill: color, opacity: active ? 1 : 0.78 }, stage.root);
}

function endposText(values) {
  if (!values || !values.length) return "∅";
  const text = values.join(",");
  return text.length > 18 ? `${values.slice(0, 7).join(",")}…` : text;
}

export default {
  id: "sam",
  name: "后缀自动机",
  category: "字符串",
  codeFile: FILES.map,
  codeFileFor: (raw) => FILES[raw.impl] || FILES.map,

  summary: "一个字符串的所有子串的紧凑表示：本质不同子串数、子串出现次数等。",

  principle: `后缀自动机（SAM）按 endpos 等价类压缩子串：从初始状态沿转移可以读出主串的所有子串；若将对应后缀的状态标为终态，则识别主串的后缀。这里的“所有子串可沿路径读出”不应直接说成“子串语言的最小 DFA”。
<ul>
<li><b>状态</b>：每个非初始状态代表一组「$endpos$ 集合相同」的子串；$len$ 为该组最长子串长度，$link$ 为后缀链接。状态 $v$ 对应长度区间 $[len[link[v]]+1,len[v]]$。</li>
<li><b>extend(c)</b>：在末尾加一个字符，增量更新（可能需要 clone 分裂状态）。</li>
<li><b>本质不同子串数</b>：$\\sum_{v\\ne0}(len[v]-len[link[v]])$，不对初始状态求这一差值。</li>
<li><b>出现次数</b>：每次 extend 的新状态贡献 $cnt=1$，clone 与初始状态贡献 $0$；按 $len$ 降序把 $cnt$ 累加到 $link$ 后，非初始状态的计数就是其子串的出现次数。</li>
</ul><b>源码实现口径</b>：设 $n=|s|$、$\\Sigma$ 为字符集大小、$D$ 为最大转移出度，单字符串 SAM 的状态与转移总量均为 $O(n)$。map 转移查找 $O(\\log(\\Sigma+1))$；稀疏边 findEdge 顺序扫描为 $O(D)$，不是对数查找。哈希版构建期使用线性探测，只有在哈希访问期望常数的假设下才给期望线性构建；当前固定哈希不保证最坏线性。其 buildCnt 会 releaseHash，随后模式串查询恢复邻接扫描。固定小写字母时 $D\\le26$；多串版本的 gcnt 存储须另计。本网页三选项切换参考源码，演示均使用同一套 Map 状态，不是三种存储的性能模拟。`,
  boundsNote: `s：小写字母串，长度 1~12（演示）；查询：每行一个模式串，求其在 s 中的出现次数。三种实现仅转移存储不同（map / 稀疏边 / 哈希状压）。`,

  inputs: [
    { type: "text", id: "s", label: "字符串 s", value: "abab" },
    { type: "select", id: "impl", label: "实现（查看对应源码）", value: "map", options: [{ value: "map", label: "普通 map 转移" }, { value: "sparse", label: "稀疏边邻接优化" }, { value: "hash", label: "哈希状压优化" }] },
    { type: "textarea", id: "queries", label: "查询模式串（每行一个）", rows: 3, value: "ab\nba", hint: "求出现次数" },
  ],

  problems: [
    { name: "洛谷 P3804 · 后缀自动机（SAM）", url: "https://www.luogu.com.cn/problem/P3804", tpl: true, codeFiles: [FILES.map], desc: "普通 map 源码 solve 原题；在 endpos 次数统计后，取出现至少两次的长度×次数最大值。网页展示计数，不直接输出该目标值。" },
    { name: "洛谷 P3808 · AC 自动机（简单版）", url: "https://www.luogu.com.cn/problem/P3808", tpl: true, codeFiles: [FILES.sparse], desc: "稀疏边 SAM 源码注释题源：建主串后查询模式是否出现，按输入项计数；不是 AC 构造演示，源码注释提示仍可能 TLE。" },
    { name: "洛谷 P5357 · AC 自动机（二次加强版）", url: "https://www.luogu.com.cn/problem/P5357", tpl: true, codeFiles: [FILES.hash], desc: "哈希状压 SAM 源码注释题源：建主串后查询各模式的出现次数；网页三种选项仍共用 Map 动画，源码注释提示仍可能 TLE。" },
    { name: "洛谷 P4070 · 生成魔咒", url: "https://www.luogu.com.cn/problem/P4070", tpl: false, desc: "普通源码注释应用：整数序列每次追加后统计本质不同子串，需使用整数转移；网页仅展示字符主串构建及最终统计。" },
    { name: "SPOJ LCS · 两串最长公共子串", url: "https://vjudge.net/problem/SPOJ-LCS#author=main", tpl: false, desc: "普通源码注释应用：在一个串的 SAM 上扫描另一个串，沿 suffix link 回退维护最长匹配；当前网页未演示 LCS 扫描。" },
    { name: "SPOJ LCS2 · 多串最长公共子串", url: "https://vjudge.net/problem/SPOJ-LCS2#author=main", tpl: false, desc: "普通源码注释应用：逐串扫描并按状态汇总共同匹配长度；需额外跨串信息，当前网页未演示。" },
    { name: "洛谷 P3975 · 弦论", url: "https://www.luogu.com.cn/problem/P3975", tpl: false, desc: "普通源码注释应用：按位置或按本质不同计数，配合转移 DAG 的 DP 求字典序第 k 小子串；当前网页未演示。" },
    { name: "SPOJ SUBLEX · 字典序子串查询", url: "https://vjudge.net/problem/SPOJ-SUBLEX#author=main", tpl: false, desc: "普通源码注释应用：多次查询本质不同的字典序第 k 小子串，需预处理路径计数 DP；当前网页未演示。" },
    { name: "Codeforces CF452E · Three strings", url: "https://codeforces.com/contest/452/problem/E", tpl: false, desc: "普通源码注释应用：拼接式伪广义 SAM 统计三个串的公共子串出现位置三元组，需分串计数和长度贡献；不是单串出现次数直接套用。" },
    { name: "AtCoder ABC452 G · 221 Substring", url: "https://atcoder.jp/contests/abc452/tasks/abc452_g", tpl: false, desc: "保留源码注释题源：原题统计整数序列中不同的合法 221 连续子序列，需连长压缩等建模；“不含某字符”只是辅助接口，不是原题题意。当前网页未演示。" },
    { name: "洛谷 P1368 · 最小表示法", url: "https://www.luogu.com.cn/problem/P1368", tpl: false, desc: "普通源码注释应用：序列复制拼接后，在 SAM 上选择最小的长度 n 路径；需整数转移与循环同构处理，当前网页未演示。" },
    { name: "洛谷 P4770 · 你的名字", url: "https://www.luogu.com.cn/problem/P4770", tpl: false, desc: "普通源码注释应用：区间子串统计需后缀链接树、DFS 序与额外区间数据结构；不是单个 SAM 查询接口即可完成，当前网页未演示。" },
  ],
  recommended: [],

  parse(raw) {
    const s = String(raw.s || "").trim();
    if (!/^[a-z]+$/.test(s)) return { ok: false, error: "s 需为小写字母串。" };
    if (s.length > 12) return { ok: false, error: "s 长度 ≤ 12（演示）。" };
    const queries = String(raw.queries || "").split(/\n/).map((x) => x.trim()).filter(Boolean);
    for (const q of queries) if (!/^[a-z]+$/.test(q)) return { ok: false, error: `查询模式串仅支持小写字母：${q}` };
    return { ok: true, value: { s, impl: raw.impl, queries } };
  },

  randomExample() {
    const chars = "abac";
    const s = Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * 4)]).join("");
    return { s, impl: "map", queries: "a\nb" };
  },

  render(snap, stage) {
    stage.clear();
    stage.setWidth(960);
    stage.setHeight(590);
    const { siz, state, cnt, path, endpos, s, processed, currentIndex, currentChar, phase, query, queryIndex } = snap;
    const { pos, rows, gapY } = samLayout(siz);
    const pathSet = new Set(path || []);

    stage.caption(`SAM 构建与查询过程（${phase || "extend"}）`, 21);
    const source = s || "";
    const sourceCellW = Math.min(54, 820 / Math.max(1, source.length));
    const sourceX = (960 - source.length * sourceCellW) / 2;
    for (let i = 0; i < source.length; i++) {
      const active = (phase === "extend" && i === currentIndex) || (phase === "query" && i < (processed || "").length);
      el("rect", { x: sourceX + i * sourceCellW, y: 38, width: sourceCellW - 4, height: 25, rx: 5, fill: active ? "#dbeafe" : "#f8fafc", stroke: active ? "#3b82f6" : "#cbd5e1", "stroke-width": active ? 2 : 1.2 }, stage.root);
      el("text", { x: sourceX + i * sourceCellW + (sourceCellW - 4) / 2, y: 55, "text-anchor": "middle", fill: active ? "#1d4ed8" : "#475569", "font-size": 12, "font-weight": active ? 700 : 500 }, stage.root).textContent = source[i];
    }
    el("text", { x: 44, y: 55, fill: "#94a3b8", "font-size": 10.5 }, stage.root).textContent = "s";
    el("text", { x: 44, y: 79, fill: "#64748b", "font-size": 10.5 }, stage.root).textContent = `已处理：${processed || "∅"}`;
    if (currentChar) el("text", { x: 916, y: 55, "text-anchor": "end", fill: "#2563eb", "font-size": 10.5 }, stage.root).textContent = `当前：'${currentChar}'${phase === "query" ? ` / q[${queryIndex}]` : ""}`;
    if (query) el("text", { x: 916, y: 79, "text-anchor": "end", fill: "#7c3aed", "font-size": 10.5 }, stage.root).textContent = `查询：${query}`;
    el("text", { x: 480, y: 94, "text-anchor": "middle", fill: "#64748b", "font-size": 11, "font-weight": 600 }, stage.root).textContent = "状态节点 + endpos 等价类节点";

    // 后缀链接（橙色虚线曲线箭头）先绘制，避免覆盖转移边。
    for (let u = 0; u < siz; u++) {
      if (state[u].link < 0) continue;
      const a = pos.get(u), b = pos.get(state[u].link);
      if (a && b) {
        drawCurvedArrow(stage, a.x, a.y, b.x, b.y, {
          color: "#f59e0b", width: 1.1, dash: "4 4", markerEnd: "url(#fail-arrow)",
          opacity: 0.82, nodeR: 17, side: u % 2 ? 1 : -1,
        });
      }
    }

    // 转移边（实线、带方向箭头和字符标签）。
    for (let u = 0; u < siz; u++) {
      for (const [ch, v] of state[u].next) {
        const a = pos.get(u), b = pos.get(v);
        if (!a || !b) continue;
        const on = pathSet.has(u) && pathSet.has(v);
        drawSamArrow(stage, a, b, { color: on ? "#3b82f6" : "#94a3b8", width: 1.4, active: on, radius: 17 });
        el("text", { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - 4, "text-anchor": "middle", fill: on ? "#1d4ed8" : "#94a3b8", "font-size": 10, "font-weight": on ? 700 : 400 }, stage.root).textContent = ch;
      }
    }

    // 每个 SAM 状态下方挂一个 endpos 等价类节点。
    for (let u = 0; u < siz; u++) {
      const p = pos.get(u);
      const on = pathSet.has(u), ep = endpos?.[u] || [];
      el("line", { x1: p.x, y1: p.y + 17, x2: p.x, y2: p.y + 24, stroke: "#cbd5e1", "stroke-width": 1 }, stage.root);
      el("rect", { x: p.x - 56, y: p.y + 24, width: 112, height: 26, rx: 6, fill: ep.length ? "#fef3c7" : "#f8fafc", stroke: ep.length ? "#f59e0b" : "#cbd5e1", "stroke-width": 1.2 }, stage.root);
      el("text", { x: p.x, y: p.y + 41, "text-anchor": "middle", fill: ep.length ? "#92400e" : "#94a3b8", "font-size": 8.5, "font-weight": 600 }, stage.root).textContent = `E${u}={${endposText(ep)}}`;
      el("circle", { cx: p.x, cy: p.y, r: 17, fill: on ? "#dbeafe" : "#fff", stroke: state[u].clone ? "#9333ea" : (on ? "#3b82f6" : "#cbd5e1"), "stroke-width": on ? 2.4 : 1.8 }, stage.root);
      el("text", { x: p.x, y: p.y - 3, "text-anchor": "middle", "dominant-baseline": "middle", fill: "#1f2937", "font-size": 11, "font-weight": 700 }, stage.root).textContent = u;
      el("text", { x: p.x, y: p.y + 11, "text-anchor": "middle", fill: state[u].clone ? "#9333ea" : "#94a3b8", "font-size": 8.5 }, stage.root).textContent = `len=${state[u].len}${state[u].clone ? " clone" : ""}`;
    }

    const panelY = 122 + Math.max(0, rows - 1) * gapY + 58;
    const noteLines = wrapText(`过程：${snap.note || ""}`, { maxWidth: 860, baseSize: 11.5 });
    const statusLines = wrapText(`状态数=${siz}，当前路径：${(path || []).join(" → ") || "空"}；cnt 当前值=${cnt?.[path?.[path.length - 1]] ?? "—"}`, { maxWidth: 860, baseSize: 10.5 });
    const legendLines = wrapText("黄色节点表示 endpos 类；紫色边框表示 clone 状态；橙色虚线曲线箭头表示 suffix link。", { maxWidth: 860, baseSize: 10.5 });
    const resultLines = snap.done && snap.result
      ? String(snap.result).split("\n").slice(0, 3).flatMap((line) => wrapText(line, { maxWidth: 860, baseSize: 10.5 }))
      : [];
    let cursor = panelY + 22;
    cursor += noteLines.length * 15 + 2;
    cursor += statusLines.length * 14 + 2;
    cursor += legendLines.length * 14;
    if (resultLines.length) cursor += 10 + resultLines.length * 16;
    const panelH = Math.max(snap.done && snap.result ? 116 : 84, cursor - panelY + 12);
    el("rect", { x: 28, y: panelY, width: 904, height: panelH, rx: 8, fill: "#f8fafc", stroke: "#e2e8f0" }, stage.root);
    let textY = panelY + 22;
    drawWrappedText(stage, `过程：${snap.note || ""}`, 46, textY, { maxWidth: 860, baseSize: 11.5, lineHeight: 15, fill: "#334155", weight: 600 });
    textY += noteLines.length * 15 + 2;
    drawWrappedText(stage, `状态数=${siz}，当前路径：${(path || []).join(" → ") || "空"}；cnt 当前值=${cnt?.[path?.[path.length - 1]] ?? "—"}`, 46, textY, { maxWidth: 860, baseSize: 10.5, lineHeight: 14 });
    textY += statusLines.length * 14 + 2;
    drawWrappedText(stage, "黄色节点表示 endpos 类；紫色边框表示 clone 状态；橙色虚线曲线箭头表示 suffix link。", 46, textY, { maxWidth: 860, baseSize: 10.5, lineHeight: 14 });
    textY += legendLines.length * 14;
    if (resultLines.length) {
      textY += 10;
      resultLines.forEach((line, i) => {
        el("text", { x: 46, y: textY + i * 16, fill: "#b91c1c", "font-size": 10.5, "font-weight": 600 }, stage.root).textContent = line;
      });
    }
    stage.ensureHeight(panelY + panelH + 16);
  },

  *run(v) {
    const { s, queries } = v;
    const state = [{ len: 0, link: -1, next: new Map(), clone: false }];
    const cnt = [0];
    const lastAt = [];
    let last = 0, siz = 1, differentSub = 0;

    function currentEndpos() {
      const ep = Array.from({ length: siz }, () => []);
      for (let i = 0; i < lastAt.length; i++) ep[lastAt[i]].push(i + 1);
      const order = Array.from({ length: siz }, (_, i) => i).sort((a, b) => state[b].len - state[a].len);
      for (const u of order) {
        const link = state[u].link;
        if (link >= 0) ep[link].push(...ep[u]);
      }
      return ep.map((values) => [...new Set(values)].sort((a, b) => a - b));
    }

    const mk = (note, path = [], done = false, result = null, extra = {}) => ({
      s, processed: s.slice(0, lastAt.length), currentIndex: extra.currentIndex ?? Math.max(0, lastAt.length - 1),
      currentChar: extra.currentChar || "", phase: extra.phase || "extend", query: extra.query || "", queryIndex: extra.queryIndex ?? -1,
      siz, state: state.map((x) => ({ len: x.len, link: x.link, clone: !!x.clone, next: new Map(x.next) })),
      cnt: cnt.slice(), endpos: currentEndpos(), path: path.slice(), note, done, result,
    });

    yield mk(`SAM 初始状态 0（len=0，link=-1），其 endpos 类暂为空。`, [0], false, null, { phase: "extend" });
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      yield mk(`准备处理第 ${i + 1} 个字符 '${c}'：从 last=${last} 开始 extend。`, [last], false, null, { phase: "extend", currentIndex: i, currentChar: c });
      const cur = siz++;
      state[cur] = { len: state[last].len + 1, link: 0, next: new Map(), clone: false };
      cnt[cur] = 0;
      let p = last;
      const path = [cur];
      while (p !== -1 && !state[p].next.has(c)) {
        state[p].next.set(c, cur); path.push(p);
        yield mk(`extend('${c}')：建立转移 ${p} −${c}→ ${cur}，沿 suffix link 向上检查。`, path, false, null, { phase: "extend", currentIndex: i, currentChar: c });
        p = state[p].link;
      }
      if (p === -1) {
        state[cur].link = 0;
        yield mk(`extend('${c}')：回到 -1，新状态 ${cur}.link=0。`, path, false, null, { phase: "extend", currentIndex: i, currentChar: c });
      } else {
        const q = state[p].next.get(c);
        if (state[p].len + 1 === state[q].len) {
          state[cur].link = q;
          yield mk(`extend('${c}')：找到 q=${q} 且 len[${p}]+1=len[${q}]，令 link[${cur}]=${q}。`, path, false, null, { phase: "extend", currentIndex: i, currentChar: c });
        } else {
          const clone = siz++;
          state[clone] = { len: state[p].len + 1, link: state[q].link, next: new Map(state[q].next), clone: true };
          cnt[clone] = 0;
          yield mk(`extend('${c}')：len 条件不满足，创建 clone=${clone}（复制 q=${q} 的转移）。`, [...path, q, clone], false, null, { phase: "extend", currentIndex: i, currentChar: c });
          while (p !== -1 && state[p].next.get(c) === q) { state[p].next.set(c, clone); p = state[p].link; }
          state[q].link = state[cur].link = clone;
          yield mk(`extend('${c}')：重定向受影响转移，令 link[${q}]=link[${cur}]=${clone}。`, [...path, q, clone], false, null, { phase: "extend", currentIndex: i, currentChar: c });
        }
      }
      last = cur;
      cnt[last]++;
      lastAt.push(last);
      differentSub += state[last].len - state[state[last].link].len;
      yield mk(`状态 ${last} 完成：cnt[${last}]++，本质不同子串数 = ${differentSub}。`, [last], false, null, { phase: "extend", currentIndex: i, currentChar: c });
    }

    // buildCnt（按 len 桶排序）
    const maxLen = s.length;
    const bucket = new Array(maxLen + 1).fill(0);
    for (let i = 0; i < siz; i++) bucket[state[i].len]++;
    yield mk("buildCnt：统计每个 len 的状态数量，准备桶排序。", [], false, null, { phase: "count" });
    for (let i = 1; i <= maxLen; i++) {
      bucket[i] += bucket[i - 1];
      yield mk(`buildCnt：累加桶 len=${i}，得到前缀位置 ${bucket[i]}。`, [], false, null, { phase: "count" });
    }
    const ord = new Array(siz);
    for (let i = siz - 1; i >= 0; i--) ord[--bucket[state[i].len]] = i;
    yield mk(`buildCnt：按 len 排序完成，处理顺序为 ${ord.join(" → ")}。`, [], false, null, { phase: "count" });
    for (let i = siz - 1; i > 0; i--) {
      const u = ord[i];
      if (state[u].link !== -1) {
        cnt[state[u].link] += cnt[u];
        yield mk(`buildCnt：cnt[${u}]=${cnt[u]} 累加到 link[${u}]=${state[u].link}，得到 cnt[${state[u].link}]=${cnt[state[u].link]}。`, [u, state[u].link], false, null, { phase: "count" });
      }
    }
    yield mk("buildCnt 完成：按 len 降序累加后，endpos 类的出现次数已确定。", [], false, null, { phase: "count" });

    const results = [`本质不同子串数 = ${differentSub}`];
    for (const q of queries) {
      let u = 0, path = [0], ok = true;
      yield mk(`查询 "${q}"：从初始状态 0 开始沿转移匹配。`, path, false, null, { phase: "query", query: q, queryIndex: 0 });
      for (let qi = 0; qi < q.length; qi++) {
        const ch = q[qi];
        if (!state[u].next.has(ch)) {
          ok = false;
          yield mk(`查询 "${q}"：状态 ${u} 没有字符 '${ch}' 的转移，匹配失败。`, path, false, null, { phase: "query", query: q, queryIndex: qi, currentChar: ch });
          break;
        }
        u = state[u].next.get(ch);
        path.push(u);
        yield mk(`查询 "${q}"：读取 '${ch}' 到达状态 ${u}，继续匹配。`, path, false, null, { phase: "query", query: q, queryIndex: qi, currentChar: ch });
      }
      const ans = ok ? cnt[u] : 0;
      results.push(`occurrence(${q}) = ${ans}`);
      yield mk(`查询 "${q}" 匹配完成，出现次数 = ${ans}。`, path, false, null, { phase: "query", query: q, queryIndex: q.length });
    }
    yield mk("完成：SAM 状态、endpos 等价类、出现次数和查询结果均已生成。", [], true, results.join("\n"), { phase: "complete" });
  },
};
