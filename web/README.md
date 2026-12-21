# Visible Algo 网页指南

[返回项目首页](../README.md) · [板块清单](#板块清单48) · [Blender 工程](#blender-工程索引) · [接入新算法](#接入新算法) · [编辑题目](#页面下方模板题目与推荐例题的修改方法)

## 运行

需要 Node.js（≥ 18）。在仓库根目录执行：

```bash
node tools/server.mjs
```

首次打开[本地首页](http://127.0.0.1:4173/)时默认播放引入并进入档案库。工作台侧栏和档案库顶栏均可打开设置。关闭动画引入与文件交互后，首页直接进入最近访问的有效算法，缺省时进入树状数组。 [设置](http://127.0.0.1:4173/#/settings) · [树状数组演示](http://127.0.0.1:4173/#/fenwick)

> 端口可用环境变量覆盖：`PORT=8080 node tools/server.mjs`（仅本机回环访问）。

Windows PowerShell 使用 `$env:PORT = "8080"`，再执行 `node tools/server.mjs`。无需 `npm install` 或构建步骤。

## 算法收藏与快捷导航

在演示页标题右侧点击「收藏算法」，再次点击可取消。设置页「算法收藏」按最近添加的顺序展示算法名称和所属章节，点击即可打开对应演示。线性基、圆方树等多模式板块按算法 ID 收藏。

收藏与其它偏好一同保存在当前浏览器。浏览器无法写入时，本次页面内可继续收藏和跳转，设置页会提示保存状态。

## 接入新主题

设置页从 `web/js/themes.js` 的 `catalog` 生成缩略图。每张图都使用自身的配色变量，选中时右上角出现勾号。首次访问默认绿／米色，同一浏览器和站点保存的选择会在下次启动时恢复。

1. 在 `catalog` 中追加一项。使用唯一且稳定的小写 ID，`label` 用于辅助技术读取。例如 `Object.freeze({ id: "violet-cream", label: "紫／米色" })`。
2. 在 `web/css/themes.css` 末尾添加同 ID 的选择器块。继承默认绿／米色的变量，只覆盖该主题需要调整的字段。

   ```css
   [data-theme="violet-cream"] {
     --bg-rgb: 246 239 252;
     --sidebar: #362348;
     --accent: #654582;
     --accent-hover: #51346e;
   }
   ```

3. 通过设置页选择新缩略图，检查设置、演示和档案页，再刷新确认恢复选择。

`--bg-rgb` 填写三个空格分隔的 RGB 数字，工作台和半透明档案面板共用它。引入背景使用 `--intro-bg-center`、`--intro-bg-middle` 和 `--intro-bg-edge`，通过 `--stage-surface` 可单独设置算法 SVG 的画布底色。档案地面和雾色使用 `--archive-floor`、`--archive-fog` 和 `--archive-fog-lit`，可填十六进制或浏览器支持的其他不透明 CSS 颜色。

## 重新生成 C++ 源码嵌入

「查看 C++ 源码」弹窗的内容由 `tools/embed-codes.mjs` 从 `src/` 生成至 `web/data/codeData.js`。`tools/web-source-paths.mjs` 负责收集源码路径。当前 60 份模板均已接入。

```bash
node tools/embed-codes.mjs
```

## 板块清单（48）

- **数据结构（13）**：树状数组、线段树·区间最值、线段树·懒标记、吉司机线段树、线段树合并、ST表、01字典树、线性基、可持久化数组、主席树·区间kth、可持久化并查集、珂朵莉树·颜色段均摊、数列分块(3合一)
- **图论（14）**：并查集、最短路·Dijkstra、最短路·SPFA、最短路·Floyd、最小生成树(3合一)、LCA(4合一)、树链剖分-重链剖分、Tarjan-SCC缩点、Tarjan-割点/点双连通分量/圆方树、Tarjan-割边与边双连通分量、树的重心、树上启发式合并、Kruskal重构树、二分图匹配(2合一)
- **数学（9）**：高精度运算、欧拉筛、矩阵快速幂、高斯消元、CRT、EXCRT、普通组合数、Lucas定理、扩展Lucas
- **字符串（8）**：字典树、AC自动机(3合一)、后缀自动机SAM(3合一)、后缀数组（后缀排序 + SA 构建）、前缀函数-KMP、Z函数-扩展KMP、字符串哈希、Manacher算法
- **计算几何（2）**：二维凸包·Andrew（上下凸壳构造 + 闭合周长累加）、扫描线-矩形面积并
- **杂项（2）**：普通莫队、带修莫队。对应源码目录 `src/杂项与其它算法思想/`。

共关联 60 份 C++，有 53 个注册配置、63 种方法视图，其中 41 种提供教学样例。数列分块、线性基和 Tarjan 割点页使用模式按钮，数列分块会随按钮切换参考源码。SAM 的三种选择共用核心 Map 状态动画，选择器用于切换参考源码、复杂度和题源。

## 网页入口与资源

- [index.html](./index.html) 与 [app-routes.js](./js/app-routes.js) 负责首页、`#/archive`、`#/settings` 和 `#/<算法 ID>`。档案库入口启用时，按 ↑ ↓ 切换文件，← → 切换章节，按 Esc 可跳过引入或退出抽取特写。
- [registry.js](./js/registry.js) 登记算法和章节。工作台从 [modules](./js/modules/) 读取输入、原理和算法步骤，使用 [core](./js/core/) 的公共绘图与播放逻辑。
- [archive-scene.js](./js/archive-scene.js) 按需读取 [档案模型](./assets/archive/)。[archive-covers.js](./js/archive-covers.js) 的 `COVER_BY_ID` 将算法 ID 映射到模型键，[archive-preview-covers.js](./js/archive-preview-covers.js) 的 `PREVIEW_SLOTS` 指定清晰和磨砂图集格位。尚未登记的算法使用 VA 默认封面。
- 初次进入档案库时，若浏览器报告省流量模式、`2g` 或 `slow-2g`，网页使用 CSS 阵列，跳过 Three.js 和模型下载。正常连接下优先加载当前封面，模型请求失败后可重试。
- [公式排版](./js/core/math.js) 在首次需要时从 jsDelivr 请求 MathJax 3。网络不可用时仍能阅读 TeX 文本和运行演示。
- [Pages 工作流](../.github/workflows/pages.yml) 只打包 `web/` 中的网页入口、图标、样式、脚本、源码数据、模型及 Three.js。浏览器无需读取仓库中的 `src/`、`design/` 或 Blender 文件。

## Blender 工程索引

下列 13 份工程用 Blender 4.5.13 LTS 检查。下载发布包并解压后，在 Blender 中打开相应的 `.blend` 文件。一个工程可以包含多个场景，通过顶部的场景选择器切换。使用材质预览查看浮雕与档案外壳，检查镜头构图时可按小键盘 0 切换到相机视图。

| 想查看的内容 | 工程文件 | 内容说明 |
| --- | --- | --- |
| 档案外壳 | [文件基模](../design/archive-file.blend) | 外壳、导轨、螺钉与基础封面 |
| 早期浮雕 | [三组样板](../design/archive-covers.blend) | 二叉树、节点连线和凸包 |
| 磨砂材质 | [半透档案](../design/档案磨砂样件/archive-file-frosted.blend) | 低机位、阵列停稳、珂朵莉树与圆方树特写等场景 |
| 镜头构图 | [阵列镜头与灯光](../design/阵列镜头/阵列镜头与灯光.blend) | 阵列、相机与布光关系 |
| 底光 | [阵列底光与镜头](../design/阵列镜头/阵列底光与镜头.blend) | 阵列下方的光照与后排扫光 |
| 数据结构 | [数据结构封面](../design/3D-数据结构/数据结构封面.blend) | 树状数组、线段树、持久化结构等 11 张 |
| 图论 | [图论封面](../design/3D-图论/图论封面.blend) | 12 张早期图论封面，含割点初稿 |
| 数学 | [数学封面](../design/3D-数学/数学封面.blend) | 高精度、筛法、矩阵、同余与组合数等 9 张 |
| 字符串与计算几何 | [首批封面](../design/3D-字符串与计算几何/字符串与计算几何封面.blend) | 字典树、AC 自动机、SAM、后缀数组和二维凸包 |
| 追加与修订 | [新增模板与圆方树](../design/3D-新增模板与圆方树/新增模板与圆方树封面.blend) | 树上启发式合并、线段树合并、重链、扫描线及当前使用的圆方树 |
| 杂项 | [莫队封面](../design/mo-covers/莫队封面浮雕.blend) | 普通莫队与带修莫队 |
| 字符串匹配 | [KMP 与 Z 函数](../design/string-covers/字符串匹配封面浮雕.blend) | border 回退与 Z-box |
| 哈希、回文和分块 | [三份封面](../design/hash-manacher-blocks/字符串哈希、Manacher与数列分块封面浮雕.blend) | 低 64 位自然溢出、镜像复用与跨块区间 |

**编辑提示**　五份章节工程中使用系统字体的标签已转换为网格，便于跨机器保留轮廓。选中标签对象，在自定义属性中查看 `label` 原文。可以直接编辑网格，改字时需新建文本对象。修改 `label` 不会改变外形。

**设计图与网页的关系**　[原有 41 张 SVG](../design/2D/svg/) 包含圆方树修订稿。其余 7 张 SVG 分别和[莫队](../design/mo-covers/)、[字符串匹配](../design/string-covers/)、[哈希、回文与分块](../design/hash-manacher-blocks/)工程放在一起。网页使用预先导出的网格和图集。保存 Blender 工程不会直接更新网页，若要替换封面，需要同步替换相应的模型和预览图样。阵列交互和镜头运动由 [archive-motion.js](./js/archive-motion.js) 与场景脚本控制。

## 板块开发约定

### 接入新算法

1. 将 C++ 模板放在 `src/对应分类/`，再在 `web/js/modules/` 新增 ES 模块。模块使用稳定且唯一的 `id`，`codeFile` 填相对 `src/` 的路径，使用正斜杠并保留扩展名。按下方接口实现输入校验、初始和结束快照，以及只读渲染。
2. 在 `web/js/registry.js` 导入该模块，加入 `MODULES`，再把相同的 `id` 和名称加入 `TAXONOMY` 的所属分类。这会注册侧栏、`#/算法ID` 深链接、档案库、收藏和最近访问使用的同一算法。
3. 在 `web/js/core/complexity.js` 的 `COMPLEXITIES` 补齐各方法的时空复杂度。把 C++ 注释中提到的题目放入模块 `problems`，为发布的每个板块在 `web/js/recommended.js` 添加 1 至 5 道相关的额外推荐。题卡字段和多方法题卡写法见本页的题目导航维护说明。
4. 在项目根目录运行 `node tools/embed-codes.mjs`。刷新后依次检查新算法的直达链接、演示步骤、末帧输出、题卡、源码弹窗和档案抽取。

### 模块接口

每个板块是一个 ES 模块，导出：

```js
export default {
  id, name, category, codeFile,           // 标识 + 对应 C++ 源码路径
  summary, principle,                     // 简介 + 原理（可含 HTML）
  inputs, boundsNote,                     // 输入 schema + 格式/界限说明
  problems, recommended,                  // 源码注释题（含扩展应用）；recommended 保持 []，走集中额外池
  parse(raw) -> {ok, value|error},        // 解析输入
  *run(value) -> 快照序列,                // 算法过程（每步 yield 一个快照）
  render(snapshot, stage),                // 用 stage 绘制一帧
  randomExample?() -> 回填默认输入,       // 可选
  modes? / codeFileFor?                   // 可选：多模式板块 / 按输入选源码
}
```

快照是声明式数据（高亮区间、节点/边状态、标签、说明文字），由 `player.js` 统一回放；渲染层只读快照，不做 DOM 状态累积。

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
`renderWithContract(module, snapshot, stage)`。

## 页面下方“模板题目与推荐例题”的修改方法

题目区域在 `web/js/workspace-panel.js` 的 `renderPanel()` 中装配。数据整理与题卡渲染由 `web/js/core/problems.js` 的 `problemGroups()` 和 `renderProblemGroups()` 处理。调整题目时只需编辑数据。

题卡分为三组。

1. **源码模板题**：对应 C++ 注释的原题，保存在模块的 `problems`，使用 `tpl: true`。
2. **源码扩展应用**：C++ 注释中列出的其它应用题，也保存在 `problems`，使用 `tpl: false`；折叠展开即可查看，不得因为题目多而删除。
3. **额外推荐**：不在该算法任何关联 C++ 注释中的练习，统一保存在 `web/js/recommended.js`。每算法 1~5 道，不与前两组重复；同题不同 URL 仍只算一道。

“当前源码／其它实现源码”随方法下拉框变化，其它实现的题目仍可在同一页访问。标签用于说明出处。源码应用与额外推荐应具体说明现有算法如何用于该题，以及解题还需哪些步骤。

### 1. 修改或补齐源码注释题目

打开 `web/js/modules/` 对应模块，在 `export default { ... }` 中定位唯一的 `problems: [` 段：

```bash
rg -n "problems:" web/js/modules
```

例如后缀数组编辑 `web/js/modules/suffix-array.js`：

```js
problems: [
  {
    name: "洛谷 P3809 · 后缀排序（模板题）",
    url: "https://www.luogu.com.cn/problem/P3809",
    tpl: true,
  },
  {
    name: "洛谷 P4051 · 字符加密",
    url: "https://www.luogu.com.cn/problem/P4051",
    tpl: false,
    desc: "源码注释应用：循环同构需要复制字符串后筛选后缀；当前网页暂未演示。",
  },
  {
    name: "SPOJ SUBST1 · New Distinct Substrings",
    url: "https://vjudge.net/problem/SPOJ-SUBST1",
    tpl: false,
    desc: "源码注释应用：还需 LCP/height 才能统计不同子串；当前网页暂未演示。",
  },
],
recommended: [],
```

字段和规则：

- `name`：非空纯文本名称，题号与正式题名须对应。
- `url`：完整 HTTPS 原题链接；已有 VJudge 题源可保留镜像链接。
- `tpl`：必填布尔值。原模板题为 `true`，注释中的扩展应用为 `false`；不是“是否计入推荐”的开关。
- `desc`：纯文本关联说明。建议所有条目填写；基础原题未填写时页面提供通用提示，扩展题应明确额外结构、数域、输入/规模差异及尚未演示的功能。
- **原有 C++ 注释题必须全部保留**，不能把额外推荐写进 `problems` 来绕过 5 题上限。
- 修改 C++ 注释不会自动同步题目列表；新增注释题后须补模块 `problems`。

### 2. 多实现板块的题源归属

使用模式按钮时，可以在 `modes` 的每个模式中填写各自的 `codeFile`。底部源码弹窗和题卡的“当前源码”标记会使用所选模式的路径。公共的 `problems` 列表仍按 `codeFiles` 绑定每道题实际所属的文件，数列分块使用这一方式。

SAM、AC、二分图、MST、LCA 的 `codeFileFor(raw)` 会切换参考源码。题卡用可选的 `codeFiles` 数组标注真正包含该题注释的文件，路径相对 `src/`，不是绝对路径：

```js
{
  name: "洛谷 P5357 · AC 自动机（二次加强版）",
  url: "https://www.luogu.com.cn/problem/P5357",
  tpl: true,
  codeFiles: [FILES.hash], // SAM 模块中的本地 FILES 常量；其它模块不可照抄这个键
  desc: "哈希状压 SAM 的注释题源；当前网页共用 Map 动画，源码注释提示可能 TLE。",
}
```

- 单源码模块或属于默认源码的应用可省略 `codeFiles`，默认关联 `mod.codeFile`。
- 不同实现对应不同题时分别写条目；共享同一题可写多个路径，例如 MST 的 `codeFiles: Object.values(FILES)`。
- 数组只能列入实际含有该题注释的文件；切勿为点亮“当前源码”标签而伪造归属。
- 若某题是注释列出的高级用途而非 solve 的原题，仍应设置 `tpl: false` 并说明额外步骤。

### 3. 修改集中额外推荐池

打开 `web/js/recommended.js`，定位 `export const RECOMMENDED = {`，找到与板块 id 完全同名的键。例如后缀数组必须是 `"suffix-array"`，不是中文名或 `"suffixArray"`：

```js
"suffix-array": [
  {
    name: "AtCoder practice2 I · Number of Substrings",
    url: "https://atcoder.jp/contests/practice2/tasks/practice2_i",
    level: "进阶",
    desc: "SA 后还需构建 LCP/height 才能统计不同子串；当前网页暂未演示该统计。",
  },
],
```

四个字段均必填：

- `name`：平台、题号及名称，不把题号与其它题名混配。
- `url`：完整 HTTPS 题目地址，不是题解、搜索结果或比赛首页。
- `level`：只能填 `"基础"`、`"应用"`、`"进阶"`。这是相对该算法的学习层次，不是 OJ 官方难度等级。
- `desc`：说明与算法的实际关联、额外建模/结构和不能直接套用的条件；不要只写“经典好题”，也不要使用 HTML。

维护约束：

1. 每个板块额外推荐至少 1 道、至多 5 道；源码注释题不占此名额。多方法共用算法板块的推荐池，切换方法不丢题。
2. 推荐与该板块全部源题按题号去重；CF 的 contest/problemset 两种 URL、SPOJ 与 VJudge 镜像、URL 查询/锚点不会变成新题。不要刻意重复同题占位。
3. 跨板块采用同一道题可以，但必须写清不同视角，例如 ABC362 G 在 AC 建模式串、SAM 建主串、SA 二分后缀区间。
4. **所有模块的 `recommended` 保持 `[]`，只改集中表**。整理函数为兼容旧模块仍支持局部非空数组优先，混用时局部配置会覆盖集中表。
5. 更换推荐前应核对 OJ 原题题面，不只凭标题或标签；`desc` 中的解题路径是维护者的教学建议，不应冒称官方唯一解法或原模板无修改必过。仅在全量核验后更新 `RECOMMENDATION_REVIEWED_AT`。
6. 对象之间用逗号分隔，带连字符的键用引号；不要改变模块 id。复制以上示例时保留本来必须保留的源码应用。

ODT 的 P1558/P13983 和 SA 的 P4051/SUBST1 现属于源码扩展应用；要修改它们的说明，去模块 `problems`，不要回到额外池重复添加。

### 4. 修改后的检查

只改题卡数据不需要重新生成 `web/data/codeData.js`；只有 C++ 本体或注释发生变化才需要重新嵌入源码。

```bash
node --check web/js/recommended.js
node --check web/js/core/problems.js
node --check web/js/modules/suffix-array.js
```

若编辑其他算法，请把命令里的 `suffix-array.js` 换成实际文件名。刷新浏览器，在页面底部核对题目分组、数量、说明和跳转地址。对多方法板块逐一切换实现，检查源码文件与出处标签是否匹配。若集中表的修改没有显示，先检查模块的 `recommended` 是否仍有局部配置。
