// 算法板块的统一契约层。
// 现有模块的算法状态字段继续平铺，以保持各自 render() 的兼容性；
// 本文件负责补齐并校验生命周期、状态、输出和渲染边界。

export const SNAPSHOT_CONTRACT_NAME = "algorithm-viz/snapshot";
export const SNAPSHOT_CONTRACT_VERSION = 1;
export const EMPTY_RESULT_NOTICE = "（本次输入未包含可输出查询，演示已完成。）";

const LIFECYCLE_FIELDS = new Set(["note", "done", "result"]);

function contractError(moduleId, index, message) {
  const where = moduleId ? `[${moduleId}${index == null ? "" : `#${index}`}] ` : "";
  const error = new Error(`${where}${message}`);
  error.code = "SNAPSHOT_CONTRACT";
  return error;
}

/**
 * 递归检查状态树中是否混入 undefined 或非有限数值。
 * Map/Set/数组都属于模块常用的算法状态，需要一并检查。
 */
export function assertNoUndefined(value, path = "snapshot", seen = new Set()) {
  if (value === undefined) throw new Error(`${path} 不允许为 undefined`);
  if (typeof value === "number" && !Number.isFinite(value)) throw new Error(`${path} 必须为有限数值`);
  if (value === null || typeof value !== "object" || seen.has(value)) return;
  seen.add(value);
  if (value instanceof Map) {
    for (const [key, item] of value) {
      assertNoUndefined(key, `${path}.Map.key`, seen);
      assertNoUndefined(item, `${path}.Map[${String(key)}]`, seen);
    }
    return;
  }
  if (value instanceof Set) {
    for (const item of value) assertNoUndefined(item, `${path}.Set`, seen);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => assertNoUndefined(item, `${path}[${index}]`, seen));
    return;
  }
  for (const [key, item] of Object.entries(value)) assertNoUndefined(item, `${path}.${key}`, seen);
}

/** 检查一个算法配置是否具备可运行、可渲染的最小接口。 */
export function validateModuleDefinition(module) {
  if (!module || typeof module !== "object") throw new Error("算法模块必须是对象。");
  if (typeof module.id !== "string" || !module.id) throw new Error("算法模块缺少非空 id。");
  for (const name of ["parse", "run", "render"]) {
    if (typeof module[name] !== "function") throw new Error(`[${module.id}] 缺少 ${name}() 接口。`);
  }
  if (!Array.isArray(module.inputs)) throw new Error(`[${module.id}] inputs 必须是数组。`);
  return module;
}

/**
 * 把旧版模块快照包装成统一快照。
 * state 优先使用模块已有的 state 字段；未迁移的模块则使用去除生命周期字段
 * 后的顶层算法数据，避免一次性重写全部板块。
 */
export function normalizeSnapshot(raw, { moduleId, index } = {}) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw contractError(moduleId, index, "run() 必须 yield 对象快照。");
  if (typeof raw.note !== "string") throw contractError(moduleId, index, "快照 note 必须是字符串。");
  if (typeof raw.done !== "boolean") throw contractError(moduleId, index, "快照 done 必须是布尔值。");

  const rawResult = raw.result === undefined ? null : raw.result;
  // 没有查询的合法输入仍然是一次完整演示，用明确提示代替空字符串，
  // 让“输出”字段始终满足契约，同时不把无查询误报成模块运行失败。
  const resultValue = raw.done && (rawResult === null || (typeof rawResult === "string" && !rawResult.trim()))
    ? EMPTY_RESULT_NOTICE
    : rawResult;
  if (raw.done && typeof resultValue !== "string") throw contractError(moduleId, index, "完成快照必须提供字符串 result。");
  if (!raw.done && rawResult !== null) throw contractError(moduleId, index, "未完成快照的 result 必须为 null。");
  if (raw.done && !resultValue.trim()) throw contractError(moduleId, index, "完成快照的 result 不能为空。");
  if (raw.phase !== undefined && raw.phase !== null && typeof raw.phase !== "string") throw contractError(moduleId, index, "快照 phase 必须是字符串。");

  const state = Object.prototype.hasOwnProperty.call(raw, "state")
    ? raw.state
    : Object.fromEntries(Object.entries(raw).filter(([key]) => !LIFECYCLE_FIELDS.has(key)));
  const snapshot = {
    ...raw,
    contract: {
      name: SNAPSHOT_CONTRACT_NAME,
      version: SNAPSHOT_CONTRACT_VERSION,
      moduleId,
      step: index,
    },
    state,
    output: {
      status: raw.done ? "complete" : "running",
      value: raw.done ? resultValue : null,
    },
    phase: raw.phase == null ? (raw.done ? "complete" : "run") : raw.phase,
    result: raw.done ? resultValue : null,
  };
  assertNoUndefined(snapshot, `snapshot#${index}`);
  return snapshot;
}

