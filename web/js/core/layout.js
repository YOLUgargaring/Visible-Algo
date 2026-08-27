// 布局工具：把抽象的图/树节点换算成 2D 坐标，供各类 Scene 使用。

function clamp(x, lo, hi) {
  return Math.max(lo, Math.min(hi, x));
}

/**
 * 层次（BFS）布局：适合有根树 / trie / 线段树 / 层次 DAG。
 *
 * 这里的布局不是把每个根都放进同一整段宽度，而是先按子树叶子数
 * 给森林中的每棵树分配横向空间；纵向优先保留节点之间的最小间距，
 * 内容较深时扩展舞台高度，避免节点和说明文字互相覆盖。
 *
 * @param {number[]|Set<number>} roots 根节点集合
 * @param {(id:any)=>any[]} childrenOf 返回某节点的子节点数组
 * @param {{w?:number,h?:number,gapY?:number,minGapY?:number,minLeafSpan?:number,padX?:number,padY?:number,bottomPad?:number}} opts
 * @returns {Map<any,{x:number,y:number,depth:number}>}
 */
export function hierarchyLayout(roots, childrenOf, {
  w = 960, h = 460, gapY = 66, padX = 40, padY = 40, bottomPad = 36,
  minGapY = 42, minLeafSpan = 34,
} = {}) {
  const rootList = [...roots];

  // 1) 自底向上计算子树叶子数，作为水平占位权重。
  const weight = new Map();
  const visiting = new Set();
  function calcWeight(id) {
    if (weight.has(id)) return weight.get(id);
    // 正常输入是树/森林；这个保护避免异常数据让布局递归失控。
    if (visiting.has(id)) return 1;
    visiting.add(id);
    const kids = childrenOf(id) || [];
    let total = 0;
    for (const k of kids) total += calcWeight(k);
    visiting.delete(id);
    const result = Math.max(1, total);
    weight.set(id, result);
    return result;
  }
  for (const r of rootList) calcWeight(r);

  // 2) 找到最大深度，据舞台高度计算安全的层间距。
  let maxDepth = 0;
  function scanDepth(id, depth, path = new Set()) {
    if (path.has(id)) return;
    maxDepth = Math.max(maxDepth, depth);
    const nextPath = new Set(path);
    nextPath.add(id);
    for (const k of childrenOf(id) || []) scanDepth(k, depth + 1, nextPath);
  }
  for (const r of rootList) scanDepth(r, 0);
  const top = Math.max(30, padY);
  const bottom = Math.max(24, bottomPad);
  const usableHeight = Math.max(0, h - top - bottom);
  const requestedGapY = Number.isFinite(gapY) ? Math.max(0, gapY) : 0;
  const minimumGapY = Number.isFinite(minGapY) ? Math.max(0, minGapY) : 0;
  const safeGapY = maxDepth === 0 ? 0 : Math.max(minimumGapY, Math.min(requestedGapY, usableHeight / maxDepth));

  // 3) 自顶向下分配坐标。每个根得到自己独立的横向区间。
  const pos = new Map();
  function place(id, depth, left, right) {
    if (pos.has(id)) return;
    const x = (left + right) / 2;
    const y = top + depth * safeGapY;
    pos.set(id, { x, y, depth });
    const kids = childrenOf(id) || [];
    if (!kids.length) return;
    let cursor = left;
    const parentWeight = weight.get(id) || 1;
    for (const k of kids) {
      const span = (weight.get(k) ?? 1) * (right - left) / parentWeight;
      place(k, depth + 1, cursor, cursor + span);
      cursor += span;
    }
  }

  const totalWeight = rootList.reduce((sum, r) => sum + (weight.get(r) ?? 1), 0) || 1;
  const innerWidth = Math.max(0, w - 2 * padX);
  const minimumLeafSpan = Number.isFinite(minLeafSpan) ? Math.max(0, minLeafSpan) : 0;
  const leafSpan = Math.max(minimumLeafSpan, innerWidth / totalWeight);
  const layoutWidth = Math.max(w, 2 * padX + totalWeight * leafSpan);
  const layoutInnerWidth = Math.max(0, layoutWidth - 2 * padX);
  let cursor = padX;
  for (const r of rootList) {
    const span = layoutInnerWidth * (weight.get(r) ?? 1) / totalWeight;
    place(r, 0, cursor, cursor + span);
    cursor += span;
  }
  // Map 仍保持原有接口，同时附带布局所需尺寸，调用方可以让 Stage
  // 扩展画布而不是把深层节点压到彼此重叠。
  pos.requiredWidth = layoutWidth;
  pos.requiredHeight = Math.max(h, top + maxDepth * safeGapY + bottom);
  pos.maxDepth = maxDepth;
  pos.gapY = safeGapY;
  return pos;
}

/**
 * 计算树边标签的位置。单链节点通常会落在同一条竖线上，标签若仍放在
 * 边的中点会被边线穿过；此时把标签移到边的右侧并改用左对齐。
 */
