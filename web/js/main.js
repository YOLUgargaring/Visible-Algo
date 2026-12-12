// 单一入口：处理工作台、设置与档案体验的页面生命周期。

import { MODULES, TAXONOMY, CATEGORIES, findModule } from "./registry.js";
import { createAppRoutes } from "./app-routes.js";
import { createPreferences, createIntroVisit, PREFERENCES_KEY } from "./preferences.js";
import { createSettingsView } from "./settings.js";
import { renderPanel, setDemoFavorite, pauseDemo, suspendDemo, disposeDemo } from "./workspace-panel.js";

const workspace = document.getElementById("workspace");
const startup = document.getElementById("app-startup");
const startupStatus = document.getElementById("startup-status");
const settings = document.getElementById("settings");
const nav = document.getElementById("nav");
const status = document.getElementById("archive-load-status");
const replayButton = document.getElementById("workspace-replay-intro");
const codeModal = document.getElementById("code-modal");
const archiveActions = workspace.querySelectorAll("[data-archive-action]");
const firstAlgorithm = MODULES[0].id;
const isAlgorithm = id => Boolean(findModule(id));
const preferences = createPreferences({ isAlgorithm, onStorageFailure });
const introVisit = createIntroVisit();
const { catalog, applyTheme } = globalThis.VisibleAlgoThemes;
const settingsView = createSettingsView(settings, {
  firstAlgorithm, findAlgorithm: findModule, themes: catalog, onArchiveChange, onThemeChange,
});
let archiveView;
let visibleAlgorithm;
let settingsTrigger;

function openAlgorithm(id) {
  location.hash = "#/" + id;
}

function buildNav() {
  for (const category of CATEGORIES) {
    const entries = TAXONOMY[category];
    const available = entries.filter(entry => findModule(entry.id)).length;
    const label = document.createElement("div");
    label.className = "nav-cat";
    label.textContent = category + "（" + available + "/" + entries.length + "）";
    nav.append(label);

    for (const entry of entries) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "nav-item";
      btn.textContent = entry.name;
      if (findModule(entry.id)) {
        btn.dataset.id = entry.id;
        btn.addEventListener("click", () => openAlgorithm(entry.id));
      } else {
        btn.disabled = true;
        btn.title = "规划中，尚未实现";
      }
      nav.append(btn);
    }
  }
}

function focusDemo() {
  const heading = workspace.querySelector("#panel h1");
  if (!heading) return;
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
}

function updateArchiveActions(enabled) {
  for (const action of archiveActions) action.hidden = !enabled;
}

function setSiteTheme(id) {
  const root = document.documentElement;
  const previous = root.dataset.theme;
  applyTheme(root, id);
  if (root.dataset.theme !== previous) archiveView?.refreshTheme();
}

function renderSettings(values = preferences.read()) {
  setSiteTheme(values.theme);
  settingsView.render(values, preferences.persistent);
  updateArchiveActions(values.archiveExperience);
}

function onStorageFailure() {
  if (!settings.hidden) settingsView.setStorageStatus(false);
}

function onThemeChange(id) {
  preferences.setTheme(id);
  renderSettings();
}

function onArchiveChange(enabled) {
  const previouslyEnabled = preferences.read().archiveExperience;
  preferences.setArchiveExperience(enabled);
  if (enabled && !previouslyEnabled) introVisit.reset();
  if (!enabled) {
    archiveView?.leave();
    if (router.cancelSettingsArchiveEntry()) return;
  }
  renderSettings();
}

function restoreSettingsTrigger() {
  const trigger = settingsTrigger;
  settingsTrigger = null;
  if (!trigger?.isConnected || trigger.closest("[hidden],[inert]")) return false;
  trigger.focus({ preventScroll: true });
  return true;
}

function showSettings() {
  if (!settings.hidden) {
    renderSettings();
    return;
  }
  const trigger = document.activeElement;
  settingsTrigger = trigger?.matches('a[href="#/settings"]') ? trigger : null;
  archiveView?.leave();
  suspendDemo();
  workspace.hidden = true;
  renderSettings();
  settings.hidden = false;
  startup.hidden = true;
  window.scrollTo(0, 0);
  settingsView.focus();
}

