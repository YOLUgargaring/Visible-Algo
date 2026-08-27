# Visible Algo

Visible Algo 是一个**面向算法学习与调试**的交互式可视化网页应用。
该应用以我个人的结构化封装C++算法模板库为参考，将数据结构、图论、数学和字符串算法重建为浏览器中的逐步演示：用户可以填写或生成样例，观察算法状态变化，控制播放进度，并查看对应的 C++ 模板、原理说明、复杂度和推荐题目。

网页演示逻辑使用原生 JavaScript ES Modules 实现，C++ 文件作为参考模板和网页中的源码展示内容。两者通过模块注册表中的源码路径关联；修改 C++ 模板后，可以用脚本重新生成网页源码数据。

## 主要功能

- 按数据结构、图论、数学、字符串分类浏览算法板块。
- 使用输入面板填写数据，或使用板块提供的默认/随机样例。
- 逐步执行算法，支持播放、暂停、单步前进和播放速度调整。
- 使用 SVG 展示数组、树、图、矩阵、自动机和算法状态。
- 查看过程说明、LaTeX 数学公式、时间复杂度与空间复杂度。
- 在页面中查看对应的 C++ 模板，并跳转到模板题和推荐例题。

## 当前内容

当前项目包含 34 个网页可视化模块和 43 份 C++ 模板。网页会将部分同一算法的不同实现合并到一个模块中，因此两者数量并不一一对应。

| 分类 | 网页模块 | C++ 模板 | 内容示例 |
| --- | ---: | ---: | --- |
| 数据结构 | 10 | 10 | 树状数组、线段树、ST 表、字典树、线性基、可持久化结构 |
| 图论 | 11 | 16 | 并查集、最短路、最小生成树、LCA、割点、SCC、二分图匹配 |
| 数学 | 9 | 9 | 高精度、欧拉筛、矩阵快速幂、高斯消元、CRT、组合数 |
| 字符串 | 4 | 8 | 字典树、AC 自动机、后缀自动机、后缀数组 |

网页模块的具体清单以 [`web/js/registry.js`](./web/js/registry.js) 为准，C++ 模板按主题存放在 [`src/`](./src) 下。

## 网页展示

### 页面总览

![](./src/演示图片/总览.png)

### 原理说明

#### 示例：LCA

![](./src/演示图片/LCA原理.png)

### 可视化演示截图

#### 示例：Dijkstra最短路算法

![](./src/演示图片/Djikstra.png)

#### 示例：AC自动机

![](./src/演示图片/AC自动机.png)

### 输出与推荐例题

![](./src/演示图片/输出与例题.png)

## 依赖需求

- Node.js 18 或更高版本。项目只使用 Node.js 内置模块，不需要安装 npm 第三方依赖。
- 支持 ES Modules、SVG 和现代 JavaScript 的浏览器，例如较新的 Chrome、Edge 或 Firefox。
- 页面默认从 MathJax CDN 加载数学公式排版脚本。网络不可用时，算法演示仍可运行，公式会保留为可读的 TeX 文本回退。
- 如果要单独编译 C++ 模板，建议使用支持 `bits/stdc++.h` 的 GCC/Clang 环境；C++ 编译器不是启动网页所必需的依赖，具体编译标准和输入输出方式以各模板文件为准。

## 快速启动

在项目根目录执行：

```bash
node --version
node tools/server.mjs
```

然后在浏览器打开：<http://127.0.0.1:4173>

项目没有构建步骤，也不需要执行 `npm install`。本地服务器只监听回环地址，按 `Ctrl+C` 即可停止。

如需修改端口，在 macOS/Linux 或 Git Bash 中执行：

```bash
PORT=8080 node tools/server.mjs
```

在 Windows PowerShell 中执行：

```powershell
$env:PORT = "8080"
node tools/server.mjs
```

请通过本地服务器访问页面，不建议直接双击打开 `web/index.html`，因为浏览器对 `file://` 下的 ES Modules 和相对资源加载有限制。

## 项目结构

```text
src/
├─ 数据结构/                C++ 数据结构模板
├─ 图论/                    C++ 图论模板
├─ 数学/                    C++ 数学模板
└─ 字符串/                  C++ 字符串模板

web/
├─ index.html               页面入口
├─ css/style.css            页面和可视化舞台样式
├─ js/main.js               页面装配、路由、输入和播放控制
├─ js/registry.js           模块注册表与分类目录
├─ js/recommended.js         集中维护的推荐例题
├─ js/core/                 快照契约、布局、绘图、播放器等公共能力
├─ js/modules/              各算法模块的 parse/run/render 实现
└─ data/codeData.js         自动生成的 C++ 源码展示数据

tools/
├─ server.mjs               零依赖本地静态服务器
├─ embed-codes.mjs          生成 web/data/codeData.js
├─ integration.mjs          板块集成回归测试
└─ module-regression.mjs    模块级契约、输出和 SVG 渲染回归测试
```

## 开发与验证

### 修改 C++ 模板

修改 `src/**/*.cpp` 后，在项目根目录重新生成网页源码数据：

```bash
node tools/embed-codes.mjs
```

`web/data/codeData.js` 是脚本生成文件，通常不要直接手动编辑。生成结果需要与 C++ 模板一起保留，否则网页的“查看 C++ 源码”弹窗可能与模板文件不同步。

### 修改网页模块

算法模块位于 `web/js/modules/`，通常由以下部分组成：输入 schema、`parse(raw)` 输入解析、`run(value)` 快照生成器和 `render(snapshot, stage)` SVG 渲染器。新增模块还需要在 `web/js/registry.js` 注册；复杂度和推荐题目分别参考 `web/js/core/complexity.js` 与 `web/js/recommended.js`。

更完整的板块约定、快照契约和题目导航维护方式，参见 [`web/README.md`](./web/README.md) 

### 检查命令

修改 JavaScript 后，可以执行语法检查和两类回归测试：

```bash
node --check web/js/main.js
node tools/integration.mjs
node tools/module-regression.mjs
```

其中，集成测试会执行各模块配置的输入解析与算法过程；模块级回归还会检查快照契约、最终输出和逐帧 SVG 渲染。

## 说明

这是用于学习、复习和调试思路的可视化工具。网页演示覆盖的是当前已接入的算法过程，某些 C++ 模板中的扩展功能可能尚未在网页中实现；使用时仍应结合具体题目的数据范围和约束进行判断。

## 联动仓库：结构化封装 C++ 模板源码仓库

[Structive-CP-Algorithm-Snippets-cpp](https://github.com/YOLUgargaring/Structive-CP-Algorithm-Snippets-cpp)

## 许可证

本项目采用 [MIT License](./LICENSE)。
