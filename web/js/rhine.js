import { MODULES, TAXONOMY, CATEGORIES, findModule } from './registry.js';
import { ArchiveScene, archiveFileNumber } from './archive-scene.js';
import { IntroPlayback, createIntroView, sampleIntro } from './archive-intro.js';
import { sampleArchiveEntry } from './archive-motion.js';

const chapterCopy = {
  数据结构: ['DATA STRUCTURES', '从数据的组织方式开始，观察每一次查询、修改与状态的演进。'],
  图论: ['GRAPH THEORY', '沿着节点与边探索关联，让路径、连通性与树的结构逐步显现。'],
  数学: ['MATHEMATICS', '将抽象运算展开为可观察的过程，理解每一步推导与计算。'],
  字符串: ['STRING ALGORITHMS', '追踪字符之间的联系，观察匹配、转移与后缀结构的构造。'],
  计算几何: ['COMPUTATIONAL GEOMETRY', '在平面上观察点与方向，逐步构造凸包并计算闭合周长。'],
  杂项: ['MISCELLANEOUS', '观察如何离线重排操作，复用相邻查询之间的状态。'],
};

// 只在编号区原本拥有焦点时跟随方向键。切章时复用现有按钮，移除多余项。
export function renderArchiveMarkers(container, modules, selected, choose) {
  const doc = container.ownerDocument;
  const focused = container.contains(doc.activeElement);
  modules.forEach((mod, index) => {
    const btn = container.children[index] ?? doc.createElement('button');
    btn.className = 'file-marker' + (index === selected ? ' active' : '');
    btn.textContent = String(index + 1).padStart(2, '0');
    btn.title = mod.name;
    btn.setAttribute('aria-label', mod.name);
    btn.setAttribute('aria-pressed', String(index === selected));
    btn.onclick = () => choose(index);
    if (!container.children[index]) container.append(btn);
  });
  while (container.children.length > modules.length) container.children[modules.length].remove();
  if (focused) container.children[selected]?.focus({ preventScroll: true });
}

