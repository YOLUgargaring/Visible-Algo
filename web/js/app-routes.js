const archiveHash = "#/archive";
const settingsHash = "#/settings";
const algorithmHash = id => "#/" + id;
const routeId = hash => hash.replace(/^#\/?/, "");

export function createAppRoutes({
  readHash, replaceHash, isAlgorithm, firstAlgorithm, preferences, loadArchive, showSettings,
  showAlgorithm, showArchive, showIntro, setArchivePending, showArchiveError,
}) {
  let navigation = 0;
  let archiveAssets;

  function presentAlgorithm(id) {
    showAlgorithm(id);
    preferences.recordAlgorithm(id);
  }

  function returnToAlgorithm() {
    const { lastAlgorithmId } = preferences.read();
    const id = isAlgorithm(lastAlgorithmId) ? lastAlgorithmId : firstAlgorithm;
    replaceHash(algorithmHash(id));
    presentAlgorithm(id);
  }

  function getArchiveAssets() {
    archiveAssets ??= Promise.resolve().then(loadArchive).catch(error => {
      archiveAssets = undefined;
      throw error;
    });
    return archiveAssets;
  }

  async function withArchive(hash, present, returnToWorkspace = false) {
    const requestedNavigation = ++navigation;
    const stillCurrent = () => navigation === requestedNavigation && readHash() === hash;
    setArchivePending(true);
    try {
      const view = await getArchiveAssets();
      if (stillCurrent()) {
        setArchivePending(false);
        if (preferences.read().archiveExperience) present(view);
        else if (returnToWorkspace) returnToAlgorithm();
      }
    } catch (error) {
      if (!stillCurrent()) return;
      setArchivePending(false);
      if (returnToWorkspace) returnToAlgorithm();
      showArchiveError(error);
    }
  }

  function route() {
    const hash = readHash();
    const id = routeId(hash);
    if ((!id || id === "archive") && preferences.read().archiveExperience) {
      if (!id) replaceHash(archiveHash);
      return withArchive(id ? hash : archiveHash, showArchive, true);
    }
    navigation++;
    setArchivePending(false);
    if (id === "settings") showSettings();
    else if (isAlgorithm(id)) presentAlgorithm(id);
    else returnToAlgorithm();
  }

  function replayIntro(trigger) {
    const hash = readHash();
    if (!isAlgorithm(routeId(hash)) || !preferences.read().archiveExperience) return;
    return withArchive(hash, view => showIntro(view, trigger));
  }

  function cancelSettingsArchiveEntry() {
    if (routeId(readHash()) !== "archive") return false;
    replaceHash(settingsHash);
    route();
    return true;
  }

  return { route, replayIntro, cancelSettingsArchiveEntry };
}
