// 模块级回归测试：校验模块定义、输入解析、统一快照契约、最终输出和 SVG 渲染。
// 测试不依赖真实浏览器，使用最小 SVG DOM 桩覆盖所有板块的 render()。

import assert from "node:assert/strict";
import { assertNoUndefined, EMPTY_RESULT_NOTICE, normalizeSnapshot, renderWithContract, runWithContract, validateModuleDefinition } from "../web/js/core/contract.js";

class FakeSvgNode {
  constructor(tag) {
    this.tagName = tag;
    this.children = [];
    this.attributes = {};
    this.textContent = "";
  }
  get firstChild() { return this.children[0] || null; }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  appendChild(node) { this.children.push(node); return node; }
  removeChild(node) {
    const index = this.children.indexOf(node);
    if (index >= 0) this.children.splice(index, 1);
  }
}

globalThis.document = {
  createElementNS: (_namespace, tag) => new FakeSvgNode(tag),
};

const [{ MODULES }, { Stage, drawCell, drawChipRow, wrapText }, { hierarchyLayout }, { renderGraph }, { complexityFor }] = await Promise.all([
  import("../web/js/registry.js"),
  import("../web/js/core/scenes.js"),
  import("../web/js/core/layout.js"),
  import("../web/js/core/graph.js"),
  import("../web/js/core/complexity.js"),
]);
const { Player } = await import("../web/js/core/player.js");

function defaultRaw(inputs) {
  return Object.fromEntries(inputs.map((field) => [field.id, field.value ?? (field.type === "number" ? 0 : "")]));
}

function collectText(node, result = []) {
  if (node.textContent) result.push(String(node.textContent));
  for (const child of node.children) collectText(child, result);
  return result;
}

let renderedSnapshots = 0;

function runAndCheck(label, module, raw, { render = true } = {}) {
  validateModuleDefinition(module);
  const principle = module.principle || "";
  const dollarCount = [...principle].filter((char) => char === "$").length;
  assert.equal(dollarCount % 2, 0, "原理说明中的 TeX 分隔符不成对");
  assert.ok(![...principle].some((char) => char.charCodeAt(0) < 32 && char !== "\n" && char !== "\t"), "原理说明包含未转义的 TeX 反斜杠控制字符");
  const complexity = complexityFor(module, raw);
  assert.ok(complexity, "缺少复杂度说明");
  const complexityRows = complexity.rows || [complexity];
  assert.ok(complexityRows.length > 0, "复杂度说明为空");
  for (const row of complexityRows) {
    assert.equal(typeof row.method, "string", "复杂度方法名称缺失");
    assert.equal(typeof row.time, "string", "时间复杂度缺失");
    assert.equal(typeof row.space, "string", "空间复杂度缺失");
  }
  const parsed = module.parse(raw);
  assert.equal(parsed?.ok, true, `${label}: 默认输入解析失败：${parsed?.error || "未知错误"}`);
  const steps = runWithContract(module, parsed.value);
  assert.ok(steps.length > 0, `${label}: 没有产生快照`);
  assert.equal(steps[0].contract.step, 0, `${label}: 首个快照 step 不为 0`);
  assert.equal(steps.at(-1).contract.step, steps.length - 1, `${label}: 最终快照 step 不连续`);

  let doneCount = 0;
  for (let i = 0; i < steps.length; i++) {
    const snapshot = steps[i];
    assert.equal(snapshot.contract.moduleId, module.id, `${label}#${i}: moduleId 不匹配`);
    assert.equal(snapshot.contract.step, i, `${label}#${i}: step 不连续`);
    assert.equal(typeof snapshot.note, "string", `${label}#${i}: note 不是字符串`);
    assert.equal(typeof snapshot.phase, "string", `${label}#${i}: phase 不是字符串`);
    assert.ok(snapshot.state && typeof snapshot.state === "object", `${label}#${i}: 缺少 state`);
    assert.equal(snapshot.output.status, snapshot.done ? "complete" : "running", `${label}#${i}: output.status 与 done 不一致`);
    if (snapshot.done) doneCount++;
    else assert.equal(snapshot.output.value, null, `${label}#${i}: 运行中快照不应有输出`);
    assertNoUndefined(snapshot, `${label}#${i}`);

    if (render) {
      const stage = new Stage(new FakeSvgNode("div"));
      renderWithContract(module, snapshot, stage);
      assert.ok(stage.root.children.length > 0, `${label}#${i}: render 没有绘制内容`);
      const text = collectText(stage.root);
      assert.ok(!text.some((value) => value.includes("undefined")), `${label}#${i}: SVG 文本含 undefined`);
      renderedSnapshots++;
    }
  }
  assert.equal(doneCount, 1, `${label}: done=true 快照数量应为 1`);
  assert.equal(steps.at(-1).done, true, `${label}: 最终快照必须 done=true`);
  assert.equal(steps.at(-1).output.status, "complete", `${label}: 最终 output 未完成`);
  assert.equal(steps.at(-1).output.value, steps.at(-1).result, `${label}: output.value 与 result 不一致`);
  assert.ok(steps.at(-1).output.value.trim(), `${label}: 最终输出为空`);
  return steps;
}

