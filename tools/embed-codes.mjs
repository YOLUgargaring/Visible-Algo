// 代码嵌入脚本：把本轮已接入网页的 *.cpp 收集为 web/data/codeData.js（ES 模块）。
// 用途：网页的「查看 C++ 源码」弹窗直接读取，保持与模板库源码单一事实来源同步。
// 运行：node tools/embed-codes.mjs

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { webSourcePaths } from "./web-source-paths.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(here, "..");           // 工作区根
const SRC = resolve(ROOT, "src");
const OUT = resolve(here, "../web/data/codeData.js");

const files = webSourcePaths();
const map = {};
for (const path of files) map[path] = readFileSync(join(SRC, path), "utf8");

const js = "// 自动生成，请勿手改。来源：tools/embed-codes.mjs\n"
  + `// 生成时间：${new Date().toISOString()}\n`
  + "export default " + JSON.stringify(map, null, 2) + ";\n";

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, js);
console.log(`✔ 已生成 ${OUT}`);
console.log(`  共嵌入 ${files.length} 份 C++ 源码`);
