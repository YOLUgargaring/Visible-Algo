export function createSettingsView(root, { firstAlgorithm, findAlgorithm, themes, onArchiveChange, onThemeChange }) {
  const document = root.ownerDocument;
  const title = root.querySelector("#settings-title");
  const toggle = root.querySelector("#archive-experience");
  const back = root.querySelector("#settings-back");
  const enterArchive = root.querySelector("#settings-archive");
  const storageStatus = root.querySelector("#settings-storage-status");
  const choices = root.querySelector("#theme-choices");
  const favorites = root.querySelector("#favorites-list");
  const favoritesEmpty = root.querySelector("#favorites-empty");
  let shownFavoriteIds = [];
  const themeInputs = themes.map(({ id, label }) => {
    const choice = document.createElement("label");
    choice.className = "theme-choice";
    choice.innerHTML = `
      <input class="theme-radio" type="radio" name="site-theme">
      <span class="theme-preview" aria-hidden="true">
        <span class="theme-preview-sidebar"><i></i><i></i><i></i></span>
        <span class="theme-preview-main">
          <i class="theme-preview-title"></i>
          <span class="theme-preview-panel"><i></i><i></i><i></i></span>
        </span>
      </span>`;
    const input = choice.querySelector("input");
    input.value = id;
    input.setAttribute("aria-label", label);
    choice.querySelector(".theme-preview").dataset.theme = id;
    choices.append(choice);
    return input;
  });

  toggle.addEventListener("change", () => onArchiveChange(toggle.checked));
  choices.addEventListener("change", event => onThemeChange(event.target.value));

  function renderFavorites(ids) {
    if (ids.length === shownFavoriteIds.length && ids.every((id, index) => id === shownFavoriteIds[index])) return;

    const active = document.activeElement;
    const focusedIndex = Array.from(favorites.children).findIndex(item => item.contains(active));
    const focusedHref = focusedIndex >= 0 ? active.getAttribute("href") : null;
    let restoredLink = null;
    const items = ids.map(id => {
      const { name, category } = findAlgorithm(id);
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.className = "favorite-link";
      link.href = "#/" + id;
      const nameText = document.createElement("span");
      nameText.className = "favorite-name";
      nameText.textContent = name;
      const categoryTag = document.createElement("span");
      categoryTag.className = "favorite-category";
      categoryTag.textContent = category;
      link.append(nameText, categoryTag);
      item.append(link);
      if (link.getAttribute("href") === focusedHref) restoredLink = link;
      return item;
    });
    favorites.replaceChildren(...items);
    favorites.hidden = ids.length === 0;
    favoritesEmpty.hidden = !favorites.hidden;
    shownFavoriteIds = ids;
    if (focusedHref) {
      const neighbor = items[Math.min(focusedIndex, items.length - 1)]?.firstElementChild;
      (restoredLink ?? neighbor ?? back).focus();
    }
  }

  function setStorageStatus(persistent) {
    storageStatus.textContent = persistent ? "" : "浏览器无法保存设置。本次变更只在当前页面有效。";
  }

  function render({ archiveExperience, lastAlgorithmId, theme, favoriteIds }, persistent) {
    toggle.checked = archiveExperience;
    for (const input of themeInputs) input.checked = input.value === theme;
    back.href = "#/" + (lastAlgorithmId ?? firstAlgorithm);
    enterArchive.hidden = !archiveExperience;
    setStorageStatus(persistent);
    renderFavorites(favoriteIds);
  }

  return {
    render,
    setStorageStatus,
    focus() { title.focus({ preventScroll: true }); },
    setArchivePending(pending) { enterArchive.textContent = pending ? "正在载入档案库…" : "进入档案库"; },
  };
}