const configs = [];
for (const module of MODULES) {
  for (const config of module.modes || [module]) configs.push(config);
}

let failed = 0;
let randomRuns = 0;
for (const config of configs) {
  const label = config.name ? `${config.id}（${config.name}）` : config.id;
  try {
    const steps = runAndCheck(label, config, defaultRaw(config.inputs));
    if (typeof config.randomExample === "function") {
      const sample = config.randomExample();
      runAndCheck(`${label}·随机样例`, config, sample, { render: false });
      randomRuns++;
    }
    console.log(`✔ ${label}（${steps.length} 步）`);
  } catch (error) {
    failed++;
    console.log(`✘ ${label}：${error.message}`);
  }
}

function configById(id) {
  const config = configs.find((item) => item.id === id);
  assert.ok(config, `找不到模块 ${id}`);
  return config;
}

// 针对曾经出现过的结果/首帧问题保留定向回归，防止公共契约测试只检查形式而漏掉语义。
try {
  const complexityVariants = [
    ["mst", "algo", ["kruskal", "prim", "boruvka"]],
    ["lca", "algo", ["bin", "rmq", "tarjan"]],
    ["bipartite", "algo", ["hungarian", "hk"]],
    ["ac", "algo", ["m1", "m2", "m3"]],
    ["sam", "impl", ["map", "sparse", "hash"]],
  ];
  for (const [id, field, values] of complexityVariants) {
    const config = configById(id);
    for (const value of values) {
      const data = complexityFor(config, { [field]: value });
      const rows = data?.rows || [data];
      assert.ok(rows.some((row) => row?.method && row?.time && row?.space), "缺少方法复杂度：" + id + "·" + value);
    }
  }
  console.log("✔ 复杂度元数据回归（全部配置与选择型方法）");

  const emptyResult = normalizeSnapshot({ note: "无查询输入", done: true, result: "" }, { moduleId: "contract-test", index: 0 });
  assert.equal(emptyResult.output.value, EMPTY_RESULT_NOTICE, "contract·空输出: 应转换为无查询提示");
  assert.throws(
    () => normalizeSnapshot({ note: "非法状态", done: true, result: "ok", state: { value: Number.NaN } }, { moduleId: "contract-test", index: 0 }),
    /必须为有限数值/,
    "contract·NaN: 应拒绝非有限状态",
  );
  assert.throws(
    () => normalizeSnapshot({ note: "非法状态", done: true, result: "ok", state: { value: Number.POSITIVE_INFINITY } }, { moduleId: "contract-test", index: 0 }),
    /必须为有限数值/,
    "contract·Infinity: 应拒绝非有限状态",
  );

  const noQueryCases = [
    ["fenwick", { n: 1, a: "0", ops: "1 1 1" }],
    ["dsu", { n: 2, ops: "u 1 2" }],
    ["persistent-array", { n: 1, a: "0", ops: "u 0 1 1" }],
    ["persistent-dsu", { n: 2, ops: "u 1 2" }],
    ["seg-max", { n: 1, a: "0", ops: "3 1 1" }],
    ["seg-lazy", { n: 1, m: 2, a: "0", ops: "2 1 1 1" }],
    ["seg-beats", { n: 1, a: "0", ops: "1 1 1 1" }],
    ["st-table", { n: 1, a: "0", ops: "" }],
    ["persistent-kth", { n: 1, a: "0", ops: "" }],
    ["trie", { words: "a", queries: "" }],
    ["xor-trie", { ops: "+ 1" }],
    ["lca", { n: 1, root: 1, algo: "bin", edges: "", queries: "" }],
    ["krt", { n: 1, edges: "", queries: "" }],
  ];
  for (const [id, raw] of noQueryCases) {
    const steps = runAndCheck(`${id}·无查询输入`, configById(id), raw, { render: false });
    assert.equal(steps.at(-1).output.value, EMPTY_RESULT_NOTICE, `${id}·无查询输入: 未显示无查询提示`);
  }
  console.log("✔ 契约边界回归（无查询输出、NaN/Infinity 状态）");

  const expectParseError = (id, raw, pattern) => {
    const parsed = configById(id).parse(raw);
    assert.equal(parsed.ok, false, `${id}: 边界输入不应解析成功`);
    assert.match(parsed.error, pattern, `${id}: 边界错误提示不明确`);
  };
  expectParseError("comb", { mod: 2, N: 3, queries: "3 1" }, /N < mod/);
  expectParseError("matpow", { n: 2, k: 1_000_001, mod: 1000, mat: "1 0\n0 1" }, /0~1000000/);
  expectParseError("matpow", { n: 2, k: 1, mod: 1000, mat: "1000000001 0\n0 1" }, /绝对值不超过/);
  expectParseError("dijkstra", { n: 2, s: 1, edges: "1 2 1000000000000001" }, /0~1000000000000000/);
  expectParseError("exlucas", { mod: 6, n: 1_000_001, r: 1 }, /n ≤ 1000000/);
  expectParseError("fenwick", { n: 1, a: "x", ops: "2 1 1" }, /整数/);
  expectParseError("seg-lazy", { n: 1, m: 1_000_000_008, a: "0", ops: "3 1 1" }, /2~1000000007/);
  expectParseError("scc", { n: 1, w: "101", edges: "" }, /绝对值不超过 100/);

  const fitStage = new Stage(new FakeSvgNode("div"));
  drawCell(fitStage, 0, 0, 54, 32, "123456789", "base");
  const fittedText = fitStage.root.children.find((node) => node.tagName === "text" && node.attributes["data-full-text"]);
  assert.ok(fittedText, "drawCell·长数字: 未标记压缩文本");
  assert.ok(Number(fittedText.attributes["textLength"]) <= 44, "drawCell·长数字: textLength 仍超出格子内宽");
  console.log("✔ 数值边界与方格文本适配回归");

  const deepChildren = new Map();
  for (let i = 0; i < 30; i++) deepChildren.set(i, [i + 1]);
  deepChildren.set(30, []);
  const deepLayout = hierarchyLayout([0], (node) => deepChildren.get(node) || [], {
    w: 960, h: 200, gapY: 56, minGapY: 44, padX: 40,
  });
  assert.ok(deepLayout.requiredHeight > 200, "hierarchyLayout·深链: 未扩展所需高度");
  for (let i = 0; i < 30; i++) {
    assert.ok(deepLayout.get(i + 1).y - deepLayout.get(i).y >= 44, "hierarchyLayout·深链: 层间距仍小于最小值");
  }

  const chipStage = new Stage(new FakeSvgNode("div"));
  const chipLayout = drawChipRow(chipStage, { items: Array.from({ length: 25 }, (_, i) => i) });
  assert.ok(chipLayout.rows > 1, "drawChipRow·长版本: 未自动换行");
  const chipRects = chipStage.root.children.filter((node) => node.tagName === "rect");
  assert.ok(chipRects.every((node) => Number(node.attributes.x) + Number(node.attributes.width) <= chipStage.w), "drawChipRow·长版本: chip 横向越界");

  const graphStage = new Stage(new FakeSvgNode("div"));
  const graphPos = new Map([
    [1, { x: 220, y: 180 }], [2, { x: 740, y: 180 }], [3, { x: 480, y: 340 }],
  ]);
  renderGraph(graphStage, {
    n: 3, pos: graphPos, directed: true,
    edges: [
      { u: 1, v: 2, w: "123456789012345678901234567890" },
      { u: 1, v: 2, w: 7 },
      { u: 2, v: 1, w: 9 },
      { u: 3, v: 3, w: 11 },
    ],
  });
  const graphPaths = graphStage.root.children.filter((node) => node.tagName === "path");
  const graphArrows = graphStage.root.children.filter((node) => node.tagName === "polygon");
  assert.equal(graphPaths.length, 4, "renderGraph·重边/自环: 边路径数量不完整");
  assert.equal(graphArrows.length, 4, "renderGraph·重边/自环: 有向边箭头数量不完整");
  assert.notEqual(graphPaths[0].attributes.d, graphPaths[1].attributes.d, "renderGraph·重边: 同向重边仍重合");
  assert.ok(graphStage.root.children.some((node) => node.tagName === "text" && node.attributes["textLength"]), "renderGraph·长边权: 未启用文本压缩");
  console.log("✔ 公共图形与复杂布局回归（深树、版本 chip、重边、自环、长标签）");

  const bipartiteSteps = runAndCheck("bipartite·有向边布局", configById("bipartite"), {
    L: 2, R: 2, algo: "hungarian", edges: "1 1\n1 1\n1 2\n2 1",
  }, { render: false });
  const bipartiteStage = new Stage(new FakeSvgNode("div"));
  renderWithContract(configById("bipartite"), bipartiteSteps.at(-1), bipartiteStage);
  assert.equal(bipartiteStage.root.children.filter((node) => node.tagName === "polygon").length, 4, "bipartite·有向边布局: 匹配边缺少箭头");
  assert.equal(bipartiteStage.root.children.filter((node) => node.tagName === "path").length, 4, "bipartite·有向边布局: 重边没有分离绘制");

  const longTrieSteps = runAndCheck("trie·深链布局", configById("trie"), {
    words: `${"a".repeat(32)}`, queries: "p a",
  }, { render: false });
  const longTrieStage = new Stage(new FakeSvgNode("div"));
  renderWithContract(configById("trie"), longTrieSteps.at(-1), longTrieStage);
  assert.ok(longTrieStage.h > 420, "trie·深链布局: 舞台高度未随深度扩展");
  const trieCircles = longTrieStage.root.children.filter((node) => node.tagName === "circle");
  assert.ok(trieCircles.every((node) => Number(node.attributes.cy) + 15 <= longTrieStage.h), "trie·深链布局: 节点仍超出舞台底部");

  const manySccSteps = runAndCheck("scc·多分量布局", configById("scc"), {
    n: 10, w: "1 2 3 4 5 6 7 8 9 10", edges: "",
  }, { render: false });
  const manySccStage = new Stage(new FakeSvgNode("div"));
  renderWithContract(configById("scc"), manySccSteps.at(-1), manySccStage);
  assert.ok(manySccStage.h > 500, "scc·多分量布局: DAG 高度未扩展");
  const dagRects = manySccStage.root.children.filter((node) => node.tagName === "rect" && Number(node.attributes.width) === 78);
  assert.equal(dagRects.length, 10, "scc·多分量布局: DAG 分量节点数量不完整");
  assert.ok(dagRects.every((node) => Number(node.attributes.x) >= 0 && Number(node.attributes.x) + 78 <= manySccStage.w && Number(node.attributes.y) + 44 <= manySccStage.h), "scc·多分量布局: DAG 节点越界");

  const versionOps = Array.from({ length: 20 }, (_, i) => `u ${i} ${i % 6 + 1} ${i - 10}`).join("\n");
  const manyVersionSteps = runAndCheck("persistent-array·长版本布局", configById("persistent-array"), {
    n: 6, a: "1 2 3 4 5 6", ops: versionOps,
  }, { render: false });
  const manyVersionStage = new Stage(new FakeSvgNode("div"));
  renderWithContract(configById("persistent-array"), manyVersionSteps.at(-1), manyVersionStage);
  const versionChips = manyVersionStage.root.children.filter((node) => node.tagName === "rect" && Number(node.attributes.width) === 46 && Number(node.attributes.height) === 22);
  assert.equal(versionChips.length, 21, "persistent-array·长版本布局: 版本 chip 数量不完整");
  assert.ok(new Set(versionChips.map((node) => node.attributes.y)).size > 1, "persistent-array·长版本布局: chip 未自动换行");
  assert.ok(versionChips.every((node) => Number(node.attributes.x) + 46 <= manyVersionStage.w), "persistent-array·长版本布局: chip 横向越界");

  const longBigintSteps = runAndCheck("bigint·长过程文本", configById("bigint"), {
    a: "9".repeat(240), b: "123456789",
  }, { render: false });
  const longBigintStage = new Stage(new FakeSvgNode("div"));
  const longBigintFrame = longBigintSteps.find((snapshot) => snapshot.process?.detail?.length > 100) || longBigintSteps.at(-1);
  renderWithContract(configById("bigint"), longBigintFrame, longBigintStage);
  const bigintDetailTexts = longBigintStage.root.children.filter((node) => node.tagName === "text" && Number(node.attributes.x) === 46);
  assert.ok(bigintDetailTexts.length >= 3, "bigint·长过程文本: 过程说明没有按行布局");
  assert.ok(wrapText("算法过程说明".repeat(40), { maxWidth: 160, baseSize: 11 }).length > 1, "wrapText·长文本: 未切分超长说明");

  const denseSamSteps = runAndCheck("sam·密集状态布局", configById("sam"), {
    s: "badcadccadca", impl: "map", queries: "a",
  }, { render: false });
  const denseSamStage = new Stage(new FakeSvgNode("div"));
  renderWithContract(configById("sam"), denseSamSteps.at(-1), denseSamStage);
  assert.ok(denseSamStage.h > 590, "sam·密集状态布局: 状态行高度未扩展");
  const samEndposRects = denseSamStage.root.children.filter((node) => node.tagName === "rect" && Number(node.attributes.width) === 112);
  assert.ok(samEndposRects.every((node) => Number(node.attributes.y) + 26 <= denseSamStage.h), "sam·密集状态布局: endpos 节点超出舞台底部");
  console.log("✔ 极端布局回归（深 Trie、10 分量 SCC、长版本、长文本、密集 SAM）");

  const matpowSteps = runAndCheck("matpow·k=0", configById("matpow"), {
    n: 2, k: 0, mod: 1000, mat: "1 2\n3 4",
  }, { render: false });
  assert.equal(matpowSteps.at(-1).output.value, "1 0\n0 1", "matpow·k=0: 最终结果不是单位矩阵");

  const largeMatpowSteps = runAndCheck("matpow·大数模运算", configById("matpow"), {
    n: 2, k: 2, mod: 1_000_000_000, mat: "999999999 999999999\n999999999 999999999",
  }, { render: false });
  assert.equal(largeMatpowSteps.at(-1).output.value, "2 2\n2 2", "matpow·大数模运算: BigInt 模运算结果错误");
  const largeMatStage = new Stage(new FakeSvgNode("div"));
  renderWithContract(configById("matpow"), largeMatpowSteps[0], largeMatStage);
  assert.ok(largeMatStage.root.children.some((node) => node.tagName === "text" && node.attributes["data-full-text"]), "matpow·大数模运算: 大数字未触发格子自适应");
  const reusedStage = new Stage(new FakeSvgNode("div"));
  reusedStage.ensureWidth(1400);
  renderWithContract(configById("matpow"), matpowSteps[0], reusedStage);
  assert.equal(reusedStage.w, 960, "Stage·跨板块复用: 上一板块的扩展宽度未恢复");

  const exlucasSteps = runAndCheck("exlucas·快照独立", configById("exlucas"), { mod: 60, n: 8, r: 3 }, { render: false });
  assert.deepEqual(exlucasSteps[0].factors, [[2, 2]], "exlucas·快照独立: 首步分解结果不正确");
  assert.notStrictEqual(exlucasSteps[0].factors, exlucasSteps.at(-1).factors, "exlucas·快照独立: factors 仍复用数组引用");
  const exlucasStage = new Stage(new FakeSvgNode("div"));
  renderWithContract(configById("exlucas"), exlucasSteps.at(-1), exlucasStage);
  assert.ok(collectText(exlucasStage.root).some((value) => value.includes("2^2")), "exlucas·快照独立: 分解标题未按结构化数据渲染");

  const persistentDsuSteps = runAndCheck("persistent-dsu·版本状态", configById("persistent-dsu"), {
    n: 4, ops: "u 1 2\nu 3 4\nq 1 3\nb 1\nq 1 2",
  }, { render: false });
  for (const snapshot of persistentDsuSteps) {
    assert.equal(snapshot.curVer, snapshot.versions.length - 1, "persistent-dsu·版本状态: 当前版本号不是最新版本");
    assert.deepEqual(snapshot.val, snapshot.versions[snapshot.curVer], "persistent-dsu·版本状态: val 与当前版本不一致");
  }

  const originalSetInterval = globalThis.setInterval;
  const originalClearInterval = globalThis.clearInterval;
  const clearedTimers = new Set();
  let nextTimerId = 0;
  try {
    globalThis.setInterval = (callback, ms) => ({ callback, ms, id: ++nextTimerId });
    globalThis.clearInterval = (timer) => clearedTimers.add(timer);
    const player = new Player(() => {});
    player.load([{ note: "a" }, { note: "b" }]);
    player.play();
    const firstTimer = player.timer;
    player.setSpeed(120);
    assert.equal(player.playing, true, "player·调速: 调速后不应退出播放状态");
    assert.notStrictEqual(player.timer, firstTimer, "player·调速: 未创建新定时器");
    assert.ok(clearedTimers.has(firstTimer), "player·调速: 旧定时器未清理");
    assert.equal(player.timer.ms, 120, "player·调速: 新定时器未使用新速度");
    player.pause();
  } finally {
    globalThis.setInterval = originalSetInterval;
    globalThis.clearInterval = originalClearInterval;
  }
  console.log("✔ 过程状态一致性回归（EXLucas、可持久化并查集、播放器）");

  const crtSteps = runAndCheck("crt·首帧", configById("crt"), { eqs: "3 2\n5 3\n7 2" }, { render: false });
  assert.ok(crtSteps[0].Mi.every((value) => value === null), "crt·首帧: Mi 应为 null 占位");
  assert.ok(crtSteps[0].inv.every((value) => value === null), "crt·首帧: inv 应为 null 占位");
  assert.ok(crtSteps[0].contrib.every((value) => value === null), "crt·首帧: contrib 应为 null 占位");

  const bigintSteps = runAndCheck("bigint·有符号除法", configById("bigint"), {
    a: "-27817636936430076993", b: "9605054078",
  }, { render: false });
  assert.match(bigintSteps.at(-1).output.value, /÷ 9605054078 = -2896145790/);
  assert.match(bigintSteps.at(-1).output.value, /mod 9605054078 = -5708045373/);

  const sccSteps = runAndCheck("scc·缩点 DAG", configById("scc"), {
    n: 4, w: "1 2 3 4", edges: "1 2\n2 1\n2 3\n3 4",
  }, { render: false });
  assert.equal(sccSteps.at(-1).output.value, "最大路径点权和 = 10");
  assert.ok(sccSteps.at(-1).dagEdges.length > 0, "scc·缩点 DAG: 缺少重构边");

  const samSteps = runAndCheck("sam·clone/endpos", configById("sam"), {
    s: "abbb", impl: "map", queries: "bb\nba",
  }, { render: false });
  assert.ok(samSteps.some((snapshot) => snapshot.state.some((state) => state.clone)), "sam·clone/endpos: 未产生 clone 状态");
  assert.ok(samSteps.at(-1).endpos.some((values) => values.length > 0), "sam·clone/endpos: 缺少 endpos 数据");
  assert.match(samSteps.at(-1).output.value, /occurrence\(bb\) = 2/);

  const checkVerticalEdgeLabels = (label, config, raw) => {
    const steps = runAndCheck(label, config, raw, { render: false });
    const stage = new Stage(new FakeSvgNode("div"));
    renderWithContract(config, steps.at(-1), stage);
    const lines = stage.root.children.filter((node) => node.tagName === "line");
    const texts = stage.root.children.filter((node) => node.tagName === "text");
    const verticalLines = lines.filter((line) => Math.abs(Number(line.attributes.x1) - Number(line.attributes.x2)) < 18);
    assert.ok(verticalLines.length > 0, `${label}: 测试样例未包含竖直边`);
    for (const line of verticalLines) {
      const midX = (Number(line.attributes.x1) + Number(line.attributes.x2)) / 2;
      const midY = (Number(line.attributes.y1) + Number(line.attributes.y2)) / 2;
      assert.ok(texts.some((text) => Number(text.attributes.x) > midX + 5 && Math.abs(Number(text.attributes.y) - (midY + 4)) < 1), `${label}: 竖直边标签仍与边重合`);
    }
  };
  checkVerticalEdgeLabels("trie·竖直边标签", configById("trie"), { words: "abc", queries: "s abc" });
  checkVerticalEdgeLabels("xor-trie·竖直边标签", configById("xor-trie"), { ops: "+ 0\n? 1" });

  const acConfig = configById("ac");
  const acSteps = runAndCheck("ac·BFS失配边", acConfig, {
    patterns: "he\nshe\nhis\nhers", text: "ushers", algo: "m1",
  }, { render: false });
  assert.ok(acSteps.every((snapshot) => snapshot.end.every((value) => value >= 0)), "ac·BFS失配边: 匹配过程不应改写 end 终点统计");
  assert.ok(acSteps[0].failKnown.every((known) => !known), "ac·BFS失配边: 插入阶段不应提前显示 fail 边");
  const bfsSnapshot = acSteps.find((snapshot) => snapshot.note.includes("的 fail ="));
  assert.ok(bfsSnapshot, "ac·BFS失配边: 找不到 fail 构建快照");
  const realEdgeCount = bfsSnapshot.children.reduce((count, row) => count + row.filter(Boolean).length, 0);
  assert.equal(realEdgeCount, bfsSnapshot.tot, "ac·BFS失配边: 原始 Trie 边数量不正确");
  const acStage = new Stage(new FakeSvgNode("div"));
  renderWithContract(acConfig, bfsSnapshot, acStage);
  const acLines = acStage.root.children.filter((node) => node.tagName === "line");
  const acFailPaths = acStage.root.children.filter((node) => node.tagName === "path");
  assert.equal(acLines.length, realEdgeCount, "ac·BFS失配边: Trie 边数量不正确或混入补全转移");
  assert.equal(acFailPaths.length, bfsSnapshot.failKnown.filter(Boolean).length, "ac·BFS失配边: 已知 fail 指针没有逐条绘制");
  assert.ok(acFailPaths.every((path) => path.attributes["stroke-dasharray"] && path.attributes["marker-end"] === "url(#fail-arrow)"), "ac·BFS失配边: fail 边缺少虚线箭头样式");
  for (const line of acLines) {
    for (const attr of ["x1", "x2"]) assert.ok(Number(line.attributes[attr]) >= 0 && Number(line.attributes[attr]) <= 960, "ac·BFS失配边: x 坐标越界");
    for (const attr of ["y1", "y2"]) assert.ok(Number(line.attributes[attr]) >= 0 && Number(line.attributes[attr]) <= 440, "ac·BFS失配边: y 坐标越界");
  }
  assert.ok(collectText(acStage.root).some((value) => value === "h") && collectText(acStage.root).some((value) => value === "e"), "ac·BFS失配边: 节点或边缺少字符标签");

  const suffixArrayConfig = configById("suffix-array");
  const suffixArraySteps = runAndCheck("suffix-array·banana", suffixArrayConfig, { s: "banana" }, { render: false });
  const suffixArrayFinal = suffixArraySteps.at(-1);
  assert.equal(suffixArrayFinal.output.value.split("\n")[0], "SA = 6 4 2 1 5 3", "suffix-array·banana: SA 顺序错误");
  assert.ok(suffixArraySteps.some((snapshot) => snapshot.phase === "pair"), "suffix-array·过程: 缺少二元组生成阶段");
  assert.ok(suffixArraySteps.some((snapshot) => snapshot.phase === "sort"), "suffix-array·过程: 缺少排序阶段");
  assert.ok(suffixArraySteps.some((snapshot) => snapshot.phase === "rank"), "suffix-array·过程: 缺少重新编号阶段");
  const suffixArrayStage = new Stage(new FakeSvgNode("div"));
  renderWithContract(suffixArrayConfig, suffixArrayFinal, suffixArrayStage);
  const suffixArrayRects = suffixArrayStage.root.children.filter((node) => node.tagName === "rect");
  assert.ok(suffixArrayRects.every((node) => Number(node.attributes.x) >= 0 &&
    Number(node.attributes.x) + Number(node.attributes.width) <= suffixArrayStage.w &&
    Number(node.attributes.y) >= 0 && Number(node.attributes.y) + Number(node.attributes.height) <= suffixArrayStage.h),
  "suffix-array·布局: 表格或结果格子越界");
  assert.ok(collectText(suffixArrayStage.root).some((value) => value.includes("最终输出：SA = 6 4 2 1 5 3")), "suffix-array·渲染: 最终输出未显示");
  console.log("✔ 定向回归（矩阵快速幂、CRT、高精度、SCC、SAM、Trie/AC、后缀数组）");
} catch (error) {
  failed++;
  console.log(`✘ 定向回归：${error.message}`);
}

// 用固定的两组随机序列验证这些曾经返回固定对象的模块确实会刷新输入。
const originalRandom = Math.random;
try {
  const randomRefreshIds = ["gauss", "lucas", "exlucas", "crt", "excrt", "ac"];
  for (const id of randomRefreshIds) {
    const config = configById(id);
    Math.random = () => 0.05;
    const first = config.randomExample();
    Math.random = () => 0.95;
    const second = config.randomExample();
    assert.notDeepEqual(first, second, `${id}: 不同随机序列仍生成相同样例`);
    runAndCheck(`${id}·随机刷新样例1`, config, first, { render: false });
    runAndCheck(`${id}·随机刷新样例2`, config, second, { render: false });
  }
  console.log("✔ 随机示例刷新回归（高斯消元、Lucas、扩展Lucas、CRT、EXCRT、AC自动机）");
} catch (error) {
  failed++;
  console.log(`✘ 随机示例刷新回归：${error.message}`);
} finally {
  Math.random = originalRandom;
}

console.log(`\n模块级回归：${configs.length} 个配置，失败 ${failed} 个；渲染 ${renderedSnapshots} 个默认快照；随机样例 ${randomRuns} 个。`);
process.exitCode = failed ? 1 : 0;
