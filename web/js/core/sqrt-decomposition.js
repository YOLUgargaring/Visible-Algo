export const BLOCK_LIMITS = { length: 24, operations: 12, min: -2147483648, max: 2147483647 };

const fitsInt32 = n => Number.isInteger(n) && n >= BLOCK_LIMITS.min && n <= BLOCK_LIMITS.max;
function readInteger(token) {
  if (!/^[+-]?\d+$/.test(token)) return null;
  const n = Number(token);
  return fitsInt32(n) ? n + 0 : null;
}

export function parseBlocks(raw, mode) {
  const tokens = String(raw.values ?? "").trim().split(/\s+/).filter(Boolean);
  if (!tokens.length || tokens.length > BLOCK_LIMITS.length) {
    return { ok: false, error: `数组需要 1～${BLOCK_LIMITS.length} 个整数。` };
  }
  const values = tokens.map(readInteger);
  if (values.some(n => n === null || (mode === "stable" && n < 0))) {
    return { ok: false, error: mode === "stable" ? "开方模式的初始值需为 0～2147483647 的整数。" : "初始值需为 32 位有符号整数。" };
  }
  const lines = String(raw.operations ?? "").split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  if (!lines.length || lines.length > BLOCK_LIMITS.operations) {
    return { ok: false, error: `请输入 1～${BLOCK_LIMITS.operations} 行操作。` };
  }
  const operations = [], checkValues = values.slice();
  for (const [index, line] of lines.entries()) {
    const fields = line.split(/\s+/).map(readInteger);
    const fail = error => ({ ok: false, error: `操作 ${index + 1}：${error}` });
    if (fields.length !== (mode === "stable" ? 3 : 4) || fields.includes(null)) {
      return fail(`请输入 ${mode === "stable" ? "opt l r" : "opt l r c"}，各字段为 32 位有符号整数。`);
    }
    const [opt, l, r, c = null] = fields;
    if (opt !== 0 && opt !== 1) return fail("opt 需为 0（修改）或 1（查询）。");
    if (l < 1 || l > r || r > values.length) return fail(`区间需满足 1 ≤ l ≤ r ≤ ${values.length}。`);
    if (mode === "sum" && opt === 1 && c < 0) return fail("求和查询的 c 需为非负整数。");
    if (mode !== "stable" && opt === 0) {
      for (let i = l; i <= r; i++) {
        checkValues[i - 1] += c;
        if (!fitsInt32(checkValues[i - 1])) return fail(`位置 ${i} 加值后超出原题的 32 位有符号范围。`);
      }
    }
    operations.push({ opt, l, r, c });
  }
  return { ok: true, value: { values, operations } };
}

function sections(blocks, first, last, l, r) {
  if (first === last) return [{ block: first.id, l, r, kind: "single" }];
  return [
    { block: first.id, l, r: first.r, kind: "left" },
    ...blocks.slice(first.id, last.id - 1).map(({ id, l, r }) => ({ block: id, l, r, kind: "full" })),
    { block: last.id, l: last.l, r, kind: "right" },
  ];
}

