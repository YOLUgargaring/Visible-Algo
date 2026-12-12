// 题源与额外推荐分开计数；只整理导航，不改变算法执行或源码选择。
import { RECOMMENDED } from "../recommended.js";

export const PROBLEM_LEVELS = ["基础", "应用", "进阶"];

export function problemKey(value) {
  const url = new URL(value);
  if (!["https:", "http:"].includes(url.protocol)) throw new Error("题目链接必须是 http(s) 地址。");
  const host = url.hostname.toLowerCase().replace(/^www\./, ""), path = decodeURIComponent(url.pathname).replace(/\/+$/, "");
  let m;
  if (host === "luogu.com.cn" && (m = path.match(/^\/problem\/([PB]\d+)$/i))) return `luogu:${m[1].toUpperCase()}`;
  if (host === "codeforces.com" && (m = path.match(/^\/(?:problemset\/problem|contest)\/(\d+)\/(?:problem\/)?([a-z]\d*)$/i))) return `cf:${m[1]}${m[2].toUpperCase()}`;
  if (host === "atcoder.jp" && (m = path.match(/^\/contests\/[^/]+\/tasks\/([^/]+)$/))) return `atcoder:${m[1]}`;
  if (host === "vjudge.net" && (m = path.match(/^\/problem\/([^-]+)-(.+)$/))) return `${m[1].toUpperCase()}:${m[2].toUpperCase()}`;
  if (host === "spoj.com" && (m = path.match(/^\/problems\/([^/]+)$/i))) return `SPOJ:${m[1].toUpperCase()}`;
  return `${host}${path}`;
}

export function problemPlatform(value) {
  const host = new URL(value).hostname.toLowerCase().replace(/^www\./, "");
  return ({ "luogu.com.cn": "洛谷", "codeforces.com": "Codeforces", "atcoder.jp": "AtCoder", "vjudge.net": "VJudge", "spoj.com": "SPOJ", "judge.yosupo.jp": "Library Checker", "cses.fi": "CSES" })[host] || host;
}

function unique(items) {
  const seen = new Set();
  return items.filter((p) => { const key = problemKey(p.url); if (seen.has(key)) return false; seen.add(key); return true; });
}

export function resolveCodeFile(mod, raw = {}, mode = null) {
  return mode?.codeFileFor?.(raw) || mode?.codeFile || mod.codeFileFor?.(raw) || mod.codeFile;
}

export function problemGroups(mod, raw = {}, mode = null) {
  const codeFile = resolveCodeFile(mod, raw, mode);
  const sources = unique(mod.problems || []).map((p) => ({ ...p, platform: problemPlatform(p.url),
    currentSource: (p.codeFiles || [mod.codeFile]).includes(codeFile),
    desc: p.desc || "源码注释中的模板原题；网页演示核心算法，原题的数据范围、输入输出及业务处理需另行适配。" }));
  const sourceKeys = new Set(sources.map((p) => problemKey(p.url)));
  const pool = mod.recommended?.length ? mod.recommended : RECOMMENDED[mod.id] || [];
  const recommended = unique(pool).filter((p) => !sourceKeys.has(problemKey(p.url))).map((p) => ({ ...p, platform: problemPlatform(p.url) }));
  return { codeFile, sources, templates: sources.filter((p) => p.tpl !== false), extensions: sources.filter((p) => p.tpl === false), recommended };
}

export function renderProblemGroups(container, mod, raw = {}, mode = null) {
  const expanded = container.querySelector("details")?.open || false;
  const groups = problemGroups(mod, raw, mode);
  container.replaceChildren();
  const text = (tag, content, className, parent = container) => {
    const node = document.createElement(tag); node.className = className; node.textContent = content; parent.appendChild(node); return node;
  };
  text("p", "源码注释题目完整保留，不占额外推荐名额。出处标签不代表当前网页已演示全部题目功能。", "problem-hint");
  text("p", `当前参考源码：${groups.codeFile}`, "problem-source-file");
  const appendProblem = (p, kind, parent = container) => {
    const a = document.createElement("a"); a.className = "problem-item"; a.href = p.url; a.target = "_blank"; a.rel = "noopener noreferrer";
    a.dataset.problemKey = problemKey(p.url); a.dataset.kind = kind;
    if (kind !== "recommended") a.dataset.sourceCurrent = String(p.currentSource);
    const left = document.createElement("div");
    text("div", p.name, "pt", left);
    text("div", `${p.platform} · ${kind === "recommended" ? p.level : p.currentSource ? "当前源码" : "其它实现源码"}`, "problem-meta", left);
    text("div", p.desc || "", "pd", left); a.appendChild(left);
    text("span", kind === "recommended" ? `推荐 · ${p.level}` : kind === "template" ? "模板题" : "源码应用", `tag ${kind === "recommended" ? "rec" : "tpl"}`, a);
    parent.appendChild(a);
    if (p.submissionUrl) {
      const url = new URL(p.submissionUrl);
      if (!["https:", "http:"].includes(url.protocol)) throw new Error("提交记录必须是 http(s) 地址。");
      const submission = text("a", "作者提供的参考提交 ↗", "problem-submission", parent);
      submission.href = url.href; submission.target = "_blank"; submission.rel = "noopener noreferrer";
      submission.dataset.kind = "submission";
      submission.title = `${p.name}：作者提供的对应提交，仅作参考`;
    }
  };
  text("h3", `源码模板题（${groups.templates.length}）`, "problem-group-title");
  groups.templates.forEach((p) => appendProblem(p, "template"));
  if (groups.extensions.length) {
    const details = document.createElement("details"); details.className = "source-applications"; details.open = expanded;
    text("summary", `源码扩展应用（${groups.extensions.length}，不计入额外推荐）`, "", details);
    const body = document.createElement("div"); body.className = "problem-list"; details.appendChild(body);
    groups.extensions.forEach((p) => appendProblem(p, "source", body)); container.appendChild(details);
  }
  text("h3", `额外推荐（${groups.recommended.length}/5）`, "problem-group-title");
  groups.recommended.forEach((p) => appendProblem(p, "recommended"));
  if (!groups.recommended.length) text("p", "暂无额外推荐例题。", "problem-hint");
}
