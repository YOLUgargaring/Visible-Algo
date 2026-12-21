export const INTRO_DURATION = 14_250;
const WORKSPACE_FADE = 250;
const REDUCED_HOLD = 1_000;

export class IntroPlayback {
  constructor({ render, prime, handoff, fade, complete }) {
    Object.assign(this, { render, prime, handoff, fade, complete, active: false, phase: null, raf: null, previous: null });
    this.tick = this.tick.bind(this);
  }

  get running() { return this.phase !== null; }

  start({ workspace, reduced }, now = performance.now()) {
    if (this.running) return false;
    Object.assign(this, { workspace, reduced, elapsed: 0, phase: 'intro', primed: false, previous: this.active ? now : null });
    this.render(0, reduced);
    this.queue();
    return true;
  }

  setActive(value) {
    if (this.active === value) return;
    this.active = value;
    if (value) this.queue();
    else this.pause();
  }

  queue() {
    if (this.active && this.running && this.phase !== 'handoff' && this.raf === null) {
      this.raf = requestAnimationFrame(this.tick);
    }
  }

  pause() {
    if (this.raf !== null) cancelAnimationFrame(this.raf);
    this.raf = this.previous = null;
  }

  tick(now) {
    this.raf = null;
    if (!this.active || !this.running || this.phase === 'handoff') return;
    const time = Math.max(now, this.previous ?? now);
    this.elapsed += time - (this.previous ?? time);
    this.previous = time;
    const duration = this.reduced ? REDUCED_HOLD : INTRO_DURATION;
    if (this.phase === 'intro') {
      this.render(Math.min(this.elapsed, duration), this.reduced);
      if (!this.primed && !this.reduced && !this.workspace && this.elapsed >= 13_300) {
        this.primed = true;
        this.prime();
      }
      if (this.elapsed < duration) { this.queue(); return; }
      if (this.reduced) { this.finish(); return; }
      if (!this.workspace) {
        this.phase = 'handoff';
        this.previous = null;
        this.handoff(this.elapsed - INTRO_DURATION, time);
        return;
      }
      this.phase = 'exit';
    }
    const progress = Math.min(1, (this.elapsed - INTRO_DURATION) / WORKSPACE_FADE);
    if (progress === 1) this.finish();
    else {
      this.fade(progress);
      this.queue();
    }
  }

  finish(reason = 'natural') {
    if (!this.running) return false;
    this.pause();
    this.phase = null;
    this.complete({ reason, snapArchive: !this.workspace && (reason !== 'natural' || this.reduced) });
    return true;
  }
}

const REQUEST = '正在打开算法档案…';
const MARK_START = 1_550;
const SCAN_START = 9_000;
const SCAN_TEXT_START = SCAN_START + 120;
const WELCOME_START = 11_200;
const WELCOME_READY = 13_220;
const CHARACTER_INTERVAL = 86;
const CLEAR_INTERVAL = 145;
const INDEX_STATUS = '算法索引已就绪';
const WELCOME_STATUS = '欢迎访问 Visible Algo 算法档案库';
const HIDDEN_LINE = Object.freeze({ visible: false, text: '', graphemes: 0, caret: false });
const STATIC_WELCOME = Object.freeze({ flash: 0, title: 1, strip: 1, ink: 1, mark: 1, caption: 1 });

const segmenter = typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter('zh-CN', { granularity: 'grapheme' })
  : null;
const messages = [
  { at: 3_400, text: '演示终端就绪' },
  { at: 5_450, text: '已读取算法目录' },
  { at: 7_150, text: '正在整理档案' },
].map(({ at, text }) => ({
  at,
  text,
  glyphs: segmenter ? Array.from(segmenter.segment(text), item => item.segment) : Array.from(text),
}));

// 各字从不同方向显影，最终落在同一行。位移以字宽为单位。
const scanLetters = [
  [-.72, -.56, 0],
  [.13, .70, 92],
  [-.28, -.82, 35],
  [.52, .42, 160],
  [.34, -.67, 64],
  [-.32, .66, 205],
  [.85, -.42, 121],
];
const SCAN_TEXT_READY = 9_620 + Math.max(...scanLetters.map(([, , delay]) => delay));

function ramp(ms, from, to) {
  return Math.max(0, Math.min(1, (ms - from) / (to - from)));
}

function ease(ms, from, to) {
  const t = ramp(ms, from, to);
  return t * t * (3 - 2 * t);
}

