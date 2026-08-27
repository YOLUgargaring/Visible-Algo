// 线段树通用布局：把 [1,n] 的线段树节点映射到 2D 坐标。
// X/Y 为 Map(node -> 坐标)，SEG 为 Map(node -> [l,r])。供 seg-max / seg-lazy / seg-beats 复用。

export function layoutSeg(n) {
  const X = new Map(), Y = new Map(), SEG = new Map();
  let maxDepth = 0;
  const leafX = (i) => (n === 1 ? 480 : 70 + (i - 1) * ((960 - 140) / (n - 1)));
  function rec(node, l, r, depth) {
    maxDepth = Math.max(maxDepth, depth);
    SEG.set(node, [l, r]);
    if (l === r) { X.set(node, leafX(l)); Y.set(node, 70 + depth * 62); return X.get(node); }
    const md = (l + r) >> 1;
    const xl = rec(node * 2, l, md, depth + 1);
    const xr = rec(node * 2 + 1, md + 1, r, depth + 1);
    const x = (xl + xr) / 2;
    X.set(node, x); Y.set(node, 70 + depth * 62);
    return x;
  }
  rec(1, 1, n, 0);
  return { X, Y, SEG, requiredWidth: 960, requiredHeight: 70 + maxDepth * 62 + 42, maxDepth };
}

// 从某个根节点遍历得到可持久化线段树（左/右指针式）的节点布局。
// nodes[idx] 需有 {left, right}；m 为叶子个数（值域/排名个数），y0 为根节点 y 坐标。
export function layoutPersist(rootIdx, nodes, m, y0 = 130) {
  const X = new Map(), Y = new Map(), SEG = new Map();
  let maxDepth = 0;
  const leafX = (i) => (m === 1 ? 480 : 70 + (i - 1) * ((960 - 140) / (m - 1)));
  function rec(idx, l, r, depth) {
    maxDepth = Math.max(maxDepth, depth);
    SEG.set(idx, [l, r]);
    if (l === r) { X.set(idx, leafX(l)); Y.set(idx, y0 + depth * 58); return X.get(idx); }
    const md = (l + r) >> 1;
    const xl = rec(nodes[idx].left, l, md, depth + 1);
    const xr = rec(nodes[idx].right, md + 1, r, depth + 1);
    const x = (xl + xr) / 2;
    X.set(idx, x); Y.set(idx, y0 + depth * 58);
    return x;
  }
  rec(rootIdx, 1, m, 0);
  return { X, Y, SEG, requiredWidth: 960, requiredHeight: y0 + maxDepth * 58 + 30, maxDepth };
}
