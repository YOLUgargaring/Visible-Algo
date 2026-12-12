export const MO_LIMITS = { length: 16, queries: 8, operations: 12, k: 100_000, color: 1_000_000 };

function positiveInteger(token, max) {
  return /^\+?\d+$/.test(token) && Number(token) >= 1 && Number(token) <= max;
}

export function parseMoInput(raw, modified) {
  const limit = modified ? MO_LIMITS.color : String(raw.k ?? "");
  if (!modified && !positiveInteger(limit, MO_LIMITS.k)) {
    return { ok: false, error: `k 必须是 1～${MO_LIMITS.k} 的整数。` };
  }
  const arrayText = String(raw.values ?? "").trim();
  const tokens = arrayText ? arrayText.split(/\s+/) : [];
  if (tokens.length < 1 || tokens.length > MO_LIMITS.length || tokens.some(token => !positiveInteger(token, Number(limit)))) {
    return { ok: false, error: `请输入 1～${MO_LIMITS.length} 个 1～${Number(limit)} 的整数，使用空白分隔。` };
  }
  const values = tokens.map(Number), queries = [], modifications = [];
  const lines = String((modified ? raw.operations : raw.queries) ?? "").split(/\n/).map(line => line.trim()).filter(Boolean);
  const maxLines = modified ? MO_LIMITS.operations : MO_LIMITS.queries;
  if (lines.length < 1 || lines.length > maxLines) {
    return { ok: false, error: `请输入 1～${maxLines} 行${modified ? "查询或改色" : "查询"}。` };
  }
  for (const [index, line] of lines.entries()) {
    const fields = line.split(/\s+/);
    const type = modified ? fields.shift() : "Q";
    const [first, second] = fields;
    if (type === "Q" && fields.length === 2 && positiveInteger(first, values.length)
        && positiveInteger(second, values.length) && Number(first) <= Number(second)) {
      queries.push({ id: queries.length, l: Number(first), r: Number(second), t: modifications.length });
    } else if (type === "R" && fields.length === 2 && positiveInteger(first, values.length) && positiveInteger(second, MO_LIMITS.color)) {
      modifications.push({ p: Number(first), color: Number(second) });
    } else {
      const format = modified ? "Q l r 或 R p c" : "l r";
      return { ok: false, error: `第 ${index + 1} 条记录无效。请填写 ${format}，并检查端点、位置${modified ? "和颜色" : ""}范围。` };
    }
  }
  return { ok: true, value: { values, queries, modifications } };
}

// 网页共享计数器；各题通过贡献函数决定 add/del 的维护规则。
function frequencyPolicy(array, contribution) {
  const counts = new Map();
  let answer = 0;
  function adjust(p, step) {
    const value = array[p - 1], before = counts.get(value) ?? 0, after = before + step;
    const delta = contribution(after) - contribution(before);
    if (after) counts.set(value, after);
    else counts.delete(value);
    answer += delta;
    return { value, before, after, delta };
  }
  return { counts, add: p => adjust(p, 1), del: p => adjust(p, -1), getAnswer: () => answer };
}