function showAlgorithm(id) {
  const returningToDemo = !settings.hidden && visibleAlgorithm === id;
  if (!returningToDemo) settingsTrigger = null;
  archiveView?.leave();
  settings.hidden = true;
  const { archiveExperience, favoriteIds } = preferences.read();
  updateArchiveActions(archiveExperience);
  workspace.hidden = false;
  if (visibleAlgorithm !== id) {
    renderPanel(findModule(id), { setFavorite: preferences.setFavorite });
    visibleAlgorithm = id;
    document.getElementById("main").scrollTop = 0;
    window.scrollTo(0, 0);
    for (const item of nav.querySelectorAll("[data-id]")) {
      const selected = item.dataset.id === id;
      item.classList.toggle("active", selected);
      if (selected) item.setAttribute("aria-current", "page");
      else item.removeAttribute("aria-current");
    }
  }
  setDemoFavorite(favoriteIds.includes(id));
  startup.hidden = true;
  if (codeModal.classList.contains("hidden") && !restoreSettingsTrigger()) focusDemo();
}

async function loadArchive() {
  const links = ["rhine.css", "archive-intro.css", "archive-array.css"].map(name => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = new URL("../css/" + name, import.meta.url).href;
    return link;
  });
  const styles = links.map(link => new Promise((resolve, reject) => {
    link.addEventListener("load", resolve, { once: true });
    link.addEventListener("error", () => reject(new Error("档案库样式加载失败")), { once: true });
    document.head.append(link);
  }));
  try {
    const [module] = await Promise.all([import("./rhine.js"), ...styles]);
    return module;
  } catch (error) {
    for (const link of links) link.remove();
    throw error;
  }
}

function getArchiveView({ createArchiveView }) {
  if (!archiveView) {
    const template = document.getElementById("archive-template");
    const view = template.content.firstElementChild.cloneNode(true);
    archiveView = createArchiveView(view, { workspace, openAlgorithm, focusDemo, introVisit });
    template.before(view);
  }
  return archiveView;
}

const router = createAppRoutes({
  readHash: () => location.hash,
  replaceHash: hash => history.replaceState(history.state, "", hash),
  firstAlgorithm,
  isAlgorithm,
  preferences,
  loadArchive,
  showAlgorithm,
  showSettings,
  showArchive: module => {
    const view = getArchiveView(module);
    if (visibleAlgorithm !== undefined) {
      disposeDemo();
      visibleAlgorithm = undefined;
    }
    workspace.hidden = true;
    settings.hidden = true;
    view.enter();
    startup.hidden = true;
    restoreSettingsTrigger();
  },
  showIntro: (module, trigger) => {
    const view = getArchiveView(module);
    suspendDemo();
    view.replayIntro(trigger);
  },
  setArchivePending: pending => {
    replayButton.disabled = pending;
    status.textContent = pending ? "正在载入档案库…" : "";
    startupStatus.textContent = pending && !startup.hidden ? "正在打开算法档案…" : "";
    settingsView.setArchivePending(pending);
  },
  showArchiveError: error => {
    console.warn("档案入口载入失败", error);
    status.textContent = "档案库暂时无法载入，可继续选择算法演示。";
  },
});

replayButton.addEventListener("click", () => router.replayIntro(replayButton));
document.addEventListener("visibilitychange", () => { if (document.hidden) pauseDemo(); });
window.addEventListener("pagehide", pauseDemo);
window.addEventListener("storage", event => {
  if (event.key !== PREFERENCES_KEY && event.key !== null) return;
  const values = preferences.read();
  setDemoFavorite(values.favoriteIds.includes(visibleAlgorithm));
  if (settings.hidden) {
    setSiteTheme(values.theme);
    updateArchiveActions(values.archiveExperience);
  } else renderSettings(values);
});
window.addEventListener("pageshow", event => {
  if (!event.persisted) return;
  const values = preferences.read();
  setDemoFavorite(values.favoriteIds.includes(visibleAlgorithm));
  if (!settings.hidden) {
    renderSettings(values);
    return;
  }
  const { archiveExperience, theme } = values;
  setSiteTheme(theme);
  if (!archiveExperience) {
    if (workspace.hidden) {
      router.route();
      return;
    }
    archiveView?.leave();
  }
  updateArchiveActions(archiveExperience);
});
document.addEventListener("keydown", event => {
  if (event.key !== "Escape" || event.repeat || workspace.hidden || !archiveView?.hasArchive || archiveView.playingIntro) return;
  if (!codeModal.classList.contains("hidden")) return;
  if (/INPUT|TEXTAREA|SELECT/.test(event.target.tagName) || event.target.isContentEditable) return;
  if (!preferences.read().archiveExperience) return;
  event.preventDefault();
  location.hash = "#/archive";
}, { capture: true });

setSiteTheme(preferences.read().theme);
buildNav();
window.addEventListener("hashchange", router.route);
router.route();
