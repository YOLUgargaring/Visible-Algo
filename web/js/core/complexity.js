// 各算法板块的复杂度元数据。
// rows 表示一个板块中的不同操作/方法；select + variants 表示随输入选项切换的方法。

const row = (method, time, space) => ({ method, time, space });
const group = (...rows) => ({ rows });
const variants = (select, map) => ({ select, variants: map, default: map[Object.keys(map)[0]] });

export const COMPLEXITIES = {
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
    row("建树", "$O(n)$", "$O(n)$"),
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
    row("合并 / 查询", "$O(\\log n)$（按大小合并）", "$O(n+q·\\log n)$"),
    row("回退到历史版本", "$O(1)$", "$O(n+q·\\log n)$"),
  ),
  "seg-beats": group(
    row("建树", "$O(n)$", "$O(n)$"),
    row("区间修改 / 查询", "$O(\\log n)$ 均摊", "$O(n)$"),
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
  }),
  "cut-point": group(row("Tarjan DFS", "$O(n+m)$", "$O(n+m)$")),
  centroid: group(row("子树重心递推", "$O(n)$", "$O(n)$")),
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
  comb: group(row("阶乘与逆元预处理 + 组合数查询", "$O(N+q)$（预处理 $O(N)$，单次 $O(1)$）", "$O(N)$")),
  matpow: group(row("矩阵快速幂", "$O(n³·\\log k)$", "$O(n²)$")),
  gauss: group(row("高斯-约旦消元", "$O(n³)$", "$O(n²)$")),
  crt: group(row("CRT 合并同余方程", "$O(t·\\log M)$", "$O(t)$")),
  excrt: group(row("EXCRT 逐项合并", "$O(t·\\log M)$", "$O(t)$")),
  bigint: group(
    row("加法 / 减法", "$O(n)$", "$O(n)$"),
    row("乘法", "$O(n²)$", "$O(n)$"),
    row("整除 / 取余", "$O(n²)$（按分块长除法）", "$O(n)$"),
  ),
  lucas: group(row("Lucas 递归", "$O(\\log_p n)$ 次小组合数；每次预处理依实现而定", "$O(p)$")),
  exlucas: group(
    row("质数幂分解与各模计算", "$O(√mod+n)$（受演示范围限制）", "$O(mod)$"),
    row("CRT 合并", "$O(t·\\log mod)$", "$O(t)$"),
  ),
  trie: group(
    row("插入单词", "$O(|word|)$", "$O(Σ|word|)$"),
    row("前缀计数 / 查找", "$O(|pattern|)$", "$O(Σ|word|)$"),
  ),
  ac: variants("algo", {
    m1: row("模式 1：沿 fail 链统计", "$O(Σ|pattern|+|text|·h)$ 最坏", "$O(Σ|pattern|)$"),
    m2: row("模式 2：逐文本位置统计", "$O(Σ|pattern|+|text|·h)$ 最坏", "$O(Σ|pattern|)$"),
    m3: row("模式 3：fail 树拓扑累加", "$O(Σ|pattern|+|text|+nodes)$", "$O(Σ|pattern|)$"),
  }),
  sam: variants("impl", {
    map: row("map 转移", "$O(|s|·\\log Σ)$ 构建；查询按匹配长度", "$O(|s|·Σ)$ 最坏"),
    sparse: row("稀疏边邻接", "$O(|s|·\\log Σ)$ 构建；查询按匹配长度", "$O(|s|)$"),
    hash: row("哈希状压转移", "$O(|s|)$ 期望构建；查询按匹配长度", "$O(|s|)$ 期望"),
  }),
  "suffix-array": group(
    row("初始排名", "$O(n)$", "$O(n)$"),
    row("倍增排序与 SA 构建", "$O(n·\\log^2 n)$（比较排序实现）", "$O(n)$"),
  ),
};

/** 根据当前模式和表单选择得到要显示的复杂度说明。 */
export function complexityFor(config, raw = {}) {
  const item = COMPLEXITIES[config?.id];
  if (!item) return null;
  if (item.select) return item.variants[raw[item.select]] || item.default;
  return item;
}