/** 校验已经包装过的快照，供 Player/render 入口和回归测试复用。 */
export function validateSnapshot(snapshot, { moduleId, index } = {}) {
  if (!snapshot || typeof snapshot !== "object") throw contractError(moduleId, index, "快照必须是对象。");
  const info = snapshot.contract;
  if (!info || info.name !== SNAPSHOT_CONTRACT_NAME || info.version !== SNAPSHOT_CONTRACT_VERSION) {
    throw contractError(moduleId, index, "快照 contract 版本不匹配。");
  }
  if (typeof info.moduleId !== "string" || !info.moduleId || !Number.isInteger(info.step) || info.step < 0) {
    throw contractError(moduleId, index, "快照 contract 缺少合法的 moduleId/step。");
  }
  if (moduleId != null && info.moduleId !== moduleId) throw contractError(moduleId, index, `快照属于 ${info.moduleId || "未知模块"}，不能交给当前模块渲染。`);
  if (index != null && info.step !== index) throw contractError(moduleId, index, `快照 step 应为 ${index}，实际为 ${info.step}。`);
  if (typeof snapshot.note !== "string" || typeof snapshot.phase !== "string" || typeof snapshot.done !== "boolean") {
    throw contractError(moduleId, index, "快照生命周期字段不完整。");
  }
  if (!snapshot.state || typeof snapshot.state !== "object") throw contractError(moduleId, index, "快照缺少算法 state。");
  if (!snapshot.output || !["running", "complete"].includes(snapshot.output.status)) throw contractError(moduleId, index, "快照 output.status 非法。");
  const expectedStatus = snapshot.done ? "complete" : "running";
  if (snapshot.output.status !== expectedStatus) throw contractError(moduleId, index, "output.status 与 done 不一致。");
  if (snapshot.done) {
    if (typeof snapshot.result !== "string" || snapshot.result !== snapshot.output.value || !snapshot.result.trim()) {
      throw contractError(moduleId, index, "完成快照的 output.value/result 必须是同一个非空字符串。");
    }
  } else if (snapshot.result !== null || snapshot.output.value !== null) {
    throw contractError(moduleId, index, "运行中快照不能携带输出结果。");
  }
  assertNoUndefined(snapshot, `snapshot#${index ?? "?"}`);
  return snapshot;
}

/** 执行模块并生成经过契约校验的快照序列。 */
export function runWithContract(module, value) {
  validateModuleDefinition(module);
  const steps = [];
  let index = 0;
  let iterator;
  try {
    iterator = module.run(value);
    if (!iterator || typeof iterator[Symbol.iterator] !== "function") throw new Error("run() 必须返回可迭代对象。");
    for (const raw of iterator) steps.push(normalizeSnapshot(raw, { moduleId: module.id, index: index++ }));
  } catch (error) {
    if (error?.code === "SNAPSHOT_CONTRACT") throw error;
    throw contractError(module.id, index, `run() 执行失败：${error?.message || error}`);
  }

  if (!steps.length) throw contractError(module.id, null, "run() 至少需要产生一个快照。");
  const doneIndexes = steps.map((snapshot, i) => snapshot.done ? i : -1).filter((i) => i >= 0);
  if (doneIndexes.length !== 1 || doneIndexes[0] !== steps.length - 1) {
    throw contractError(module.id, null, "必须只有最后一个快照标记 done=true。");
  }
  validateSnapshot(steps.at(-1), { moduleId: module.id, index: steps.length - 1 });
  return steps;
}

/** 统一渲染入口，保证所有 render() 接收到同版本、同模块的快照。 */
export function renderWithContract(module, snapshot, stage) {
  validateModuleDefinition(module);
  validateSnapshot(snapshot, { moduleId: module.id, index: snapshot.contract?.step });
  if (!stage || !stage.root) throw contractError(module.id, snapshot.contract?.step, "render() 缺少有效 Stage。");
  // Stage 会在多个板块之间复用；先恢复默认宽度，避免深树/长版本列表
  // 扩展过的 viewBox 影响后续普通板块的缩放比例。
  if (typeof stage.resetWidth === "function") stage.resetWidth();
  return module.render(snapshot, stage);
}
