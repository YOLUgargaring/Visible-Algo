// 各板块的「推荐例题」（与代码注释里的模板题互补）。集中维护，供 main.js 合并渲染。

export const RECOMMENDED = {
  // ---------- 数据结构 ----------
  fenwick: [
    { name: "洛谷 P3368 · 差分树状数组（区间修改单点查询）", url: "https://www.luogu.com.cn/problem/P3368" },
    { name: "Codeforces CF1354D · Multiset（值域树状数组）", url: "https://codeforces.com/problemset/problem/1354/D" },
  ],
  "seg-max": [
    { name: "洛谷 P1440 · 求 m 区间内的最小值", url: "https://www.luogu.com.cn/problem/P1440" },
  ],
  "seg-lazy": [
    { name: "洛谷 P3372 · 线段树1（区间加、区间和）", url: "https://www.luogu.com.cn/problem/P3372" },
  ],
  "seg-beats": [
    { name: "洛谷 P4314 · CPU监控（历史最值）", url: "https://www.luogu.com.cn/problem/P4314" },
  ],
  "st-table": [
    { name: "洛谷 P1816 · 忠诚（区间最小值）", url: "https://www.luogu.com.cn/problem/P1816" },
  ],
  "xor-trie": [
    { name: "洛谷 P4551 · 最长异或路径", url: "https://www.luogu.com.cn/problem/P4551" },
  ],
  "xor-basis": [
    { name: "洛谷 P3857 · 线性基模板", url: "https://www.luogu.com.cn/problem/P3857" },
    { name: "洛谷 P4869 · albus 就是要第一个出场", url: "https://www.luogu.com.cn/problem/P4869" },
  ],
  "persistent-array": [
    { name: "洛谷 P3835 · 可持久化平衡树", url: "https://www.luogu.com.cn/problem/P3835" },
  ],
  "persistent-kth": [
    { name: "洛谷 P2617 · Dynamic Rankings（带修区间第k小）", url: "https://www.luogu.com.cn/problem/P2617" },
    { name: "洛谷 P3567 · KUR-Couriers（区间众数）", url: "https://www.luogu.com.cn/problem/P3567" },
  ],
  "persistent-dsu": [
    { name: "洛谷 P4768 · [NOI2018] 归程（可持久化并查集 + Kruskal重构树）", url: "https://www.luogu.com.cn/problem/P4768" },
  ],

  // ---------- 图论 ----------
  dsu: [
    { name: "洛谷 P1111 · 修复公路", url: "https://www.luogu.com.cn/problem/P1111" },
    { name: "洛谷 P1197 · 星球大战（逆向并查集）", url: "https://www.luogu.com.cn/problem/P1197" },
  ],
  dijkstra: [
    { name: "洛谷 P3371 · 单源最短路径（弱化版）", url: "https://www.luogu.com.cn/problem/P3371" },
  ],
  spfa: [
    { name: "洛谷 P5960 · 差分约束算法", url: "https://www.luogu.com.cn/problem/P5960" },
  ],
  floyd: [
    { name: "洛谷 P1119 · 灾后重建（离线 Floyd）", url: "https://www.luogu.com.cn/problem/P1119" },
  ],
  mst: [
    { name: "洛谷 P2330 · 繁忙的都市", url: "https://www.luogu.com.cn/problem/P2330" },
    { name: "洛谷 P1195 · 口袋的天空", url: "https://www.luogu.com.cn/problem/P1195" },
  ],
  lca: [
    { name: "洛谷 P3398 · 仓鼠找 sugar", url: "https://www.luogu.com.cn/problem/P3398" },
    { name: "洛谷 P4281 · 紧急集合（三点 LCA）", url: "https://www.luogu.com.cn/problem/P4281" },
  ],
  "cut-point": [
    { name: "洛谷 P3469 · [POI2008] BLO-Blockade", url: "https://www.luogu.com.cn/problem/P3469" },
  ],
  centroid: [
    { name: "洛谷 P1395 · 会议（重心）", url: "https://www.luogu.com.cn/problem/P1395" },
    { name: "POJ 1655 · Balancing Act", url: "https://vjudge.net/problem/POJ-1655" },
  ],
  scc: [
    { name: "洛谷 P2863 · 受欢迎的牛（SCC）", url: "https://www.luogu.com.cn/problem/P2863" },
    { name: "洛谷 P1262 · 间谍网络（缩点+入度）", url: "https://www.luogu.com.cn/problem/P1262" },
  ],
  krt: [
    { name: "洛谷 P4768 · [NOI2018] 归程", url: "https://www.luogu.com.cn/problem/P4768" },
    { name: "洛谷 P4197 · Peaks", url: "https://www.luogu.com.cn/problem/P4197" },
  ],
  bipartite: [
    { name: "洛谷 P3386 · 二分图最大匹配", url: "https://www.luogu.com.cn/problem/P3386" },
    { name: "洛谷 P1129 · 矩阵游戏", url: "https://www.luogu.com.cn/problem/P1129" },
  ],

  // ---------- 数学 ----------
  bigint: [
    { name: "洛谷 P1601 · A+B Problem（高精）", url: "https://www.luogu.com.cn/problem/P1601" },
    { name: "洛谷 P1303 · A×B Problem（高精）", url: "https://www.luogu.com.cn/problem/P1303" },
  ],
  sieve: [
    { name: "洛谷 P3912 · 素数个数", url: "https://www.luogu.com.cn/problem/P3912" },
    { name: "洛谷 P1865 · A%B Problem", url: "https://www.luogu.com.cn/problem/P1865" },
  ],
  matpow: [
    { name: "洛谷 P1962 · 斐波那契数列（矩阵加速）", url: "https://www.luogu.com.cn/problem/P1962" },
    { name: "洛谷 P1939 · 矩阵加速（数列）", url: "https://www.luogu.com.cn/problem/P1939" },
  ],
  gauss: [
    { name: "洛谷 P4035 · 球形空间产生器", url: "https://www.luogu.com.cn/problem/P4035" },
    { name: "洛谷 P3389 · 高斯消元模板", url: "https://www.luogu.com.cn/problem/P3389" },
  ],
  crt: [
    { name: "洛谷 P3868 · 猜数字（CRT）", url: "https://www.luogu.com.cn/problem/P3868" },
  ],
  excrt: [
    { name: "洛谷 P3868 · 猜数字（EXCRT）", url: "https://www.luogu.com.cn/problem/P3868" },
  ],
  comb: [
    { name: "洛谷 P2822 · 组合数问题", url: "https://www.luogu.com.cn/problem/P2822" },
  ],
  lucas: [
    { name: "洛谷 P4345 · 超能粒子炮·改", url: "https://www.luogu.com.cn/problem/P4345" },
  ],
  exlucas: [
    { name: "洛谷 P2183 · 礼物", url: "https://www.luogu.com.cn/problem/P2183" },
  ],

  // ---------- 字符串 ----------
  trie: [
    { name: "洛谷 P2580 · 于是他错误的点名开始了", url: "https://www.luogu.com.cn/problem/P2580" },
  ],
  ac: [
    { name: "洛谷 P2444 · 病毒（AC自动机+判环）", url: "https://www.luogu.com.cn/problem/P2444" },
    { name: "洛谷 P3311 · 数数（AC自动机+数位DP）", url: "https://www.luogu.com.cn/problem/P3311" },
  ],
  sam: [
    { name: "洛谷 P2408 · 不同子串个数", url: "https://www.luogu.com.cn/problem/P2408" },
    { name: "SPOJ LCS · 两串最长公共子串", url: "https://vjudge.net/problem/SPOJ-LCS" },
  ],
  "suffix-array": [
    { name: "洛谷 P4051 · 字符加密（循环同构）", url: "https://www.luogu.com.cn/problem/P4051", desc: "后续扩展模板时可参考的循环同构应用；当前网页暂不演示该功能。" },
    { name: "SPOJ SUBST1 · New Distinct Substrings", url: "https://vjudge.net/problem/SPOJ-SUBST1", desc: "后续扩展模板时可参考的不同子串统计；当前网页暂不演示该功能。" },
  ],
};
