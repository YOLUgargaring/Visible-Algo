// 板块：字典树 Trie。
// 忠实映射 C++ 模板（字符串/字典树Trie.cpp）：
//   每个节点存 pass（经过该前缀的串数）、end（以该节点结尾的串数）；支持插入/前缀计数/查找/前缀判断。

import { Stage, el } from "../core/scenes.js";
import { edgeLabelPosition, hierarchyLayout } from "../core/layout.js";

export default {
  id: "trie",
  name: "字典树",
  category: "字符串",
  codeFile: "字符串/字典树Trie.cpp",

  summary: "多模式字符串的前缀树：插入、前缀计数、查找、前缀判断。",

  principle: `字典树（Trie）把字符串按字符逐层展开成一棵树，公共前缀共享同一条路径。
<ul>
<li><b>插入</b>：沿每个字符下钻，途经节点的 $pass+1$；最后一个字符所在节点的 $end+1$。</li>
<li><b>countPrefix(p)</b>：走到前缀 $p$ 对应节点，返回其 $pass$（以 $p$ 为前缀的串数）。</li>
<li><b>search(w)/startsWith(p)</b>：判断是否存在完整单词 / 是否存在该前缀。</li>
</ul>`,
  boundsNote: `单词：空格/换行分隔，仅小写字母，总字符 ≤ 200；查询：每行 <code>p 前缀</code>（前缀计数）/ <code>s 单词</code>（查找）/ <code>t 前缀</code>（前缀判断）。`,

  inputs: [
    { type: "textarea", id: "words", label: "单词（空格/换行分隔）", rows: 3, value: "the a there answer", placeholder: "the a there" },
    { type: "textarea", id: "queries", label: "查询（每行一条）", rows: 3, value: "p th\ns the\nt th", hint: "p 前缀计数 | s 查找 | t 前缀判断" },
  ],

  problems: [
    { name: "洛谷 P8306 · 字典树", url: "https://www.luogu.com.cn/problem/P8306", tpl: true },
  ],
  recommended: [],

  parse(raw) {
    const words = String(raw.words || "").trim().split(/\s+/).filter(Boolean);
    if (!words.length) return { ok: false, error: "请至少输入一个单词。" };
    for (const w of words) if (!/^[a-z]+$/.test(w)) return { ok: false, error: `单词仅支持小写字母：${w}` };
    const queries = [];
    for (const line of String(raw.queries || "").split(/\n/).map((x) => x.trim()).filter(Boolean)) {
      const sp = line.indexOf(" ");
      const op = sp < 0 ? line : line.slice(0, sp);
      const val = sp < 0 ? "" : line.slice(sp + 1).trim();
      if ((op === "p" || op === "s" || op === "t") && /^[a-z]*$/.test(val)) queries.push({ op, val });
      else return { ok: false, error: `查询格式错误：${line}` };
    }
    return { ok: true, value: { words, queries } };
  },

  randomExample() {
    const pool = ["the", "a", "there", "answer", "any", "by", "bye", "their"];
    const words = [];
    for (let i = 0; i < 5; i++) words.push(pool[Math.floor(Math.random() * pool.length)]);
    return { words: [...new Set(words)].join(" "), queries: "p t\ns the" };
  },

  render(snap, stage) {
    stage.clear();
    stage.setWidth(960);
    stage.setHeight(420);
    const { children, pass, end, path } = snap;
    const childrenOf = (node) => [...(children[node] || new Map()).entries()].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([, v]) => v);
    const pos = hierarchyLayout([0], childrenOf, { w: stage.w, h: stage.h, gapY: 56, minGapY: 44, minLeafSpan: 34, padX: 40, bottomPad: 40 });
    stage.ensureSize(pos.requiredWidth, pos.requiredHeight);
    const pathSet = new Set(path);
    for (const [node, p] of pos) {
      for (const [ch, c] of children[node] || new Map()) {
        const cp = pos.get(c);
        if (!cp) continue;
        const on = pathSet.has(node) && pathSet.has(c);
        el("line", { x1: p.x, y1: p.y, x2: cp.x, y2: cp.y, stroke: on ? "#3b82f6" : "#cbd5e1", "stroke-width": on ? 2.4 : 1.4 }, stage.root);
        const label = edgeLabelPosition(p, cp);
        el("text", { x: label.x, y: label.y, "text-anchor": label.anchor, fill: on ? "#1d4ed8" : "#94a3b8", "font-size": 10.5, "font-weight": on ? 700 : 400 }, stage.root).textContent = ch;
      }
    }
    for (const [node, p] of pos) {
      const on = pathSet.has(node);
      const isEnd = end[node] > 0;
      el("circle", { cx: p.x, cy: p.y, r: 15, fill: on ? "#dbeafe" : "#fff", stroke: isEnd ? "#16a34a" : (on ? "#3b82f6" : "#cbd5e1"), "stroke-width": 2 }, stage.root);
      el("text", { x: p.x, y: p.y + 1, "text-anchor": "middle", "dominant-baseline": "middle", fill: "#1f2937", "font-size": 11, "font-weight": 600 }, stage.root).textContent = pass[node];
    }
  },

  *run(v) {
    const { words, queries } = v;
    const children = [new Map()];
    const pass = [0], end = [0];
    const mk = (note, path = [], done = false, result = null) => ({ children: children.map((m) => new Map(m)), pass: pass.slice(), end: end.slice(), path: path.slice(), note, done, result });

    yield mk("空字典树（只有根）。", [0]);
    for (const w of words) {
      let node = 0; const path = [0];
      pass[0]++;
      for (const ch of w) {
        if (!children[node].has(ch)) { children[node].set(ch, children.length); children.push(new Map()); pass.push(0); end.push(0); }
        node = children[node].get(ch);
        pass[node]++;
        path.push(node);
        yield mk(`插入 "${w}"：沿字符 '${ch}' 下钻，pass[${node}]++ → ${pass[node]}。`, path);
      }
      end[node]++;
      yield mk(`插入 "${w}" 完成：end[${node}]++ → ${end[node]}。`, path);
    }

    const results = [];
    for (const q of queries) {
      if (q.op === "p") {
        let node = 0; const path = [0]; let ok = true;
        for (const ch of q.val) {
          if (!children[node].has(ch)) { ok = false; break; }
          node = children[node].get(ch); path.push(node);
        }
        const ans = ok ? pass[node] : 0;
        results.push(`countPrefix(${q.val}) = ${ans}`);
        yield mk(`前缀 "${q.val}" 的计数 = ${ans}。`, path);
      } else if (q.op === "s") {
        let node = 0; const path = [0]; let ok = true;
        for (const ch of q.val) {
          if (!children[node].has(ch)) { ok = false; break; }
          node = children[node].get(ch); path.push(node);
        }
        const ans = ok && end[node] > 0 ? 1 : 0;
        results.push(`search(${q.val}) = ${ans}`);
        yield mk(`查找 "${q.val}"：${ans ? "存在" : "不存在"}。`, path);
      } else {
        let node = 0; const path = [0]; let ok = true;
        for (const ch of q.val) {
          if (!children[node].has(ch)) { ok = false; break; }
          node = children[node].get(ch); path.push(node);
        }
        const ans = ok ? 1 : 0;
        results.push(`startsWith(${q.val}) = ${ans}`);
        yield mk(`前缀 "${q.val}"：${ans ? "存在" : "不存在"}。`, path);
      }
    }
    yield mk("完成。", [], true, results.join("\n"));
  },
};
