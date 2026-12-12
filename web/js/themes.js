// 在样式表之前运行，设置页和偏好模块也从这里读取同一份主题目录。
(() => {
  if (globalThis.VisibleAlgoThemes) return;

  const PREFERENCES_KEY = "visible-algo.preferences.v1";
  const defaultTheme = "green-beige";
  const catalog = Object.freeze([
    Object.freeze({ id: "green-beige", label: "绿／米色" }),
    Object.freeze({ id: "blue-white", label: "蓝／白" }),
  ]);
  const isTheme = id => catalog.some(theme => theme.id === id);
  const resolveTheme = id => isTheme(id) ? id : defaultTheme;

  function applyTheme(root, id) {
    const theme = resolveTheme(id);
    if (root.dataset.theme !== theme) root.dataset.theme = theme;
  }

  globalThis.VisibleAlgoThemes = Object.freeze({
    PREFERENCES_KEY, catalog, defaultTheme, isTheme, resolveTheme, applyTheme,
  });
  if (typeof document === "undefined") return;

  let savedTheme;
  try { savedTheme = JSON.parse(window.localStorage.getItem(PREFERENCES_KEY))?.theme; }
  catch { /* 受限或损坏的存储沿用默认主题。 */ }
  applyTheme(document.documentElement, savedTheme);
})();
