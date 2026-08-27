// 代码嵌入脚本：把工作区根目录下的所有 *.cpp 收集为 web/data/codeData.js（ES 模块）。
// 用途：网页的「查看 C++ 源码」弹窗直接读取，保持与模板库源码单一事实来源同步。
// 运行：node tools/embed-codes.mjs

import { readdirSync, statSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, resolve, relative, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(here, "..");           // 工作区根
const SRC = resolve(ROOT, "src");           // 模板源码目录（数据结构/图论/数学/字符串）
const OUT = resolve(here, "../web/data/codeData.js");

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    let st;
    try { st = statSync(p); } catch { continue; }
    if (st.isDirectory()) walk(p, out);
    else if (name.endsWith(".cpp")) out.push(p);
  }
  return out;
}

const files = walk(SRC).sort();
const map = {};
for (const f of files) {
  const rel = relative(SRC, f).replaceAll("\\", "/");
  map[rel] = readFileSync(f, "utf8");
}

const js = "// 自动生成，请勿手改。来源：tools/embed-codes.mjs\n"
  + `// 生成时间：${new Date().toISOString()}\n`
  + "export default " + JSON.stringify(map, null, 2) + ";\n";

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, js);
console.log(`✔ 已生成 ${OUT}`);
console.log(`  共嵌入 ${files.length} 份 C++ 源码`);
