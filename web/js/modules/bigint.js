// 板块：整数高精度运算。
// 忠实映射 C++ 模板（数学/整数高精度运算.cpp）：
//   数字按 BASE=10^9 每 9 位一段存进数组（低位在前），实现加/减/乘/整除/取余。

import { Stage, drawArray, drawWrappedText, el, wrapText } from "../core/scenes.js";

const BASE = 1000000000n, WIDTH = 9;

class BI {
  constructor(s) {
    this.sign = 1;
    this.number = []; // 每段 < BASE 的 BigInt，低位在前
    if (s != null) this.read(s);
  }
  read(s) {
    this.number = []; this.sign = 1;
    let start = 0;
    if (s[0] === "-") { this.sign = -1; start = 1; }
    for (let i = s.length; i > start; i -= WIDTH) {
      const left = Math.max(start, i - WIDTH);
      this.number.push(BigInt(s.slice(left, i)));
    }
    this.removeLeadingZero();
  }
  removeLeadingZero() {
    while (this.number.length && this.number[this.number.length - 1] === 0n) this.number.pop();
    if (!this.number.length) this.sign = 1;
  }
  isZero() { return this.number.length === 0; }
  toString() {
    if (this.isZero()) return "0";
    let r = this.sign === -1 ? "-" : "";
    r += this.number[this.number.length - 1].toString();
    for (let i = this.number.length - 2; i >= 0; i--) r += this.number[i].toString().padStart(WIDTH, "0");
    return r;
  }
  compareAbs(o) {
    if (this.number.length !== o.number.length) return this.number.length < o.number.length ? -1 : 1;
    for (let i = this.number.length - 1; i >= 0; i--) if (this.number[i] !== o.number[i]) return this.number[i] < o.number[i] ? -1 : 1;
    return 0;
  }
  addAbs(o) {
    const r = new BI(); let carry = 0n;
    const len = Math.max(this.number.length, o.number.length);
    for (let i = 0; i < len || carry; i++) {
      let s = carry;
      if (i < this.number.length) s += this.number[i];
      if (i < o.number.length) s += o.number[i];
      r.number.push(s % BASE); carry = s / BASE;
    }
    return r;
  }
  subAbs(o) {
    const r = new BI(); let borrow = 0n;
    for (let i = 0; i < this.number.length; i++) {
      let cur = this.number[i] - borrow;
      if (i < o.number.length) cur -= o.number[i];
      if (cur < 0n) { cur += BASE; borrow = 1n; } else borrow = 0n;
      r.number.push(cur);
    }
    r.removeLeadingZero(); return r;
  }
  add(o) {
    const r = new BI();
    if (this.sign === o.sign) { r.number = this.addAbs(o).number.slice(); r.sign = this.sign; return r; }
    const cmp = this.compareAbs(o);
    if (cmp === 0) return r;
    if (cmp > 0) { r.number = this.subAbs(o).number.slice(); r.sign = this.sign; }
    else { r.number = o.subAbs(this).number.slice(); r.sign = o.sign; }
    return r;
  }
  sub(o) { const op = new BI(); op.number = o.number.slice(); op.sign = o.isZero() ? 1 : -o.sign; return this.add(op); }
  mul(o) {
    const r = new BI();
    if (this.isZero() || o.isZero()) return r;
    r.sign = this.sign * o.sign;
    r.number = new Array(this.number.length + o.number.length).fill(0n);
    for (let i = 0; i < this.number.length; i++) {
      let carry = 0n;
      for (let j = 0; j < o.number.length || carry; j++) {
        let cur = r.number[i + j] + carry;
        if (j < o.number.length) cur += this.number[i] * o.number[j];
        r.number[i + j] = cur % BASE; carry = cur / BASE;
      }
    }
    r.removeLeadingZero(); return r;
  }
  mulInt(x) {
    if (x === 0n || this.isZero()) return new BI();
    const r = new BI(); r.sign = this.sign; let carry = 0n;
    for (let i = 0; i < this.number.length || carry; i++) {
      let cur = carry;
      if (i < this.number.length) cur += this.number[i] * x;
      r.number.push(cur % BASE); carry = cur / BASE;
    }
    r.removeLeadingZero(); return r;
  }
  divInt(x) {
    const r = new BI(); r.sign = this.sign;
    r.number = new Array(this.number.length).fill(0n);
    let rem = 0n;
    for (let i = this.number.length - 1; i >= 0; i--) {
      const cur = this.number[i] + rem * BASE;
      r.number[i] = cur / x; rem = cur % x;
    }
    r.removeLeadingZero(); return { q: r, rem };
  }
  shiftBase() { this.number.unshift(0n); }
  absValue() { const r = new BI(); r.number = this.number.slice(); r.sign = 1; return r; }
  divmod(o) {
    let a = this.absValue(), b = o.absValue();
    const quotient = new BI(), remainder = new BI();
    const norm = BASE / (b.number[b.number.length - 1] + 1n);
    a = a.mulInt(norm); b = b.mulInt(norm);
    quotient.number = new Array(a.number.length).fill(0n);
    for (let i = a.number.length - 1; i >= 0; i--) {
      remainder.shiftBase();
      remainder.number[0] = a.number[i];
      remainder.removeLeadingZero();
      const high1 = remainder.number.length <= b.number.length ? 0n : remainder.number[b.number.length];
      const high2 = remainder.number.length < b.number.length ? 0n : remainder.number[b.number.length - 1];
      let digit = (high1 * BASE + high2) / b.number[b.number.length - 1];
      const difference = remainder.sub(b.mulInt(digit));
      remainder.number = difference.number;
      remainder.sign = difference.sign;
      while (remainder.sign === -1) {
        const corrected = remainder.add(b);
        remainder.number = corrected.number;
        remainder.sign = corrected.sign;
        digit--;
      }
      quotient.number[i] = digit;
    }
    quotient.sign = this.sign * o.sign; quotient.removeLeadingZero();
    remainder.sign = this.sign; remainder.removeLeadingZero();
    remainder.number = remainder.divInt(norm).q.number;
    remainder.removeLeadingZero();
    return { q: quotient, r: remainder };
  }
}