export function* runBlocks({ values, operations }, mode) {
  const n = values.length, blockSize = Math.max(1, Math.floor(Math.sqrt(n)));
  const base = values.slice();
  const blocks = Array.from({ length: Math.ceil(n / blockSize) }, (_, b) => ({
    id: b + 1, l: b * blockSize + 1, r: Math.min(n, (b + 1) * blockSize),
    assigned: false, tag: 0, sum: null, stable: false, verified: false, sorted: null, dirty: false,
  }));
  const blockOf = i => blocks[Math.floor((i - 1) / blockSize)];
  const read = i => base[i - 1] + blockOf(i).tag;
  const answers = [];
  let opIndex = null, op = null, parts = [], active = null, acc = null;
  const step = (phase, note, { index = null, change = null, search = null, work = null } = {}) => ({
    mode, blockSize, base: base.slice(), values: base.map((_, i) => read(i + 1)),
    blocks: blocks.map(b => ({ ...b, sorted: b.sorted?.slice() ?? null })),
    opIndex, op, totalOps: operations.length, parts, active, acc, index, change, search, work,
    phase, note, answers: answers.slice(), done: phase === "complete",
    result: phase === "complete" ? answers.join("\n") : null,
  });

  const rawBlock = b => base.slice(b.l - 1, b.r);
  function* sortBlock(b) {
    const draft = rawBlock(b);
    yield step("sort-copy", `复制第 ${b.id} 块的原值，准备按大小重排；原数组位置保持不变。`, { work: { list: draft } });
    b.sorted = draft.slice().sort((a, x) => a - x);
    b.dirty = false;
    yield step("sort-commit", `第 ${b.id} 块的有序副本已更新，tag 仍为 ${b.tag}。`);
  }

  yield step("prepare", `数组长 ${n}。取块长 B = ⌊√${n}⌋ = ${blockSize}，共 ${blocks.length} 块。`);
  for (const b of blocks) {
    active = b.id;
    b.assigned = true;
    yield step("partition", `belong[i] = ⌊(i − 1) / ${blockSize}⌋ + 1，把 [${b.l}, ${b.r}] 分给第 ${b.id} 块。`);
  }
  for (const b of blocks) {
    active = b.id;
    if (mode === "sorted") {
      yield* sortBlock(b);
    } else {
      b.sum = rawBlock(b).reduce((total, value) => total + value, 0);
      const next = mode === "stable" ? "stable 初始为 false，首次重构时才检查全块。" : "tag 初始为 0。";
      yield step("build-sum", `加总第 ${b.id} 块的元素，写入 sum[${b.id}] = ${b.sum}。${next}`);
    }
  }

  function* add(b, part, delta) {
    if (part.kind === "full") {
      const oldTag = b.tag, oldSum = b.sum;
      b.tag += delta;
      if (mode === "sum") b.sum += (b.r - b.l + 1) * delta;
      const amend = mode === "sum" ? `sum 由 ${oldSum} 加上 ${b.r - b.l + 1} × ${delta}，得到 ${b.sum}。` : "统一平移保持块内次序，有序副本可继续使用。";
      yield step("tag", `整块加 ${delta}，tag[${b.id}] 由 ${oldTag} 变为 ${b.tag}。${amend}`);
      return;
    }
    b.dirty = true;
    for (let i = part.l; i <= part.r; i++) {
      const old = base[i - 1];
      base[i - 1] += delta;
      yield step("edit", `位置 ${i} 的原值由 ${old} 变为 ${base[i - 1]}，叠加 tag 后为 ${read(i)}。`,
        { index: i, change: { old: old + b.tag, value: read(i) } });
    }
    if (mode === "sorted") {
      yield* sortBlock(b);
    } else {
      const old = b.sum, length = part.r - part.l + 1;
      b.sum += length * delta;
      b.dirty = false;
      yield step("sum-update", `块内共修改 ${length} 项，sum[${b.id}] = ${old} + ${length} × ${delta} = ${b.sum}。`);
    }
  }

  function* sqrt(b, part) {
    if (b.stable) {
      yield step("skip", `stable[${b.id}] = true，整块只含 0 或 1，跳过此次开方。`);
      return;
    }
    b.dirty = true;
    for (let i = part.l; i <= part.r; i++) {
      const old = base[i - 1], value = Math.floor(Math.sqrt(old));
      base[i - 1] = value;
      yield step("edit", `位置 ${i} 开方取整，⌊√${old}⌋ = ${value}。`, { index: i, change: { old, value } });
    }
    let total = 0, fixed = true;
    for (let i = b.l; i <= b.r; i++) {
      const value = base[i - 1];
      total += value;
      fixed &&= value <= 1;
      yield step("rebuild-scan", `重构第 ${b.id} 块：读入位置 ${i} 的值 ${value}，累计块和 ${total}。`,
        { index: i, work: { total, fixed } });
    }
    b.sum = total;
    b.stable = fixed;
    b.verified = true;
    b.dirty = false;
    yield step("rebuild", `写回 sum[${b.id}] = ${total}，stable[${b.id}] = ${fixed}。`);
  }

  function* sumPart(b, part) {
    if (part.kind === "full") {
      acc += b.sum;
      yield step("sum-block", `整块直接读取 sum[${b.id}] = ${b.sum}，累加得 ${acc}。`);
      return;
    }
    for (let i = part.l; i <= part.r; i++) {
      const value = read(i);
      acc += value;
      yield step("sum-point", `读位置 ${i} 的值 ${value}，区间和累计为 ${acc}。`, { index: i });
    }
  }

  function take(value) {
    if (value !== null) acc = acc === null ? value : Math.max(acc, value);
  }

  function* predecessor(b, part, limit) {
    if (part.kind !== "full") {
      for (let i = part.l; i <= part.r; i++) {
        const value = read(i), qualifies = value < limit;
        if (qualifies) take(value);
        yield step("compare-point", `比较位置 ${i} 的实际值 ${value} 与阈值 ${limit}。${qualifies ? `符合条件，当前最大候选为 ${acc}。` : "此项不小于阈值。"}`, { index: i });
      }
      return;
    }
    const target = limit - b.tag;
    let lo = 0, hi = b.sorted.length;
    const search = (mid = null, nextLo = lo, nextHi = hi, candidate = null) => ({ lo, hi, mid, nextLo, nextHi, target, candidate });
    yield step("search-start", `实际值须小于 ${limit}。有序副本按原值存储，二分阈值为 ${limit} − ${b.tag} = ${target}。`, { search: search() });
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2), value = b.sorted[mid];
      const nextLo = value < target ? mid + 1 : lo;
      const nextHi = value < target ? hi : mid;
      yield step("probe", `比较 sorted[${mid}] = ${value} 与 ${target}，把二分范围 [${lo}, ${hi}) 缩为 [${nextLo}, ${nextHi})。`,
        { search: search(mid, nextLo, nextHi) });
      lo = nextLo;
      hi = nextHi;
    }
    const candidate = lo > 0 ? lo - 1 : null;
    const value = candidate === null ? null : b.sorted[candidate] + b.tag;
    take(value);
    yield step("search-result", candidate === null
      ? "lower_bound 落在首位。该块没有严格小于阈值的数。"
      : `lower_bound 返回下标 ${lo}，取前一位 ${b.sorted[candidate]}，加回 tag 得该块候选 ${value}。`,
    { search: search(null, lo, hi, candidate) });
  }

  for (const [index, operation] of operations.entries()) {
    opIndex = index;
    op = operation;
    const { opt, l, r, c } = op;
    parts = sections(blocks, blockOf(l), blockOf(r), l, r);
    active = null;
    acc = opt === 1 && mode !== "sorted" ? 0 : null;
    yield step("split", parts.length === 1
      ? `[${l}, ${r}] 的两个端点同在第 ${parts[0].block} 块，处理一次即可。`
      : `[${l}, ${r}] 跨越 ${parts.length} 块，依次处理左端块、${parts.length - 2} 个中间整块、右端块。`);
    for (const part of parts) {
      const b = blocks[part.block - 1];
      active = b.id;
      if (opt === 0) {
        if (mode === "stable") yield* sqrt(b, part);
        else yield* add(b, part, c);
      } else if (mode === "sorted") {
        yield* predecessor(b, part, c);
      } else {
        yield* sumPart(b, part);
      }
    }
    active = null;
    if (opt === 0) {
      yield step("op-complete", "本次修改完成，相关块的维护信息已同步。");
    } else {
      const mod = mode === "sum" ? c + 1 : null;
      const answer = mod === null ? acc ?? -1 : ((acc % mod) + mod) % mod;
      answers.push(answer);
      const message = mod !== null ? `原区间和为 ${acc}，取模 ${mod} 得非负余数 ${answer}。`
        : mode === "sorted" && acc === null ? "整个区间没有前驱，输出 -1。" : `本次查询输出 ${answer}。`;
      yield step("answer", message);
    }
  }
  opIndex = null;
  op = null;
  parts = [];
  acc = null;
  yield step("complete", `全部 ${operations.length} 次操作完成，按输入顺序输出 ${answers.length} 个查询答案。`);
}
