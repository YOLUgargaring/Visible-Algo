// 未登记专属封面的算法使用共用 VA 封面。
export const DEFAULT_COVER = 'va-default';

export const COVER_BY_ID = Object.freeze({
  odt: 'ds-odt', fenwick: 'ds-fenwick',
  'seg-max': 'ds-seg-max', 'seg-lazy': 'ds-seg-lazy', 'seg-beats': 'ds-seg-beats',
  'st-table': 'ds-st-table', 'xor-trie': 'ds-xor-trie', 'xor-basis': 'ds-xor-basis',
  'persistent-array': 'ds-persistent-array', 'persistent-kth': 'ds-persistent-kth', 'persistent-dsu': 'ds-persistent-dsu',
  'sqrt-decomposition': 'ds-sqrt-decomposition',
  dsu: 'graph-dsu', dijkstra: 'graph-dijkstra', spfa: 'graph-spfa', floyd: 'graph-floyd',
  mst: 'graph-mst', lca: 'graph-lca', scc: 'graph-scc', 'cut-point': 'graph-cut-point',
  bridge: 'graph-bridge', centroid: 'graph-centroid', krt: 'graph-krt', bipartite: 'graph-bipartite',
  bigint: 'math-bigint', sieve: 'math-sieve', matpow: 'math-matpow', gauss: 'math-gauss',
  crt: 'math-crt', excrt: 'math-excrt', comb: 'math-comb', lucas: 'math-lucas', exlucas: 'math-exlucas',
  trie: 'sg-trie', ac: 'sg-ac', sam: 'sg-sam', 'suffix-array': 'sg-suffix-array',
  kmp: 'sg-kmp', 'z-function': 'sg-z-function',
  'string-hash': 'sg-string-hash', manacher: 'sg-manacher',
  'convex-hull': 'sg-convex-hull',
  'heuristic-merge': 'extra-heuristic-merge', 'segment-merge': 'extra-segment-merge',
  'heavy-light': 'extra-heavy-light', 'scanline-area': 'extra-scanline-area',
  'mo-normal': 'misc-mo-normal', 'mo-modifiable': 'misc-mo-modifiable',
});
export function coverFor(id) {
  return Object.hasOwn(COVER_BY_ID, id) ? COVER_BY_ID[id] : DEFAULT_COVER;
}