export function* runMo({ values, queries, modifications }, { modified, contribution }) {
  const array = values.slice();
  // 整数界限内用立方根计算理论块长，避免 n 为完全立方数时 pow 的下舍误差。
  const blockSize = Math.max(1, Math.floor(modified ? Math.cbrt(array.length ** 2) : Math.sqrt(array.length)));
  const block = p => Math.floor(p / blockSize);
  const order = queries.map(q => ({ ...q, leftBlock: block(q.l), rightBlock: block(q.r) }));
  const changes = modifications.map(m => ({ ...m, stored: m.color }));
  const answers = Array(queries.length).fill(null);
  const policy = frequencyPolicy(array, contribution);
  let L = 1, R = 0, T = 0, current = null, sortFocus = null;

  const snapshot = (phase, note, { move = null, change = null } = {}) => {
    const done = phase === "complete";
    return {
      phase, note, done, result: done ? answers.join("\n") : null,
      modified, blockSize, L, R, T, current, sortFocus, move, change,
      array: array.slice(), queries: order.slice(), answers: answers.slice(), modifications: changes.map(m => ({ ...m })),
      frequencies: [...policy.counts].sort(([a], [b]) => a - b).map(([value, count]) => ({ value, count })),
      answer: policy.getAnswer(),
    };
  };
  yield snapshot("input", `按输入登记 ${queries.length} 条查询${modified ? `、${changes.length} 条修改。每条查询的 t 等于它之前的修改数` : ""}。块长 B=${blockSize}，初始窗口为空。`);
  if (order.length === 0) {
    yield snapshot("complete", "输入中只有修改。没有查询需要访问任何版本，排序和指针移动均结束。");
    return;
  }

  order.sort((a, b) => a.leftBlock - b.leftBlock);
  yield snapshot("left-blocks", "按左端点块号 ⌊l/B⌋ 分组，左块由小到大排列。");
  if (modified) {
    order.sort((a, b) => a.leftBlock - b.leftBlock || a.rightBlock - b.rightBlock);
    yield snapshot("right-blocks", "左块相同的查询再按右端点块号 ⌊r/B⌋ 升序排列。一个块对内的左右端点都只在各自块内波动。");
  }
  for (let start = 0; start < order.length;) {
    const { leftBlock, rightBlock } = order[start];
    let end = start + 1;
    while (end < order.length && order[end].leftBlock === leftBlock && (!modified || order[end].rightBlock === rightBlock)) end++;
    const group = order.slice(start, end);
    group.sort(modified ? (a, b) => a.t - b.t : (a, b) => leftBlock % 2 ? b.r - a.r : a.r - b.r);
    order.splice(start, group.length, ...group);
    sortFocus = { leftBlock, rightBlock: modified ? rightBlock : null };
    yield modified
      ? snapshot("time-order", `块对 (${leftBlock}, ${rightBlock}) 内按 t 递增处理。${group.length === 1 ? "本组只有一条查询。" : "组内 T 只向前移动。"}`)
      : snapshot("right-order", `左块 ${leftBlock} 为${leftBlock % 2 ? "奇数，r 降序" : "偶数，r 升序"}。此组右端点依次为 ${group.map(q => q.r).join("、")}。`);
    start = end;
  }
  sortFocus = null;

  function movePointer(axis, to, p, action) {
    const from = axis === "L" ? L : R;
    if (axis === "L") L = to;
    else R = to;
    const effect = action === "add" ? policy.add(p) : policy.del(p);
    const { value, before, after, delta } = effect;
    const signed = delta > 0 ? `+${delta}` : String(delta);
    const detail = modified ? `不同颜色数变化 ${signed}` : `平方和变化 ${after}²−${before}²=${signed}`;
    return snapshot("move", `${axis} ${from} → ${to}，${action === "add" ? "加入" : "移除"} a[${p}]=${value}。频次 ${before} → ${after}，${detail}。`,
      { move: { axis, from, to, p, action, ...effect } });
  }

  function moveTime(direction) {
    const before = T;
    const index = direction > 0 ? T : T - 1;
    const modification = changes[index], p = modification.p;
    const inside = L <= p && p <= R;
    const from = array[p - 1], to = modification.stored;
    const removed = inside ? policy.del(p) : null;
    array[p - 1] = to;
    modification.stored = from;
    const added = inside ? policy.add(p) : null;
    T += direction;
    const detail = inside
      ? `位置在窗口内，先删旧色（频次 ${removed.before} → ${removed.after}），交换后加新色（频次 ${added.before} → ${added.after}）。`
      : "位置在窗口外，只交换数组值与修改槽中的值，区间频次保持。";
    return snapshot(direction > 0 ? "apply" : "rollback",
      `T ${before} → ${T}，${direction > 0 ? "执行" : "撤回"}修改 M${index + 1}。a[${p}] 从 ${from} 变为 ${to}，槽内换成 ${from}。${detail}`,
      { change: { index, p, inside, from, to, removed, added } });
  }

  for (const q of order) {
    current = q;
    const { id, l, r, t } = q;
    yield snapshot("target", `处理 Q${id + 1}，目标 [${l}, ${r}]${modified ? `、t=${t}。先在当前版本调好 L/R，再增减 T` : ""}。`);
    while (L > l) yield movePointer("L", L - 1, L - 1, "add");
    while (R < r) yield movePointer("R", R + 1, R + 1, "add");
    while (L < l) yield movePointer("L", L + 1, L, "del");
    while (R > r) yield movePointer("R", R - 1, R, "del");
    while (T < t) yield moveTime(1);
    while (T > t) yield moveTime(-1);
    answers[id] = policy.getAnswer();
    yield snapshot("answer", `查询 Q${id + 1} 已就绪，写回原编号 Q${id + 1} 的答案 ${answers[id]}。`);
  }
  current = null;
  yield snapshot("complete", "全部查询完成，按输入中的查询顺序输出答案。");
}

export function randomMoValues(n, max) {
  return Array.from({ length: n }, () => 1 + Math.floor(Math.random() * max)).join(" ");
}
