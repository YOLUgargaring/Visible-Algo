// 入口：装配侧边栏导航、hash 路由、板块面板渲染与运行流程。

import { MODULES, TAXONOMY, CATEGORIES, findModule } from "./registry.js";
import { Player } from "./core/player.js";
import { Stage } from "./core/scenes.js";
import { runWithContract, renderWithContract } from "./core/contract.js";
import { buildForm, boundsHTML } from "./core/input.js";
import { CodeViewer } from "./core/codeviewer.js";
import { typesetMath } from "./core/math.js";
import { complexityFor } from "./core/complexity.js";
import { RECOMMENDED } from "./recommended.js";
import CODE_DATA from "../data/codeData.js";

const nav = document.getElementById("nav");
const panel = document.getElementById("panel");
const viewer = new CodeViewer();

const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));

// ---------- 侧边栏 ----------
function buildNav() {
  nav.innerHTML = "";
  for (const cat of CATEGORIES) {
    const entries = TAXONOMY[cat];
    const done = entries.filter((e) => findModule(e.id)).length;
    const catEl = document.createElement("div");
    catEl.className = "nav-cat";
    catEl.textContent = `${cat}（${done}/${entries.length}）`;
    nav.appendChild(catEl);
    for (const e of entries) {
      const mod = findModule(e.id);
      const btn = document.createElement("button");
      btn.className = "nav-item";
      btn.textContent = e.name;
      if (mod) {
        btn.dataset.id = e.id;
        btn.addEventListener("click", () => { location.hash = "#/" + e.id; });
      } else {
        btn.disabled = true;
        btn.style.opacity = "0.42";
        btn.style.cursor = "default";
        btn.title = "规划中，尚未实现";
      }
      nav.appendChild(btn);
    }
  }
}

// ---------- 工具 ----------
function card(title) {
  const c = document.createElement("section");
  c.className = "card";
  const h = document.createElement("h2");
  h.innerHTML = `<span class="idx">#</span>${esc(title)}`;
  c.appendChild(h);
  return c;
}
function button(label, cls = "") {
  const b = document.createElement("button");
  b.className = "btn" + (cls ? " " + cls : "");
  b.textContent = label;
  return b;
}

function complexityHTML(config, raw) {
  const data = complexityFor(config, raw);
  if (!data) return "";
  const rows = data.rows || [data];
  const body = rows.map((item) => `<div class="complexity-method">${esc(item.method || "整体")}</div><div>${item.time || "—"}</div><div>${item.space || "—"}</div>`).join("");
  return `<div class="complexity-title">时间与空间复杂度</div><div class="complexity-grid"><div class="complexity-head">方法 / 操作</div><div class="complexity-head">时间复杂度</div><div class="complexity-head">空间复杂度</div>${body}</div>`;
}

