## 运行

需要 Node.js（≥ 18）。在仓库根目录执行：

```bash
node tools/server.mjs
```

然后浏览器打开 <http://127.0.0.1:4173>。

> 端口可用环境变量覆盖：`PORT=8080 node tools/server.mjs`（仅本机回环访问）。

## 重新生成 C++ 源码嵌入

「查看 C++ 源码」弹窗的内容来自 `web/data/codeData.js`，它由脚本扫描 `src/**/*.cpp` 自动生成。修改模板源码后重新生成：

```bash
node tools/embed-codes.mjs
```

## 目录结构

```
web/
  index.html          页面外壳
  css/style.css       样式
  js/
    main.js           入口：侧边栏/路由/面板渲染/运行流程
    registry.js       板块注册表 + 全量目录（TAXONOMY）
    recommended.js    各板块「推荐例题」（集中维护）
    core/
      scenes.js       SVG 渲染层（Stage/格子/网格/弧线/配色）
      contract.js     统一快照契约与 run/render 适配器
      math.js         原理说明的 MathJax/TeX 排版与回退
      complexity.js   各板块及不同方法的时间/空间复杂度
      layout.js       层次/圆形/力导向布局
      seg.js          线段树/可持久化树布局
      graph.js        图渲染（节点/边/边权/双向边弯曲）
      player.js       动画播放器（播放/暂停/单步/调速）
      input.js        schema 驱动的输入表单
      highlight.js    极简 C++ 语法高亮
      codeviewer.js   C++ 源码弹窗
    modules/          34 个算法板块（每板块 parse/run/render）
  data/codeData.js    自动生成的 C++ 源码嵌入（勿手改）
tools/
  server.mjs          零依赖静态服务器
  embed-codes.mjs     生成 data/codeData.js
  integration.mjs     集成测试（默认输入 + 快照契约）
  module-regression.mjs  模块级回归（契约 + 输出 + 全快照 SVG 渲染）
```

## 板块清单（34）

- **数据结构（10）**：树状数组、线段树·区间最值、线段树·懒标记、吉司机线段树、ST表、01字典树、线性基、可持久化数组、主席树·区间kth、可持久化并查集
- **图论（11）**：并查集、最短路·Dijkstra、最短路·SPFA、最短路·Floyd、最小生成树(3合一)、LCA(3合一)、割点、树的重心、SCC缩点+DAG DP、Kruskal重构树、二分图匹配(2合一)
- **数学（9）**：高精度运算、欧拉筛、矩阵快速幂、高斯消元、CRT、EXCRT、普通组合数、Lucas定理、扩展Lucas
- **字符串（4）**：字典树、AC自动机(3合一)、后缀自动机SAM(3合一)、后缀数组（后缀排序 + SA 构建）

## 板块开发约定

每个板块是一个 ES 模块，导出：

```js
export default {
  id, name, category, codeFile,           // 标识 + 对应 C++ 源码路径
  summary, principle,                     // 简介 + 原理（可含 HTML）
  inputs, boundsNote,                     // 输入 schema + 格式/界限说明
  problems, recommended,                  // 模板题 + 推荐题（recommended 可留空，走集中表）
  parse(raw) -> {ok, value|error},        // 解析输入
  *run(value) -> 快照序列,                // 算法过程（每步 yield 一个快照）
  render(snapshot, stage),                // 用 stage 绘制一帧
  randomExample?() -> 回填默认输入,       // 可选
  modes? / codeFileFor?                   // 可选：多模式板块 / 按输入选源码
}
```

快照是声明式数据（高亮区间、节点/边状态、标签、说明文字），由 `player.js` 统一回放；渲染层只读快照，不做 DOM 状态累积。

## 页面下方“模板题目与推荐例题”的修改方法

页面底部的题目区域由 `web/js/main.js` 中 `renderPanel(mod)` 的“例题”代码段统一渲染。渲染顺序和数据来源固定如下：

1. 当前模块文件中的 `problems` 数组，显示为“模板题”。
2. 如果当前模块的 `recommended` 数组非空，则使用它，显示为“推荐”。
3. 如果当前模块的 `recommended` 为空数组或没有该字段，则回退到 `web/js/recommended.js` 中与模块 `id` 同名的 `RECOMMENDED` 条目。
4. 两个来源都没有题目时显示“暂无推荐例题”。

因此，修改已有板块的题目时，优先只改题目数据，不要修改 `main.js` 的渲染逻辑。

### 修改模板题目

打开 `web/js/modules/` 下对应的模块文件，在 `export default { ... }` 对象中定位唯一的 `problems: [` 段。可以用下面的命令快速定位：

