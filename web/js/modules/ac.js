// 板块：AC 自动机（三合一）。
// 对照 C++ 模板（字符串/AC自动机_1、_2、_3）的三种计数方法：
//   模式 1 只统计出现过的敏感词个数；模式 2 统计出现次数最多的模式串；模式 3 fail 树拓扑优化统计每个模式串出现次数。

import { drawCurvedArrow, el, drawArray, drawChipRow, drawWrappedText, fitText } from "../core/scenes.js";
import { edgeLabelPosition, hierarchyLayout } from "../core/layout.js";

const FILES = {
  m1: "字符串/AC自动机_1(只查询多少敏感词).cpp",
  m2: "字符串/AC自动机_2(查询敏感词出现最多的).cpp",
  m3: "字符串/AC自动机_3(fail指针逻辑优化，处理重复模式串).cpp",
};

export default {
  id: "ac",
  name: "AC自动机",
  category: "字符串",
  codeFile: FILES.m1,
  codeFileFor: (raw) => FILES[raw.algo] || FILES.m1,

  summary: "多模式串匹配：trie + fail 指针，一次扫描文本匹配所有模式串。",

  principle: `AC 自动机 = 字典树 + 失配指针（fail）。对非根节点 $u$，$fail[u]$ 指向其字符串的最长「既是真后缀又是某模式串前缀」所对应的节点（可以是根的空串），不会指向自身。
<ul>
<li><b>建 trie</b>：把所有模式串插入。</li>
<li><b>build</b>：根的子节点 fail 指向根；再按 BFS 求其它子节点的 fail：对边 $u\\xrightarrow{c}v$，令 $fail[v]=goto(fail[u],c)$，其中 goto 包括已经补全的失配转移，不只是原始 Trie 子边。</li>
<li><b>匹配</b>：沿文本字符走 trie，走到节点后沿 fail 链向上统计（模式 3 用 fail 树拓扑一次性累加，避免重复走链）。</li>
<li><b>三种计数</b>：模式 1 的 reported 标记每个状态已经报告，首次加 end（重复输入的模式项也各计一次）；已报告状态的整条后缀链必已处理，所以可以停止。模式 2 在每个文本位置沿非根 fail 链把 occ 加一，包含重叠出现；模式 3 先只给当前状态的 cnt 加一，再按 fail 树由叶到根做 $cnt[fail[u]]\\mathrel{+}=cnt[u]$。所有 fail 孩子处理完才轮到父亲；根不入队、不向自身累加。</li>
</ul><b>复杂度参数</b>：$L$ 为模式串总长，$V$ 为 Trie 节点数（含根），$T$ 为文本长，$\\Sigma$ 为字符集大小，$h$ 为最长非根 fail 链长度。完整转移表建树 $O(L+V\\Sigma)$。模式 1 报告过的状态不再沿链重复统计，所有首次报告合计 $O(V)$，匹配 $O(T+V)$；模式 2 每位置可能遍历整条 fail 链，最坏 $O(T(h+1))$；模式 3 扫描后沿 fail 树汇总为 $O(T+V)$，按输入模式列表取出结果另需 $O(L)$ 的保守界。这里 $\\Sigma=26$ 固定，可省略该常数因子。`,
  boundsNote: `模式串：每行一个，仅小写字母，总长 ≤ 200；文本：单行小写字母，长度 ≤ 200。`,

  inputs: [
    { type: "textarea", id: "patterns", label: "模式串（每行一个）", rows: 4, value: "he\nshe\nhis\nhers", placeholder: "he\nshe" },
    { type: "text", id: "text", label: "文本", value: "ushers" },
    { type: "select", id: "algo", label: "模式", value: "m1", options: [{ value: "m1", label: "1·只统计出现敏感词个数" }, { value: "m2", label: "2·查询出现最多的" }, { value: "m3", label: "3·fail优化统计每个串" }] },
  ],

  problems: [
    { name: "洛谷 P3808 · AC 自动机（简单版）", url: "https://www.luogu.com.cn/problem/P3808", tpl: true, codeFiles: [FILES.m1], desc: "模式 1 源码原题；每个输入模式项只报告一次，重复输入项按重数计。" },
    { name: "洛谷 P3796 · AC 自动机（加强版）", url: "https://www.luogu.com.cn/problem/P3796", tpl: true, codeFiles: [FILES.m2], desc: "模式 2 源码原题。沿 fail 链统计各模式串的出现次数，输出最高次数及达到该次数的全部模式串。" },
    { name: "洛谷 P5357 · AC 自动机（二次加强版）", url: "https://www.luogu.com.cn/problem/P5357", tpl: true, codeFiles: [FILES.m3], desc: "模式 3 源码原题；直接命中计数沿 fail 树拓扑累加，逐输入项输出次数。" },
  ],
  recommended: [],

  parse(raw) {
    const patterns = String(raw.patterns || "").split(/\n/).map((x) => x.trim()).filter(Boolean);
    if (!patterns.length) return { ok: false, error: "请至少输入一个模式串。" };
    for (const p of patterns) if (!/^[a-z]+$/.test(p)) return { ok: false, error: `模式串仅支持小写字母：${p}` };
    const text = String(raw.text || "").trim();
    if (!/^[a-z]*$/.test(text)) return { ok: false, error: "文本仅支持小写字母。" };
    if (patterns.reduce((s, p) => s + p.length, 0) > 200 || text.length > 200) return { ok: false, error: "模式串总长与文本长度均不能超过 200。" };
    const algo = raw.algo || "m1";
    if (!["m1", "m2", "m3"].includes(algo)) return { ok: false, error: "请选择有效的 AC 模式。" };
    return { ok: true, value: { patterns, text, algo } };
  },

  randomExample() {
    const pool = ["a", "b", "ab", "ba", "aba", "bab", "he", "she", "his", "hers", "is", "her"];
    const count = 3 + Math.floor(Math.random() * 3);
    const available = pool.slice();
    const patterns = [];
    while (patterns.length < count) {
      const index = Math.floor(Math.random() * available.length);
      patterns.push(available.splice(index, 1)[0]);
    }
    const textLength = 2 + Math.floor(Math.random() * 3);
    const text = Array.from({ length: textLength }, () => patterns[Math.floor(Math.random() * patterns.length)]).join("");
    const algo = ["m1", "m2", "m3"][Math.floor(Math.random() * 3)];
    return { patterns: patterns.join("\n"), text, algo };
  },

  teachingExample(raw = {}) {
    return { patterns: "a\naa\naaa\nbaa\naa", text: "baaabaa", algo: ["m1", "m2", "m3"].includes(raw.algo) ? raw.algo : "m1" };
  },

  render(snap, stage) {
    stage.clear();
    stage.setWidth(960);
    stage.setHeight(440);
    const { children, charOf, fail, failKnown, end, tot, path, cnt, occ, reported, algo, event } = snap;
    const childrenOf = (u) => { const r = []; for (let c = 0; c < 26; c++) if (children[u] && children[u][c]) r.push(children[u][c]); return r; };
    const pos = hierarchyLayout([0], childrenOf, { w: stage.w, h: stage.h, padY: 54, gapY: 68, minGapY: 64, minLeafSpan: 78, padX: 48, bottomPad: 42 });
    stage.ensureSize(pos.requiredWidth, pos.requiredHeight);
    const pathSet = new Set(path);
    stage.caption("AC 自动机：实线标注字符；橙色虚线箭头表示已建立的 fail 指针", 20);

    // 失配指针：只绘制已经在 BFS 中计算出的指针，并用弯曲路径避开 Trie 边。
    for (let u = 1; u <= tot; u++) {
      if (!failKnown[u] || !pos.has(u) || !pos.has(fail[u])) continue;
      const a = pos.get(u), b = pos.get(fail[u]);
      const length = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y));
      const bend = Math.max(24, Math.min(72, length * 0.28));
      const on = event.from === u && event.to === fail[u];
      drawCurvedArrow(stage, a.x, a.y, b.x, b.y, {
        color: "#f59e0b", width: on ? 3.3 : 1.5, dash: "5 4", markerEnd: "url(#fail-arrow)",
        opacity: on ? 1 : 0.58, nodeR: 15, bend, side: u % 2 ? 1 : -1,
      });
    }
    // trie 边
    for (const [u, p] of pos) {
      for (let c = 0; c < 26; c++) {
        const v = children[u] ? children[u][c] : 0;
        if (!v || !pos.has(v)) continue;
        const cp = pos.get(v);
        const on = pathSet.has(u) && pathSet.has(v);
        el("line", { x1: p.x, y1: p.y, x2: cp.x, y2: cp.y, stroke: on ? "#3b82f6" : "#cbd5e1", "stroke-width": on ? 2.4 : 1.4 }, stage.root);
        const label = edgeLabelPosition(p, cp);
        el("text", { x: label.x, y: label.y, "text-anchor": label.anchor, fill: on ? "#1d4ed8" : "#64748b", "font-size": 10.5, "font-weight": on ? 700 : 500 }, stage.root).textContent = String.fromCharCode(97 + c);
      }
    }
    for (const [u, p] of pos) {
      const on = pathSet.has(u);
      const charLabel = u === 0 ? "root" : (charOf[u] || "?");
      const countLabel = algo === "m1" ? (reported[u] ? " 已报告" : " 未报告") : algo === "m2" ? ` occ=${occ[u]}` : ` cnt=${cnt[u]}`;
      el("circle", { cx: p.x, cy: p.y, r: 15, fill: on ? "#dbeafe" : "#fff", stroke: end[u] ? "#16a34a" : (on ? "#3b82f6" : "#cbd5e1"), "stroke-width": 2 }, stage.root);
      el("text", { x: p.x, y: p.y + 1, "text-anchor": "middle", "dominant-baseline": "middle", fill: "#1f2937", "font-size": charLabel.length > 2 ? 8.5 : 12, "font-weight": 700 }, stage.root).textContent = charLabel;
      const label = `#${u}${end[u] ? ` end=${end[u]}` : ""}${countLabel}`;
      const fitted = fitText(label, 74, { baseSize: 9, pad: 0 });
      el("text", { x: p.x, y: p.y + 27, "text-anchor": "middle", fill: end[u] ? "#16a34a" : "#64748b", ...fitted.attrs }, stage.root).textContent = fitted.value;
    }
    let y = Math.max(...[...pos.values()].map((p) => p.y)) + 62;
    const start = Math.max(0, snap.textIndex - 10), endIndex = Math.min(snap.text.length, start + 24);
    const progress = `文本窗口 ${snap.text.length ? `${start + 1}..${endIndex}` : "空"} / ${snap.text.length} · 已读 ${snap.textIndex + 1} 个字符 · 自动机状态 #${snap.currentState}${algo === "m1" ? ` · 已匹配输入项 ${snap.totalMatched}` : ""}`;
    drawWrappedText(stage, progress, 28, y, { maxWidth: stage.w - 56, baseSize: 12 }); y += 30;
    const arr = drawArray(stage, { y, values: [...snap.text.slice(start, endIndex)], cellW: 30, gap: 4,
      sub: (_ch, i) => String(start + i + 1), role: (_ch, i) => start + i === snap.textIndex ? "active" : start + i < snap.textIndex ? "dim" : "base" });
    y += arr.height + 28;
    const queue = snap.phase.startsWith("topo") ? snap.topoQueue : snap.bfsQueue;
    if (!snap.done && (snap.phase.startsWith("topo") || snap.chain.length)) {
      const topology = snap.phase.startsWith("topo");
      stage.caption(topology ? "fail 树剩余孩子数：#节点 : in[u]（减到 0 才能入队，根除外）"
        : "本位置的非根 fail 链（左→右、上→下）；蓝色为本帧焦点，根不对应非空模式串", y + 10);
      y += 22;
      // 长链用可换行的节点格而非拼成长字符串，避免节点编号被折断或实际字体越界。
      const items = topology ? Array.from({ length: tot }, (_v, i) => i + 1) : snap.chain;
      const chips = drawChipRow(stage, { items, y, chipW: topology ? 64 : 46,
        label: (u) => topology ? `#${u}:${snap.inDeg[u]}` : `#${u}`, active: (u) => u === (topology ? event.to : snap.chain.at(-1)) });
      y += chips.height + 16;
    } else {
      const detail = snap.done ? "全部统计已完成；可拖动进度条，比较直接命中、沿链统计与由叶到根汇总的差别。"
        : "BFS 按深度求 fail；goto 中的补全转移只用于匹配，始终不作为 Trie 实线绘制。";
      const panel = drawWrappedText(stage, detail, 28, y, { maxWidth: stage.w - 56 }); y += panel.height + 12;
    }
    if (queue.length) {
      stage.caption(snap.phase.startsWith("topo") ? "fail 树拓扑队列（队首在左）" : "BFS 队列（队首在左）", y + 10); y += 22;
      const chips = drawChipRow(stage, { items: queue, y, chipW: 42, label: (u) => `#${u}` }); y += chips.height + 18;
    }
    stage.caption(algo === "m1" ? "各输入模式项：reported 控制只计一次（重复项共享终点，但各计一次）"
      : algo === "m2" ? "各输入模式项：occ 为逐位置沿 fail 链统计的出现次数"
        : snap.done ? "各输入模式项：cnt 已完成 fail 树汇总，是最终出现次数"
          : "各输入模式项：cnt 扫描后仍待汇总；处理完所有 fail 后代才是最终出现次数", y + 10);
    y += 22;
    const columns = 3, cellW = (stage.w - 56) / columns;
    snap.patterns.forEach((pattern, i) => {
      const nodeId = snap.pos[i], x = 28 + (i % columns) * cellW, rowY = y + Math.floor(i / columns) * 30;
      const value = nodeId == null ? "待插入" : algo === "m1" ? reported[nodeId] ? "已匹配" : "未匹配" : algo === "m2" ? occ[nodeId] : cnt[nodeId];
      const label = `${i + 1}. ${pattern} → ${nodeId == null ? "—" : `#${nodeId}`} : ${value}`;
      const fitted = fitText(label, cellW - 16, { baseSize: 11 });
      el("rect", { x, y: rowY, width: cellW - 8, height: 25, rx: 4, fill: "#f8fafc", stroke: "#e2e8f0" }, stage.root);
      el("text", { x: x + 8, y: rowY + 17, fill: "#334155", ...fitted.attrs }, stage.root).textContent = fitted.value;
    });
    stage.ensureHeight(y + Math.ceil(snap.patterns.length / columns) * 30 + 22);
  },

  *run(v) {
    const { patterns, text, algo } = v;
    const MAX = patterns.reduce((s, p) => s + p.length, 0) + 5;
    const node = Array.from({ length: MAX }, () => new Array(26).fill(0));
    const children = Array.from({ length: MAX }, () => new Array(26).fill(0));
    const charOf = new Array(MAX).fill("");
    const fail = new Array(MAX).fill(0);
    const failKnown = new Array(MAX).fill(false);
    const end = new Array(MAX).fill(0);
    const inDeg = new Array(MAX).fill(0);
    const cnt = new Array(MAX).fill(0);
    const occ = new Array(MAX).fill(0), reported = new Array(MAX).fill(false), directHits = new Array(MAX).fill(0);
    const pos = new Array(patterns.length).fill(null), processed = [], q = [], topoQ = [];
    let tot = 0, bfsHead = 0, topoHead = 0, textIndex = -1, currentState = 0, totalMatched = 0, chain = [], builtModel = null;
    const mk = (phase, note, path = [], event = {}, done = false, result = null) => ({
      ...(builtModel || { node: node.map((r) => r.slice()), children: children.map((r) => r.slice()), charOf: charOf.slice(),
        fail: fail.slice(), failKnown: failKnown.slice(), end: end.slice(), pos: pos.slice(), patterns: patterns.slice() }),
      cnt: cnt.slice(), occ: occ.slice(), reported: reported.slice(), directHits: directHits.slice(), inDeg: inDeg.slice(), text, algo,
      bfsQueue: q.slice(bfsHead), topoQueue: topoQ.slice(topoHead), processed: processed.slice(),
      tot, textIndex, currentState, totalMatched, chain: chain.slice(), path: path.slice(), event: structuredClone(event), phase, note, done, result,
    });

    yield mk("insert-start", "建 trie：插入所有模式串；此时尚未计算 fail。", [0]);
    for (let id = 0; id < patterns.length; id++) {
      const p = patterns[id];
      let u = 0;
      const path = [0];
      for (const ch of p) {
        const c = ch.charCodeAt(0) - 97;
        if (!node[u][c]) { node[u][c] = ++tot; children[u][c] = node[u][c]; charOf[node[u][c]] = ch; }
        u = node[u][c];
        path.push(u);
      }
      end[u]++;
      pos[id] = u;
      yield mk("insert", `插入模式串 "${p}"（结尾 #${u}，end=${end[u]}；重复模式项共用终点）。`, path);
    }

    // build（BFS 求 fail）
    yield mk("build-start", "build：BFS 求失配指针 fail，只在求出后画橙色虚线。", [0]);
    for (let c = 0; c < 26; c++) if (node[0][c]) {
      fail[node[0][c]] = 0;
      failKnown[node[0][c]] = true;
      inDeg[0]++;
      q.push(node[0][c]);
    }
    if (q.length) yield mk("build-init", "BFS 初始化：根的直接子节点 fail 均指向根。", q.slice());
    while (bfsHead < q.length) {
      const u = q[bfsHead++];
      yield mk("build-pop", `BFS 弹出 #${u}：它的 fail 已知，可以为下一层求 fail。`, [u, fail[u]]);
      for (let c = 0; c < 26; c++) {
        if (node[u][c]) {
          fail[node[u][c]] = node[fail[u]][c];
          failKnown[node[u][c]] = true;
          inDeg[fail[node[u][c]]]++;
          q.push(node[u][c]);
          const v = node[u][c];
          yield mk("build-fail", `节点 ${v} 的 fail = ${fail[v]}：从 fail[${u}]=${fail[u]} 读取字符 '${String.fromCharCode(97 + c)}' 的 goto（含补全转移）。`, [u, v, fail[u], fail[v]], { from: v, to: fail[v], parent: u, fallback: fail[u], c });
        } else {
          node[u][c] = node[fail[u]][c];
        }
      }
    }
    // 建树后这些数据永不变化，可安全共享只读快照；计数、入度和队列仍逐帧复制。
    const freeze = (items) => Object.freeze(items.slice());
    builtModel = Object.freeze({ node: Object.freeze(node.map(freeze)), children: Object.freeze(children.map(freeze)),
      charOf: freeze(charOf), fail: freeze(fail), failKnown: freeze(failKnown), end: freeze(end), pos: freeze(pos), patterns: freeze(patterns) });
    yield mk("build-complete", "Trie 和完整 goto 构建完成；实线仍只画原始 Trie 边。");

    // 匹配
    const results = [];
    if (algo === "m3") {
      for (textIndex = 0; textIndex < text.length; textIndex++) {
        const ch = text[textIndex];
        const c = ch.charCodeAt(0) - 97;
        const from = currentState;
        currentState = node[currentState][c]; cnt[currentState]++; directHits[currentState]++;
        yield mk("scan-hit", `读入 '${ch}'：goto(#${from},${ch})=#${currentState}，只做 cnt[${currentState}]++ → ${cnt[currentState]}；后缀贡献留到拓扑阶段。`, [currentState], { state: currentState, before: cnt[currentState] - 1, after: cnt[currentState] });
      }
      textIndex = text.length - 1;
      for (let i = 1; i <= tot; i++) if (inDeg[i] === 0) topoQ.push(i);
      yield mk("topo-init", "扫描结束：cnt 还只是直接命中数。fail 树从剩余孩子数为 0 的非根节点开始，孩子先于父亲处理。", topoQ);
      while (topoHead < topoQ.length) {
        const u = topoQ[topoHead++], to = fail[u], before = cnt[to], inBefore = inDeg[to];
        yield mk("topo-pop", `弹出 #${u}（剩余 fail 孩子为 0）：沿高亮虚线把其完整贡献传给 #${to}。`, [u, to], { from: u, to });
        cnt[to] += cnt[u]; inDeg[to]--; processed.push(u);
        if (to !== 0 && inDeg[to] === 0) topoQ.push(to);
        yield mk("topo-add", `cnt[${to}]：${before}+${cnt[u]}=${cnt[to]}；in[${to}]：${inBefore}→${inDeg[to]}。${to === 0 ? "根只接收，不入队，不向自己传播。" : inDeg[to] === 0 ? "所有孩子已处理，父节点入队。" : "仍需等待其它 fail 孩子。"}`,
          [u, to], { from: u, to, added: cnt[u], before, after: cnt[to], inBefore, inAfter: inDeg[to] });
      }
      patterns.forEach((p, id) => { results.push(`${p}: ${cnt[pos[id]]}`); });
      yield mk("complete", "fail 树由叶到根累加完成；各模式串从自己的终点读取次数，重复输入项共用次数。", [], {}, true, results.join("\n"));
    } else if (algo === "m2") {
      for (textIndex = 0; textIndex < text.length; textIndex++) {
        const ch = text[textIndex];
        const c = ch.charCodeAt(0) - 97;
        currentState = node[currentState][c]; chain = [];
        yield mk("scan", `读入 '${ch}'，走到 #${currentState}；沿非根 fail 链逐项累加，重叠出现也计入。`, [currentState]);
        const batched = [];
        for (let t = currentState; t; t = fail[t]) {
          const from = chain.length ? chain.at(-1) : null;
          chain.push(t); occ[t]++;
          if (chain.length <= 8) yield mk("occ-add", `访问 #${t}：occ[${t}] ${occ[t] - 1}→${occ[t]}${end[t] ? "，此终点的模式串在当前位置结束一次" : "（非终点也保留状态计数）"}。`, chain, { from, to: t, state: t, before: occ[t] - 1, after: occ[t] });
          else batched.push(t);
        }
        if (batched.length) yield mk("occ-batch", `长 fail 链：前 8 个状态已逐步展示；余下 ${batched.length} 个状态仍各执行 occ++，合并为这一帧（完整访问链与终点计数可见）。`, chain,
          { states: batched, from: chain[7], to: batched[0] });
      }
      textIndex = text.length - 1;
      let mx = 0;
      patterns.forEach((p, id) => { mx = Math.max(mx, occ[pos[id]]); });
      const top = patterns.filter((p, id) => occ[pos[id]] === mx);
      results.push(`最大出现次数 = ${mx}`);
      results.push(`出现最多的：${top.join("、")}`);
      yield mk("complete", "逐位置沿 fail 链统计完成，从各终点 occ 选出最多出现的模式项。", [], {}, true, results.join("\n"));
    } else {
      for (textIndex = 0; textIndex < text.length; textIndex++) {
        const ch = text[textIndex];
        const c = ch.charCodeAt(0) - 97;
        currentState = node[currentState][c]; chain = [];
        yield mk("scan", `读入 '${ch}'，走到 #${currentState}；开始检查尚未报告的 fail 链状态。`, [currentState]);
        for (let t = currentState; t; t = fail[t]) {
          const from = chain.length ? chain.at(-1) : null;
          chain.push(t);
          if (reported[t]) {
            yield mk("report-stop", `#${t} 已报告；其后缀链在先前访问时已经处理，可立即停止，不重复计数。`, chain, { from, to: t, state: t });
            break;
          }
          reported[t] = true; totalMatched += end[t];
          yield mk("report-add", `首次报告 #${t}：加 end=${end[t]}，累计匹配输入项 ${totalMatched}；标记 reported，随后沿 fail。`, chain, { from, to: t, state: t, added: end[t], total: totalMatched });
        }
      }
      textIndex = text.length - 1;
      results.push(`匹配模式串数（按输入项计） = ${totalMatched}`);
      yield mk("complete", "完成：同一模式输入项只报告一次；重复插入项由 end 的重数计入，非按字符串去重。", [], {}, true, results.join("\n"));
    }
  },
};