// ---------- 面板渲染 ----------
function renderPanel(mod) {
  panel.innerHTML = "";
  window.scrollTo(0, 0);

  // 多模式板块（如线性基的多种查询）——每个模式有独立的输入与可视化
  const modes = mod.modes || null;
  let modeIdx = 0;
  const cur = () => (modes ? modes[modeIdx] : mod);

  // 标题
  const header = document.createElement("div");
  header.className = "panel-header";
  const h1 = document.createElement("h1");
  h1.textContent = mod.name;
  const badge = document.createElement("span");
  badge.className = "badge";
  badge.textContent = mod.category;
  header.append(h1, badge);
  panel.appendChild(header);

  const sum = document.createElement("p");
  sum.textContent = mod.summary;
  sum.style.color = "var(--muted)";
  sum.style.marginTop = "6px";
  panel.appendChild(sum);

  // 原理说明（可折叠）
  const pc = card("原理说明");
  const details = document.createElement("details");
  const dsum = document.createElement("summary");
  dsum.textContent = "展开算法原理";
  const dbody = document.createElement("div");
  dbody.className = "body";
  dbody.innerHTML = mod.principle || "";
  const complexityBox = document.createElement("div");
  complexityBox.className = "complexity-info";
  dbody.appendChild(complexityBox);
  details.append(dsum, dbody);
  pc.appendChild(details);
  panel.appendChild(pc);
  typesetMath(dbody);

  // 模式切换（若为多模式板块）
  let modeTabs = null;
  if (modes) {
    modeTabs = document.createElement("div");
    modeTabs.className = "mode-tabs";
    modes.forEach((m, i) => {
      const b = button(m.name, i === 0 ? "primary" : "");
      b.addEventListener("click", () => { modeIdx = i; refreshMode(); });
      modeTabs.appendChild(b);
    });
    panel.appendChild(modeTabs);
  }

  // 输入
  const ic = card("输入");
  const formWrap = document.createElement("div");
  ic.appendChild(formWrap);
  const boundsWrap = document.createElement("div");
  ic.appendChild(boundsWrap);
  const btnRow = document.createElement("div");
  btnRow.className = "btn-row";
  const runBtn = button("▶ 运行演示", "primary");
  const randBtn = button("🎲 随机示例");
  btnRow.append(runBtn, randBtn);
  ic.appendChild(btnRow);
  const errEl = document.createElement("div");
  errEl.className = "error-text";
  ic.appendChild(errEl);
  panel.appendChild(ic);

  let form = null;
  function refreshComplexity() {
    const cfg = cur();
    complexityBox.innerHTML = complexityHTML(cfg, form?.collect?.() || {});
    typesetMath(complexityBox);
  }
  function refreshMode() {
    const cfg = cur();
    formWrap.innerHTML = "";
    form = buildForm(cfg.inputs);
    formWrap.appendChild(form.element);
    form.element.addEventListener("change", refreshComplexity);
    const bn = cfg.boundsNote || mod.boundsNote || "";
    boundsWrap.className = "bounds";
    boundsWrap.innerHTML = boundsHTML(cfg.inputs, bn ? `<div>${bn}</div>` : "");
    if (modeTabs) modeTabs.querySelectorAll(".btn").forEach((b, i) => b.classList.toggle("primary", i === modeIdx));
    errEl.textContent = "";
    player.load([]);
    stage.clear();
    noteLine.textContent = "点击「运行演示」开始。";
    outBox.classList.add("empty");
    outBox.textContent = "运行后在此显示结果。";
    progress.disabled = true;
    refreshComplexity();
  }

  // 可视化
  const sc = card("可视化演示");
  const stageBox = document.createElement("div");
  stageBox.className = "stage-box";
  const canvas = document.createElement("div");
  canvas.id = "stage-canvas";
  const noteLine = document.createElement("div");
  noteLine.className = "note-line";
  noteLine.textContent = "点击「运行演示」开始。";
  const controls = document.createElement("div");
  controls.className = "controls";
  const prevBtn = button("⏮ 上一步");
  const playBtn = button("▶ 播放");
  const nextBtn = button("下一步 ⏭");
  const progress = document.createElement("input");
  progress.type = "range";
  progress.id = "progress";
  progress.min = 0;
  progress.max = 0;
  progress.value = 0;
  progress.disabled = true;
  const speedSel = document.createElement("select");
  speedSel.id = "speed";
  for (const [v, label] of [[450, "2×"], [650, "1.4×"], [900, "1×"], [1400, "0.6×"], [2200, "0.4×"]]) {
    const o = document.createElement("option");
    o.value = v;
    o.textContent = label;
    if (v === 900) o.selected = true;
    speedSel.appendChild(o);
  }
  controls.append(prevBtn, playBtn, nextBtn, progress, speedSel);
  stageBox.append(canvas, noteLine, controls);
  sc.appendChild(stageBox);
  panel.appendChild(sc);

  // 输出
  const oc = card("输出");
  const outBox = document.createElement("div");
  outBox.id = "output-box";
  outBox.className = "empty";
  outBox.textContent = "运行后在此显示结果。";
  oc.appendChild(outBox);
  panel.appendChild(oc);

  // 例题
  const pc2 = card("模板题目与推荐例题");
  const list = document.createElement("div");
  list.className = "problem-list";
  const pushProblem = (p, tag, tagCls) => {
    const a = document.createElement("a");
    a.className = "problem-item";
    a.href = p.url;
    a.target = "_blank";
    a.rel = "noopener";
    const left = document.createElement("div");
    const t = document.createElement("div");
    t.className = "pt";
    t.textContent = p.name;
    const d = document.createElement("div");
    d.className = "pd";
    d.textContent = p.desc || "";
    left.append(t, d);
    const tg = document.createElement("span");
    tg.className = "tag " + tagCls;
    tg.textContent = tag;
    a.append(left, tg);
    list.appendChild(a);
  };
  for (const p of mod.problems || []) pushProblem(p, "模板题", "tpl");
  const rec = (mod.recommended && mod.recommended.length) ? mod.recommended : (RECOMMENDED[mod.id] || []);
  if (rec.length) {
    for (const p of rec) pushProblem(p, "推荐", "rec");
  } else {
    const hint = document.createElement("div");
    hint.className = "pd";
    hint.textContent = "暂无推荐例题。";
    hint.style.padding = "4px 2px";
    list.appendChild(hint);
  }
  pc2.appendChild(list);
  panel.appendChild(pc2);

  // 查看代码
  const codeBtn = button("⌘ 查看 C++ 源码");
  codeBtn.style.marginTop = "16px";
  panel.appendChild(codeBtn);

  // ---------- 运行逻辑 ----------
  const stage = new Stage(canvas);
  const player = new Player((snap) => renderWithContract(cur(), snap, stage));

  function syncNote() {
    const st = player.steps[player.i];
    if (!st) return;
    noteLine.innerHTML = `<span class="step-no">${player.i + 1}/${player.total}</span>${esc(st.note)}`;
    progress.max = Math.max(0, player.total - 1);
    progress.value = player.i;
    playBtn.textContent = player.playing ? "⏸ 暂停" : "▶ 播放";
    if (st.output?.status === "complete") {
      outBox.classList.remove("empty");
      outBox.innerHTML = `<span class="result-label">输出：</span>\n` + esc(st.output.value);
    } else {
      outBox.classList.add("empty");
      outBox.textContent = "（步骤执行中，结果在最后一步显示）";
    }
  }
  player.onchange = syncNote;

  function run() {
    const cfg = cur();
    const parsed = cfg.parse(form.collect());
    if (!parsed.ok) { errEl.textContent = parsed.error; return; }
    errEl.textContent = "";
    let steps;
    try {
      steps = runWithContract(cfg, parsed.value);
      player.load(steps);
      progress.disabled = false;
      player.seek(0);
      syncNote();
    } catch (e) {
      player.load([]);
      stage.clear();
      progress.disabled = true;
      noteLine.textContent = "本次演示无法执行。";
      outBox.classList.add("empty");
      outBox.textContent = "请根据错误提示修正输入后重试。";
      errEl.textContent = `演示执行失败：${e?.message || e}`;
      return;
    }
  }

  runBtn.addEventListener("click", run);
  randBtn.addEventListener("click", () => {
    const cfg = cur();
    const current = form.collect();
    let ex = null;
    for (let attempt = 0; attempt < 8; attempt++) {
      ex = cfg.randomExample && cfg.randomExample();
      if (!ex || JSON.stringify(ex) !== JSON.stringify(current)) break;
    }
    if (ex) for (const [k, v] of Object.entries(ex)) form.set(k, v);
    errEl.textContent = "";
    refreshComplexity();
  });
  codeBtn.addEventListener("click", () => {
    let file = mod.codeFile;
    if (typeof mod.codeFileFor === "function") {
      try { file = mod.codeFileFor(form.collect()); } catch { file = mod.codeFile; }
    }
    viewer.open(file, CODE_DATA[file] || "");
  });

  prevBtn.addEventListener("click", () => player.prev());
  nextBtn.addEventListener("click", () => player.next());
  playBtn.addEventListener("click", () => { player.playing ? player.pause() : player.play(); syncNote(); });
  progress.addEventListener("input", () => { player.seek(Number(progress.value)); });
  speedSel.addEventListener("change", () => player.setSpeed(Number(speedSel.value)));

  // 高亮当前侧边栏项
  document.querySelectorAll(".nav-item").forEach((b) => {
    b.classList.toggle("active", b.dataset.id === mod.id);
  });

  refreshMode();
}

// ---------- 路由 ----------
function route() {
  const hash = location.hash.replace(/^#\/?/, "");
  const mod = hash ? findModule(hash) : MODULES[0];
  if (mod) renderPanel(mod);
  else if (MODULES[0]) location.hash = "#/" + MODULES[0].id;
}

buildNav();
window.addEventListener("hashchange", route);
route();
