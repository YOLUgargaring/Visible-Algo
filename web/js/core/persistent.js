// 持久化值数组：算法只读节点池；leaves() 仅给视图生成数组缓存。
// 已发布根可达的节点永不修改，写入过程中产生的根仅作为 draft 展示。
import { el, fitText } from "./scenes.js";

export class PersistentValues {
  constructor(a, sums = true) {
    this.n = a.length - 1;
    this.sums = sums;
    this.nodes = [{ left: 0, right: 0, value: 0, ver: -1 }];
    const build = (l, r) => {
      const id = this.nodes.length;
      this.nodes.push({ left: 0, right: 0, value: 0, ver: 0 });
      if (l === r) this.nodes[id].value = a[l];
      else {
        const md = (l + r) >> 1;
        const left = build(l, md), right = build(md + 1, r);
        Object.assign(this.nodes[id], { left, right, value: sums ? this.nodes[left].value + this.nodes[right].value : 0 });
      }
      return id;
    };
    this.root = build(1, this.n);
  }

  *write(root, pos, value, ver) {
    const nodes = this.nodes, start = nodes.length;
    const clone = (pre) => { nodes.push({ ...nodes[pre], ver }); return nodes.length - 1; };
    const draftRoot = clone(root), path = [];
    let old = root, node = draftRoot, l = 1, r = this.n;
    while (true) {
      path.push(node);
      yield { kind: "clone", root: draftRoot, start, old, node, l, r, pos, pending: path.slice() };
      if (l === r) break;
      const md = (l + r) >> 1, side = pos <= md ? "left" : "right";
      const child = clone(nodes[old][side]);
      nodes[node][side] = child; // 另一侧仍保留旧指针，直接共享。
      old = nodes[old][side]; node = child;
      if (side === "left") r = md; else l = md + 1;
    }
    const before = nodes[node].value;
    nodes[node].value = value;
    yield { kind: "write", root: draftRoot, start, old, node, l, r, pos, before, value, pending: path.slice(0, -1) };
    for (let i = path.length - 2; i >= 0; i--) {
      const id = path[i];
      if (this.sums) nodes[id].value = nodes[nodes[id].left].value + nodes[nodes[id].right].value;
      yield { kind: "pull", root: draftRoot, start, node: id, pos, pending: path.slice(0, i) };
    }
    return draftRoot;
  }

  *read(root, ql, qr = ql) {
    const nodes = this.nodes;
    let total = 0;
    function* walk(node, l, r) {
      yield { kind: "visit", node, l, r, ql, qr, total };
      if (ql <= l && r <= qr) {
        total += nodes[node].value;
        yield { kind: "take", node, l, r, ql, qr, value: nodes[node].value, total };
        return;
      }
      const md = (l + r) >> 1;
      if (ql <= md) yield* walk(nodes[node].left, l, md);
      if (qr > md) yield* walk(nodes[node].right, md + 1, r);
    }
    yield* walk(root, 1, this.n);
    return total;
  }

  leaves(root) {
    const out = new Array(this.n + 1).fill(0), nodes = this.nodes;
    const walk = (id, l, r) => {
      if (l === r) { out[l] = nodes[id].value; return; }
      const md = (l + r) >> 1;
      walk(nodes[id].left, l, md); walk(nodes[id].right, md + 1, r);
    };
    walk(root, 1, this.n);
    return out;
  }
}

// 同一值域位置内并列两版本，避免各画一棵大树时横向拥挤。
// 相同 #id 是同一个物理节点（只为比较重复绘制），#0 是每个值域上的隐式零树。
export function drawPersistentPair(stage, {
  n, nodes, leftRoot, rightRoot, y = 120, leftLabel = "旧版本", rightLabel = "新版本",
  field = "value", sums = true, values = null, active = [], activeRange = null, pending = [], freshFrom = null,
} = {}) {
  stage.ensureWidth(n * 94 + 56);
  const selected = new Set(active), waiting = new Set(pending), positions = [];
  let maxDepth = 0;
  const leafX = (i) => n === 1 ? stage.w / 2 : 70 + (i - 1) * (stage.w - 140) / (n - 1);
  function walk(a, b, l, r, depth) {
    const slot = { a, b, l, r, x: (leafX(l) + leafX(r)) / 2, y: y + depth * 94, children: [] };
    positions.push(slot); maxDepth = Math.max(maxDepth, depth);
    if (l < r) {
      const md = (l + r) >> 1;
      slot.children.push(walk(nodes[a].left, nodes[b].left, l, md, depth + 1));
      slot.children.push(walk(nodes[a].right, nodes[b].right, md + 1, r, depth + 1));
    }
    return slot;
  }
  walk(leftRoot, rightRoot, 1, n, 0);
  const bottom = y + maxDepth * 94 + 42;
  stage.ensureHeight(bottom + 12);
  const label = `${leftLabel}（左） / ${rightLabel}（右） · 相同 #编号 = 共享节点；绿色 = 本次新建`;
  const heading = fitText(label, stage.w - 48, { baseSize: 12 });
  el("text", { x: stage.w / 2, y: y - 48, "text-anchor": "middle", fill: "#64748b", ...heading.attrs }, stage.root).textContent = heading.value;
  for (const p of positions) for (const child of p.children) {
    for (const [side, offset] of [["a", -12], ["b", 12]]) {
      el("line", { x1: p.x + offset, y1: p.y + 35, x2: child.x + offset, y2: child.y - 35,
        stroke: side === "b" && p.b !== p.a ? "#16a34a" : "#cbd5e1", "stroke-width": 1.4,
        "stroke-dasharray": side === "a" && p.a !== p.b ? "3 3" : "" }, stage.root);
    }
  }
  for (const p of positions) {
    el("rect", { x: p.x - 43, y: p.y - 35, width: 86, height: 70, rx: 7, fill: "#f8fafc", stroke: "#cbd5e1" }, stage.root);
    const title = p.l === p.r && values ? `值 ${values[p.l - 1]}` : `[${p.l},${p.r}]`;
    const fittedTitle = fitText(title, 80, { baseSize: 10 });
    el("text", { x: p.x, y: p.y - 23, "text-anchor": "middle", fill: "#64748b", ...fittedTitle.attrs }, stage.root).textContent = fittedTitle.value;
    for (const [id, offset] of [[p.a, -21], [p.b, 21]]) {
      const isNew = id > 0 && freshFrom != null && id >= freshFrom;
      const on = (id > 0 && selected.has(id)) || (activeRange && p.l === activeRange[0] && p.r === activeRange[1]);
      el("rect", { x: p.x + offset - 20, y: p.y - 17, width: 40, height: 48, rx: 4,
        fill: on ? "#f3e8ff" : isNew ? "#dcfce7" : p.a === p.b ? "#e2e8f0" : "#fff",
        stroke: on ? "#9333ea" : isNew ? "#16a34a" : "none" }, stage.root);
      el("text", { x: p.x + offset, y: p.y - 3, "text-anchor": "middle", fill: "#64748b", "font-size": 9 }, stage.root).textContent = `#${id}`;
      const val = waiting.has(id) ? "待回溯" : !sums && p.l !== p.r ? "·" : nodes[id][field];
      const fitted = fitText(val, 40, { baseSize: 11, pad: 4 });
      el("text", { x: p.x + offset, y: p.y + 14, "text-anchor": "middle", fill: on ? "#7e22ce" : "#1f2937", ...fitted.attrs }, stage.root).textContent = fitted.value;
    }
  }
  return bottom;
}