function sampleLine(ms) {
  const index = messages.findLastIndex(message => message.at <= ms);
  if (index < 0) return { line: HIDDEN_LINE, announcement: REQUEST };

  const { at, text, glyphs } = messages[index];
  const finalGlyphAt = at + (glyphs.length - 1) * CHARACTER_INTERVAL;
  const complete = ms >= finalGlyphAt;
  const next = messages[index + 1];
  const clearing = next && ms >= next.at - CLEAR_INTERVAL;
  const graphemes = clearing ? 0 : Math.min(glyphs.length, 1 + Math.floor((ms - at) / CHARACTER_INTERVAL));
  return {
    line: {
      visible: true,
      text: glyphs.slice(0, graphemes).join(''),
      graphemes,
      caret: !complete || clearing || Math.floor((ms - finalGlyphAt) / 520) % 2 === 0,
    },
    announcement: complete ? text : (messages[index - 1]?.text ?? REQUEST),
  };
}

function sampleDial(t, start, settle, fromRadius, toRadius, fromAngle, turn, end) {
  const entry = 1 - (1 - ramp(t, start, settle)) ** 3;
  const fold = ease(t, Math.max(settle, end - 955), end);
  return {
    radius: fromRadius + (toRadius - fromRadius) * entry + (.07 - toRadius) * fold,
    angle: fromAngle + turn * ease(t, start, end),
    opacity: ease(t, start, start + 145) * (1 - ease(t, end - 165, end)),
  };
}

function sampleScan(t) {
  const textOpacity = 1 - ease(t, 10_770, 10_930);
  return {
    // 半径 1 对应 SVG 中的基准圆。组变换让端点和圆弧同步收拢。
    outer: sampleDial(t, 9_155, 9_770, 4.6, .805, -62, 159, 11_145),
    inner: sampleDial(t, 9_205, 9_850, 3.82, .705, 43, -151, 10_995),
    core: sampleDial(t, 9_480, 10_020, .44, .31, -15, 42, 10_925),
    dot: ease(t, 10_895, 10_990) * (1 - ease(t, 11_125, 11_190)),
    textBacking: ease(t, SCAN_TEXT_START, 9_480) * textOpacity,
    letters: scanLetters.map(([x, y, delay]) => {
      const offset = 1 - ease(t, 9_280 + delay, 9_620 + delay);
      return { x: x * offset, y: y * offset, opacity: ease(t, SCAN_TEXT_START + delay, 9_290 + delay) * textOpacity };
    }),
  };
}

function sampleWelcome(t) {
  return {
    flash: ease(t, WELCOME_START, 11_285) * (1 - ease(t, 11_385, 11_560)),
    title: ease(t, 11_300, 11_375),
    strip: ease(t, 11_730, 11_960),
    ink: ease(t, 11_960, 12_140),
    mark: ease(t, 12_220, 12_560),
    caption: ease(t, 12_800, WELCOME_READY),
  };
}

// 时间由引入会话提供，快照可按原顺序播放，也可直接取任意一帧。
export function sampleIntro(ms, { reduced = false } = {}) {
  const t = Math.max(0, Math.min(INTRO_DURATION, Number.isNaN(ms) ? 0 : ms));
  if (reduced) {
    return {
      phase: 'welcome',
      requestOpacity: 0,
      wash: 0,
      ring: 0,
      logo: { visible: false, slide: 0, strokes: [0, 0, 0], nodes: [0, 0, 0], pulses: [0, 0, 0], wordmark: 0 },
      corners: { brand: 1, source: 1 },
      line: HIDDEN_LINE,
      scan: null,
      welcome: STATIC_WELCOME,
      announcement: WELCOME_STATUS,
      progress: 1,
    };
  }

  let phase = 'request';
  if (t >= WELCOME_START) phase = 'welcome';
  else if (t >= SCAN_START) phase = 'scan';
  else if (t >= messages[0].at) phase = 'identity';
  else if (t >= MARK_START) phase = 'mark';

  const { line, announcement } = sampleLine(t);
  const pulse = offset => {
    const age = t - messages.at(-1).at - offset;
    return ease(age, 0, 116) * (1 - ease(age, 116, 396));
  };
  return {
    phase,
    wash: ease(t, 13_980, INTRO_DURATION),
    ring: 1 - ease(t, 8_550, SCAN_START),
    requestOpacity: ease(t, 100, 410) * (1 - ease(t, 1_275, MARK_START)),
    logo: {
      visible: t >= MARK_START && t < SCAN_START,
      slide: ease(t, 3_020, messages[0].at),
      strokes: [ramp(t, MARK_START, 2_230), ramp(t, 1_950, 2_660), ramp(t, 2_515, 2_800)],
      nodes: [ease(t, 1_640, 1_750), ease(t, 1_920, 2_035), ease(t, 2_310, 2_430)],
      pulses: [pulse(0), pulse(192), pulse(384)],
      wordmark: ease(t, 2_800, 3_020),
    },
    corners: { brand: ease(t, 3_115, 3_470), source: ease(t, 3_420, 3_800) },
    line: t < SCAN_START ? line : HIDDEN_LINE,
    scan: phase === 'scan' ? sampleScan(t) : null,
    welcome: phase === 'welcome' ? sampleWelcome(t) : null,
    announcement: t >= WELCOME_READY ? WELCOME_STATUS : t >= SCAN_TEXT_READY ? INDEX_STATUS : announcement,
    progress: t / INTRO_DURATION,
  };
}

