// 板块：AC 自动机（三合一）。
// 忠实映射 C++ 模板（字符串/AC自动机_1、_2、_3）：
//   模式 1 只统计出现过的敏感词个数；模式 2 统计出现次数最多的模式串；模式 3 fail 树拓扑优化统计每个模式串出现次数。

import { Stage, el } from "../core/scenes.js";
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

  principle: `AC 自动机 = 字典树 + 失配指针（fail）。$fail[u]$ 指向 $u$ 的最长「既是后缀又是某模式串前缀」的节点。
<ul>
<li><b>建 trie</b>：把所有模式串插入。</li>
<li><b>build</b>：BFS 求 fail——对每个节点的每个字符，其子节点的 $fail$ 指向 $fail[u]$ 的对应子节点。</li>
<li><b>匹配</b>：沿文本字符走 trie，走到节点后沿 fail 链向上统计（模式 3 用 fail 树拓扑一次性累加，避免重复走链）。</li>
</ul>`,
  boundsNote: `模式串：每行一个，仅小写字母，总长 ≤ 200；文本：单行小写字母，长度 ≤ 200。`,

  inputs: [
    { type: "textarea", id: "patterns", label: "模式串（每行一个）", rows: 4, value: "he\nshe\nhis\nhers", placeholder: "he\nshe" },
    { type: "text", id: "text", label: "文本", value: "ushers" },
    { type: "select", id: "algo", label: "模式", value: "m1", options: [{ value: "m1", label: "1·只统计出现敏感词个数" }, { value: "m2", label: "2·查询出现最多的" }, { value: "m3", label: "3·fail优化统计每个串" }] },
  ],

  problems: [
    { name: "洛谷 P3808 · AC自动机（统计个数）", url: "https://www.luogu.com.cn/problem/P3808", tpl: true },
    { name: "洛谷 P3796 · AC自动机加强版（最多出现）", url: "https://www.luogu.com.cn/problem/P3796", tpl: true },
    { name: "洛谷 P5357 · AC自动机二次加强（fail优化）", url: "https://www.luogu.com.cn/problem/P5357", tpl: true },
  ],
  recommended: [],

  parse(raw) {
    const patterns = String(raw.patterns || "").split(/\n/).map((x) => x.trim()).filter(Boolean);
    if (!patterns.length) return { ok: false, error: "请至少输入一个模式串。" };
    for (const p of patterns) if (!/^[a-z]+$/.test(p)) return { ok: false, error: `模式串仅支持小写字母：${p}` };
    const text = String(raw.text || "").trim();
    if (!/^[a-z]*$/.test(text)) return { ok: false, error: "文本仅支持小写字母。" };
    return { ok: true, value: { patterns, text, algo: raw.algo } };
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

  render(snap, stage) {
    stage.clear();
    stage.setWidth(960);
    stage.setHeight(440);
    const { node, children, charOf, fail, failKnown, end, tot, path, cnt } = snap;
    const childrenOf = (u) => { const r = []; for (let c = 0; c < 26; c++) if (children[u] && children[u][c]) r.push(children[u][c]); return r; };
    const pos = hierarchyLayout([0], childrenOf, { w: stage.w, h: stage.h, gapY: 54, minGapY: 44, minLeafSpan: 34, padX: 40, bottomPad: 42 });
    stage.ensureSize(pos.requiredWidth, pos.requiredHeight);
    const pathSet = new Set(path);
    stage.caption("AC 自动机：实线标注字符；橙色虚线箭头表示已建立的 fail 指针", 20);

    // 失配指针：只绘制已经在 BFS 中计算出的指针，并用弯曲路径避开 Trie 边。
    for (let u = 1; u <= tot; u++) {
      if (!failKnown[u] || !pos.has(u) || !pos.has(fail[u])) continue;
      const a = pos.get(u), b = pos.get(fail[u]);
      const dx = b.x - a.x, dy = b.y - a.y;
      const length = Math.max(1, Math.hypot(dx, dy));
      const bend = Math.max(24, Math.min(72, length * 0.28));
      const side = u % 2 ? 1 : -1;
      const cx = Math.max(24, Math.min(stage.w - 24, (a.x + b.x) / 2 - (dy / length) * bend * side));
      const cy = Math.max(24, Math.min(stage.h - 24, (a.y + b.y) / 2 + (dx / length) * bend * side));
      const d = `M ${a.x} ${a.y} Q ${cx} ${cy} ${b.x} ${b.y}`;
      el("path", { d, fill: "none", stroke: "#f59e0b", "stroke-width": 1.5, "stroke-dasharray": "5 4", "marker-end": "url(#fail-arrow)", opacity: 0.82 }, stage.root);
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
      const countLabel = cnt && cnt[u] ? ` cnt=${cnt[u]}` : "";
      el("circle", { cx: p.x, cy: p.y, r: 15, fill: on ? "#dbeafe" : "#fff", stroke: end[u] ? "#16a34a" : (on ? "#3b82f6" : "#cbd5e1"), "stroke-width": 2 }, stage.root);
      el("text", { x: p.x, y: p.y + 1, "text-anchor": "middle", "dominant-baseline": "middle", fill: "#1f2937", "font-size": charLabel.length > 2 ? 8.5 : 12, "font-weight": 700 }, stage.root).textContent = charLabel;
      el("text", { x: p.x, y: p.y + 27, "text-anchor": "middle", fill: end[u] ? "#16a34a" : "#64748b", "font-size": 9, "font-weight": 500 }, stage.root).textContent = `#${u}${end[u] ? ` end=${end[u]}` : ""}${countLabel}`;
    }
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
    const pos = new Array(patterns.length).fill(0);
    let tot = 0;
    const mk = (note, path = [], done = false, result = null) => ({ node: node.map((r) => r.slice()), children: children.map((r) => r.slice()), charOf: charOf.slice(), fail: fail.slice(), failKnown: failKnown.slice(), end: end.slice(), cnt: cnt.slice(), tot, path: path.slice(), note, done, result });

    yield mk("建 trie：插入所有模式串。", [0]);
    for (let id = 0; id < patterns.length; id++) {
      const p = patterns[id];
      let u = 0;
      for (const ch of p) {
        const c = ch.charCodeAt(0) - 97;
        if (!node[u][c]) { node[u][c] = ++tot; children[u][c] = node[u][c]; charOf[node[u][c]] = ch; }
        u = node[u][c];
      }
      end[u]++;
      pos[id] = u;
      yield mk(`插入模式串 "${p}"（结尾节点 ${u}，end=${end[u]}）。`, []);
    }

    // build（BFS 求 fail）
    yield mk("build：BFS 求失配指针 fail。", [0]);
    const q = [];
    for (let c = 0; c < 26; c++) if (node[0][c]) {
      fail[node[0][c]] = 0;
      failKnown[node[0][c]] = true;
      q.push(node[0][c]);
    }
    if (q.length) yield mk("BFS 初始化：根的直接子节点 fail 均指向根。", q.slice());
    while (q.length) {
      const u = q.shift();
      for (let c = 0; c < 26; c++) {
        if (node[u][c]) {
          fail[node[u][c]] = node[fail[u]][c];
          failKnown[node[u][c]] = true;
          inDeg[fail[node[u][c]]]++;
          q.push(node[u][c]);
          yield mk(`节点 ${node[u][c]} 的 fail = ${fail[node[u][c]]}。`, []);
        } else {
          node[u][c] = node[fail[u]][c];
        }
      }
    }

    // 匹配
    const results = [];
    if (algo === "m3") {
      let u = 0;
      for (const ch of text) {
        const c = ch.charCodeAt(0) - 97;
        u = node[u][c];
        cnt[u]++;
        yield mk(`读入 '${ch}'，走到节点 ${u}，cnt[${u}]++ → ${cnt[u]}。`, [u]);
      }
      const topoQ = [];
      for (let i = 1; i <= tot; i++) if (inDeg[i] === 0) topoQ.push(i);
      while (topoQ.length) {
        const u = topoQ.shift();
        cnt[fail[u]] += cnt[u];
        inDeg[fail[u]]--;
        if (inDeg[fail[u]] === 0) topoQ.push(fail[u]);
      }
      patterns.forEach((p, id) => { results.push(`${p}: ${cnt[pos[id]]}`); });
      yield mk("fail 树拓扑累加完成。", [], true, results.join("\n"));
    } else if (algo === "m2") {
      const occ = new Array(MAX).fill(0);
      let u = 0;
      for (const ch of text) {
        const c = ch.charCodeAt(0) - 97;
        u = node[u][c];
        let t = u;
        while (t) { occ[t]++; t = fail[t]; }
        yield mk(`读入 '${ch}'，沿 fail 链统计出现次数。`, [u]);
      }
      let mx = 0;
      patterns.forEach((p, id) => { mx = Math.max(mx, occ[pos[id]]); });
      const top = patterns.filter((p, id) => occ[pos[id]] === mx);
      results.push(`最大出现次数 = ${mx}`);
      results.push(`出现最多的：${top.join("、")}`);
      yield mk("完成。", [], true, results.join("\n"));
    } else {
      let u = 0, res = 0;
      const reported = new Array(MAX).fill(false);
      for (const ch of text) {
        const c = ch.charCodeAt(0) - 97;
        u = node[u][c];
        let t = u;
        while (t && !reported[t]) {
          res += end[t];
          reported[t] = true;
          t = fail[t];
        }
        yield mk(`读入 '${ch}'，沿 fail 链统计（每个模式串只计一次）。`, [u]);
      }
      results.push(`不同模式串匹配数 = ${res}`);
      yield mk("完成。", [], true, results.join("\n"));
    }
  },
};
