// 浏览器在 head 中已加载主题目录，独立运行模块时才需要补载。
if (!globalThis.VisibleAlgoThemes) await import("./themes.js");

const { PREFERENCES_KEY, defaultTheme, resolveTheme, isTheme } = globalThis.VisibleAlgoThemes;
export { PREFERENCES_KEY };
const INTRO_VISIT_KEY = "visible-algo-rhine-visited";

function availableStorage(openStorage) {
  try { return openStorage() ?? null; }
  catch { return null; }
}

function decodePreferences(serialized) {
  try {
    const parsed = JSON.parse(serialized);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed;
  } catch {
    // 恢复默认值，后续保存可替换损坏的记录。
  }
  return {};
}

export function createPreferences({
  isAlgorithm, openStorage = () => window.localStorage, locks = globalThis.navigator?.locks, onStorageFailure,
}) {
  const validAlgorithm = id => typeof id === "string" && isAlgorithm(id);
  let storage = availableStorage(openStorage);
  let stored = {};
  let current = { archiveExperience: true, lastAlgorithmId: null, theme: defaultTheme, favoriteIds: [] };
  const pendingChanges = [];
  let writeQueued = false;

  function useMemoryOnly() {
    storage = null;
    pendingChanges.length = 0;
    onStorageFailure?.();
  }

  function refresh() {
    if (!storage) return;
    try {
      stored = decodePreferences(storage.getItem(PREFERENCES_KEY));
      const { archiveExperience, lastAlgorithmId, theme, favoriteIds } = stored;
      current = {
        archiveExperience: archiveExperience !== false,
        lastAlgorithmId: validAlgorithm(lastAlgorithmId) ? lastAlgorithmId : null,
        theme: resolveTheme(theme),
        favoriteIds: Array.isArray(favoriteIds) ? [...new Set(favoriteIds.filter(validAlgorithm))] : [],
      };
      for (const change of pendingChanges) change(current);
    } catch {
      useMemoryOnly();
    }
  }

  function read() {
    refresh();
    return { ...current, favoriteIds: [...current.favoriteIds] };
  }

  function flush() {
    writeQueued = false;
    refresh();
    if (!storage || pendingChanges.length === 0) return;
    pendingChanges.length = 0;
    try { storage.setItem(PREFERENCES_KEY, JSON.stringify({ ...stored, ...current })); }
    catch { useMemoryOnly(); }
  }

  function update(change) {
    refresh();
    if (!change(current) || !storage) return;
    pendingChanges.push(change);
    if (writeQueued) return;
    writeQueued = true;
    if (!locks) {
      flush();
      return;
    }
    // 本页先应用变更，拿到同源锁后再基于最新记录合并并保存。
    try { void locks.request(PREFERENCES_KEY, flush).catch(flush); }
    catch { flush(); }
  }

  function save(field, value) {
    update(values => {
      if (values[field] === value) return false;
      values[field] = value;
      return true;
    });
  }

  function setFavorite(id, favorite) {
    if (!validAlgorithm(id) || typeof favorite !== "boolean") return false;
    update(values => {
      const { favoriteIds } = values;
      if (favorite === favoriteIds.includes(id)) return false;
      values.favoriteIds = favorite ? [id, ...favoriteIds] : favoriteIds.filter(savedId => savedId !== id);
      return true;
    });
    return favorite;
  }

  return {
    read,
    setArchiveExperience(enabled) { save("archiveExperience", enabled); },
    setTheme(id) { if (isTheme(id)) save("theme", id); },
    recordAlgorithm(id) { if (validAlgorithm(id)) save("lastAlgorithmId", id); },
    setFavorite,
    get persistent() { return storage !== null; },
  };
}

export function createIntroVisit(openStorage = () => window.sessionStorage) {
  let storage = availableStorage(openStorage);
  let played = false;

  function read() {
    if (storage) {
      try { played = storage.getItem(INTRO_VISIT_KEY) === "1"; }
      catch { storage = null; }
    }
    return played;
  }

  function update(value) {
    played = value;
    if (!storage) return;
    try {
      if (value) storage.setItem(INTRO_VISIT_KEY, "1");
      else storage.removeItem(INTRO_VISIT_KEY);
    } catch {
      storage = null;
    }
  }

  return {
    get played() { return read(); },
    markPlayed() { update(true); },
    reset() { update(false); },
  };
}
