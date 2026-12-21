// 所有时间使用活动帧的毫秒数；页面隐藏时不推进时间线。
export const ENTRY_REVEAL = 1_050;
export const ENTRY_OPEN = 2_250;
export const ENTRY_DURATION = 5_550;
export const WAVE_DURATION = 2100;
export const EXTRACTION_CONFIRM = 350;
export const EXTRACTION_REVEAL = 1_200;
export const EXTRACTION_RESOLVE = 2_300;
export const EXTRACTION_DURATION = 3_300;
export const IDLE_PERIOD = 5_200;
const FIRST_WAVE = { start: 560, travel: 730, duration: 1_180 };
const RETURN_START = 2_780;
const ARRAY_REST = 4_860;
const CREST_TRAVEL = 13.5;
export const smooth = (a, b, value) => {
  const t = Math.max(0, Math.min(1, (value - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function sampleArchiveExtraction(ms) {
  return {
    confirmLift: smooth(0, 130, ms) * (1 - smooth(160, EXTRACTION_CONFIRM, ms)),
    confirmGlow: smooth(0, 110, ms) * (1 - smooth(230, 570, ms)),
    rippleAge: ms < EXTRACTION_CONFIRM ? ms : 0,
    rippleWeight: ms > 0 && ms < EXTRACTION_CONFIRM ? 1 : 0,
    lift: smooth(EXTRACTION_CONFIRM, EXTRACTION_REVEAL, ms),
    slit: smooth(305, 685, ms) * (1 - smooth(960, 1_675, ms)),
    retreat: .82 * smooth(510, 1_560, ms) + .14 * smooth(1_560, 2_600, ms),
    close: smooth(1_120, 2_800, ms),
    straighten: smooth(EXTRACTION_RESOLVE, EXTRACTION_DURATION, ms),
    frostReveal: smooth(EXTRACTION_REVEAL, 3_100, ms),
    labelOpacity: smooth(960, 1_490, ms),
  };
}

export function sampleArchiveReturn(from, ms, duration) {
  if (ms >= duration) return sampleArchiveExtraction(0);
  const remaining = 1 - smooth(0, duration, ms);
  const light = 1 - smooth(0, duration * .58, ms);
  return {
    confirmLift: from.confirmLift * remaining,
    confirmGlow: from.confirmGlow * light,
    rippleAge: from.rippleAge,
    rippleWeight: from.rippleWeight * light,
    lift: from.lift * remaining,
    slit: from.slit * light,
    retreat: from.retreat * remaining,
    close: from.close * remaining,
    straighten: from.straighten * remaining,
    frostReveal: from.frostReveal * remaining,
    labelOpacity: from.labelOpacity * remaining,
  };
}

// 局部坐标从顶部向下增长，前后多走一段距离供羽化边缘完整进出盖板。
export const archiveFrostEdge = reveal => 1.2 * reveal - .1;

export function sampleReadRipple(ms, distance) {
  if (distance === 0 || distance >= 6) return 0;
  return .16 * (1 - distance / 6) * waveProfile((ms - distance * 19) / 235);
}

export function sampleArchiveEntry(ms, interruptedAt = null) {
  const drift = smooth(100, 2_150, ms);
  // 第一波经过时保留侧视，回涌抵达近端前开始沿阵列绕到斜前方。
  const travel = smooth(2_460, 4_730, ms);
  const takeover = interruptedAt == null ? 0 : smooth(0, 820, ms - interruptedAt);
  // 侧移集中在转向中段，两端回到原取景。主动操作时直接过渡到浏览视角。
  const orbit = travel * travel * (3 - 2 * travel);
  const turn = 1 - (1 - (.68 * travel + .32 * orbit)) * (1 - takeover);
  const truck = 4 * travel * (1 - travel) * (1 - takeover);
  const remaining = 1 - smooth(RETURN_START, ARRAY_REST, ms);
  const returnGlow = smooth(2_430, 3_400, ms) * (1 - smooth(4_150, 5_150, ms)) * (1 - takeover);
  return {
    titleExit: smooth(0, 350, ms),
    reveal: smooth(175, ENTRY_REVEAL, ms),
    haze: smooth(45, 350, ms) * (1 - smooth(680, 1_650, ms)),
    guideLine: smooth(285, 830, ms),
    // 提示在原位退去。端点移至标题上方以后，才让章节与操作区出现。
    guideText: smooth(445, 710, ms) * (1 - smooth(1_435, 1_615, ms)),
    guideDock: smooth(1_615, 1_940, ms),
    controls: smooth(1_940, ENTRY_OPEN, ms),
    emphasis: smooth(3_970, ARRAY_REST, ms),
    preview: smooth(ARRAY_REST - 180, ARRAY_REST, ms),
    motion: truck,
    crestRow: -CREST_TRAVEL * remaining * (1 - takeover),
    shadow: 1 - (1 - smooth(RETURN_START, 3_610, ms)) * (1 - takeover),
    camera: {
      yaw: -86 + 3 * drift + 31 * turn,
      pitch: 10 + 1.8 * drift + 10.2 * turn,
      distance: 30.9 + .55 * drift - 5.05 * turn,
      width: 11.78 + .32 * turn - .24 * truck,
      offset: .075 + .057 * turn + .024 * truck,
      height: .36 + .26 * turn,
    },
    columnScale: 1 - .07 * turn,
    floorLight: .39 + .45 * smooth(40, 1_000, ms) - .32 * turn,
    halo: .86 - .14 * smooth(250, 1_400, ms) + .16 * returnGlow,
    canSelect: ms >= ENTRY_OPEN,
  };
}

export function sampleUnderlight(ms, column, row) {
  // 后方远列先亮。一个光带由后排移动至待选排，与第二波共用落定时刻。
  const start = 2_170 + 460 * (1 - smooth(-2.2, 2.6, column));
  const beamRow = 12.2 * (1 - smooth(start, ARRAY_REST, ms) ** 1.2);
  const settle = smooth(4_300, ARRAY_REST, ms);
  const settleRadius = 2.75 + .65 * (1 - smooth(0, 1.25, Math.abs(column)));
  const radius = 3.15 + (settleRadius - 3.15) * settle;
  const beam = 1 - smooth(.24 * (1 - settle), radius, Math.abs(row - beamRow));
  const strength = smooth(start, start + 450, ms) * (.96 - .40 * settle);
  const span = (1 - smooth(.95, 3.6, Math.abs(column))) * (1 - .26 * smooth(0, 1, Math.abs(column)));
  // 透过相邻窄缝的余光比主光带更弱。收拢时保留两侧的长尾。
  const spill = 1 - .21 * settle * smooth(0, 1.1, Math.abs(row - beamRow));
  return span * strength * beam * spill;
}

// 固定的逻辑坐标投影到斜向传播轴，实例在屏外回收时不会改变同一文件的相位。
function propagation(x, z) {
  return Math.max(0, Math.min(1, .5 + (.74 * x - .12 * z) / 5));
}

function waveProfile(t) {
  if (t <= 0 || t >= 1) return 0;
  if (t < .72) return Math.sin(Math.PI * t / .72) ** 2;
  return -.125 * Math.sin(Math.PI * (t - .72) / .28) ** 2;
}

function edgeLight(ms) {
  const t = (ms + 70) / 840;
  return t <= 0 || t >= 1 ? 0 : Math.sin(Math.PI * t) ** 2;
}

export function sampleArrayMotion(ms, x, z) {
  const forward = propagation(x, z);
  const rise = ms - FIRST_WAVE.start - forward * FIRST_WAVE.travel;
  const returnEdge = .9 * edgeLight(ms - RETURN_START - (1 - forward) * 650);
  const edge = Math.max(edgeLight(rise), returnEdge);
  if (ms < RETURN_START) {
    return { height: 1.22 * waveProfile(rise / FIRST_WAVE.duration), edge };
  }

  // 回涌的峰顶从近排移向待选排，阵列两侧略有相位差。波形边移边收拢，停下时就是选档的队形。
  const remaining = 1 - smooth(RETURN_START, ARRAY_REST, ms);
  const lift = smooth(RETURN_START, 3_410, ms);
  const skew = .58 * Math.max(-4, Math.min(4, x));
  const crestRow = -(CREST_TRAVEL - skew) * remaining;
  const row = (z - crestRow) / (1 + 2.6 * remaining);
  const column = x / (1 + 3.55 * remaining);
  return { height: lift * selectionLift(row, column), edge };
}

export function sampleIdleMotion(ms, x, z) {
  const half = IDLE_PERIOD / 2;
  const time = ms % IDLE_PERIOD;
  const forward = propagation(x, z);
  const offset = time < half ? forward : 1 - forward;
  const elapsed = time % half - 90 - 870 * offset;
  return { height: .22 * waveProfile(elapsed / 1_480), edge: .24 * edgeLight(elapsed) };
}

// 近排的较陡坡度与远排的长尾叠加，待选列和两侧列保留可辨认的层次。
export function selectionLift(rowDistance, columnDistance = 0) {
  const rowSquared = rowDistance * rowDistance;
  const nearSlope = 1.02 / (1 + .078 * rowSquared);
  const farSlope = .44 / (1 + .008 * rowSquared);
  const columnWeight = 1 / (1 + .42 * columnDistance * columnDistance);
  const peak = .54 * (1 - smooth(0, 1.45, Math.abs(rowDistance))) * (1 - smooth(0, 1, Math.abs(columnDistance)));
  return (nearSlope + farSlope) * columnWeight + peak;
}

// 单次传播：抬升、轻微回落、归零。明确的起止边界避免无限衰减尾巴。
export function selectionWave(elapsed, distance) {
  return .72 * waveProfile((elapsed - Math.min(distance, 12) * 42) / 1400);
}