export function createArchiveView(root, { workspace, openAlgorithm, focusDemo, introVisit }) {
  const $ = id => root.querySelector('#' + id);
  const groups = CATEGORIES.map(name => {
    const [english, description] = chapterCopy[name] ?? [name, ''];
    return { name, english, description, modules: TAXONOMY[name].map(entry => findModule(entry.id)).filter(Boolean) };
  });
  const intro = $('intro');
  const archive = $('archive');
  const sceneHost = $('archive-scene');
  const guideLine = root.querySelector('.archive-guide-line');
  const archiveConsole = root.querySelector('.archive-console');
  const header = root.querySelector('.terminal-header');
  const renderIntro = createIntroView(intro);
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const selections = groups.map(() => 0);
  const pad = n => String(n).padStart(2, '0');
  const current = () => groups[chapter].modules[selections[chapter]];
  let chapter = 0;
  let inArchive = false;
  let pageSuspended = false;
  let reduced = motionPreference.matches;
  let filterOpen = false;
  let returnFocus = null;
  let reading = null;
  let fileChosen = false;
  let restoringFocus = false;
  let keyboard = false;
  let scene;

  // 自动停稳时保留取景。键盘操作则在页面和目录各自的滚动区域内，仅滚动到足以看到焦点。
  function focusControl(node, reveal = keyboard) {
    node.focus({ preventScroll: true });
    if (reveal) node.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  const playback = new IntroPlayback({
    render: (ms, quiet) => renderIntro(sampleIntro(ms, { reduced: quiet }), ms >= 100),
    prime: () => scene.primeEntry(),
    handoff: startArchiveHandoff,
    fade: presentWorkspaceExit,
    complete: finishIntro,
  });

  function startScene() {
    scene = new ArchiveScene(sceneHost, groups, (col, row, travel = 0, columnTravel = 0) => {
      if (col === chapter && row === selections[chapter] && travel === 0 && columnTravel === 0) openFile();
      else select(col, row, true, travel, columnTravel);
    }, presentArchiveEntry);
    sceneHost.addEventListener('archivephasechange', ({ detail: phase }) => {
      archive.dataset.scenePhase = phase;
      if (reading?.state === 'opening' && (phase === 'resolve' || phase === 'closeup')) reading.showSummary = true;
      syncReadControls();
    });
    scene.setMotionOff(reduced);
    select(chapter, selections[chapter], false);
  }

  function syncArchiveAccess() {
    const locked = playback.running || !scene?.canSelect;
    archive.inert = playback.running;
    archive.dataset.selection = locked ? 'locked' : 'ready';
    archiveConsole.inert = locked;
    sceneHost.inert = locked || Boolean(reading) || filterOpen;
    $('open-file').disabled = Boolean(reading);
  }

  const readLabels = {
    confirm: '确认档案', lift: '档案抽取中', reveal: '封面显露中', resolve: '正在调整取景',
  };

  function syncReadControls() {
    const preview = reading?.state === 'preview';
    const returning = reading?.state === 'returning';
    archive.classList.toggle('is-extracting', Boolean(reading));
    const status = returning ? '档案归位中' : preview ? '已展开 · 可查阅'
      : reading ? readLabels[archive.dataset.scenePhase] ?? '确认档案' : fileChosen ? '所选档案' : '当前档案';
    if ($('selected-state').textContent !== status) $('selected-state').textContent = status;
    $('selected-number').hidden = !reading;
    $('selected-summary').hidden = !reading?.showSummary;
    $('close-preview').hidden = !reading;
    $('close-preview').disabled = returning;
    $('enter-demo').hidden = !preview;
    $('enter-demo').disabled = !preview;
    syncArchiveAccess();
    updateArchiveGuide();
  }

  function updateArchiveGuide() {
    const guide = $('archive-guide');
    guide.hidden = Boolean(reading);
    const text = playback.phase === 'handoff' ? '正在展开档案…'
      : fileChosen ? `${$('selected-number').textContent} · ${current().name}`
      : archive.dataset.guidance === 'preview' ? `预览 · ${$('selected-number').textContent}` : '请选择算法档案';
    const label = $('archive-guide-text');
    if (label.textContent !== text) label.textContent = text;
  }

  function endGuidance() {
    delete archive.dataset.guidance;
    archive.style.removeProperty('--entry-emphasis');
    archive.style.removeProperty('--entry-preview');
    guideLine.style.removeProperty('--preview-length');
    guideLine.style.removeProperty('--preview-angle');
  }

  function aimPreviewLine() {
    const tip = scene.previewCorner();
    if (!tip) return;
    const anchor = guideLine.getBoundingClientRect();
    // 线端与盖板留一道窄缝。高过提示的峰顶仍用水平线，避免斜穿顶部导航。
    const dx = Math.max(0, anchor.left - tip.right - 18);
    const dy = Math.max(0, tip.top - anchor.top - 12);
    guideLine.style.setProperty('--preview-length', Math.hypot(dx, dy) + 'px');
    guideLine.style.setProperty('--preview-angle', -Math.atan2(dy, dx) + 'rad');
  }

  function takeControl() {
    if (!archive.dataset.guidance || restoringFocus || playback.running || !inArchive) return;
    endGuidance();
    scene.interruptWaves();
    updateArchiveGuide();
  }

  function syncPlaybackActivity() {
    const visible = !pageSuspended && !document.hidden;
    playback.setActive(visible && (inArchive || playback.running));
    scene?.setActive(visible && inArchive && (!playback.running || playback.phase === 'handoff'));
  }

  function animateCopy() {
    const node = root.querySelector('.archive-copy');
    node.classList.remove('changing');
    void node.offsetWidth;
    node.classList.add('changing');
  }
  function pulse() {
    const node = $('transition-wash');
    node.classList.remove('pulse');
    void node.offsetWidth;
    node.classList.add('pulse');
  }
  function cancelOpen() {
    reading = null;
    scene.cancelExtraction();
    syncReadControls();
  }
  async function returnToArray() {
    const request = reading;
    if (!request || request.state === 'returning') return;
    request.state = 'returning';
    syncReadControls();
    const returned = await scene.returnExtraction();
    if (!returned || reading !== request) return;
    reading = null;
    syncReadControls();
    focusControl($('open-file'));
  }
  function select(col, row = selections[col], animate = true, travel, columnTravel) {
    cancelOpen();
    if (animate) {
      takeControl();
      fileChosen = true;
      $('selected-state').textContent = '所选档案';
      scene.interruptWaves();
    }
    const changed = chapter !== col;
    chapter = col;
    selections[col] = Math.max(0, Math.min(row, groups[col].modules.length - 1));
    const group = groups[col], mod = current();
    scene.select(col, selections[col], travel, columnTravel);
    $('section-number').textContent = pad(col + 1);
    $('chapter-title').textContent = group.name;
    $('chapter-english').textContent = group.english;
    $('chapter-description').textContent = group.description;
    $('selected-name').textContent = mod.name;
    $('selected-summary').textContent = mod.summary;
    $('selected-number').textContent = archiveFileNumber(chapter, selections[chapter]);
    $('file-position').textContent = `${pad(selections[col] + 1)} / ${pad(group.modules.length)}`;
    $('array-count').textContent = `${pad(group.modules.length)} ALGORITHMS / CYCLIC ARRAY`;
    $('scene-status').textContent = `${group.name} · 档案已就绪`;
    root.querySelectorAll('.chapter-tab').forEach((btn, i) => { btn.classList.toggle('active', i === col); btn.setAttribute('aria-pressed', String(i === col)); });
    renderArchiveMarkers($('file-markers'), group.modules, selections[col], index => select(col, index));
    updateArchiveGuide();
    if (animate) animateCopy();
    if (changed && filterOpen) renderResults();
  }
  function stepFile(direction) {
    const length = groups[chapter].modules.length;
    select(chapter, (selections[chapter] + direction + length) % length, true, direction);
  }
  function stepChapter(direction) {
    const col = (chapter + direction + groups.length) % groups.length;
    select(col, selections[col], true, undefined, direction);
  }
  async function openFile() {
    if (reading || !inArchive || playback.running || !scene.canSelect) return;
    takeControl();
    closeFilter();
    const request = { id: current().id, state: 'opening', showSummary: false };
    reading = request;
    fileChosen = true;
    syncReadControls();
    const extracting = scene.extract(request);
    // 矮横屏从下方目录抽取时，也要把上方特写带回视口。
    focusControl($('close-preview'), true);
    const extracted = await extracting;
    if (reading !== request || request.state !== 'opening') return;
    if (!extracted) {
      cancelOpen();
      return;
    }
    if (!inArchive || current().id !== request.id) return;
    request.state = 'preview';
    request.showSummary = true;
    syncReadControls();
    if (document.activeElement === $('close-preview')) focusControl($('selected-name'));
  }
  function enterDemo() {
    if (reading?.state !== 'preview' || !inArchive || playback.running) return;
    $('enter-demo').disabled = true;
    pulse();
    openAlgorithm(reading.id);
  }
  function renderResults() {
    const term = $('file-search').value.trim().toLowerCase();
    const results = $('filter-results');
    results.replaceChildren();
    groups[chapter].modules.forEach((mod, index) => {
      if (!`${mod.name} ${mod.id} ${mod.summary}`.toLowerCase().includes(term)) return;
      const btn = document.createElement('button');
      btn.textContent = `${pad(index + 1)} / ${mod.name}`;
      btn.addEventListener('click', () => { select(chapter, index); closeFilter(); $('open-file').focus(); });
      results.append(btn);
    });
    if (!results.childElementCount) { const p = document.createElement('p'); p.textContent = '本章没有匹配的算法，请换个关键词。'; results.append(p); }
  }
  function closeFilter() {
    filterOpen = false;
    scene.setArrayObscured(false);
    syncArchiveAccess();
    $('file-filter').hidden = true;
    $('filter-toggle').setAttribute('aria-expanded', 'false');
  }
  function toggleFilter() {
    if (filterOpen) { closeFilter(); return; }
    filterOpen = true;
    scene.setArrayObscured(true);
    syncArchiveAccess();
    $('file-filter').hidden = false;
    $('filter-toggle').setAttribute('aria-expanded', 'true');
    $('file-search').value = '';
    renderResults();
    $('file-search').focus();
  }

  function presentArchiveEntry(entry, resized = false) {
    if (archive.dataset.guidance && entry.canSelect) {
      archive.style.setProperty('--entry-emphasis', entry.emphasis.toFixed(3));
      archive.style.setProperty('--entry-preview', entry.preview.toFixed(3));
      if (entry.preview > 0 && (resized || !guideLine.style.getPropertyValue('--preview-length'))) aimPreviewLine();
      if (entry.preview >= .5 && archive.dataset.guidance !== 'preview') {
        archive.dataset.guidance = 'preview';
        updateArchiveGuide();
      }
    }
    if (playback.phase !== 'handoff') return;
    intro.style.setProperty('--handoff', entry.reveal.toFixed(4));
    intro.style.setProperty('--title-exit', entry.titleExit.toFixed(4));
    intro.style.setProperty('--corner-exit', entry.guideDock.toFixed(4));
    header.style.setProperty('--header-enter', entry.controls.toFixed(4));
    archive.style.setProperty('--archive-haze', entry.haze.toFixed(4));
    sceneHost.style.setProperty('--entry-softness', (1 - entry.reveal).toFixed(4));
    archive.style.setProperty('--guide-line', entry.guideLine.toFixed(4));
    archive.style.setProperty('--guide-text', entry.guideText.toFixed(4));
    archive.style.setProperty('--guide-dock', entry.guideDock.toFixed(4));
    archive.style.setProperty('--entry-controls', entry.controls.toFixed(4));
    if (entry.canSelect) playback.finish();
  }

  function startArchiveHandoff(elapsed, now) {
    intro.dataset.handoff = sceneHost.dataset.renderer;
    archive.dataset.guidance = 'approach';
    document.body.classList.add('is-archive-handoff');
    updateArchiveGuide();
    presentArchiveEntry(sampleArchiveEntry(0));
    syncPlaybackActivity();
    scene.enter(elapsed, now);
  }

  function presentWorkspaceExit(progress) {
    document.body.classList.add('is-intro-exit');
    intro.classList.add('exit');
    intro.style.setProperty('--intro-exit', progress.toFixed(4));
  }

  function restoreIntroFocus() {
    if (returnFocus?.isConnected && !returnFocus.closest('[hidden],[inert]')) {
      focusControl(returnFocus);
    } else if (!inArchive) {
      focusDemo();
    } else if (scene.canSelect) {
      focusControl($('open-file'));
    }
  }

  function finishIntro({ reason, snapArchive }) {
    if (snapArchive || reason === 'route') endGuidance();
    document.body.classList.remove('is-booting', 'is-archive-handoff', 'is-intro-exit');
    header.inert = false;
    header.style.removeProperty('--header-enter');
    workspace.inert = false;
    intro.inert = true;
    sceneHost.style.removeProperty('--entry-softness');
    intro.hidden = true;
    if (inArchive && reason !== 'route') {
      introVisit.markPlayed();
      if (snapArchive) scene.skipEntry();
    }
    if (!inArchive) root.hidden = true;
    syncArchiveAccess();
    updateArchiveGuide();
    syncPlaybackActivity();
    for (const property of ['--archive-haze', '--guide-line', '--guide-text', '--guide-dock', '--entry-controls']) {
      archive.style.removeProperty(property);
    }
    if (reason !== 'route') {
      restoringFocus = true;
      try { restoreIntroFocus(); } finally { restoringFocus = false; }
    }
    returnFocus = null;
  }

  function playIntro(trigger) {
    if (playback.running) return;
    const focusBefore = trigger ?? document.activeElement;
    returnFocus = focusBefore === document.body ? null : focusBefore;
    if (inArchive) {
      endGuidance();
      cancelOpen();
      closeFilter();
      fileChosen = false;
      $('selected-state').textContent = '当前档案';
    }
    root.hidden = false;
    document.body.classList.add('is-booting');
    header.inert = true;
    workspace.inert = true;
    delete intro.dataset.handoff;
    intro.style.removeProperty('--handoff');
    intro.style.removeProperty('--title-exit');
    intro.style.removeProperty('--corner-exit');
    intro.style.removeProperty('--intro-exit');
    intro.classList.remove('exit');
    intro.hidden = false;
    intro.inert = false;
    playback.start({ workspace: !inArchive, reduced });
    syncArchiveAccess();
    syncPlaybackActivity();
    $('skip-intro').focus();
  }

  function setReduced(value) {
    reduced = value;
    scene?.setMotionOff(reduced);
    root.classList.toggle('reduce-motion', reduced);
    $('motion-toggle').textContent = reduced ? '动态 · 关' : '动态 · 开';
    $('motion-toggle').setAttribute('aria-pressed', String(reduced));
    if (reduced) {
      takeControl();
      playback.finish('skip');
    }
    if (inArchive && !reading) scene.select(chapter, selections[chapter]);
  }

  function enter() {
    if (inArchive) return;
    playback.finish('route');
    inArchive = true;
    document.body.classList.add('archive-mode');
    root.hidden = header.hidden = archive.hidden = false;
    window.scrollTo(0, 0);

    const returning = Boolean(scene);
    if (!scene) startScene();
    scene.prepare();
    if (!introVisit.played) {
      playIntro();
    } else {
      scene.skipEntry({ lockRenderer: false });
      syncReadControls();
      syncPlaybackActivity();
      if (returning) pulse();
      focusControl($('open-file'));
    }
  }

  function leave() {
    endGuidance();
    if (!inArchive && !playback.running) return;
    const leavingArchive = inArchive;
    inArchive = false;
    scene?.setActive(false);
    playback.finish('route');
    if (leavingArchive) {
      cancelOpen();
      closeFilter();
    }
    root.hidden = header.hidden = archive.hidden = true;
    document.body.classList.remove('archive-mode');
    syncPlaybackActivity();
  }

  groups.forEach((group, i) => {
    const btn = document.createElement('button');
    btn.className = 'chapter-tab';
    btn.innerHTML = `<span class="tab-number">${pad(i + 1)}</span><span><strong>${group.name}</strong><small>${group.english}</small></span>`;
    btn.addEventListener('click', () => select(i));
    $('chapter-tabs').append(btn);
  });
  $('section-total').textContent = pad(groups.length);
  for (const event of ['pointerdown', 'focusin', 'click']) root.addEventListener(event, takeControl, true);
  $('database-count').textContent = `${pad(groups.length)} 章节 / ${MODULES.length} 算法档案`;
  $('open-file').addEventListener('click', openFile);
  $('enter-demo').addEventListener('click', enterDemo);
  $('close-preview').addEventListener('click', returnToArray);
  $('previous-file').addEventListener('click', () => stepFile(-1));
  $('next-file').addEventListener('click', () => stepFile(1));
  $('previous-chapter').addEventListener('click', () => stepChapter(-1));
  $('next-chapter').addEventListener('click', () => stepChapter(1));
  $('filter-toggle').addEventListener('click', toggleFilter);
  $('filter-close').addEventListener('click', () => { closeFilter(); $('filter-toggle').focus(); });
  $('file-search').addEventListener('input', renderResults);
  $('skip-intro').addEventListener('click', () => playback.finish('skip'));
  $('replay-intro').addEventListener('click', event => playIntro(event.currentTarget));
  $('motion-toggle').addEventListener('click', () => setReduced(!reduced));
  motionPreference.addEventListener('change', event => setReduced(event.matches));
  window.addEventListener('pagehide', () => {
    pageSuspended = true;
    syncPlaybackActivity();
  });
  window.addEventListener('pageshow', () => {
    pageSuspended = false;
    syncPlaybackActivity();
  });
  document.addEventListener('visibilitychange', syncPlaybackActivity);
  document.addEventListener('pointerdown', () => { keyboard = false; }, true);
  document.addEventListener('keydown', event => {
    if (['Tab', 'Enter', ' ', 'Escape'].includes(event.key) || event.key.startsWith('Arrow')) keyboard = true;
    if (event.defaultPrevented || (!inArchive && !playback.running)) return;
    if (event.key === 'Escape' && event.repeat) { event.preventDefault(); return; }
    if (playback.running) {
      if (event.key === 'Escape') { event.preventDefault(); playback.finish('skip'); }
      return;
    }
    if (!scene.canSelect) return;
    if (event.key === 'Tab' || event.key.startsWith('Arrow') || event.key === 'Enter' || event.key === ' ') takeControl();
    if (event.key === 'Escape' && filterOpen) {
      event.preventDefault();
      closeFilter();
      $('filter-toggle').focus();
      return;
    }
    if (event.key === 'Escape' && reading) { event.preventDefault(); returnToArray(); return; }
    if (reading || filterOpen || event.altKey || event.ctrlKey || event.metaKey) return;
    if (/INPUT|TEXTAREA|SELECT/.test(event.target.tagName) || event.target.isContentEditable) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      stepChapter(event.key === 'ArrowRight' ? 1 : -1);
    }
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      stepFile(event.key === 'ArrowDown' ? 1 : -1);
    }
    if (event.key.startsWith('Arrow') && archiveConsole.contains(document.activeElement)) {
      document.activeElement.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  });
  setReduced(reduced);

  return {
    enter, leave,
    replayIntro: playIntro,
    refreshTheme() { scene?.refreshTheme(); },
    get hasArchive() { return Boolean(scene); },
    get playingIntro() { return playback.running; },
  };
}
