// 额外推荐池：不含各模块 problems 中保留的任何源码注释题；每板块 1~5 题。
// level 为 基础 / 应用 / 进阶；desc 解释关联与必要扩展，不宣称当前网页覆盖完整原题。
export const RECOMMENDATION_REVIEWED_AT = "2026-10-17";
// 2026-10-22 新增 bridge 的三条推荐单独核验；其余题池保留上次全量核验日期。
// 2026-10-31 新增 heuristic-merge：核对 CF600E / CF375D 官方题面，属于维护逻辑替换练习。
// 2026-11-14 重链板块增量核验 CSES2134 / ABC294G 官方题面；点改/边改的差异写在各题说明。
export const RECOMMENDED = {
  // 2026-11-28 增量核验两种莫队的原题及额外推荐。
  "mo-normal": [
    { name: "Codeforces CF86D · Powerful array", url: "https://codeforces.com/problemset/problem/86/D", level: "基础", desc: "同样维护频次平方和，每项乘上该值本身。调整加减贡献并用 64 位整数保存答案。" },
    { name: "AtCoder ABC293 G · Triple Index", url: "https://atcoder.jp/contests/abc293/tasks/abc293_g", level: "应用", desc: "统计区间内三项相等的下标三元组，把每个值的贡献换成从其出现位置里选三个。" },
  ],
  "mo-modifiable": [
    { name: "Codeforces CF940F · Machine Learning", url: "https://codeforces.com/problemset/problem/940/F", level: "进阶", desc: "离线重排带单点修改的查询。除每个值的频次，还要维护每种频次的出现数，才能求频次集合的 mex。" },
  ],
  // 2026-11-14 增量核验：CSES 面积并与 CF 一维事件扫描；题意/端点语义分别说明。
  "scanline-area": [
    { name: "Codeforces CF1000C · Covered Points Count", url: "https://codeforces.com/problemset/problem/1000/C", level: "基础", desc: "一维扫描端点，统计恰被 k 个区间覆盖的整数点数，练习事件排序与覆盖重数；原题为闭区间离散点，需处理 r+1 和大整数，不能直接套用本页连续区间长度或只判断覆盖非零。" },
    { name: "CSES 1741 · Area of Rectangles", url: "https://cses.fi/problemset/task/1741/", level: "应用", desc: "同样求轴对齐矩形面积并，使用 x 事件扫描和 y 离散覆盖树；需适配负坐标、原题规模与 64 位面积，本页只接收较小的非负整数。" },
  ],
  // 2026-10-31 增量核验：值域/叶子维护和原题规模需单独适配，不直接套 P4556。
  "segment-merge": [
    { name: "洛谷 P3605 · Promotion Counting", url: "https://www.luogu.com.cn/problem/P3605", level: "应用", desc: "按能力值离散化建子树计数树，合并孩子后查询大于自身能力的数量；需改成区间计数查询，不能使用当前 mx/最小类型摘要。" },
    { name: "Codeforces CF1009F · Dominant Indices", url: "https://codeforces.com/problemset/problem/1009/F", level: "进阶", desc: "按绝对深度建计数权值树并后序合并，取最高频的最小深度，再减当前深度得到距离；需改变初始插入和答案换算。n 可达 10^6，必须重估内存/节点池与递归，不能套用 P4556 的 4m 预算。" },
  ],
  "heuristic-merge": [
    { name: "Codeforces CF600E · Lomsat gelral", url: "https://codeforces.com/problemset/problem/600/E", level: "应用", desc: "同样保留重子树、重加轻子树，改为维护最高颜色频次及所有并列最高频颜色的编号和；需替换 P9233 的 dif 判定与答案含义。" },
    { name: "Codeforces CF375D · Tree and Queries", url: "https://codeforces.com/problemset/problem/375/D", level: "进阶", desc: "把询问挂到子树根，维护出现次数至少为 k 的颜色数；可随单点加减维护阈值桶，在桶恰好是当前子树时回答询问，不能直接使用颜色平衡条件。" },
  ],
  bridge: [
    { name: "AtCoder ABC075 C · Bridge", url: "https://atcoder.jp/contests/abc075/tasks/abc075_c", level: "基础", desc: "统计连通无向图的桥数；小规模还可逐边删除后判连通，与 Tarjan 的线性求桥互相对照。原题没有重边或自环。" },
    { name: "Codeforces CF732F · Tourist Reform", url: "https://codeforces.com/problemset/problem/732/F", level: "应用", desc: "先求桥和边双，在分量内强连通定向，再把桥树朝最大边双引导，最大化最差可达点数；还需选择目标分量、定向桥及按输入顺序输出，不是只判断全图能否强连通。" },
    { name: "Codeforces CF555E · Case of Computer Network", url: "https://codeforces.com/problemset/problem/555/E", level: "进阶", desc: "边双缩点后把指定可达要求投到桥森林，结合 LCA/树上差分检查方向冲突；原图可能不连通且有重边，需额外处理询问，不能只套无桥判定。" },
  ],
  // ---------- 数据结构 ----------
  "sqrt-decomposition": [
    { name: "洛谷 P3372 · 线段树 1", url: "https://www.luogu.com.cn/problem/P3372", level: "基础", desc: "练习同样的区间加与区间和，直接输出实际区间和，并用原题的 64 位范围保存答案。" },
    { name: "Codeforces CF920F · SUM and REPLACE", url: "https://codeforces.com/problemset/problem/920/F", level: "应用", desc: "预处理约数个数，把区间开方改成区间约数个数替换。固定点为 1 和 2，可用块和与稳定标记跳过后续无效修改。" },
  ],
  fenwick: [
    { name: "洛谷 P3368 · 树状数组 2", url: "https://www.luogu.com.cn/problem/P3368", level: "基础", desc: "对差分数组做两次单点加，将区间加转为前缀查询得到单点值；需要差分转换，不是当前区间和输入直接套用。" },
    { name: "Codeforces CF1354D · Multiset", url: "https://codeforces.com/problemset/problem/1354/D", level: "应用", desc: "按值域维护元素频数，以前缀和查找第 k 小并删除；需非负计数和树状数组二进制提升，区别于按位置求和。" },
    { name: "AtCoder ABC190 F · Shift and Inversions", url: "https://atcoder.jp/contests/abc190/tasks/abc190_f", level: "应用", desc: "先用频数 BIT 求初始逆序对，再推导排列循环移位时的增量；练习把统计模型转换为前缀计数。" },
  ],
  "seg-max": [
    { name: "洛谷 P1440 · 求m区间内的最小值", url: "https://www.luogu.com.cn/problem/P1440", level: "基础", desc: "逐位置查询之前至多 m 项的最小值，注意首项空区间输出 0；也可对比更适合大规模滑动窗口的单调队列。" },
    { name: "AtCoder practice2 J · Segment Tree", url: "https://atcoder.jp/contests/practice2/tasks/practice2_j", level: "应用", desc: "单点赋值和区间最大值直接对应；第三类询问寻找首个达到阈值的位置，还需增加线段树上的二分下降。" },
  ],
  "seg-lazy": [
    { name: "洛谷 P3372 · 线段树 1", url: "https://www.luogu.com.cn/problem/P3372", level: "基础", desc: "仅保留区间加与区间和，练习加法标记下放；原题不取模，需移除模板模运算并保证整数容量。" },
    { name: "AtCoder practice2 K · Range Affine Range Sum", url: "https://atcoder.jp/contests/practice2/tasks/practice2_k", level: "应用", desc: "区间仿射变换 x→b·x+c 与区间和，直接训练乘加标记的复合顺序；原题用 0 起始半开区间，需转换输入。" },
  ],
  "seg-beats": [
    { name: "洛谷 P4314 · CPU 监控", url: "https://www.luogu.com.cn/problem/P4314", level: "进阶", desc: "查询当前/历史最大值，更新含区间加和赋值；可借鉴历史峰值标记，但需增加赋值的组合规则，不能用当前 chmin 代替赋值。" },
    { name: "Codeforces CF438D · The Child and Sequence", url: "https://codeforces.com/problemset/problem/438/D", level: "进阶", desc: "区间取模、区间和与单点赋值；利用最大值剪枝并分析有效修改次数，是 Beats 相关的剪枝/均摊练习，不是 chmin 接口直接套用。" },
  ],
  "st-table": [
    { name: "洛谷 P1816 · 忠诚", url: "https://www.luogu.com.cn/problem/P1816", level: "基础", desc: "静态区间最小值查询，直接练习两段幂等区间覆盖；没有修改操作。" },
    { name: "Codeforces CF514D · R2D2 and Droid Army", url: "https://codeforces.com/problemset/problem/514/D", level: "应用", desc: "对每列建立静态区间最大值表，寻找各列最大值之和不超过预算的最长连续区间；还需双指针或长度二分。" },
  ],
  "xor-trie": [
    { name: "洛谷 P4551 · 最长异或路径", url: "https://www.luogu.com.cn/problem/P4551", level: "应用", desc: "先求根到每点的前缀异或，再在 01 Trie 中找最大两数异或；需树遍历把路径问题转成值域查询。" },
    { name: "AtCoder ABC281 F · Xor Minimization", url: "https://atcoder.jp/contests/abc281/tasks/abc281_f", level: "进阶", desc: "按二进制高位分组，对选择的公共异或掩码做 minimax 递归；需增加分治决策，不能等同于现有 queryMin 查询。" },
  ],
  "xor-basis": [
    { name: "洛谷 P3857 · 彩灯", url: "https://www.luogu.com.cn/problem/P3857", level: "基础", desc: "将开关效果编码为二进制向量，由线性基的秩计算可达状态数；还需按题目模数处理 2 的幂。" },
    { name: "AtCoder ABC141 F · Xor Sum 3", url: "https://atcoder.jp/contests/abc141/tasks/abc141_f", level: "应用", desc: "由总异或分离固定贡献，只在总异或为 0 的位上建立线性基求最大值；需先推导两组异或和的目标式。" },
    { name: "洛谷 P4869 · albus就是要第一个出场", url: "https://www.luogu.com.cn/problem/P4869", level: "进阶", desc: "把目标的不同异或值排名与线性相关产生的重复倍数结合，求含空集的多重序列首次下标；不同于网页非空、去重的第 k 小口径。" },
  ],
  "persistent-array": [
    { name: "CSES 1737 · Range Queries and Copies", url: "https://cses.fi/problemset/task/1737", level: "应用", desc: "多数组单点赋值、区间和与复制，直接训练版本根共享和路径复制；需维护每个数组当前根并适配 1/2/3 操作格式。" },
    { name: "洛谷 P3835 · 可持久化平衡树", url: "https://www.luogu.com.cn/problem/P3835", level: "进阶", desc: "迁移路径复制思想到历史有序多重集合；还需平衡树的分裂/合并、排名与前驱后继，不能直接使用数组接口。" },
  ],
  "persistent-kth": [
    { name: "洛谷 P3567 · KUR-Couriers", url: "https://www.luogu.com.cn/problem/P3567", level: "应用", desc: "在两前缀版本的计数差中寻找出现次数严格超过区间一半的元素；需增加频率阈值搜索，并非一般区间众数。" },
    { name: "Codeforces CF840D · Destiny", url: "https://codeforces.com/problemset/problem/840/D", level: "进阶", desc: "用版本差计数寻找出现次数超过区间长度/k 的最小值；需按阈值剪枝并搜索候选，不是单次第 k 小查询。" },
    { name: "洛谷 P2617 · Dynamic Rankings", url: "https://www.luogu.com.cn/problem/P2617", level: "进阶", desc: "带单点修改的区间第 k 小；需要树状数组套权值树或整体二分等扩展，静态前缀主席树不能直接处理修改。" },
  ],
  "persistent-dsu": [
    { name: "AtCoder AGC002 D · Stamp Rally", url: "https://atcoder.jp/contests/agc002/tasks/agc002_d", level: "应用", desc: "按边前缀建立历史连通性，二分最小前缀使两个起点所在集合的并集大小达到要求；需合并去重的 size 逻辑，也可用整体二分。" },
    { name: "洛谷 P4768 · 归程", url: "https://www.luogu.com.cn/problem/P4768", level: "进阶", desc: "历史 DSU 视角：按海拔降序维护版本与集合内最小步行距离；还需 Dijkstra、阈值版本检索和集合最小值，当前 DSU 未维护该聚合。" },
  ],
  odt: [
    { name: "AtCoder ABC380 E · 1D Bucket Tool", url: "https://atcoder.jp/contests/abc380/tasks/abc380_e", level: "应用", desc: "定位包含指定点的同色连续段并重染、合并相邻段，同时维护每种颜色的总长度；需有序段定位和全局颜色计数，亦可用 DSU。" },
    { name: "Codeforces CF444C · DZY Loves Colors", url: "https://codeforces.com/problemset/problem/444/C", level: "进阶", desc: "按旧颜色段计算重染的绝对差代价并推平；还需额外的区间加/区间和结构保存累计费用，不是 CF896C 四接口直接求解。" },
  ],

  // ---------- 图论 ----------
  dsu: [
    { name: "洛谷 P1111 · 修复公路", url: "https://www.luogu.com.cn/problem/P1111", level: "基础", desc: "按修复时间排序加边，连通块数降到 1 的时刻即答案；训练连通性维护与离线排序。" },
    { name: "AtCoder ABC120 D · Decayed Bridges", url: "https://atcoder.jp/contests/abc120/tasks/abc120_d", level: "应用", desc: "逆序恢复删去的桥，合并时用 size(A)·size(B) 更新不连通点对数；需额外维护组合计数。" },
    { name: "洛谷 P1197 · 星球大战", url: "https://www.luogu.com.cn/problem/P1197", level: "应用", desc: "把删点逆序变为加点，维护已激活点及连通块数；不能把被毁点继续计入普通 DSU 的连通块统计。" },
  ],
  dijkstra: [
    { name: "洛谷 P3371 · 单源最短路径（弱化版）", url: "https://www.luogu.com.cn/problem/P3371", level: "基础", desc: "非负权单源距离的基础练习，注意不可达输出原题规定的哨兵；不能由随机弱数据通过推断 SPFA 对所有图都快。" },
    { name: "Codeforces CF20C · Dijkstra?", url: "https://codeforces.com/problemset/problem/20/C", level: "应用", desc: "无向正权最短路并输出具体路径，需保存前驱、恢复路径和处理不可达；区别于只输出距离。" },
    { name: "AtCoder ABC252 E · Road Reduction", url: "https://atcoder.jp/contests/abc252/tasks/abc252_e", level: "应用", desc: "用最短路树选择 n−1 条道路，使从 1 出发的距离和最小；需记录原边编号，不是最小生成树的边权和目标。" },
  ],
  spfa: [
    { name: "洛谷 P5960 · 差分约束", url: "https://www.luogu.com.cn/problem/P5960", level: "应用", desc: "把 x_c−x_c'≤y 建为 c'→c 的权 y 边，用超级源覆盖全部变量并判负环；有解时输出一组可行势能。" },
    { name: "AtCoder ABC061 D · Score Attack", url: "https://atcoder.jp/contests/abc061/tasks/abc061_d", level: "进阶", desc: "将收益取负转成最短路；需只判断从源可达且还能到终点的负环。可用 Bellman–Ford 保证轮数，不能把任意负环都判为答案无限。" },
  ],
  floyd: [
    { name: "洛谷 P1119 · 灾后重建", url: "https://www.luogu.com.cn/problem/P1119", level: "应用", desc: "按修复时间逐个放开中转点，在对应时间回答最短路；另需检查询问两端是否已修复，不能一次 Floyd 后回答所有时间。" },
    { name: "AtCoder ABC208 D · Shortest Path Queries 2", url: "https://atcoder.jp/contests/abc208/tasks/abc208_d", level: "应用", desc: "每轮允许前 k 个中转点后累加全部有限距离，直接强化 Floyd 的分层状态；需逐轮累计而非只统计最终矩阵。" },
  ],
  mst: [
    { name: "洛谷 P2330 · 繁忙的都市", url: "https://www.luogu.com.cn/problem/P2330", level: "基础", desc: "用生成树边数与最大选中边权表达最小瓶颈目标；MST 能得到最优瓶颈，但并非每棵最小瓶颈树都是最小权和树。" },
    { name: "洛谷 P1195 · 口袋的天空", url: "https://www.luogu.com.cn/problem/P1195", level: "应用", desc: "Kruskal 合并到恰好 k 个连通块即停，构造最小生成森林；需额外判断原图是否能达到目标块数。" },
    { name: "AtCoder ABC235 E · MST + 1", url: "https://atcoder.jp/contests/abc235/tasks/abc235_e", level: "进阶", desc: "把候选边与原边按权离线处理，检查候选能否进入 MST；每个询问互相独立，查询边不能永久并入 DSU。" },
  ],
  lca: [
    { name: "AtCoder ABC014 D · 閉路", url: "https://atcoder.jp/contests/abc014/tasks/abc014_4", level: "应用", desc: "加边后唯一环的长度等于树上两端距离加 1，用深度与 LCA 求距离；需注意输出边数而不是节点编号。" },
    { name: "洛谷 P3398 · 仓鼠找 sugar", url: "https://www.luogu.com.cn/problem/P3398", level: "应用", desc: "用若干次 LCA/树上距离判断两条路径是否相交；需增加路径包含或交点判据，单个 LCA 值不是答案。" },
    { name: "洛谷 P4281 · 紧急集合 / 聚会", url: "https://www.luogu.com.cn/problem/P4281", level: "应用", desc: "比较三对 LCA 确定三点的树上汇合点，再求三段距离和；需处理多个 LCA 结果的组合。" },
  ],
  "heavy-light": [
    { name: "CSES 2134 · Path Queries II", url: "https://cses.fi/problemset/task/2134", level: "应用", desc: "点赋值与路径最大值：沿用重链拆段，把区间结构改为点改/区间最大值，无需路径加或模运算。" },
    { name: "AtCoder ABC294 G · Distance Queries on a Tree", url: "https://atcoder.jp/contests/abc294/tasks/abc294_g", level: "应用", desc: "边赋值与路径距离：将每条父边权放在孩子的 DFS 位置，按重链拆段求和；最后同链段排除 LCA 对应的父边，使用足够宽的整数。" },
  ],
  "cut-point": [
    { name: "洛谷 P3469 · BLO-Blockade", url: "https://www.luogu.com.cn/problem/P3469", level: "应用", desc: "根据 low 判据统计割开后的各块大小，计算移除某点关联边后的不连通有序点对；还要计入被孤立点自身的点对。" },
    { name: "AtCoder ABC334 G · Christmas Color Grid 2", url: "https://atcoder.jp/contests/abc334/tasks/abc334_g", level: "进阶", desc: "把绿格建成图，用割点/DFS 分离子树数计算随机删一格后的连通块期望；需根的特殊处理与模逆元。" },
  ],
  centroid: [
    { name: "洛谷 P1395 · 会议", url: "https://www.luogu.com.cn/problem/P1395", level: "应用", desc: "在整树重心处取得最小距离和；需额外遍历计算总距离，并在两个最优点间按编号选小者，不是输出所有子树重心。" },
    { name: "Codeforces CF1406C · Link Cut Centroids", url: "https://codeforces.com/problemset/problem/1406/C", level: "应用", desc: "先找整树的一或两个重心，再构造一次剪边和接边使重心唯一；需额外构造操作，不涉及点分治。" },
  ],
  scc: [
    { name: "AtCoder practice2 G · SCC", url: "https://atcoder.jp/contests/practice2/tasks/practice2_g", level: "基础", desc: "直接输出强连通分量，并要求各分量按拓扑序排列；需要按输出约定整理分量，不直接输出 Tarjan 弹栈编号。" },
    { name: "洛谷 P2863 · The Cow Prom", url: "https://www.luogu.com.cn/problem/P2863", level: "基础", desc: "统计点数大于 1 的 SCC 数量；原题不是“受欢迎的牛”，也不要求最大点权路径。" },
    { name: "Codeforces CF427C · Checkposts", url: "https://codeforces.com/problemset/problem/427/C", level: "应用", desc: "对每个 SCC 统计最低费用及达到最低费用的点数，再累加费用/相乘方案数；需改变分量聚合目标，不是把所有点权求和。" },
  ],
  krt: [
    { name: "洛谷 P4768 · 归程", url: "https://www.luogu.com.cn/problem/P4768", level: "进阶", desc: "重构树视角：按海拔降序构造，向上跳到阈值允许的组件；还需 Dijkstra 预处理与组件内最小距离，区别于历史 DSU 的版本解法。" },
    { name: "洛谷 P4197 · Peaks", url: "https://www.luogu.com.cn/problem/P4197", level: "进阶", desc: "按道路困难值升序构造并定位阈值组件，再在叶子 DFS 区间求第 k 高；还需主席树/顺序统计，不能只取 LCA 权值。" },
  ],
  bipartite: [
    { name: "洛谷 P3386 · 二分图最大匹配", url: "https://www.luogu.com.cn/problem/P3386", level: "基础", desc: "直接练习最大匹配数，可分别用匈牙利与 HK；原题左右部独立编号，可能含重边。" },
    { name: "洛谷 P1129 · 矩阵游戏", url: "https://www.luogu.com.cn/problem/P1129", level: "应用", desc: "把行、列作为两部，黑格作为边，能否通过交换得到全黑主对角线等价于是否存在完美匹配。" },
    { name: "AtCoder practice2 D · Maxflow", url: "https://atcoder.jp/contests/practice2/tasks/practice2_d", level: "应用", desc: "网格黑白染色后把多米诺覆盖建成二分图最大匹配，并恢复铺法；虽题名 Maxflow，也可用 HK/匈牙利建模。" },
  ],

  // ---------- 数学 ----------
  bigint: [
    { name: "洛谷 P1601 · 高精度加法", url: "https://www.luogu.com.cn/problem/P1601", level: "基础", desc: "非负长整数加法，直接训练分块与进位；原题允许零且只需加法，网页五运算联动对 b≠0 的限制不属于原题。" },
    { name: "洛谷 P1303 · A*B Problem", url: "https://www.luogu.com.cn/problem/P1303", level: "基础", desc: "非负长整数乘法，练习分块乘积累加和多段进位；仅需乘法，不要附加网页五运算的其它输出。" },
  ],
  sieve: [
    { name: "Codeforces CF26A · Almost Prime", url: "https://codeforces.com/problemset/problem/26/A", level: "基础", desc: "统计恰有两个不同质因子的数；用 spf 反复分解并去掉同一质因子的幂，不是只统计质数。" },
    { name: "AtCoder ABC177 E · Coprime", url: "https://atcoder.jp/contests/abc177/tasks/abc177_e", level: "应用", desc: "用 spf 分解各数并检测质因子是否被不同元素重复使用，再配合全局 gcd 区分两两互质/整体互质；需额外计数。" },
  ],
  matpow: [
    { name: "洛谷 P1962 · 斐波那契数列", url: "https://www.luogu.com.cn/problem/P1962", level: "应用", desc: "把相邻两项组成状态，构造 2×2 转移矩阵；需处理初值和指数偏移，原题指数与模数大于网页演示上限。" },
    { name: "AtCoder DP R · Walk", url: "https://atcoder.jp/contests/dp/tasks/dp_r", level: "应用", desc: "邻接矩阵的第 k 次幂统计定长有向游走，再累加所有起终点；允许重复经过边和点，原题指数/矩阵规模需另行适配。" },
  ],
  gauss: [
    { name: "洛谷 P3389 · 高斯消元法", url: "https://www.luogu.com.cn/problem/P3389", level: "基础", desc: "实数线性方程组基础练习；无唯一解统一输出 No Solution，与源码 P2455 的三类解输出约定不同。" },
    { name: "洛谷 P4035 · 球形空间产生器", url: "https://www.luogu.com.cn/problem/P4035", level: "应用", desc: "将各点到球心距离相等的平方方程相减，消掉二次项后列线性方程；需几何建模，输出精度也与网页不同。" },
  ],
  crt: [
    { name: "洛谷 P3868 · 猜数字", url: "https://www.luogu.com.cn/problem/P3868", level: "应用", desc: "题面保证模数两两互质，直接构造 CRT；需归一化负余数、处理模数 1，并按原题 10^18 乘积范围防止中间乘法溢出。" },
  ],
  excrt: [
    { name: "洛谷 P3868 · 猜数字", url: "https://www.luogu.com.cn/problem/P3868", level: "基础", desc: "互质条件下比较逐项合并与直接 CRT；这是 EXCRT 的特例练习，不应称其题面模数不互质，整数范围需按原题调整。" },
    { name: "AtCoder ABC193 E · Oversleeping", url: "https://atcoder.jp/contests/abc193/tasks/abc193_e", level: "应用", desc: "枚举两个周期活跃区间的余数，再用 EXCRT 合并取最早相遇时刻；模数不保证互质，需处理无解并适配大周期。" },
  ],
  comb: [
    { name: "Codeforces CF300C · Beautiful Numbers", url: "https://codeforces.com/problemset/problem/300/C", level: "应用", desc: "枚举两种数字的数量，筛出数位和只含指定数字的情况，再累加组合数；适合质数模下的阶乘逆元预处理。" },
    { name: "AtCoder ABC132 D · Blue and Red Balls", url: "https://atcoder.jp/contests/abc132/tasks/abc132_d", level: "应用", desc: "按蓝球连续段数做隔板/插空计数，推导两个组合数的乘积；先建模再查询阶乘表，不能仅照抄组合数接口。" },
  ],
  lucas: [
    { name: "洛谷 P4345 · 超能粒子炮·改", url: "https://www.luogu.com.cn/problem/P4345", level: "进阶", desc: "求组合数前缀和模质数 2333，需小模数前缀和预处理及按位递推；不是逐个调用单项 Lucas，原题模数也超出网页上限。" },
  ],
  exlucas: [
    { name: "洛谷 P2183 · 礼物", url: "https://www.luogu.com.cn/problem/P2183", level: "进阶", desc: "分配不同礼物化为多个组合数的连乘，模数可合数；需处理剩余数量、Impossible 和原题大 n 的计算优化，不能直接照用网页输入范围。" },
  ],

  // ---------- 字符串 ----------
  trie: [
    { name: "洛谷 P2580 · 于是他错误的点名开始了", url: "https://www.luogu.com.cn/problem/P2580", level: "基础", desc: "Trie 查完整名字并额外记录是否已点名，区分 OK/REPEAT/WRONG；仅有前缀计数不能判断重复点名。" },
    { name: "AtCoder ABC353 E · Yet Another Sigma Problem", url: "https://atcoder.jp/contests/abc353/tasks/abc353_e", level: "应用", desc: "每次插入沿路径累加已有前缀计数，统计所有字符串对的 LCP 长度和；需边查询边更新 pass 以免重复计数。" },
    { name: "Codeforces CF455B · A Lot of Games", url: "https://codeforces.com/problemset/problem/455/B", level: "进阶", desc: "把可追加的公共前缀组织成 Trie，在节点上做胜/负状态 DP，并结合局数决定结果；需博弈状态，不能只用查词接口。" },
  ],
  ac: [
    { name: "AtCoder ABC362 G · Count Substring Query", url: "https://atcoder.jp/contests/abc362/tasks/abc362_g", level: "应用", desc: "AC 视角：把所有查询模式建成自动机，扫描一次主串并沿 fail 树累计出现次数；与 SAM 建主串、SA 二分模式的视角不同。" },
    { name: "Codeforces CF963D · Frequency of String", url: "https://codeforces.com/problemset/problem/963/D", level: "进阶", desc: "批量匹配时记录各模式出现位置，再取包含 k 次出现的最短窗口；需位置列表和窗口处理，只有 cnt 总数不够。" },
    { name: "洛谷 P2444 · 病毒", url: "https://www.luogu.com.cn/problem/P2444", level: "进阶", desc: "将终止/危险标记沿 fail 传播，在可达安全状态图上判有向环；还需图遍历判环，不是普通出现次数统计。" },
  ],
  sam: [
    { name: "洛谷 P2408 · 不同子串个数", url: "https://www.luogu.com.cn/problem/P2408", level: "基础", desc: "对每个非根状态累加 len[v]−len[link[v]]，直接对应网页状态长度区间；结果需 64 位整数。" },
    { name: "AtCoder ABC362 G · Count Substring Query", url: "https://atcoder.jp/contests/abc362/tasks/abc362_g", level: "应用", desc: "SAM 视角：先建主串并汇总 endpos 次数，每个查询模式沿转移读取对应状态计数；区别于 AC 对所有模式建树。" },
  ],
  "suffix-array": [
    { name: "AtCoder practice2 I · Number of Substrings", url: "https://atcoder.jp/contests/practice2/tasks/practice2_i", level: "进阶", desc: "SA 之后构建 LCP/height，扣除相邻后缀重叠得到不同子串数；当前网页只演示 SA，尚未演示 LCP 与该统计，也可用 SAM。" },
    { name: "AtCoder ABC362 G · Count Substring Query", url: "https://atcoder.jp/contests/abc362/tasks/abc362_g", level: "应用", desc: "SA 视角：用两次二分查找以模式为前缀的后缀区间，区间长度即出现次数；需增加模式比较/二分，当前网页不演示查询。" },
  ],
  // 2026-12-03 增量核验两种字符串匹配板块的额外推荐。
  kmp: [
    { name: "Codeforces CF471D · MUH and Cube Walls", url: "https://codeforces.com/problemset/problem/471/D", level: "应用", desc: "两堵墙的相邻高度差一致时即可平移匹配。对两个差分数组运行 KMP；模式墙只有一根柱子时直接统计主墙的柱数。" },
  ],
  "z-function": [
    { name: "Codeforces CF432D · Prefixes and Suffixes", url: "https://codeforces.com/problemset/problem/432/D", level: "应用", desc: "用 Z 数组找出能匹配到串尾的前缀。再统计长度至少为该前缀长度的 Z 值个数，得到出现次数。" },
  ],
  "string-hash": [
    { name: "AtCoder ABC141 E · Who Says a Pun?", url: "https://atcoder.jp/contests/abc141/tasks/abc141_e?lang=en", level: "应用", desc: "二分候选长度，按子串哈希分组，检查同组最早与最晚起点的距离是否至少为该长度。提交时需留意碰撞。" },
  ],
  manacher: [
    { name: "洛谷 P4555 · 最长双回文串", url: "https://www.luogu.com.cn/problem/P4555", level: "进阶", desc: "由回文半径求出每个位置开头、结尾的最长回文，再枚举相邻分割点，合并两段回文的长度。" },
  ],

  // ---------- 计算几何 ----------
  "convex-hull": [
    { name: "洛谷 P3829 · 信用卡凸包", url: "https://www.luogu.com.cn/problem/P3829", level: "应用", desc: "把圆角矩形的内缩角点旋转平移后求凸包周长，再补圆弧周长；需三角函数与圆角建模，不是原始四角直接求凸包。" },
    { name: "Codeforces CF166B · Polygons", url: "https://codeforces.com/problemset/problem/166/B", level: "进阶", desc: "可用合并顶点后的凸包边界归属检查严格包含；必须额外处理 B 点落在 A 边界的共线情形。亦可凸多边形点定位，不是周长接口直接求解。" },
  ],
};