export function createIntroView(root) {
  const byId = id => root.querySelector('#' + id);
  const surface = root.querySelector('.intro-surface');
  const request = byId('intro-request');
  const mark = byId('intro-mark');
  const instruction = byId('intro-instruction');
  const typed = byId('intro-typed');
  const caret = byId('intro-caret');
  const brand = byId('intro-corner-brand');
  const source = byId('intro-corner-source');
  const status = byId('intro-announcement');
  const scan = byId('intro-scan');
  const rings = ['outer', 'inner', 'core'].map(name => [name, byId('intro-scan-' + name)]);
  const dot = byId('intro-scan-dot');
  const scanStatus = byId('intro-scan-status');
  const letters = Array.from(INDEX_STATUS, glyph => {
    const element = root.ownerDocument.createElement('span');
    element.textContent = glyph;
    scanStatus.append(element);
    return element;
  });
  const welcome = byId('intro-welcome');
  const percent = byId('intro-percent');
  const bar = byId('intro-progress-bar');
  let previous;

  function setNumber(element, name, value, last) {
    if (value !== last) element.style.setProperty(name, value.toFixed(4));
  }

  function renderScan(frame, lastFrame) {
    for (const [name, element] of rings) {
      const { angle, radius, opacity } = frame[name];
      const last = lastFrame?.[name];
      if (angle !== last?.angle || radius !== last?.radius) {
        element.setAttribute('transform', `rotate(${angle.toFixed(3)}) scale(${radius.toFixed(4)})`);
      }
      if (opacity !== last?.opacity) element.setAttribute('opacity', opacity.toFixed(4));
    }
    if (frame.dot !== lastFrame?.dot) dot.setAttribute('opacity', frame.dot.toFixed(4));
    setNumber(scanStatus, '--scan-text-backing', frame.textBacking, lastFrame?.textBacking);
    for (const [i, element] of letters.entries()) {
      const letter = frame.letters[i];
      const last = lastFrame?.letters[i];
      setNumber(element, '--letter-x', letter.x, last?.x);
      setNumber(element, '--letter-y', letter.y, last?.y);
      setNumber(element, '--letter-opacity', letter.opacity, last?.opacity);
    }
  }

  return function renderIntro(sample, announce = true) {
    if (sample.phase !== previous?.phase) {
      root.dataset.phase = sample.phase;
      request.hidden = sample.phase !== 'request';
      scan.hidden = sample.phase !== 'scan';
      welcome.hidden = sample.phase !== 'welcome';
    }

    setNumber(surface, '--intro-wash', sample.wash, previous?.wash);
    setNumber(surface, '--intro-ring', sample.ring, previous?.ring);
    setNumber(request, '--request-opacity', sample.requestOpacity, previous?.requestOpacity);
    if (sample.logo.visible !== previous?.logo.visible) mark.hidden = !sample.logo.visible;
    setNumber(mark, '--mark-slide', sample.logo.slide, previous?.logo.slide);
    setNumber(mark, '--mark-wordmark', sample.logo.wordmark, previous?.logo.wordmark);
    for (let i = 0; i < sample.logo.strokes.length; i++) {
      setNumber(mark, '--mark-stroke-' + i, sample.logo.strokes[i], previous?.logo.strokes[i]);
      setNumber(mark, '--mark-node-' + i, sample.logo.nodes[i], previous?.logo.nodes[i]);
      setNumber(mark, '--mark-pulse-' + i, sample.logo.pulses[i], previous?.logo.pulses[i]);
    }
    setNumber(brand, '--corner-reveal', sample.corners.brand, previous?.corners.brand);
    setNumber(source, '--corner-reveal', sample.corners.source, previous?.corners.source);

    if (sample.line.visible !== previous?.line.visible) instruction.hidden = !sample.line.visible;
    if (sample.line.text !== previous?.line.text) typed.textContent = sample.line.text;
    if (sample.line.caret !== previous?.line.caret) caret.classList.toggle('on', sample.line.caret);

    if (sample.scan) renderScan(sample.scan, previous?.scan);
    if (sample.welcome && sample.welcome !== previous?.welcome) {
      for (const [part, value] of Object.entries(sample.welcome)) {
        setNumber(welcome, '--welcome-' + part, value, previous?.welcome?.[part]);
      }
    }

    const announcement = announce ? sample.announcement : '';
    if (announcement !== status.textContent) status.textContent = announcement;
    if (Math.round(sample.progress * 100) !== Math.round((previous?.progress ?? -1) * 100)) {
      percent.textContent = String(Math.round(sample.progress * 100)).padStart(2, '0') + '%';
      setNumber(bar, '--intro-progress', sample.progress);
    }
    previous = sample;
  };
}