export function edgeLabelPosition(a, b, { offset = 10, verticalThreshold = 18 } = {}) {
  const dx = b.x - a.x;
  const midX = (a.x + b.x) / 2;
  const midY = (a.y + b.y) / 2;
  if (Math.abs(dx) < verticalThreshold) return { x: midX + offset, y: midY + 4, anchor: "start" };
  return { x: midX, y: midY - 5, anchor: "middle" };
}

/**
 * 圆形布局：适合一般图（最短路 / MST / 割点等）。
 * 会根据舞台尺寸限制半径，给节点圆和节点附加标签预留边距。
 * @param {number} n 节点数（1-based）
 * @param {{cx?:number,cy?:number,r?:number,w?:number,h?:number,padX?:number,padY?:number,nodeR?:number,labelPad?:number}} opts
 */
export function circularLayout(n, {
  cx = 480, cy = 230, r = 190, w = 960, h = 460,
  padX = 42, padY = 34, nodeR = 18, labelPad = 36,
} = {}) {
  const pos = new Map();
  const safeCx = clamp(cx, padX + nodeR, w - padX - nodeR);
  const top = padY + nodeR;
  const bottom = Math.max(top, h - padY - nodeR - labelPad);
  const safeCy = clamp(cy, top, bottom);
  const requestedRadius = Number.isFinite(r) ? Math.max(0, r) : 0;
  const safeRadius = Math.max(0, Math.min(
    requestedRadius,
    safeCx - (padX + nodeR),
    (w - padX - nodeR) - safeCx,
    safeCy - top,
    bottom - safeCy,
  ));

  if (n === 1) {
    pos.set(1, { x: safeCx, y: safeCy });
    return pos;
  }
  for (let i = 1; i <= n; i++) {
    const ang = -Math.PI / 2 + ((i - 1) / Math.max(1, n)) * 2 * Math.PI;
    pos.set(i, { x: safeCx + safeRadius * Math.cos(ang), y: safeCy + safeRadius * Math.sin(ang) });
  }
  return pos;
}

/**
 * 二分图双列布局：左右两侧节点分别在安全的上下边距内均匀排布。
 * 返回的 Map 使用左侧 1..leftCount、右侧 leftCount+1..leftCount+rightCount 编号。
 */
export function bipartiteLayout(leftCount, rightCount, {
  w = 960, h = 460, leftX = 220, rightX = 740, padY = 44, nodeR = 16,
} = {}) {
  const pos = new Map();
  const top = padY + nodeR;
  const bottom = Math.max(top, h - padY - nodeR);
  const yAt = (index, count) => count <= 1 ? (top + bottom) / 2 : top + index * (bottom - top) / (count - 1);
  for (let i = 0; i < leftCount; i++) pos.set(i + 1, { x: leftX, y: yAt(i, leftCount) });
  for (let j = 0; j < rightCount; j++) pos.set(leftCount + j + 1, { x: rightX, y: yAt(j, rightCount) });
  return pos;
}

/**
 * 简易力导向布局：为无坐标的图给出一个较均匀的初始布局（后续板块可替换为更强引擎）。
 * @param {number} n 节点数
 * @param {Array<[number,number]>} edges [u,v] 边集
 */
export function forceLayout(n, edges, {
  cx = 480, cy = 230, r = 190, iters = 160, w = 960, h = 460, pad = 42,
} = {}) {
  const pos = new Map();
  // 先放圆上
  const base = circularLayout(n, { cx, cy, r, w, h, padX: pad, padY: pad });
  for (const [i, p] of base) pos.set(i, { ...p });

  for (let it = 0; it < iters; it++) {
    // 斥力（O(n^2)，仅小图）
    const disp = new Map();
    for (let i = 1; i <= n; i++) disp.set(i, { x: 0, y: 0 });
    for (let i = 1; i <= n; i++) {
      for (let j = i + 1; j <= n; j++) {
        const a = pos.get(i), b = pos.get(j);
        let dx = a.x - b.x, dy = a.y - b.y;
        let d2 = dx * dx + dy * dy;
        if (d2 < 1) { dx = Math.random() - .5; dy = Math.random() - .5; d2 = 1; }
        const f = 3000 / d2;
        const d = Math.sqrt(d2);
        const ux = dx / d, uy = dy / d;
        disp.get(i).x += ux * f; disp.get(i).y += uy * f;
        disp.get(j).x -= ux * f; disp.get(j).y -= uy * f;
      }
    }
    // 引力（边）
    for (const [u, v] of edges) {
      const a = pos.get(u), b = pos.get(v);
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.max(1, Math.sqrt(dx * dx + dy * dy));
      const f = (d * d) / 900;
      disp.get(u).x += (dx / d) * f; disp.get(u).y += (dy / d) * f;
      disp.get(v).x -= (dx / d) * f; disp.get(v).y -= (dy / d) * f;
    }
    for (let i = 1; i <= n; i++) {
      const p = pos.get(i), dd = disp.get(i);
      p.x = Math.max(pad, Math.min(w - pad, p.x + dd.x * 0.06));
      p.y = Math.max(pad, Math.min(h - pad, p.y + dd.y * 0.06));
    }
  }
  return pos;
}