function chunkOf(x) {
  return x.isZero() ? [0n] : x.number.slice();
}

function chunksToBigInt(chunks) {
  let value = 0n;
  for (let i = chunks.length - 1; i >= 0; i--) value = value * BASE + chunks[i];
  return value;
}

function processInfo(title, detail, extra = {}) {
  return { title, detail, ...extra };
}

export default {
  id: "bigint",
  name: "高精度运算",
  category: "数学",
  codeFile: "数学/整数高精度运算.cpp",

  summary: "大整数加减乘除：数字按 10^9 进制分段存储，支持加/减/乘/整除/取余。",

  principle: `高精度整数把数字按每 $9$ 位一段存进数组（低位在前），每段满足 $0≤digit&lt;BASE$，其中 $BASE=10^9$。
<ul>
<li><b>加/减</b>：逐段相加/相减并处理进位/借位。</li>
<li><b>乘</b>：卷积式累加 $number[i]×number[j]$ 到 $result[i+j]$。</li>
<li><b>除</b>：把除数最高段放大到接近 $BASE$，逐段试商并做少量修正（长除法）。</li>
<li><b>符号</b>：异号加法转为较大绝对值减较小绝对值；乘除的符号由两操作数符号决定。整数商向零截断，$a=qb+r$、$|r|&lt;|b|$，非零余数与被除数 $a$ 同号，不是总为非负的数学模。</li>
</ul>复杂度中的 $n$ 为两个操作数的最大分块数（不是整数的数值大小）；加减 $O(n)$，朴素乘法和长除法 $O(n^2)$，额外空间 $O(n)$。演示中的长除法用原生 BigInt 精确计算每段试商，展示“带下分块、求商位、更新余数”的思想；不是 C++ 归一化、估商及修正循环的逐行动画。最终输出仍来自分块高精度实现。`,
  boundsNote: `a、b：任意长度整数（可带负号），建议 ≤ 40 位；除法要求 b ≠ 0。`,

  inputs: [
    { type: "text", id: "a", label: "整数 a", value: "12345678901234567890" },
    { type: "text", id: "b", label: "整数 b", value: "9876543210" },
  ],

  problems: [
    { name: "洛谷 P1932 · 高精度运算", url: "https://www.luogu.com.cn/problem/P1932", tpl: true },
  ],
  recommended: [],

  parse(raw) {
    const a = String(raw.a || "").trim(), b = String(raw.b || "").trim();
    if (!/^-?\d+$/.test(a) || !/^-?\d+$/.test(b)) return { ok: false, error: "请输入十进制整数（可带负号）。" };
    if (new BI(b).isZero()) return { ok: false, error: "b 不能为 0（除法/取余无意义）。" };
    return { ok: true, value: { a, b } };
  },

  randomExample() {
    const rnd = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join("");
    return { a: rnd(15), b: rnd(8) };
  },

  teachingExample() { return { a: "-1000000000000000001", b: "999999999" }; },

  render(snap, stage) {
    stage.clear();
    stage.setHeight(400);
    const { chunks, roles, curOp, process } = snap;
    stage.caption(`操作：${curOp}（每段 9 位十进制，低位在左）`);
    let y = 58;
    chunks.forEach((row, idx) => {
      const name = ["a", "b", "结果"][idx];
      const values = row.length ? row : [null];
      el("text", { x: 48, y: y + 18, "text-anchor": "middle", fill: "#94a3b8", "font-size": 11 }, stage.root).textContent = name;
      const layout = drawArray(stage, {
        x: 76, y, values, cellW: 82, cellH: 34, gap: 6, rowGap: 8, rightPad: 24,
        text: (value) => value == null ? "—" : value.toString(),
        role: (value, c) => value == null ? "dim" : (roles[`${idx},${c}`] || "base"),
      });
      y += layout.height + 18;
    });

    if (process) {
      const panelY = y + 2;
      const hasCarry = process.carry != null || process.borrow != null;
      const detailMaxWidth = hasCarry ? 640 : 850;
      const detailLines = wrapText(process.detail || "", { maxWidth: detailMaxWidth, baseSize: 11, conservative: true });
      const panelH = Math.max(62, 48 + detailLines.length * 15);
      el("rect", { x: 28, y: panelY, width: 904, height: panelH, rx: 8, fill: "#f8fafc", stroke: "#e2e8f0" }, stage.root);
      el("text", { x: 46, y: panelY + 21, fill: "#334155", "font-size": 12, "font-weight": 600 }, stage.root).textContent = `过程：${process.title || ""}`;
      drawWrappedText(stage, process.detail || "", 46, panelY + 43, { maxWidth: detailMaxWidth, baseSize: 11, lineHeight: 15, conservative: true });
      if (hasCarry) {
        const label = process.carry != null ? `当前进位 = ${process.carry}` : `当前借位 = ${process.borrow}`;
        el("text", { x: 720, y: panelY + 21, fill: "#2563eb", "font-size": 11, "font-weight": 600 }, stage.root).textContent = label;
      }
      y = panelY + panelH;
    }
    stage.ensureHeight(y + 18);
  },

  *run(v) {
    const A = new BI(v.a), B = new BI(v.b);
    const aChunks = chunkOf(A), bChunks = chunkOf(B);
    const mk = (curOp, resChunks, roles = {}, process = null, done = false, result = null) => ({
      curOp, chunks: [aChunks, bChunks, resChunks], roles,
      process, note: process?.detail || "", done, result,
    });

    function* signedAddSteps(label, left, right, finalValue) {
      const leftAbs = left.absValue(), rightAbs = right.absValue();
      const sameSign = left.sign === right.sign;
      const leftLabel = `${left.sign < 0 ? "−" : "+"}|${left.absValue().toString()}|`;
      const rightLabel = `${right.sign < 0 ? "−" : "+"}|${right.absValue().toString()}|`;
      yield mk(label, [], {}, processInfo("准备分块加减", `${leftLabel} 与 ${rightLabel}：从低位段开始处理。`, { phase: "prepare" }));

      if (sameSign) {
        const partial = [];
        let carry = 0n;
        const len = Math.max(leftAbs.number.length, rightAbs.number.length);
        for (let i = 0; i < len; i++) {
          const av = leftAbs.number[i] || 0n, bv = rightAbs.number[i] || 0n;
          const raw = av + bv + carry;
          partial[i] = raw % BASE;
          carry = raw / BASE;
          yield mk(label, partial.slice(), { [`2,${i}`]: "active" }, processInfo(
            `第 ${i + 1} 段相加`,
            `${av} + ${bv} + 进位 = ${raw}，写入 ${partial[i]}。`,
            { phase: "add", index: i, carry },
          ));
        }
        if (carry) {
          partial.push(carry);
          yield mk(label, partial.slice(), { [`2,${partial.length - 1}`]: "update" }, processInfo(
            "处理最高位进位", `最高位仍有进位 ${carry}，追加为新的分块。`, { phase: "carry", carry },
          ));
        }
      } else {
        const cmp = leftAbs.compareAbs(rightAbs);
        const bigger = cmp >= 0 ? leftAbs : rightAbs;
        const smaller = cmp >= 0 ? rightAbs : leftAbs;
        const partial = new Array(bigger.number.length).fill(0n);
        let borrow = 0n;
        for (let i = 0; i < bigger.number.length; i++) {
          const av = bigger.number[i], bv = smaller.number[i] || 0n;
          let raw = av - bv - borrow;
          if (raw < 0n) { raw += BASE; borrow = 1n; } else borrow = 0n;
          partial[i] = raw;
          yield mk(label, partial.slice(), { [`2,${i}`]: "active" }, processInfo(
            `第 ${i + 1} 段作绝对值相减`,
            `${av} − ${bv} − 借位 = ${raw}${borrow ? "，向高位借 1" : ""}。`,
            { phase: "subtract", index: i, borrow },
          ));
        }
      }
      yield mk(label, chunkOf(finalValue), {}, processInfo(
        "本次运算完成", `按符号恢复后得到：${finalValue.toString()}。`, { phase: "complete" },
      ));
    }

    function* multiplySteps(finalValue) {
      const left = A.absValue().number, right = B.absValue().number;
      yield mk("乘 a × b", [], {}, processInfo("准备分块乘法", "逐段计算 a[i] × b[j]，并把结果累加到 result[i+j]。", { phase: "prepare" }));
      if (A.isZero() || B.isZero()) {
        yield mk("乘 a × b", [0n], {}, processInfo("零乘积", "任一操作数为 0，结果直接为 0。", { phase: "complete" }));
      } else {
        const partial = new Array(left.length + right.length).fill(0n);
        for (let i = 0; i < left.length; i++) {
          let carry = 0n;
          for (let j = 0; j < right.length || carry; j++) {
            const before = partial[i + j];
            const product = j < right.length ? left[i] * right[j] : 0n;
            const raw = before + product + carry;
            partial[i + j] = raw % BASE;
            carry = raw / BASE;
            yield mk("乘 a × b", partial.slice(), { [`2,${i + j}`]: "active" }, processInfo(
              `处理 a[${i}] × b[${j}]`,
              `${left[i]} × ${j < right.length ? right[j] : 0n} + 原值 ${before} + 进位 = ${raw}，写入 ${partial[i + j]}。`,
              { phase: "multiply", i, j, carry },
            ));
          }
        }
        yield mk("乘 a × b", chunkOf(finalValue), {}, processInfo("本次运算完成", `按符号恢复后得到：${finalValue.toString()}。`, { phase: "complete" }));
      }
    }

    function* divisionSteps(label, finalValue, useRemainder) {
      const dividend = A.absValue().number;
      const divisor = chunksToBigInt(B.absValue().number);
      const quotient = new Array(Math.max(1, dividend.length)).fill(0n);
      let remainder = 0n;
      yield mk(label, [], {}, processInfo("准备长除法", "先对绝对值从高位向低位长除：用 BigInt 精确试商演示，不展开源码归一化/估商修正；结束后商向零截断，非零余数与 a 同号。", { phase: "prepare" }));
      for (let i = dividend.length - 1; i >= 0; i--) {
        const combined = remainder * BASE + dividend[i];
        const digit = combined / divisor;
        remainder = combined % divisor;
        quotient[i] = digit;
        const shown = useRemainder ? chunkOf(new BI(remainder.toString())) : quotient.slice();
        yield mk(label, shown, { [`2,${i}`]: "active" }, processInfo(
          `处理被除数第 ${i + 1} 段`,
          `合并值 ${combined} ÷ 除数 = 试商 ${digit}，新的余数为 ${remainder}。`,
          { phase: "divide", index: i, quotientDigit: digit, remainder },
        ));
      }
      yield mk(label, chunkOf(finalValue), {}, processInfo(
        "本次运算完成", `恢复符号后得到：${finalValue.toString()}。商向零截断，非零余数与被除数同号，满足 a=q·b+r。`, { phase: "complete" },
      ));
    }

    const results = [];
    const S = A.add(B);
    yield* signedAddSteps("加 a + b", A, B, S);
    results.push(`${A.toString()} + ${B.toString()} = ${S.toString()}`);

    const negB = new BI(B.toString());
    if (!B.isZero()) negB.sign = -B.sign;
    const D = A.sub(B);
    yield* signedAddSteps("减 a − b", A, negB, D);
    results.push(`${A.toString()} − ${B.toString()} = ${D.toString()}`);

    const M = A.mul(B);
    yield* multiplySteps(M);
    results.push(`${A.toString()} × ${B.toString()} = ${M.toString()}`);

    const { q, r } = A.divmod(B);
    yield* divisionSteps("除 a ÷ b", q, false);
    results.push(`${A.toString()} ÷ ${B.toString()} = ${q.toString()}`);
    yield* divisionSteps("取余 a mod b", r, true);
    results.push(`${A.toString()} mod ${B.toString()} = ${r.toString()}`);

    yield mk("全部运算完成", chunkOf(r), { "2,0": "result" }, processInfo(
      "五种运算均已完成", "可以拖动进度条或点击上一步，回看每一次分块计算。", { phase: "all-complete" },
    ), true, results.join("\n"));
  },
};
