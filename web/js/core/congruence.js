// EXCRT 与扩展 Lucas 共用的精确同余合并。每步只公布已计算的字段；草稿解不提前提交。
export const modNorm = (a, m) => ((a % m) + m) % m;
export function extendedGcd(a, b) {
  if (b === 0n) return [a, 1n, 0n];
  const [g, x, y] = extendedGcd(b, a % b);
  return [g, y, x - (a / b) * y];
}

export function* congruenceSteps(mods, rems) {
  let ans = BigInt(rems[0]), M = BigInt(mods[0]), prefix = 1, merge = null;
  const history = [{ count: 1, ans, M }];
  const checks = new Array(mods.length).fill(null);
  const mk = (phase, note) => ({ phase, note, ans, M, prefix, merge: merge && { ...merge },
    history: history.map((row) => ({ ...row })), checks: checks.slice() });
  yield mk("merge-init", `从 x ≡ ${ans} (mod ${M}) 开始，其余方程尚未合并。`);
  for (let i = 1; i < mods.length; i++) {
    const A = BigInt(rems[i]), m = BigInt(mods[i]);
    merge = { index: i, A, m, oldAns: ans, oldM: M, diff: A - ans, diffMod: modNorm(A - ans, m),
      g: null, divisible: null, reducedM: null, reducedMod: null, reducedDiff: null, inverse: null, k: null, newAns: null, newM: null };
    yield mk("merge-setup", `设 x=${ans}+k·${M}，代入第 ${i + 1} 式：${M}k ≡ ${A - ans} (mod ${m})。`);
    const [g, x] = extendedGcd(M, m);
    merge.g = g; merge.divisible = merge.diff % g === 0n;
    yield mk("merge-gcd", `gcd(${M},${m})=${g}；差值 ${merge.diff}${merge.divisible ? "能" : "不能"}被 ${g} 整除。`);
    if (!merge.divisible) {
      yield mk("merge-fail", "左侧始终是 gcd 的倍数，右侧不是；线性同余方程无解，整个方程组无解。");
      return { ok: false, ans, M };
    }
    merge.reducedM = M / g; merge.reducedMod = m / g; merge.reducedDiff = merge.diff / g;
    if (merge.reducedMod !== 1n) merge.inverse = modNorm(x, merge.reducedMod);
    yield mk("merge-reduce", merge.reducedMod === 1n
      ? "除 gcd 后模数为 1：新方程已被旧周期包含，取 k=0；不需要也不宣称存在模 1 逆元。"
      : `除 gcd 得 ${merge.reducedM}k ≡ ${merge.reducedDiff} (mod ${merge.reducedMod})；两系数互质，逆元为 ${merge.inverse}。`);
    merge.k = merge.reducedMod === 1n ? 0n : modNorm(merge.reducedDiff * merge.inverse, merge.reducedMod);
    yield mk("merge-k", `k=${merge.k} 是模 ${merge.reducedMod} 的最小非负代表；代回旧解计算新解。`);
    merge.newM = M * merge.reducedMod;
    merge.newAns = modNorm(ans + merge.k * M, merge.newM);
    yield mk("merge-ready", `待提交：ans=${merge.newAns}，周期 lcm(${M},${m})=${merge.newM}；上方当前解仍是旧前缀解。`);
    ans = merge.newAns; M = merge.newM; prefix = i + 1;
    history.push({ count: prefix, ans, M });
    yield mk("merge-commit", `提交前 ${prefix} 条方程的共同解：x ≡ ${ans} (mod ${M})。`);
  }
  for (let i = 0; i < mods.length; i++) {
    checks[i] = ans % BigInt(mods[i]);
    yield mk("merge-verify", `验算第 ${i + 1} 式：${ans} mod ${mods[i]}=${checks[i]}，目标 ${rems[i]}。`);
  }
  return { ok: true, ans, M };
}
