// 板块注册表：已实现模块 + 全量规划目录（用于侧边栏展示进度）。

import fenwick from "./modules/fenwick.js";
import stTable from "./modules/st-table.js";
import segMax from "./modules/seg-max.js";
import xorTrie from "./modules/xor-trie.js";
import segLazy from "./modules/seg-lazy.js";
import xorBasis from "./modules/xor-basis.js";
import persistentArray from "./modules/persistent-array.js";
import persistentKth from "./modules/persistent-kth.js";
import persistentDsu from "./modules/persistent-dsu.js";
import segBeats from "./modules/seg-beats.js";
import sqrtDecomposition from "./modules/sqrt-decomposition.js";
import dsu from "./modules/dsu.js";
import dijkstra from "./modules/dijkstra.js";
import floyd from "./modules/floyd.js";
import spfa from "./modules/spfa.js";
import mst from "./modules/mst.js";
import lca from "./modules/lca.js";
import heavyLight from "./modules/heavy-light.js";
import cutPoint from "./modules/cut-point.js";
import bridge from "./modules/bridge.js";
import centroid from "./modules/centroid.js";
import scc from "./modules/scc.js";
import krt from "./modules/krt.js";
import bipartite from "./modules/bipartite.js";
import sieve from "./modules/sieve.js";
import comb from "./modules/comb.js";
import matpow from "./modules/matpow.js";
import gauss from "./modules/gauss.js";
import crt from "./modules/crt.js";
import excrt from "./modules/excrt.js";
import bigint from "./modules/bigint.js";
import lucas from "./modules/lucas.js";
import exlucas from "./modules/exlucas.js";
import trie from "./modules/trie.js";
import ac from "./modules/ac.js";
import sam from "./modules/sam.js";
import suffixArray from "./modules/suffix-array.js";
import kmp from "./modules/kmp.js";
import zFunction from "./modules/z-function.js";
import stringHash from "./modules/string-hash.js";
import manacher from "./modules/manacher.js";
import odt from "./modules/odt.js";
import convexHull from "./modules/convex-hull.js";
import scanlineArea from "./modules/scanline-area.js";
import heuristicMerge from "./modules/heuristic-merge.js";
import segmentMerge from "./modules/segment-merge.js";
import moNormal from "./modules/mo-normal.js";
import moModifiable from "./modules/mo-modifiable.js";

/** 已实现的板块（随进度增长） */
export const MODULES = [fenwick, stTable, segMax, xorTrie, segLazy, xorBasis, persistentArray, persistentKth, persistentDsu, segBeats, segmentMerge, odt, sqrtDecomposition, dsu, dijkstra, floyd, spfa, mst, lca, heavyLight, scc, cutPoint, bridge, centroid, heuristicMerge, krt, bipartite, sieve, comb, matpow, gauss, crt, excrt, bigint, lucas, exlucas, trie, ac, sam, suffixArray, kmp, zFunction, stringHash, manacher, convexHull, scanlineArea, moNormal, moModifiable];

/** 全量板块目录：id 与模块保持一致 */
export const TAXONOMY = {
  "数据结构": [
    { id: "odt", name: "珂朵莉树·颜色段均摊" },
    { id: "fenwick", name: "树状数组" },
    { id: "seg-max", name: "线段树·区间最值" },
    { id: "seg-lazy", name: "线段树·懒标记" },
    { id: "seg-beats", name: "吉司机线段树" },
    { id: "segment-merge", name: "线段树合并" },
    { id: "st-table", name: "ST表" },
    { id: "xor-trie", name: "01字典树" },
    { id: "xor-basis", name: "线性基" },
    { id: "persistent-array", name: "可持久化数组" },
    { id: "persistent-kth", name: "主席树·区间kth" },
    { id: "persistent-dsu", name: "可持久化并查集" },
    { id: "sqrt-decomposition", name: "数列分块" },
  ],
  "图论": [
    { id: "dsu", name: "并查集" },
    { id: "dijkstra", name: "最短路·Dijkstra" },
    { id: "spfa", name: "最短路·SPFA" },
    { id: "floyd", name: "最短路·Floyd" },
    { id: "mst", name: "最小生成树" },
    { id: "lca", name: "LCA" },
    { id: "heavy-light", name: "树链剖分-重链剖分" },
    { id: "scc", name: "Tarjan-SCC缩点" },
    { id: "cut-point", name: "Tarjan-割点/点双连通分量/圆方树" },
    { id: "bridge", name: "Tarjan-割边与边双连通分量" },
    { id: "centroid", name: "树的重心" },
    { id: "heuristic-merge", name: "树上启发式合并" },
    { id: "krt", name: "Kruskal重构树" },
    { id: "bipartite", name: "二分图匹配" },
  ],
  "数学": [
    { id: "bigint", name: "高精度运算" },
    { id: "sieve", name: "欧拉筛" },
    { id: "matpow", name: "矩阵快速幂" },
    { id: "gauss", name: "高斯消元" },
    { id: "crt", name: "CRT" },
    { id: "excrt", name: "EXCRT" },
    { id: "comb", name: "普通组合数" },
    { id: "lucas", name: "Lucas定理" },
    { id: "exlucas", name: "扩展Lucas" },
  ],
  "字符串": [
    { id: "trie", name: "字典树" },
    { id: "ac", name: "AC自动机" },
    { id: "sam", name: "后缀自动机" },
    { id: "suffix-array", name: "后缀数组" },
    { id: "kmp", name: "前缀函数-KMP" },
    { id: "z-function", name: "Z函数-扩展KMP" },
    { id: "string-hash", name: "字符串哈希" },
    { id: "manacher", name: "Manacher算法" },
  ],
  "计算几何": [
    { id: "convex-hull", name: "二维凸包·Andrew" },
    { id: "scanline-area", name: "扫描线-矩形面积并" },
  ],
  "杂项": [
    { id: "mo-normal", name: "普通莫队" },
    { id: "mo-modifiable", name: "带修莫队" },
  ],
};

export const CATEGORIES = Object.keys(TAXONOMY);

const byId = new Map(MODULES.map((m) => [m.id, m]));

export function findModule(id) { return byId.get(id); }