```bash
rg -n "problems: \\[" web/js/modules
```

每个模板题使用一个对象，合法格式如下：

```js
problems: [
  {
    name: "洛谷 P3809 · 后缀排序（模板题）",
    url: "https://www.luogu.com.cn/problem/P3809",
    tpl: true,
  },
],
```

修改规则：

- `name` 是页面显示名称，必须是非空字符串。
- `url` 是点击后打开的链接，必须使用完整的 `http://` 或 `https://` 地址。
- `tpl: true` 建议保留，用于表达该题是模板题；当前 `main.js` 会把 `problems` 数组统一标记为“模板题”。
- 数组中有多个对象时，每个对象之间必须使用逗号；最后一个对象后的逗号也可以保留。
- 题目来源的 C++ 注释不会自动同步到网页题目区；要改变页面显示，必须修改这里的 `problems` 数组。

例如，修改后缀数组模板题时，编辑 `web/js/modules/suffix-array.js` 中 `id: "suffix-array"` 对象里的 `problems: [` 段即可。不要把循环同构或不同子串统计题写成“当前演示已经支持”的描述；这些功能目前仍未实现。

### 修改集中维护的推荐例题

打开 `web/js/recommended.js`，定位：

```js
export const RECOMMENDED = {
```

然后找到与模块 `id` 完全相同的键。例如后缀数组的键必须是 `"suffix-array"`，不能写成中文名称或 `"suffixArray"`：

```js
"suffix-array": [
  {
    name: "洛谷 P4051 · 字符加密（循环同构）",
    url: "https://www.luogu.com.cn/problem/P4051",
    desc: "后续扩展模板时可参考；当前网页暂不演示循环同构。",
  },
],
```

推荐题对象的合法字段为：

- `name`：必填，页面显示名称。
- `url`：必填，完整的 `http://` 或 `https://` 地址。
- `desc`：可选的纯文本说明，页面显示在题目名称下方；不要在这里写未经转义的 HTML。

多数模块文件都保留 `recommended: []`，这表示使用 `web/js/recommended.js` 的集中表。若把某模块改为：

```js
recommended: [
  { name: "题目名称", url: "https://example.com/problem" },
],
```

那么 `main.js` 会优先使用这个非空数组，并完全忽略 `RECOMMENDED[模块 id]`。如果希望以后继续集中维护，请将模块内的 `recommended` 保持为空数组；不要同时在两个地方维护同一组推荐题，以免修改后页面仍显示另一处的旧内容。

### 新增或调整题目后的检查

题目链接的修改不需要重新生成 `web/data/codeData.js`；只有 `src/**/*.cpp` 模板源代码发生变化时，才需要执行 `node tools/embed-codes.mjs`。改完链接后，在仓库根目录执行：

```bash
node --check web/js/recommended.js
node --check web/js/modules/suffix-array.js
node tools/integration.mjs
node tools/module-regression.mjs
```

检查时重点确认：

- 模块 `id` 没有被改动，`RECOMMENDED` 的键与 `id` 完全一致。
- 对象、数组和属性之间的逗号完整，文件仍是合法 ES Module。
- `name` 和 `url` 没有写反，链接可以在新标签页打开。
- 仅用普通文本填写 `name`/`desc`，不要把整段 HTML 塞进题目数据。
- 题目确实属于该模板的使用范围；如果只是未来扩展功能，应在 `desc` 中明确标注，避免误导。

完成后重新运行本地服务器并刷新页面，在任意对应板块底部检查“模板题目与推荐例题”区域。若页面只显示“暂无推荐例题”，首先检查推荐键是否与模块 `id` 完全一致，以及模块内是否误留下了非空的 `recommended` 数组。

## 快照契约

所有进入网页播放器的快照都由 `js/core/contract.js` 规范化为
`algorithm-viz/snapshot@1`。模块原有的算法状态字段继续平铺，以兼容现有
`render(snapshot, stage)`；同时必须具备以下公共字段：

```js
{
  contract: { name, version, moduleId, step },
  state,                         // 模块算法状态；未迁移模块由顶层状态字段组成
  phase, note,                   // 当前阶段和教学说明
  done, result,                  // 兼容字段：仅最终快照 done=true 时提供 result
  output: { status, value },     // 统一输出：running/null 或 complete/字符串
}
```

模块运行统一使用 `runWithContract(module, value)`，渲染统一使用
`renderWithContract(module, snapshot, stage)`。新增或修改模块后运行：

```bash
node tools/integration.mjs
node tools/module-regression.mjs
```
