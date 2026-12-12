// 各算法板块的复杂度元数据。
// rows 表示一个板块中的不同操作/方法；select + variants 表示随输入选项切换的方法。

const row = (method, time, space) => ({ method, time, space });
const group = (...rows) => ({ rows });
const variants = (select, map) => ({ select, variants: map, default: map[Object.keys(map)[0]] });

export const COMPLEXITY_NOTE = "口径：按对应 C++ 模板的核心算法计数，空间含核心存储与递归栈，不含网页回放快照、布局及输出缓存。整数/模运算按一次算术操作计，任意精度整数的实际位运算成本另计。各板块另行定义参数及最坏、均摊或期望条件；网页模拟不用于比较三种源码实现的运行性能。";

export const COMPLEXITIES = {
  "sqrt-range-sum": group(
    row("分块与预处理块和", "$O(n)$", "$O(n)$"),
    row("区间加 / 区间求和", "$O(B+K)$，$K=\\lceil n/B\\rceil$", "$O(1)$ 额外空间"),
  ),
  "sqrt-sorted-blocks": group(
    row("分块与块内排序", "$O(n\\log(B+1))$", "$O(n)$，含有序副本"),
    row("区间加 / 区间前驱", "$O(B\\log(B+1)+K)$ / $O(B+K\\log(B+1))$", "$O(\\log(B+1))$ 排序栈；查询额外 $O(1)$"),
  ),
  "sqrt-stable": group(
    row("分块与预处理块和", "$O(n)$", "$O(n)$"),
    row("单次开方 / 区间求和", "$O(n)$ 最坏 / $O(B+K)$", "$O(1)$ 额外空间"),
    row("共 q 次操作", "$O(n(D+1)+q(B+K))$，$D$ 的含义见原理", "$O(n)$"),
  ),
  "mo-normal": group(
    row("准备与排序", "读入及初始化 $O(n+q+k)$，排序 $O(q\\log(q+1))$", "$O(n+q+k)$，含数组、查询、频次和答案"),
    row("处理全部查询", "每步 $O(1)$，移动合计 $O(qB+n^2/B)$。$q=\\Theta(n)$ 且默认块长时为 $O(n\\sqrt n)$", "在同一窗口内复用频次表"),
  ),
  "mo-modifiable": group(
    row("准备与排序", "读入及初始化 $O(n+q+u+C)$，排序 $O(q\\log(q+1))$", "$O(n+q+u+C)$，含数组、查询、修改槽、频次和答案"),
    row("移动 L、R、T", "端点 $O(qB+n^2/B)$，时间 $O(uG)$，$G$ 为非空块对数。$q,u=O(n)$ 时默认块长的总移动为 $O(n^{5/3})$", "每次加入、移除和交换使用 $O(1)$ 额外空间"),
  ),
  "scanline-area": group(
    row("生成事件 / y 端点排序去重 / 事件排序", "$O(n)$ / $O(n\\log n)$ / $O(n\\log n)$", "$O(n)$；2n 个事件与至多 2n 个端点"),
    row("一次 y 区间覆盖次数增减", "$O(\\log k)$；k 为不同 y 端点数", "$O(k)$ 树存储，递归栈 $O(\\log k)$；叶子数 k−1"),
    row("读截面并长度 / 一次竖条面积累加", "$O(1)$", "$O(1)$ 额外空间；使用真实坐标差"),
    row("全部矩形面积并", "$O(n\\log n)$", "$O(n)$（事件、端点、覆盖树与调用栈，不含回放历史）"),
  ),
  "segment-merge": group(
    row("LCA 预处理 / 全部路径 LCA 查询（J 层）", "$O(nJ)$ / $O(mJ)$", "$O(nJ+n)$（含原树与递归栈）"),
    row("四点差分：至多 4m 次单点修改", "$O(m(H+1))$；$H=\\lceil\\log_2 C\\rceil$", "新建节点 $N\\le4m(H+1)$，$C$ 为所用值域大小"),
    row("整棵原树的所有原地合并", "$O(N+n)$ 总界；单次并非最坏 $O(\\log C)$", "不新增池节点；源结构被消费不等于内存已释放"),
    row("源码预分配池 P=4m(H+1)+5", "初始化四个数组需 $O(P)$", "$O(P+nJ+n)$；四池数组按 8 字节元素约 $32(P+1)$ 字节"),
    row("P4556 总过程（含池初始化）", "$O(P+(n+m)J+m(H+1)+n)$", "源码 C=100000、H=17：P=72m+5；另计倍增表、原树和调用栈"),
    row("网页保序离散化 / 所示预算", "$O(m\\log(m+1))$ 附加处理", "$K\\le m$ 种类型；按 K 算演示池，不冒充源码原值域内存"),
  ),
  "convex-hull": group(
    row("排序 / 去重", "$O(n\\log n)$ / $O(n)$", "$O(n)$"),
    row("上下凸壳构造", "$O(n)$（每点在每条凸壳至多入栈、出栈一次）", "$O(n)$"),
    row("闭合凸包周长遍历", "$O(h)$（h 为凸包顶点数）", "$O(1)$ 额外空间；凸包存储 $O(h)$"),
  ),
  odt: group(
    row("C++ set 建树（S 为段数，t 为访问段数）", "$O(n+S\\log(S+1))$", "$O(n+S)$（含输入数组）"),
    row("split / 边界合并", "$O(\\log(S+1))$", "$O(S)$ 最坏 $O(n)$"),
    row("区间加 / 赋值", "$O(\\log(S+1)+t)$；最坏访问 $n$ 段", "$O(S)$"),
    row("区间第 k 小", "$O(\\log(S+1)+t\\log(t+1))$；最坏 $O(n\\log n)$", "$O(S+t)$"),
    row("区间 x 次幂和", "$O(\\log(S+1)+t\\log(x+1))$", "$O(S)$"),
    row("适用局限：随机与频繁推平是有利条件", "不保证任意数据下严格的对数或快速均摊复杂度；碎片化时可退化为逐元素遍历", "段集合最坏 $O(n)$；网页回放另存快照"),
  ),
  fenwick: group(
    row("建树", "$O(n)$", "$O(n)$"),
    row("单点更新 / 前缀查询", "$O(\\log n)$", "$O(n)$"),
    row("区间查询", "$O(\\log n)$", "$O(n)$"),
  ),
  "st-table": group(
    row("预处理", "$O(n·\\log n)$", "$O(n·\\log n)$"),
    row("区间最值查询", "$O(1)$", "$O(n·\\log n)$"),
  ),
  "seg-max": group(
    row("逐点插入建树（当前实现）", "$O(n\\log n)$；专门的自底向上 build 才可 $O(n)$", "$O(n)$"),
    row("单点修改 / 区间查询", "$O(\\log n)$", "$O(n)$"),
  ),
  "xor-trie": group(
    row("插入 / 删除", "$O(B)$", "$O(N·B)$"),
    row("queryMax / queryMin / queryLess", "$O(B)$", "$O(N·B)$"),
  ),
  "seg-lazy": group(
    row("建树", "$O(n)$", "$O(n)$"),
    row("区间加 / 区间乘 / 区间和", "$O(\\log n)$", "$O(n)$"),
  ),
  max: group(row("线性基插入与最大异或查询", "$O(n·B)$ 构建；$O(B)$ 单次查询", "$O(B)$")),
  range: group(row("带时间戳插入与后缀最大异或查询", "$O(n·B)$ 构建；$O(B)$ 单次查询", "$O(B)$")),
  kth: group(
    row("线性基构建 / rebuild", "$O(n·B+B²)$", "$O(B)$"),
    row("第 k 小异或和查询", "$O(B)$", "$O(B)$"),
  ),
  "persistent-array": group(
    row("初始建树", "$O(n)$", "$O(n)$"),
    row("单点修改", "$O(\\log n)$ 新建节点", "$O(n+q·\\log n)$"),
    row("单点查询 / 区间和", "$O(\\log n)$", "$O(n+q·\\log n)$"),
    row("复制版本", "$O(1)$", "$O(n+q·\\log n)$"),
  ),
  "persistent-kth": group(
    row("离散化与建树", "$O(n·\\log n)$", "$O(n·\\log n)$"),
    row("区间第 k 小查询", "$O(\\log m)$", "$O(n·\\log m)$"),
  ),
  "persistent-dsu": group(
    row("find / 合并 / 连通性与大小查询", "$O(\\log^2 n)$（父链与每次持久化数组读取各一层对数）", "$O(n+q·\\log n)$；q 为操作数"),
    row("初始建树 / 单次父数组写入", "$O(n)$ / $O(\\log n)$", "初始 $O(n)$；单次写入新增 $O(\\log n)$ 节点"),
    row("回退到历史版本", "$O(1)$", "$O(n+q·\\log n)$"),
  ),
  "seg-beats": group(
    row("建树", "$O(n)$", "$O(n)$"),
    row("区间加 / 区间和、最大、历史最大查询", "$O(\\log n)$ 单次最坏", "$O(n)$"),
    row("区间 chmin", "单次最坏 $O(n)$；剪枝成功的完全覆盖节点只需 $O(1)$", "$O(n)$"),
    row("含 q 次操作、c 次 chmin 的保守总界", "$O(n+q\\log n+cn)$（非紧界；不宣称所有操作均摊单 log）", "$O(n)$"),
  ),
  dsu: group(
    row("find / unite", "$O(α(n))$ 均摊", "$O(n)$"),
    row("连通性 / 集合大小查询", "$O(α(n))$ 均摊", "$O(n)$"),
  ),
  dijkstra: group(row("堆优化 Dijkstra", "$O((n+m)·\\log n)$", "$O(n+m)$")),
  floyd: group(row("Floyd 三重循环", "$O(n³)$", "$O(n²)$")),
  spfa: group(row("队列优化 Bellman-Ford", "$O(n·m)$ 最坏", "$O(n+m)$")),
  mst: variants("algo", {
    kruskal: row("Kruskal", "$O(m·\\log m)$", "$O(n+m)$"),
    prim: row("Prim（小根堆）", "$O(m·\\log n)$", "$O(n+m)$"),
    boruvka: row("Borůvka", "$O(m·\\log n)$", "$O(n+m)$"),
  }),
  lca: variants("algo", {
    bin: row("倍增法", "$O(n·\\log n)$ 预处理；$O(\\log n)$ 查询", "$O(n·\\log n)$"),
    rmq: row("RMQ 在线法", "$O(n·\\log n)$ 预处理；$O(1)$ 查询", "$O(n·\\log n)$"),
    tarjan: row("Tarjan 离线法", "$O((n+q)·α(n))$", "$O(n+q)$"),
    hld: row("重链剖分法", "$O(n)$ 预处理；$O(\\log n)$ 查询", "$O(n)$（含递归栈）"),
  }),
  "heavy-light": group(
    row("两遍 DFS / 按 DFS 序建立线段树", "$O(n)$", "$O(n)$（树、剖分数组、线段树与递归栈）"),
    row("路径加 / 路径求和（至多对数条重链）", "$O(\\log^2 n)$ / 次", "$O(\\log n)$ 区间递归栈，已计入总空间"),
    row("子树加 / 子树求和（一个连续区间）", "$O(\\log n)$ / 次", "$O(\\log n)$ 区间递归栈，已计入总空间"),
    row("n 点、m 次操作的最坏总量", "$O(n+m·\\log^2 n)$", "$O(n)$ 算法辅助空间；不计输入/教学快照"),
  ),
  "cut-point": group(
    row("Tarjan 同时求割点与点双（含边栈、递归栈及全部分量）", "$O(n+m)$", "$O(n+m)$"),
    row("已建图结果查询 isCut / getCuts", "$O(1)$ / $O(n)$", "$O(1)$ / $O(n)$ 返回列表"),
    row("按值返回全部点双 getAllVBCC", "$O(n+m)$ 总量上界", "$O(n+m)$ 返回副本上界"),
  ),
  "block-cut-tree": group(
    row("前置 Tarjan 求割点与点双", "$O(n+m)$", "$O(n+m)$（图、边栈、点双及递归栈）"),
    row("建圆方森林：圆点/方点与成员边", "$O(n)$", "$O(n)$；孤立点也建方点时至多 2n 个节点"),
    row("每棵树 BFS 计圆点 / 贡献 DFS / 最终乘 2", "$O(n)$ 总量", "$O(n)$；计数数组、队列、最坏递归栈"),
    row("P4630 完整流程（不含网页回放）", "$O(n+m)$", "$O(n+m)$；计数需要 64 位整数"),
  ),
  bridge: group(
    row("Tarjan 求割边（含递归栈）", "$O(n+m)$", "$O(n+m)$"),
    row("无桥判定 / 强连通定向与正反向验证", "$O(n+m)$", "$O(n+m)$"),
    row("屏蔽桥求边双 / 缩点树及度数", "$O(n+m)$", "$O(n+m)$"),
    row("连通图的叶子计数 / 最优加边配对", "$O(n+m)$", "$O(n)$ 额外存储"),
    row("P1656 按端点排序输出 b 条桥（额外显示成本）", "$O(b\\log(b+1))$", "$O(b)$ 输出缓存"),
  ),
  centroid: group(row("子树重心递推", "$O(n)$", "$O(n)$")),
  "heuristic-merge": group(
    row("dfsi：子树大小 / 重儿子预处理", "$O(n)$", "$O(n)$（含递归栈）"),
    row("P9233：颜色离散化（网页补充的值域适配）", "$O(n\\log n)$", "$O(n+K)$；$K\\le n$ 为不同颜色数"),
    row("P9233：单点增删 / 子树答案提取", "$O(1)$ / $O(1)$", "$O(n+K)$ 共享桶；不是每个子树各建一份"),
    row("P9233：保留重子树、重加轻子树的总过程", "$O(n\\log n)$", "$O(n+K)=O(n)$；按原值域 C 开桶则 $O(n+C)$"),
    row("其它题目：维护代价 A，取答案代价 B", "$O(n\\log n\\cdot A+n\\cdot B)$，另计初始化", "按维护结构和递归栈另计；参考框架不是通用模板"),
  ),
  scc: group(
    row("Tarjan 求 SCC", "$O(n+m)$", "$O(n+m)$"),
    row("缩点 + 拓扑 DP", "$O(n+m)$", "$O(n+m)$"),
  ),
  krt: group(
    row("Kruskal 重构树构建", "$O(m·\\log m)$", "$O(n+m)$"),
    row("树上 LCA / 瓶颈查询", "$O(\\log n)$ 单次（倍增）", "$O(n·\\log n)$"),
  ),
  bipartite: variants("algo", {
    hungarian: row("匈牙利算法", "$O(L·E)$", "$O(L+R+E)$"),
    hk: row("Hopcroft-Karp", "$O(E·\\sqrt{L+R})$", "$O(L+R+E)$"),
  }),
  sieve: group(row("欧拉筛", "$O(n)$", "$O(n)$")),
  comb: group(
    row("阶乘与阶乘逆元预处理（质数 p，N<p）", "$O(N+\\log p)$，含一次费马逆元快速幂", "$O(N)$"),
    row("组合数查询", "$O(1)$ 单次；q 次合计 $O(q)$", "$O(N)$"),
  ),
  matpow: group(row("矩阵快速幂（含 k=0 的初始化/输出）", "$O(n²+n³\\log(k+1))$", "$O(n²)$")),
  gauss: group(row("高斯-约旦消元", "$O(n³)$", "$O(n²)$")),
  crt: group(row("CRT 合并同余方程（t 为方程数，M 为合并模数）", "$O(t·\\log M)$", "$O(t+\\log M)$，含递归 exgcd 栈")),
  excrt: group(row("EXCRT 逐项合并（t 为方程数，M 为合并模数）", "$O(t·\\log M)$", "$O(t+\\log M)$，含递归 exgcd 栈")),
  bigint: group(
    row("加法 / 减法", "$O(n)$", "$O(n)$"),
    row("乘法", "$O(n²)$", "$O(n)$"),
    row("整除 / 取余", "$O(n²)$（按分块长除法）", "$O(n)$"),
  ),
  lucas: group(
    row("阶乘预处理", "$O(p)$", "$O(p)$"),
    row("Lucas 单次查询（d 为 n 的 p 进制位数）", "$O(d\\log p)$；每层两次快速幂逆元", "$O(p+d)$，含递归栈"),
  ),
  exlucas: group(
    row("分解 P=mod", "$O(\\sqrt P)$", "$O(t)$；t 为不同质因子数"),
    row("各质数幂 Q_i 下求值（参数见原理）", "$O(\\sum_i((Q_i+\\log(n+1))d_i+\\log Q_i))$ 保守界", "$O(t+\\max_i d_i+\\log P)$，含递归 exgcd 栈"),
    row("CRT 合并", "$O(t\\log P)$", "$O(t+\\log P)$，含递归 exgcd 栈"),
  ),
  trie: group(
    row("插入单词", "$O(|word|)$", "$O(Σ|word|)$"),
    row("前缀计数 / 查找", "$O(|pattern|)$", "$O(Σ|word|)$"),
  ),
  ac: variants("algo", {
    m1: row("模式 1：一次性报告（参数见原理）", "建树 $O(L+V\\Sigma)$；匹配 $O(T+V)$，每状态至多报告一次", "$O(L+V\\Sigma)$；固定 26 字母时 $O(L)$"),
    m2: row("模式 2：重复沿 fail 链", "建树 $O(L+V\\Sigma)$；匹配与取出结果 $O(T(h+1)+L)$ 最坏", "$O(L+V\\Sigma)$；固定 26 字母时 $O(L)$"),
    m3: row("模式 3：fail 树拓扑累加", "建树 $O(L+V\\Sigma)$；匹配、传播与取出结果 $O(T+V+L)$", "$O(L+V\\Sigma)$；固定 26 字母时 $O(L)$"),
  }),
  sam: variants("impl", {
    map: row("map 转移（单主串，n=|s|）", "$O(n\\log(\\Sigma+1))$ 构建；单模式 q 查询 $O(|q|\\log(\\Sigma+1))$", "$O(n)$ 状态与转移；string 查询转换额外 $O(|q|)$，多串 gcnt 另计"),
    sparse: row("稀疏边邻接（D 为最大出度）", "$O(nD)$ 保守构建界；单模式 q 查询 $O(|q|D)$", "$O(n)$；固定 26 字母时 D≤26"),
    hash: row("哈希状压转移（条件期望，非最坏保证）", "假设哈希访问期望 $O(1)$，构建期望 $O(n)$；buildCnt 释放哈希后查询 $O(|q|D)$", "$O(n)$ 状态、边及构建期哈希表"),
  }),
  "suffix-array": group(
    row("初始排名", "$O(n)$", "$O(n)$"),
    row("倍增排序与 SA 构建", "$O(n·\\log^2 n)$（比较排序实现）", "$O(n)$"),
  ),
  kmp: group(
    row("构建模式串 border", "$O(m)$", "$O(m)$（border 表）"),
    row("扫描主串", "$O(n)$，含所有回退", "$O(1)$ 扫描变量，复用 border 表；源码为命中位置预留 $O(n)$"),
  ),
  "z-function": group(
    row("构建参考串 b 的 Z 函数", "$O(m)$", "$O(m)$（Z 数组）"),
    row("扫描 a 并计算两个权值", "$O(n+m)$，其中跨串 LCP 扫描为 $O(n)$", "$O(n+m)$（两个数组）；权值用 $O(1)$ 额外空间"),
  ),
  "string-hash": group(
    row("构建前缀哈希与幂表", "$O(m)$，$m$ 为单串长度", "$O(m)$"),
    row("子串与单点编辑哈希查询", "$O(1)$", "$O(1)$ 额外空间"),
    row("P3370 按整串哈希去重（源码）", "$O(L+N)$ 期望，哈希表最坏 $O(L+N^2)$", "$O(M+N)$，参数见原理"),
  ),
  manacher: group(
    row("插入分隔符", "$O(n)$", "$O(n)$"),
    row("计算 p 数组与最长回文", "$O(n)$，含还原子串", "$O(n)$，主要是 p 数组"),
  ),
};

/** 根据当前模式和表单选择得到要显示的复杂度说明。 */
export function complexityFor(config, raw = {}) {
  const item = COMPLEXITIES[config?.id];
  if (!item) return null;
  if (item.select) return item.variants[raw[item.select]] || item.default;
  return item;
}
