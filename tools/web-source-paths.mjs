import { readdirSync } from "node:fs";

// 已入库、按用户指定的任务顺序等待网页接入的源码。接入时移出名单。
const pending = new Set();

function cppPaths(dir, prefix = "") {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = prefix + entry.name;
    if (entry.isDirectory()) return cppPaths(new URL(encodeURIComponent(entry.name) + "/", dir), path + "/");
    return entry.isFile() && entry.name.endsWith(".cpp") ? [path] : [];
  });
}

export function webSourcePaths() {
  const paths = cppPaths(new URL("../src/", import.meta.url));
  for (const path of pending) {
    if (!paths.includes(path)) throw new Error(`待接入源码路径失效：${path}`);
  }
  return paths.filter(path => !pending.has(path)).sort();
}
