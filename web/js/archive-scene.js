// 有限渲染池、无界逻辑序号。屏幕外回收实例，算法身份始终取自 registry。
import { ArchiveNavigation } from './archive-navigation.js';
import { coverFor, DEFAULT_COVER } from './archive-covers.js';
import { PREVIEW_ATLAS, PREVIEW_COLUMNS, PREVIEW_ROWS, PREVIEW_SLOTS, FROST_ATLAS } from './archive-preview-covers.js';
import {
  smooth, selectionWave, selectionLift, sampleUnderlight, sampleArchiveEntry, sampleArchiveExtraction, sampleArchiveReturn,
  sampleArrayMotion, sampleIdleMotion, sampleReadRipple, archiveFrostEdge, ENTRY_OPEN, ENTRY_DURATION, WAVE_DURATION, IDLE_PERIOD,
  EXTRACTION_CONFIRM, EXTRACTION_REVEAL, EXTRACTION_RESOLVE, EXTRACTION_DURATION,
} from './archive-motion.js';
const COLUMN_PITCH = 3.8, ROW_PITCH = .46, THICKNESS = 1.4, ARRAY_HEIGHT = .5, FLOOR_HEIGHT = -1.05;
const WAVE_SETTLE = 380;
const IDLE_FRAME = 1_000 / 24;
const PICK_DRAG_DISTANCE = 12;
const NEAR_SCREW_DISTANCE_SQUARED = 20 ** 2;
const DEGREE = Math.PI / 180;
const CLOSEUP_HEIGHT = 4.60;
// 以目标平面的可见高度缩放切档波，避免整体移镜影响连续切档与拾取。
const switchGain = viewHeight => .28 + .72 * smooth(6.5, 9.4, viewHeight);
const ADDITIONAL_COVERS = 'additional-covers';
const DEFAULT_COVER_BANK = 'default-cover';
const COVER_BANKS = {
  ds: 'data-structure-covers', graph: 'graph-covers', math: 'math-covers',
  sg: 'strings-geometry-covers', extra: ADDITIONAL_COVERS, misc: 'misc-covers',
};
const COVER_PARTS = new Set(['core', 'relief', 'accent', 'glyph']);
const NUMBER_TILE_WIDTH = 112, NUMBER_TILE_HEIGHT = 38;
function coverBank(key) {
  if (key === DEFAULT_COVER) return DEFAULT_COVER_BANK;
  if (key === 'graph-cut-point') return ADDITIONAL_COVERS;
  return COVER_BANKS[key.split('-', 1)[0]];
}

function drawableCoverPart(data) {
  const { position, normal, index } = data ?? {};
  if (!Array.isArray(position) || position.length < 9 || position.length % 3 !== 0
      || !position.every(Number.isFinite) || !Array.isArray(normal) || normal.length !== position.length
      || !normal.every(Number.isFinite)) return false;
  const vertices = position.length / 3;
  if (index !== undefined && (!Array.isArray(index) || !index.every(i => Number.isInteger(i) && i >= 0 && i < vertices))) {
    return false;
  }
  const elements = index ? index.length : vertices;
  if (elements < 3 || elements % 3 !== 0) return false;
  for (let i = 0; i < elements; i += 3) {
    const a = (index?.[i] ?? i) * 3;
    const b = (index?.[i + 1] ?? i + 1) * 3;
    const c = (index?.[i + 2] ?? i + 2) * 3;
    const ux = position[b] - position[a], uy = position[b + 1] - position[a + 1], uz = position[b + 2] - position[a + 2];
    const vx = position[c] - position[a], vy = position[c + 1] - position[a + 1], vz = position[c + 2] - position[a + 2];
    if (Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) > 1e-12) return true;
  }
  return false;
}

function validCover(key, variant) {
  const parts = variant?.parts;
  if (!parts || (key === DEFAULT_COVER && (!parts.relief || !parts.accent))) return false;
  if (!parts.relief && !parts.accent && !parts.glyph) return false;
  return Object.entries(parts).every(([name, data]) =>
    COVER_PARTS.has(name) && drawableCoverPart(data));
}

const modelLoads = new Map();

function loadModel(name) {
  const cached = modelLoads.get(name);
  if (cached) return cached;
  const task = fetch(new URL(`../assets/archive/${name}.json`, import.meta.url))
    .then(response => {
      if (!response.ok) throw new Error(`File geometry unavailable: ${name}`);
      return response.json();
    })
    .catch(error => {
      if (modelLoads.get(name) === task) modelLoads.delete(name);
      throw error;
    });
  modelLoads.set(name, task);
  return task;
}

function constrainedArchiveConnection() {
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  return Boolean(connection?.saveData || /^(slow-2g|2g)$/.test(connection?.effectiveType || ''));
}

const floorIllumination = `
  uniform float archiveFloorLight;
  float floorFalloff(vec2 point) {
    vec2 offset = point / vec2(17.0, 14.0);
    return 1.0 - smoothstep(0.10, 1.13, dot(offset, offset));
  }
`;

function lightFloor(material, floorLight) {
  material.onBeforeCompile = shader => {
    shader.uniforms.archiveFloorLight = floorLight;
    shader.vertexShader = 'varying vec2 vArchiveFloor;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vArchiveFloor = (modelMatrix * vec4(transformed, 1.0)).xz;
    `);
    shader.fragmentShader = 'varying vec2 vArchiveFloor;\n' + floorIllumination +
      shader.fragmentShader.replace('#include <emissivemap_fragment>', `
        #include <emissivemap_fragment>
        totalEmissiveRadiance += vec3(0.44, 0.43, 0.39) * (archiveFloorLight * floorFalloff(vArchiveFloor));
      `);
  };
}

function addUnderlight(material, heroAmount, floorLight) {
  material.onBeforeCompile = shader => {
    shader.uniforms.archiveHeroLight = heroAmount;
    shader.uniforms.archiveFloorLight = floorLight;
    const varyings = `
      varying float vArchiveLight;
      varying float vArchiveHeight;
      varying float vArchiveAcross;
      varying float vArchiveFace;
      varying float vArchiveUp;
      varying vec3 vArchiveWorldPoint;
    `;
    shader.vertexShader = varyings + `
      uniform float archiveHeroLight;
      #ifdef USE_INSTANCING
        attribute float archiveUnderlight;
      #endif
    ` + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vec4 filePoint = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        vArchiveLight = archiveUnderlight;
        filePoint = instanceMatrix * filePoint;
      #else
        vArchiveLight = archiveHeroLight;
      #endif
      vArchiveHeight = position.y;
      vArchiveAcross = position.x;
      vArchiveFace = abs(normal.z);
      vArchiveUp = max(0.0, normal.y);
      vArchiveWorldPoint = (modelMatrix * filePoint).xyz;
    `);
    // 下方的漫射板照亮接缝，光从窄边进入。顶部仅保留很弱的反射。
    shader.fragmentShader = '#define ARCHIVE_LIT\n' + varyings + floorIllumination + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      float fromBelow = 1.0 - smoothstep(-0.84, 0.60, vArchiveHeight);
      float nearSpine = smoothstep(0.48, 1.51, abs(vArchiveAcross));
      float rimSurface = max(1.0 - vArchiveFace, 0.86 * nearSpine);
      float wrapAroundEdge = (1.0 - smoothstep(-0.55, 0.96, vArchiveHeight)) * rimSurface;
      float bevel = vArchiveUp * smoothstep(0.79, 0.98, vArchiveHeight);
      float rim = mix(0.065, 0.26, smoothstep(0.44, 0.88, vArchiveLight)) * bevel;
      float reception = fromBelow * mix(1.20, 0.46, vArchiveFace) + 1.24 * wrapAroundEdge + rim;
      float warmth = min(1.0, vArchiveLight * (0.46 * fromBelow + 1.05 * wrapAroundEdge + 0.26 * bevel));
      diffuseColor.rgb *= mix(vec3(1.0), vec3(1.09, 0.89, 0.59), warmth);
    `).replace('#include <lights_fragment_end>', `
      #include <lights_fragment_end>
      reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(2.75, 1.16, 0.32) * (vArchiveLight * reception);
      float heightFromFloor = vArchiveWorldPoint.y - (${FLOOR_HEIGHT.toFixed(2)});
      float lowerSpill = 1.0 - smoothstep(0.40, 3.55, heightFromFloor);
      float whiteFill = archiveFloorLight * floorFalloff(vArchiveWorldPoint.xz);
      float whiteReception = 1.12 * lowerSpill * mix(0.36, 1.22, rimSurface) + 0.81 * wrapAroundEdge;
      reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1.03, 0.98, 1.0) * (whiteFill * whiteReception);
    `).replace('#include <opaque_fragment>', `
      // 高起的主列在前排投下宽软阴影。用世界坐标连续取样，移档时阴影贴住阵列。
      vec2 point = vArchiveWorldPoint.xz - vec2(0.0, archiveLens.z);
      float crest = 1.0 - smoothstep(0.2, 3.15, abs(point.x - 0.12 * point.y));
      float along = smoothstep(-0.45, 1.55, point.y) * (1.0 - smoothstep(5.6, 11.0, point.y));
      float shadow = (0.41 + 0.31 * crest) * along * archiveLens.y;
      float thickness = smoothstep(-1.53, -0.04, vArchiveAcross) * (1.0 - 0.43 * nearSpine);
      float contact = thickness * smoothstep(-0.40, 0.94, vArchiveHeight) * archiveLens.y;
      float shade = shadow * (0.65 + 0.29 * bevel - 0.36 * wrapAroundEdge) + contact * (.15 + .25 * bevel);
      outgoingLight *= vec3(1.0) - vec3(0.86, 0.94, 1.0) * min(0.78, shade);
      outgoingLight += vec3(.094, .083, .069) * vArchiveFace * contact;
      #include <opaque_fragment>
    `);
  };
}

// 文件的各个部件与地面共用同一取景和显影进度。保留原来的材质钩子与图集程序键。
function applyArchiveAir(material, optics, lens, read) {
  const previous = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + '|archive-air';
  material.onBeforeCompile = (shader, renderer) => {
    previous.call(material, shader, renderer);
    shader.uniforms.archiveOptics = optics;
    shader.uniforms.archiveLens = lens;
    shader.uniforms.archiveRead = read;
    // 按真实中心到焦点的距离连续过渡。切换主档与实例时，图集和亮度不会跳变。
    const range = 'varying vec3 vArchiveRange;\n';
    shader.vertexShader = range + shader.vertexShader.replace('#include <project_vertex>', `
      #include <project_vertex>
      #ifdef USE_INSTANCING
        vec2 center = instanceMatrix[3].xz;
        vArchiveRange = vec3(length(center * vec2(.60, 1.18)), 1.0, instanceMatrix[3].y + position.y);
      #else
        // 地面绕 X 轴转了 90°，局部纵坐标不能作为接收天光的高度。
        float worldHeight = (modelMatrix * vec4(transformed, 1.0)).y;
        vArchiveRange = vec3(length(modelMatrix[3].xz * vec2(.60, 1.18)), 0.0, worldHeight);
      #endif
    `);
    shader.fragmentShader = range + 'uniform vec4 archiveOptics, archiveLens;\nuniform vec3 archiveRead;\n' + shader.fragmentShader.replace('#include <fog_fragment>', `
      #include <fog_fragment>
      // 在输出色域中混合亮底，按镜头深度错开各排。硬件实例和主档案在同一位置得到相同的遮罩。
      float reveal = archiveOptics.x;
      float depth = vFogDepth - archiveOptics.z;
      // 远排的五金和细边与玻璃共同融入雾色，近处让侧面保留暗部。
      float away = smoothstep(0.20, 2.30, vArchiveRange.x);
      float distant = smoothstep(-1.89, 5.15, depth);
      float veil = (0.82 * distant + 0.025 * away) * mix(0.22, 1.0, away);
      float across = gl_FragCoord.x * archiveOptics.y;
      vec3 air = mix(fogColor, vec3(1.0), 0.14 - 0.10 * across);
      // 抬出遮挡的盖板接到天光，墨字保持可辨。近观时交还给封面材质。
      float arrayPart = vArchiveRange.y;
      float sky = 0.68 * smoothstep(1.84, 3.48, vArchiveRange.z) * (1.0 - archiveRead.z * (1.0 - arrayPart));
      #ifdef ARCHIVE_GLASS
        sky *= 1.0 - ink;
      #endif
      veil += (1.0 - veil) * sky;
      #ifdef ARCHIVE_LIT
        // 窄边透出的暖光。高位只在扫动时留下极细的反光，停稳后亮度集中在下半部。
        float spine = smoothstep(1.04, 1.49, abs(vArchiveAcross));
        // 侧视时，靠近底光的窄边透亮，背向光源的上表面承接前排的柔影。
        float sideView = (1.0 - archiveLens.y) * (1.0 - archiveRead.z);
        float upper = smoothstep(-.56, .97, vArchiveHeight);
        float back = smoothstep(-1.47, 1.50, vArchiveAcross);
        float block = mix(.30 + .64 * upper, .55 + .79 * back, vArchiveUp);
        block *= sideView * (1.0 - .91 * (1.0 - upper) * spine);
        gl_FragColor.rgb *= vec3(1.0) - vec3(.133, .164, .186) * block;
        float corner = (1.0 - smoothstep(0.0, .16, abs(vArchiveHeight - .915))) * spine;
        float edgeScatter = (.32 * corner + .48 * (1.0 - upper) * spine) * sideView;
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0, .981, .919), edgeScatter);
        float slit = spine * (1.0 - smoothstep(.23, 1.045, vArchiveHeight));
        float reflection = bevel * mix(.065, .26, archiveLens.w);
        float transmission = vArchiveLight * (slit * 0.49 + reflection);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0, .815, .54), transmission);
        // 亮缝位于真实的下缘，并在相邻两档的上边留下反射。
        float rail = 1.0 - smoothstep(-.990, -.875, vArchiveHeight);
        float adjacent = (1.0 - smoothstep(.45, 1.05, vArchiveRange.x)) * bevel;
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0, .957, .807),
          archiveRead.x * mix(rail, .70 * adjacent, arrayPart));
      #else
        // 侧视时仅保留螺钉的亮面，贴近后再交还金属本色。
        float pin = smoothstep(0.0, 0.6, vArchiveRange.z) * (1.0 - archiveLens.y) * (1.0 - archiveRead.z);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0, .981, .919), .78 * pin);
      #endif
      // 转向最快时在画面外围收一点微反差。中央焦点和编号始终清晰。
      float vertical = 1.0 - gl_FragCoord.y * archiveLens.x;
      float peripheral = smoothstep(.17, .61, length(vec2(across - .44, vertical - .45)));
      veil += (1.0 - veil) * peripheral * archiveLens.w * .17;
      // 回涌时近左侧透光，右下方仍在高列背光处。沿斜向构图保留一片连续的阴影。
      float diagonal = across + 0.32 * (vertical - .51);
      float wall = smoothstep(.23, .61, diagonal) * smoothstep(.20, .64, vertical);
      float fill = (1.0 - smoothstep(.13, .46, diagonal)) * mix(.20, 1.0, away);
      #ifdef ARCHIVE_GLASS
        fill *= 1.0 - ink;
      #endif
      gl_FragColor.rgb *= 1.0 - 0.12 * wall * archiveLens.y;
      veil += (1.0 - veil) * fill * .50 * archiveLens.y;
      veil += (1.0 - veil) * arrayPart * archiveRead.y;
      gl_FragColor.rgb = mix(gl_FragColor.rgb, air, veil);
      if (reveal < 1.0) {
        float delay = 0.23 * smoothstep(0.0, 7.0, abs(depth + 1.35));
        float front = mix(-0.22, 1.49, pow(reveal, 0.57));
        float exposure = smoothstep(-0.21, 0.21, front - across - delay + 0.05);
        vec3 paper = mix(fogColor, vec3(1.0), 0.24 * (1.0 - reveal));
        gl_FragColor.rgb = mix(paper, gl_FragColor.rgb, exposure * smoothstep(0.0, 0.17, reveal));
      }
    `);
  };
}

function frostGlass(material, frost, isHero = false) {
  const lightGlass = material.onBeforeCompile;
  material.customProgramCacheKey = () => isHero ? 'archive-hero-frost' : 'archive-array-frost';
  material.onBeforeCompile = shader => {
    lightGlass(shader);
    Object.assign(shader.uniforms, frost);
    // 图格索引在整个三角面上必须一致，透视插值可能让换行处的索引落入上一行。
    shader.vertexShader = `
      flat varying vec2 vArchiveTiles;
      varying float vArchiveFront;
      #ifdef USE_INSTANCING
        attribute vec2 archiveCoverTiles;
      #else
        uniform vec2 archiveHeroTiles;
      #endif
    ` + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vArchiveFront = normal.z;
      #ifdef USE_INSTANCING
        vArchiveTiles = archiveCoverTiles;
      #else
        vArchiveTiles = archiveHeroTiles;
      #endif
    `);
    shader.fragmentShader = (isHero ? '#define ARCHIVE_HERO_FROST\n' : '') + `
      #define ARCHIVE_GLASS
      flat varying vec2 vArchiveTiles;
      varying float vArchiveFront;
      uniform sampler2D archiveFrostAtlas;
      uniform sampler2D archiveNumberAtlas;
      uniform vec2 archiveFrostGrid;
      uniform vec2 archiveNumberGrid;
      uniform float archiveFrostLine;

      vec2 archiveTileUV(vec2 local, float slot, vec2 grid) {
        vec2 tile = vec2(mod(slot, grid.x), floor(slot / grid.x));
        vec2 uv = (tile + clamp(local, vec2(.008), vec2(.992))) / grid;
        return vec2(uv.x, 1.0 - uv.y);
      }
    ` + shader.fragmentShader.replace('#include <opaque_fragment>', `
      float glassFace = smoothstep(0.80, 0.99, vArchiveFace);
      float scatter = (1.0 - smoothstep(-0.70, 0.83, vArchiveHeight)) * (0.52 + 0.48 * rimSurface);
      outgoingLight += scatter * (vec3(0.28, 0.30, 0.34) * whiteFill
        + vec3(0.79, 0.38, 0.12) * vArchiveLight);
      vec2 faceUV = vec2(vArchiveAcross / 3.0 + .5, .5 - vArchiveHeight / 2.05);
      #ifdef ARCHIVE_HERO_FROST
        float drift = .016 * sin(faceUV.x * 26.0) + .008 * sin(faceUV.x * 57.0 + faceUV.y * 10.0);
        float glassCoverage = smoothstep(archiveFrostLine - .065, archiveFrostLine + .065,
          clamp(faceUV.y, 0.0, 1.0) + drift);
        if (glassCoverage <= 0.0) discard;
      #endif
      float ink = 0.0;
      if (vArchiveFront > .80) {
        // 投影越小，印字与浮雕细线越容易闪动。用纹理足迹衰减对比，保留焦点编号。
        float footprint = length(fwidth(faceUV));
        float fineDetail = 1.0 - smoothstep(.009, .031, footprint);
        float priority = 1.0 - smoothstep(.02, 1.52, vArchiveRange.x);
        float detail = mix(.008 + .032 * fineDetail, 1.0, priority);
        vec4 outline = texture2D(archiveFrostAtlas, archiveTileUV(faceUV, vArchiveTiles.x, archiveFrostGrid));
        outgoingLight *= mix(vec3(1.0), outline.rgb * .76 + .18, outline.a * glassFace * detail);
        vec2 badgeUV = (faceUV - vec2(.085, .073)) / vec2(.342, .114);
        if (all(greaterThan(badgeUV, vec2(0.0))) && all(lessThan(badgeUV, vec2(1.0)))) {
          vec4 badge = texture2D(archiveNumberAtlas, archiveTileUV(badgeUV, vArchiveTiles.y, archiveNumberGrid));
          ink = badge.a * glassFace * detail;
          outgoingLight = mix(outgoingLight, badge.rgb * 1.38, ink);
        }
      }
      #include <opaque_fragment>
      #ifdef ARCHIVE_HERO_FROST
        gl_FragColor.a = glassCoverage;
      #endif
    `);
  };
}

function frostNumberAtlas(T, entries) {
  const columns = PREVIEW_COLUMNS, rows = Math.ceil(entries.length / columns);
  const canvas = document.createElement('canvas');
  canvas.width = columns * NUMBER_TILE_WIDTH;
  canvas.height = rows * NUMBER_TILE_HEIGHT;
  const ctx = canvas.getContext('2d');
  ctx.font = '700 18px Consolas, monospace';
  ctx.textBaseline = 'middle';
  for (const { number, numberTile } of entries) {
    const x = numberTile % columns * NUMBER_TILE_WIDTH;
    const y = Math.floor(numberTile / columns) * NUMBER_TILE_HEIGHT;
    ctx.fillStyle = '#eee7d6';
    ctx.fillRect(x + 1, y + 1, NUMBER_TILE_WIDTH - 2, NUMBER_TILE_HEIGHT - 2);
    ctx.strokeStyle = '#b4a58c';
    ctx.strokeRect(x + 1.5, y + 1.5, NUMBER_TILE_WIDTH - 3, NUMBER_TILE_HEIGHT - 3);
    ctx.fillStyle = '#927a55';
    ctx.fillRect(x + 2, y + 2, 4, NUMBER_TILE_HEIGHT - 4);
    ctx.fillStyle = '#42392e';
    ctx.fillText(number, x + 11, y + NUMBER_TILE_HEIGHT / 2, NUMBER_TILE_WIDTH - 17);
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.minFilter = T.LinearFilter;
  texture.generateMipmaps = false;
  return { texture, grid: new T.Vector2(columns, rows) };
}

function modelGeometry(T, data) {
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(data.position, 3));
  geometry.setAttribute('normal', new T.Float32BufferAttribute(data.normal, 3));
  if (data.index) geometry.setIndex(data.index);
  geometry.computeBoundingSphere();
  return geometry;
}

// 阵列保留螺钉的四角坐标、厚度和金属反光。贴近镜头的独立档案使用原网格。
function arrayScrews(T, geometry, segments) {
  const corners = Array.from({ length: 4 }, () => new T.Box3());
  const point = new T.Vector3();
  const vertices = geometry.getAttribute('position');
  for (let i = 0; i < vertices.count; i++) {
    point.fromBufferAttribute(vertices, i);
    corners[Number(point.x > 0) + 2 * Number(point.y > 0)].expandByPoint(point);
  }
  const cylinder = new T.CylinderGeometry(.8, 1, 1, segments).rotateX(Math.PI / 2);
  const shape = cylinder.toNonIndexed();
  const profile = shape.getAttribute('position');
  const position = [];
  const center = new T.Vector3(), size = new T.Vector3();
  for (const bounds of corners) {
    if (bounds.isEmpty()) continue;
    bounds.getCenter(center);
    bounds.getSize(size);
    for (let i = 0; i < profile.count; i++) {
      position.push(center.x + profile.getX(i) * size.x * .5, center.y + profile.getY(i) * size.y * .5,
        center.z + profile.getZ(i) * size.z);
    }
  }
  cylinder.dispose();
  shape.dispose();
  const result = new T.BufferGeometry();
  result.setAttribute('position', new T.Float32BufferAttribute(position, 3));
  result.computeVertexNormals();
  result.computeBoundingSphere();
  return result;
}

function coverBackgroundPosition(tile) {
  const column = tile % PREVIEW_COLUMNS, row = Math.floor(tile / PREVIEW_COLUMNS);
  return `${100 * column / (PREVIEW_COLUMNS - 1)}% ${100 * row / (PREVIEW_ROWS - 1)}%`;
}

function frontFaceBounds(T, geometry) {
  geometry.computeBoundingBox();
  const frontZ = geometry.boundingBox.max.z;
  const face = new T.Box3();
  const point = new T.Vector3();
  const positions = geometry.getAttribute('position');
  for (let i = 0; i < positions.count; i++) {
    point.fromBufferAttribute(positions, i);
    if (point.z >= frontZ - .00001) face.expandByPoint(point);
  }
  return face;
}

export const archiveFileNumber = (category, index) =>
  `VA-${String(category + 1).padStart(2, '0')}-${String(index + 1).padStart(3, '0')}`;

export class ArchiveScene {
  constructor(host, groups, onSelect, onEntryFrame = () => {}) {
    Object.assign(this, { host, groups, onSelect, onEntryFrame, category: 0, index: 0, cursor: 0, depth: 0,
      waveElapsed: WAVE_DURATION, switchGain: 1, entryElapsed: ENTRY_DURATION, active: false,
      idleArmed: false, idleElapsed: 0, idleWeight: 0, arrayObscured: false, arrayInView: true,
      motionOff: matchMedia('(prefers-reduced-motion: reduce)').matches,
      extracting: false, previewing: false, elapsed: 0, aspect: 1, last: null, frames: 0,
      readRequest: null, returnMotion: null, coverModels: {}, idlePrefetchBanks: new Set(),
      networkConstrained: false });
    this.navigation = new ArchiveNavigation(groups.map(group => group.modules.length));
    this.coverLoads = new Map();
    let numberTile = 0;
    this.coverEntries = groups.map((group, category) => group.modules.map((mod, index) => {
      const key = coverFor(mod.id);
      const coverTile = PREVIEW_SLOTS[key] ?? PREVIEW_SLOTS[DEFAULT_COVER];
      return { key, bank: coverBank(key), coverTile,
        number: archiveFileNumber(category, index), numberTile: numberTile++ };
    }));
    this.frame = this.frame.bind(this);
    this.host.addEventListener('pointerdown', event => this.pressFile(event));
    this.host.addEventListener('pointermove', event => this.moveFile(event));
    this.host.addEventListener('pointerup', event => this.releaseFile(event));
    for (const type of ['pointercancel', 'pointerleave']) {
      this.host.addEventListener(type, event => this.releaseFile(event));
    }
    this.host.addEventListener('click', event => this.pick(event));
    this.host.addEventListener('focusout', () => {
      if (this.fallback && this.webglReady) this.requestFrame();
    });
    this.init();
  }

  init() {
    this.useFallback();
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(this.host);
    this.visibilityObserver = new IntersectionObserver(([entry]) => this.setArrayInView(entry.isIntersecting && entry.intersectionRatio > 0));
    this.visibilityObserver.observe(this.host);
  }

  prepare() {
    if (constrainedArchiveConnection() && !this.webglReady) {
      this.networkConstrained = true;
      this.host.dataset.network = 'constrained';
      this.useFallback();
      return;
    }
    this.networkConstrained = false;
    delete this.host.dataset.network;
    this.ready ??= this.initWebGL();
    this.prefetchSelection();
    if (!this.active) this.showWebGL();
  }

  loadCoverBank(bank) {
    if (!bank || this.coverLoads.has(bank)) return;
    const task = loadModel(bank)
      .then(variants => this.installCoverBatch(bank, variants))
      .catch(() => { this.coverLoads.delete(bank); });
    this.coverLoads.set(bank, task);
  }

  prefetchSelection() {
    if (!this.renderer || this.rendererUnavailable) return;
    const chapter = this.coverEntries[this.category];
    const primary = chapter.find(({ bank }) => bank && bank !== ADDITIONAL_COVERS && bank !== DEFAULT_COVER_BANK)?.bank;
    const selectedBank = chapter[this.index]?.bank;
    this.loadCoverBank(selectedBank);
    if (primary && primary !== selectedBank && !this.idlePrefetchBanks.has(primary)) {
      this.idlePrefetchBanks.add(primary);
      const prefetch = () => {
        this.idlePrefetchBanks.delete(primary);
        this.loadCoverBank(primary);
      };
      if (typeof requestIdleCallback === 'function') requestIdleCallback(prefetch, { timeout: 1_500 });
      else setTimeout(prefetch, 900);
    }
  }

  async initWebGL() {
    try {
      const T = await import('../vendor/three/three.module.min.js');
      this.T = T;
      const renderer = new T.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
      this.renderer = renderer;
      renderer.domElement.addEventListener('webglcontextlost', e => {
        e.preventDefault();
        this.rendererUnavailable = true;
        this.useFallback();
      });
      const base = loadModel('file-model-frosted').catch(() => loadModel('file-model'));
      this.prefetchSelection();
      const model = await base;
      if (this.renderer !== renderer) return;
      this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = T.PCFSoftShadowMap;
      this.renderer.outputColorSpace = T.SRGBColorSpace;
      this.renderer.toneMapping = T.ACESFilmicToneMapping;
      this.renderer.domElement.setAttribute('aria-label', '循环三维文件阵列；可点击文件选择，或使用上一个、下一个按钮');
      this.world = new T.Scene();
      this.world.fog = new T.Fog(0xf1eae0, 21, 52);
      this.warmAir = new T.Color(0xf6f0e5);
      this.clearAir = new T.Color(0xf1eae0);
      this.tint = new T.Color();
      this.camera = new T.PerspectiveCamera(24, 1, .1, 100);
      this.fill = new T.HemisphereLight(0xfffbf3, 0xa8a199, 1.34);
      this.world.add(this.fill);
      const light = new T.DirectionalLight(0xfff3df, 2.38);
      this.key = light;
      light.position.set(-8, 14, 5);
      light.castShadow = true;
      light.shadow.mapSize.set(2048, 2048);
      Object.assign(light.shadow.camera, { left: -23, right: 23, top: 22, bottom: -22, near: .1, far: 65 });
      light.shadow.bias = -.0004;
      light.shadow.normalBias = .025;
      light.shadow.radius = 3;
      this.world.add(light);
      this.floorLight = { value: 0 };
      const floorMaterial = new T.MeshStandardMaterial({ color: 0xe5dfd3, roughness: .86 });
      this.floorMaterial = floorMaterial;
      this.refreshTheme();
      lightFloor(floorMaterial, this.floorLight);
      const ground = new T.Mesh(new T.PlaneGeometry(200, 200), floorMaterial);
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = FLOOR_HEIGHT;
      ground.receiveShadow = true;
      this.world.add(ground);
      this.grid = [];
      for (let col = -4; col <= 4; col++) for (let row = -30; row <= 30; row++) this.grid.push({ col, row });
      this.underlight = new T.InstancedBufferAttribute(new Float32Array(this.grid.length), 1);
      this.underlight.setUsage(T.DynamicDrawUsage);
      this.coverTiles = new T.InstancedBufferAttribute(new Float32Array(this.grid.length * 2).fill(-1), 2);
      this.coverTiles.setUsage(T.DynamicDrawUsage);
      this.heroUnderlight = { value: 0 };
      const outline = new T.TextureLoader().load(FROST_ATLAS, () => this.requestFrame());
      outline.colorSpace = T.SRGBColorSpace;
      outline.minFilter = T.LinearFilter;
      outline.generateMipmaps = false;
      const numbers = frostNumberAtlas(T, this.coverEntries.flat());
      const frost = this.frost = {
        archiveFrostAtlas: { value: outline },
        archiveNumberAtlas: { value: numbers.texture },
        archiveFrostGrid: { value: new T.Vector2(PREVIEW_COLUMNS, PREVIEW_ROWS) },
        archiveNumberGrid: { value: numbers.grid },
        archiveHeroTiles: { value: new T.Vector2() },
        archiveFrostLine: { value: archiveFrostEdge(0) },
      };
      const specs = {
        shell: { color: 0xe2dcd0, metalness: .12, roughness: .35 },
        glass: { color: 0xf0ebe0, roughness: .56 },
        frame: { color: 0xd4cabb, metalness: .14, roughness: .39 },
        core: { color: 0xe2dccc, metalness: .26, roughness: .32 },
        rail: { color: 0xc0a075, metalness: .56, roughness: .27 },
        screw: { color: 0x9c958a, metalness: .45, roughness: .38 },
        relief: { color: 0x8f8673, metalness: .20, roughness: .48 },
        accent: { color: 0x9e8358, metalness: .38, roughness: .36 },
        glyph: { color: 0x686354, metalness: .12, roughness: .49 },
      };
      this.meshes = [];
      this.screws = [];
      this.heroCovers = {};
      const frostGeometry = model.parts.glass ? modelGeometry(T, model.parts.glass)
        : new T.PlaneGeometry(2.94, 1.99).translate(0, 0, .12);
      this.hero = new T.Group();
      this.world.add(this.hero);
      const makeArrayPart = (name, geometry, material) => {
        const mesh = new T.InstancedMesh(geometry, material, this.grid.length);
        mesh.name = name;
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
        mesh.castShadow = name === 'shell';
        mesh.receiveShadow = true;
        mesh.frustumCulled = false;
        this.world.add(mesh);
        return mesh;
      };
      const addPart = (name, geometry) => {
        const material = new T.MeshStandardMaterial(specs[name]);
        const detail = new T.Mesh(geometry, name === 'rail' || name === 'glass' ? material.clone() : material);
        detail.castShadow = name !== 'glass';
        detail.receiveShadow = true;
        this.hero.add(detail);
        if (name === 'frame') this.heroFrame = detail;
        if (name === 'screw') {
          this.screws = [6, 10].map(segments => {
            const mesh = makeArrayPart(name, arrayScrews(T, geometry, segments), material);
            mesh.count = 0;
            return mesh;
          });
          return;
        }
        const mesh = makeArrayPart(name, geometry, material);
        this.meshes.push(mesh);
        if (name === 'shell' || name === 'rail' || name === 'glass' || name === 'frame') {
          geometry.setAttribute('archiveUnderlight', this.underlight);
          addUnderlight(material, this.heroUnderlight, this.floorLight);
        }
        if (name === 'glass') {
          geometry.setAttribute('archiveCoverTiles', this.coverTiles);
          addUnderlight(detail.material, this.heroUnderlight, this.floorLight);
          // 只为抽出的盖板混合羽化边缘。它盖在原封面印字之上，阵列仍由不透明实例批量绘制。
          detail.material.transparent = true;
          detail.material.depthWrite = false;
          detail.renderOrder = 1;
          frostGlass(material, frost);
          frostGlass(detail.material, frost, true);
          this.heroGlass = detail;
        }
        if (name === 'rail') {
          addUnderlight(detail.material, this.heroUnderlight, this.floorLight);
          mesh.setColorAt(0, this.tint.setRGB(1, 1, 1));
          mesh.instanceColor.setUsage(T.DynamicDrawUsage);
          this.rail = mesh;
          this.heroRail = detail;
          this.railColor = material.color.clone();
        }
      };
      for (const [name, data] of Object.entries(model.parts)) {
        if (name !== 'ring' && name !== 'core' && name !== 'glass') addPart(name, modelGeometry(T, data));
      }
      addPart('glass', frostGeometry);
      this.optics = { value: new T.Vector4() };
      this.lens = { value: new T.Vector4() };
      this.readLight = { value: new T.Vector3() };
      const materials = new Set([floorMaterial]);
      for (const part of [...this.hero.children, ...this.meshes, ...this.screws]) materials.add(part.material);
      for (const material of materials) applyArchiveAir(material, this.optics, this.lens, this.readLight);
      this.addCover = (key, variant) => {
        const group = new T.Group();
        group.visible = false;
        for (const [name, data] of Object.entries(variant.parts)) {
          const part = new T.Mesh(modelGeometry(T, data), new T.MeshStandardMaterial(specs[name]));
          part.castShadow = part.receiveShadow = true;
          group.add(part);
        }
        this.hero.add(group);
        this.heroCovers[key] = group;
      };
      this.coverFace = frontFaceBounds(T, frostGeometry);
      this.labelCanvas = document.createElement('canvas');
      this.labelCanvas.width = 1536; this.labelCanvas.height = 1024;
      this.labelTexture = new T.CanvasTexture(this.labelCanvas);
      this.labelTexture.colorSpace = T.SRGBColorSpace;
      // 封面印字沿用原平面布局，放在会退散的磨砂层下方。
      const { min, max } = this.coverFace;
      const label = this.coverLabel = new T.Mesh(new T.PlaneGeometry(max.x - min.x, max.y - min.y),
        new T.MeshBasicMaterial({ map: this.labelTexture, transparent: true, depthWrite: false, toneMapped: false }));
      this.labelMaterial = label.material;
      this.labelMaterial.opacity = 0;
      label.position.set((min.x + max.x) * .5, (min.y + max.y) * .5, max.z - .012);
      this.hero.add(label);
      this.createPreviewCover();
      this.raycaster = new T.Raycaster();
      this.pointer = new T.Vector2();
      this.dummy = new T.Object3D();
      this.target = new T.Vector3();
      this.cameraPosition = new T.Vector3();
      this.webglReady = true;
      this.updateLabel();
      if (!this.rendererLocked) this.showWebGL();
      this.requestFrame();
    } catch (error) {
      console.warn('Archive 3D fallback:', error);
      this.rendererUnavailable = true;
      this.useFallback();
    }
  }

  installCoverBatch(batch, variants) {
    for (const [key, variant] of Object.entries(variants ?? {})) {
      // 圆方树新版在新增批次。图论旧版到达时，当前档仍继续使用对应的新版简图。
      if (coverBank(key) !== batch) continue;
      this.coverModels[key] = variant;
    }
    if (this.readRequest && this.webglReady) {
      const previous = this.heroCover;
      this.refreshCover(this.readRequest);
      if (this.heroCover !== previous) this.requestFrame();
    }
  }

  buildHeroCover(key) {
    const variant = this.coverModels[key];
    if (!variant) return;
    try {
      if (validCover(key, variant)) {
        this.addCover(key, variant);
        return;
      }
    } catch (error) {
      console.warn('Archive cover fallback:', key, error);
    }
    delete this.coverModels[key];
  }

  createPreviewCover() {
    const T = this.T;
    const texture = new T.Texture();
    texture.colorSpace = T.SRGBColorSpace;
    texture.minFilter = T.LinearFilter;
    texture.generateMipmaps = false;
    const plane = new T.Mesh(new T.PlaneGeometry(3, 2.05), new T.MeshBasicMaterial({
      map: texture, alphaTest: .3, toneMapped: false,
    }));
    plane.position.z = .092;
    this.previewPlane = plane;
    this.flatCover = new T.Group();
    this.flatCover.visible = false;
    this.flatCover.add(plane);
    this.hero.add(this.flatCover);
    const image = new Image();
    image.onload = () => {
      texture.image = image;
      texture.needsUpdate = true;
      if (this.readRequest) this.refreshCover(this.readRequest);
      this.requestFrame();
    };
    image.src = PREVIEW_ATLAS;
  }

  showWebGL({ drawNow = true } = {}) {
    if (!this.webglReady || !this.renderer || !this.fallback || this.pressedHit || this.releasedHit
      || this.host.contains(this.host.ownerDocument.activeElement)) return;
    this.fallback = false;
    this.resize();
    if (drawNow && this.active && this.sized) {
      this.drawWebGL(this.entryPose(), sampleArchiveExtraction(0));
    }
    this.host.dataset.renderer = 'webgl';
    this.host.dataset.instances = String(this.grid.length);
    this.host.replaceChildren(this.renderer.domElement);
  }

  updateLabel() {
    this.refreshCover(this.readRequest);
    if (!this.labelCanvas) return;
    const ctx = this.labelCanvas.getContext('2d');
    ctx.clearRect(0, 0, 1536, 1024);
    ctx.fillStyle = '#4c4b43';
    ctx.font = '600 24px "Segoe UI", "Microsoft YaHei", sans-serif';
    ctx.fillText('VISIBLE ALGO', 95, 118);
    ctx.font = '15px Consolas, monospace';
    ctx.fillText('RESEARCH ARCHIVE / INTERNAL DATABASE', 95, 145);
    ctx.fillStyle = '#8e7958'; ctx.fillRect(95, 175, 55, 5);
    const mod = this.groups[this.category].modules[this.index];
    ctx.font = '600 34px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#35332c'; ctx.fillText(mod.name, 95, 863, 1290);
    ctx.font = '21px Consolas, monospace';
    ctx.fillText(this.coverEntries[this.category][this.index].number, 95, 908);
    ctx.font = '17px Consolas, monospace';
    ctx.textAlign = 'right'; ctx.fillText('ALGORITHM / VERIFIED', 1435, 908); ctx.textAlign = 'left';
    ctx.strokeStyle = '#959084';ctx.lineWidth = 1;
    ctx.beginPath();ctx.moveTo(95, 805);ctx.lineTo(1435,805);ctx.stroke();
    for (let i = 0; i < 48; i++) ctx.fillRect(1250 + i * 3, 95, i % 3 ? 1 : 2, 32);
    this.labelTexture.needsUpdate = true;
  }

  refreshCover(request) {
    const id = this.groups[this.category].modules[this.index].id;
    if (request !== this.readRequest || this.returnMotion || (request && request.id !== id)) return;
    const { key, coverTile, numberTile } = this.coverEntries[this.category][this.index];
    this.host.dataset.cover = key;
    this.frost?.archiveHeroTiles.value.set(coverTile, numberTile);
    if (request && this.webglReady && !this.heroCovers[key]) {
      this.buildHeroCover(key);
    }
    let group = request ? this.heroCovers?.[key] : null;
    if (request && !group && this.previewPlane?.material.map.image) {
      this.showPreviewTile(coverTile);
      group = this.flatCover;
    }
    if (group === this.heroCover) return;
    if (this.heroCover) this.heroCover.visible = false;
    this.heroCover = group;
    if (group) group.visible = true;
  }

  showPreviewTile(tile) {
    if (this.previewTile === tile) return;
    this.previewTile = tile;
    const column = tile % PREVIEW_COLUMNS, row = Math.floor(tile / PREVIEW_COLUMNS);
    const u = column / PREVIEW_COLUMNS, v = 1 - row / PREVIEW_ROWS;
    const uv = this.previewPlane.geometry.getAttribute('uv');
    uv.setXY(0, u, v);
    uv.setXY(1, u + 1 / PREVIEW_COLUMNS, v);
    uv.setXY(2, u, v - 1 / PREVIEW_ROWS);
    uv.setXY(3, u + 1 / PREVIEW_COLUMNS, v - 1 / PREVIEW_ROWS);
    uv.needsUpdate = true;
  }

  select(category, index, travel, columnTravel) {
    this.cancelExtraction();
    const changed = category !== this.category || index !== this.index || travel || columnTravel;
    if (changed && this.active) this.interruptWaves();
    this.navigation.select(category, index, travel, columnTravel);
    this.cursor = this.navigation.cursors[category];
    this.category = category;
    this.index = index;
    this.waveElapsed = changed && this.active && !this.motionOff ? 0 : WAVE_DURATION;
    if (this.motionOff || !this.active) this.navigation.snap();
    this.updateLabel();
    this.host.dataset.selected = this.groups[category].modules[index].id;
    this.host.dataset.cursor = String(this.cursor);
    this.host.dataset.column = String(this.navigation.column);
    this.prefetchSelection();
    this.requestFrame();
  }

  resize() {
    const { width, height } = this.host.getBoundingClientRect();
    if (!width || !height) return;
    this.resized = true;
    this.stacked = getComputedStyle(this.host).getPropertyValue('--archive-stacked').trim() === '1';
    if (this.fallback) {
      // 峰顶上缘高于原点约 225px，再为缩放后的切档波和确认抬动留出空间。
      const scale = Math.min(1, height / 345);
      const space = this.stacked ? 12 - height * .52 : 22 - height * .48;
      const shift = Math.max(0, 245 * scale + space);
      this.switchGain = switchGain(height / (70 * scale));
      this.host.style.setProperty('--fallback-fit', scale.toFixed(4));
      this.host.style.setProperty('--fallback-shift', shift + 'px');
      this.host.style.setProperty('--fallback-fit-max', String(height / 180));
      this.requestFrame();
      return;
    }
    if (!this.renderer) return;
    this.renderer.setSize(width, height);
    this.viewportWidth = width;
    this.sized = true;
    this.aspect = width / height;
    this.framing = this.stacked ? .73 + .27 * smooth(1, 2, this.aspect) : 1;
    this.switchGain = switchGain(sampleArchiveEntry(ENTRY_DURATION).camera.width * this.framing / this.aspect);
    this.drawnHero = null;
    this.requestFrame();
  }

  // 预览提示指向已绘出的盖板右上角。窄屏的说明在画布下方，无需延长线。
  previewCorner() {
    if (this.stacked) return null;
    if (this.fallback) return this.host.querySelector('.fallback-file.selected')?.getBoundingClientRect();
    if (!this.drawnHero) return null;
    const { geometry, matrixWorld } = this.heroFrame ?? this.heroGlass;
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    const corner = geometry.boundingBox.max.clone().applyMatrix4(matrixWorld).project(this.camera);
    const view = this.host.getBoundingClientRect();
    return { right: view.left + view.width * (1 + corner.x) / 2, top: view.top + view.height * (1 - corner.y) / 2 };
  }

  refreshTheme() {
    if (!this.renderer || !this.floorMaterial) return;
    const document = this.host.ownerDocument;
    const styles = document.defaultView.getComputedStyle(this.host);
    let sampler;
    for (const [color, token] of [
      [this.floorMaterial.color, '--archive-floor'],
      [this.clearAir, '--archive-fog'],
      [this.warmAir, '--archive-fog-lit'],
    ]) {
      const value = styles.getPropertyValue(token).trim();
      if (!value) continue;
      if (/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value)) {
        color.setStyle(value);
        continue;
      }
      // 让浏览器将新版 CSS 颜色语法转换到 Three.js 使用的 sRGB。
      if (!sampler) {
        const pixel = document.createElement('canvas');
        pixel.width = pixel.height = 1;
        sampler = pixel.getContext('2d', { willReadFrequently: true });
      }
      if (!sampler) continue;
      sampler.clearRect(0, 0, 1, 1);
      sampler.fillStyle = 'transparent';
      sampler.fillStyle = value;
      sampler.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = sampler.getImageData(0, 0, 1, 1).data;
      if (a) color.setRGB(r / 255, g / 255, b / 255, this.T.SRGBColorSpace);
    }
    this.lastReveal = undefined;
    if (this.webglReady) this.requestFrame();
  }

  setActive(active) {
    if (active === this.active) return;
    this.active = active;
    this.last = null;
    if (active) this.requestFrame();
    else {
      cancelAnimationFrame(this.raf);
      this.raf = null;
      this.pressedHit = this.releasedHit = null;
      this.host.dataset.motion = 'paused';
    }
  }

  get entering() { return this.entryElapsed < ENTRY_DURATION; }
  get canSelect() { return this.entryElapsed >= ENTRY_OPEN; }
  get canPick() { return this.active && this.canSelect && !this.readRequest && !this.arrayObscured; }

  queueFrame() {
    if (this.active && !this.raf) this.raf = requestAnimationFrame(this.frame);
  }

  requestFrame() {
    this.dirty = true;
    this.queueFrame();
  }

  setArrayObscured(value) {
    if (value === this.arrayObscured) return;
    this.arrayObscured = value;
    if (value) this.interruptWaves();
    this.requestFrame();
  }

  setArrayInView(value) {
    if (value === this.arrayInView) return;
    this.arrayInView = value;
    if (value) this.requestFrame();
  }

  setMotionOff(value) {
    this.motionOff = value;
    if (value && this.returnMotion) {
      this.completeReturn();
    } else if (value && this.extracting) {
      this.navigation.snap();
      this.elapsed = EXTRACTION_DURATION;
      this.setPhase('closeup');
      this.completeExtraction();
    }
    this.requestFrame();
  }

  interruptWaves() {
    if (!this.canSelect) return;
    this.rendererLocked = true;
    if (this.entering && this.interruptedAt == null) {
      this.entrySettle = { at: this.entryElapsed, elapsed: 0 };
      this.interruptedAt = this.entryElapsed;
    }
    this.idleWeight = 0;
  }

  setPhase(phase) {
    if (this.host.dataset.phase === phase) return;
    this.host.dataset.phase = phase;
    this.host.dispatchEvent(new CustomEvent('archivephasechange', { detail: phase }));
  }

  enter(elapsed = 0, now = null) {
    this.showWebGL();
    this.rendererLocked = true;
    this.cancelExtraction();
    this.navigation.snap();
    this.waveElapsed = WAVE_DURATION;
    this.entryElapsed = this.motionOff ? ENTRY_DURATION : Math.min(ENTRY_DURATION, elapsed);
    this.entryPending = true;
    this.entryOrigin = { column: this.navigation.column, rows: [...this.navigation.cursors] };
    this.entrySettle = null;
    this.interruptedAt = null;
    this.idleElapsed = this.idleWeight = 0;
    this.idleArmed = !this.motionOff;
    this.pressedHit = this.releasedHit = null;
    this.last = now;
    this.setPhase(this.canSelect ? 'array' : 'enter');
    this.requestFrame();
  }

  skipEntry({ lockRenderer = true } = {}) {
    if (!this.rendererLocked) this.showWebGL();
    this.rendererLocked ||= lockRenderer;
    this.entryElapsed = ENTRY_DURATION;
    this.interruptedAt = null;
    this.entryPending = false;
    this.entrySettle = null;
    this.idleArmed = false;
    this.idleElapsed = this.idleWeight = 0;
    this.waveElapsed = WAVE_DURATION;
    this.navigation.snap();
    this.pressedHit = this.releasedHit = null;
    if (this.fallback) this.drawFallback(this.entryPose(), this.extractionPose());
    this.setPhase('array');
    this.requestFrame();
  }

  async extract(request = { id: this.groups[this.category].modules[this.index].id }) {
    if (!this.canPick || request.id !== this.groups[this.category].modules[this.index].id) return false;
    this.interruptWaves();
    this.readRequest = request;
    this.prefetchSelection();
    this.refreshCover(request);
    this.last = null;
    if (this.motionOff) {
      this.navigation.snap();
      this.previewing = true;
      this.elapsed = EXTRACTION_DURATION;
      this.setPhase('closeup');
      this.requestFrame();
      return true;
    }
    this.extracting = true;
    this.elapsed = 0;
    this.setPhase('confirm');
    this.requestFrame();
    return new Promise(resolve => { this.onExtracted = resolve; });
  }

  cancelExtraction() {
    if (!this.readRequest) return;
    this.onExtracted?.(false);
    this.onExtracted = null;
    const resolveReturn = this.returnMotion?.resolve;
    this.resetRead();
    resolveReturn?.(false);
  }

  returnExtraction() {
    if (!this.readRequest || this.returnMotion) return Promise.resolve(false);
    const from = this.extractionPose();
    this.onExtracted?.(false);
    this.onExtracted = null;
    this.extracting = this.previewing = false;
    if (this.motionOff) {
      this.resetRead();
      return Promise.resolve(true);
    }
    this.last = null;
    return new Promise(resolve => {
      const duration = 260 + 740 * Math.max(from.lift * .42, from.close);
      this.returnMotion = { from, elapsed: 0, duration, resolve };
      this.setPhase('returning');
      this.requestFrame();
    });
  }

  extractionPose() {
    const returning = this.returnMotion;
    return returning ? sampleArchiveReturn(returning.from, returning.elapsed, returning.duration)
      : sampleArchiveExtraction(this.elapsed);
  }

  resetRead() {
    this.readRequest = this.returnMotion = null;
    this.extracting = this.previewing = false;
    this.elapsed = 0;
    this.refreshCover(null);
    this.setPhase(this.canSelect ? 'array' : 'enter');
    this.requestFrame();
  }

  completeReturn() {
    const resolve = this.returnMotion.resolve;
    this.resetRead();
    resolve(true);
  }

  completeExtraction() {
    const resolve = this.onExtracted;
    this.onExtracted = null;
    this.extracting = false;
    this.previewing = true;
    resolve?.(true);
  }

  hitAt(event) {
    if (this.fallback) return this.fallbackHits.get(event.target.closest?.('.fallback-file'));
    if (!this.drawnHero) return null;
    const rect = this.host.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    this.pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const bodies = this.meshes.filter(part => part.name === 'shell' || part.name === 'glass' || part.name === 'frame');
    if (!bodies.length) return null;
    const hit = this.raycaster.intersectObjects([...bodies, ...this.hero.children.filter(part => part.visible)], true)[0];
    if (!hit) return null;
    return hit.instanceId === undefined ? this.drawnHero : this.grid[hit.instanceId]?.rendered;
  }

  pressFile(event) {
    if (!this.canPick || event.button !== 0 || event.isPrimary === false) return;
    this.releasedHit = null;
    const slot = this.hitAt(event);
    this.pressedHit = slot ? { slot, id: event.pointerId, x: event.clientX, y: event.clientY, dragged: false } : null;
  }

  moveFile(event) {
    const hit = this.pressedHit;
    if (hit && hit.id === event.pointerId && Math.hypot(event.clientX - hit.x, event.clientY - hit.y) >= PICK_DRAG_DISTANCE) {
      hit.dragged = true;
    }
  }

  releaseFile(event) {
    const hit = this.pressedHit;
    if (!hit || hit.id !== event.pointerId) return;
    this.moveFile(event);
    this.pressedHit = null;
    if (event.type === 'pointerup' && !hit.dragged) {
      this.releasedHit = { ...hit, time: event.timeStamp };
    }
    this.last = null;
    this.requestFrame();
  }

  pick(event) {
    if (!this.canPick) return;
    const hit = this.releasedHit;
    this.releasedHit = null;
    if (hit && this.fallback && this.webglReady) this.requestFrame();
    const locked = hit && (event.pointerId == null || event.pointerId === hit.id)
      && event.timeStamp >= hit.time && event.timeStamp - hit.time < 600;
    const slot = event.detail === 0 ? this.hitAt(event) : locked ? hit.slot : null;
    if (!slot) return;
    const { column, category, logicalRow, index } = slot;
    const rowTravel = logicalRow - this.navigation.cursors[category];
    const columnTravel = column - this.navigation.column;
    this.interruptWaves();
    this.onSelect(category, index, rowTravel, columnTravel);
  }

  entryPose() {
    return sampleArchiveEntry(this.entryElapsed, this.interruptedAt);
  }

  filePose(column, category, logicalRow, lightScale = 0, extraction) {
    // 隆起中心跟随实际移动位置，使旧选择回落、新选择升起保持连续。
    const columnDistance = column - this.navigation.columnPosition;
    const rowDistance = logicalRow - this.navigation.depths[category];
    const distance = Math.hypot(columnDistance * 2.4, rowDistance);
    const focus = selectionLift(rowDistance, columnDistance);
    const settle = this.entrySettle;
    const blend = settle ? smooth(0, WAVE_SETTLE, settle.elapsed) : 1;
    const lightTime = this.interruptedAt == null ? this.entryElapsed : ENTRY_DURATION;
    let warm = lightScale * sampleUnderlight(lightTime, columnDistance, rowDistance);
    if (settle) {
      // 按下时留下的那束光在原位退去，新光跟随文件的实际位置，无需再次扫过整列。
      const oldWarm = sampleUnderlight(settle.at, column - this.entryOrigin.column, logicalRow - this.entryOrigin.rows[category]);
      warm = (1 - blend) * lightScale * oldWarm + blend * warm;
    }
    if (this.motionOff) return { height: focus, edge: 0, warm };
    const ripple = extraction?.rippleWeight
      ? extraction.rippleWeight * sampleReadRipple(extraction.rippleAge, Math.hypot((column - this.navigation.column) * 2.4, logicalRow - this.navigation.cursors[category]))
      : 0;
    const switchLift = this.switchGain * selectionWave(this.waveElapsed, distance) + ripple;
    if (this.idleWeight) {
      const idle = sampleIdleMotion(this.idleElapsed, columnDistance, rowDistance);
      return { height: focus + switchLift + idle.height * this.idleWeight, edge: idle.edge * this.idleWeight, warm };
    }
    if (!settle && (!this.entering || this.interruptedAt != null)) return { height: focus + switchLift, edge: 0, warm };
    const x = column - this.entryOrigin.column;
    const z = logicalRow - this.entryOrigin.rows[category];
    const wave = sampleArrayMotion(settle?.at ?? this.entryElapsed, x, z);
    const weight = settle ? 1 - blend : 1;
    return { height: wave.height * weight + focus * (1 - weight) + switchLift, edge: wave.edge * weight, warm };
  }

  fileHeight(column, category, logicalRow) {
    return this.filePose(column, category, logicalRow).height;
  }

  get busy() {
    return this.extracting || Boolean(this.returnMotion) || (!this.motionOff && (
      this.entering || this.entrySettle || this.navigation.moving || this.waveElapsed < WAVE_DURATION
    ));
  }

  get canIdle() {
    return this.idleArmed && this.arrayInView && !this.motionOff && !this.busy
      && !this.entryPending && !this.readRequest && !this.arrayObscured && !this.pressedHit;
  }

  phase() {
    if (!this.canSelect) return 'enter';
    if (this.returnMotion) return 'returning';
    if (this.previewing || (this.extracting && this.elapsed >= EXTRACTION_DURATION)) return 'closeup';
    if (this.extracting) {
      if (this.elapsed < EXTRACTION_CONFIRM) return 'confirm';
      if (this.elapsed < EXTRACTION_REVEAL) return 'lift';
      if (this.elapsed < EXTRACTION_RESOLVE) return 'reveal';
      return 'resolve';
    }
    return this.waveElapsed < WAVE_DURATION || this.navigation.moving ? 'switch' : 'array';
  }

  frame(now) {
    this.raf = null;
    if (!this.active) return;
    const dt = this.last === null ? 0 : Math.max(0, now - this.last);
    const idle = this.canIdle;
    if (!this.dirty && !this.busy) {
      if (!idle) {
        this.last = null;
        this.host.dataset.motion = 'idle';
        return;
      }
      if (this.last !== null && dt < IDLE_FRAME) {
        this.queueFrame();
        return;
      }
    }
    const publishEntry = this.entering || this.entryPending;
    this.dirty = false;
    this.last = now;
    if (this.motionOff) {
      this.entryElapsed = ENTRY_DURATION;
      this.waveElapsed = WAVE_DURATION;
      this.entrySettle = null;
    } else {
      this.entryElapsed = Math.min(ENTRY_DURATION, this.entryElapsed + dt);
      this.waveElapsed = Math.min(WAVE_DURATION, this.waveElapsed + dt);
      if (this.entrySettle) {
        this.entrySettle.elapsed += dt;
        if (this.entrySettle.elapsed >= WAVE_SETTLE) this.entrySettle = null;
      }
    }
    if (idle) this.idleElapsed = (this.idleElapsed + dt) % IDLE_PERIOD;
    this.idleWeight = idle ? Math.min(1, this.idleWeight + dt / 340) : 0;
    const blend = this.motionOff ? 1 : 1 - Math.exp(-dt / 250);
    this.navigation.advance(blend);
    if (!this.navigation.moving) this.navigation.snap();
    this.depth = this.navigation.depths[this.category];
    this.host.dataset.columnPosition = this.navigation.columnPosition.toFixed(3);
    if (this.extracting) this.elapsed = Math.min(EXTRACTION_DURATION, this.elapsed + dt);
    if (this.returnMotion) this.returnMotion.elapsed += dt;
    const extraction = this.extractionPose();
    const { close } = extraction;
    const presentation = this.entryPose();
    this.host.style.setProperty('--archive-halo', (presentation.halo * (1 - close * .64)).toFixed(3));
    this.host.style.setProperty('--archive-motion', presentation.motion.toFixed(3));
    this.host.style.setProperty('--archive-focus', (1 - close).toFixed(3));
    if (this.fallback && this.webglReady && !this.busy && !this.readRequest && this.arrayInView && !this.arrayObscured) {
      this.showWebGL({ drawNow: false });
    }
    if (!this.fallback && this.renderer) this.drawWebGL(presentation, extraction);
    else this.drawFallback(presentation, extraction);
    this.host.dataset.frames = String(++this.frames);
    this.setPhase(this.phase());
    if (publishEntry || this.resized) {
      this.entryPending = false;
      this.onEntryFrame(presentation, this.resized);
      this.resized = false;
    }
    if (this.extracting && this.elapsed >= EXTRACTION_DURATION) this.completeExtraction();
    if (this.returnMotion && this.returnMotion.elapsed >= this.returnMotion.duration) this.completeReturn();
    const moving = this.busy;
    this.host.dataset.motion = moving ? 'running' : this.canIdle ? 'drifting' : 'idle';
    if (moving || this.canIdle) this.queueFrame();
    else this.last = null;
  }

  primeEntry() {
    if (!this.fallback && this.renderer && this.sized && !this.drawnHero) {
      this.drawWebGL(sampleArchiveEntry(0), sampleArchiveExtraction(0));
    }
  }

  drawWebGL(presentation, extraction) {
    const { lift, close, frostReveal, labelOpacity, straighten, confirmLift, confirmGlow } = extraction;
    const entry = presentation.camera;
    const lightScale = 1 - close * .90;
    const columnPitch = COLUMN_PITCH * presentation.columnScale;
    this.optics.value.set(presentation.reveal, 1 / this.renderer.domElement.width, entry.distance, close);
    this.lens.value.set(1 / this.renderer.domElement.height, presentation.shadow * (1 - close),
      -presentation.crestRow * ROW_PITCH, presentation.motion);
    this.readLight.value.set(extraction.slit, extraction.retreat, lift);
    this.floorLight.value = presentation.floorLight * lightScale;
    if (this.lastReveal !== presentation.reveal) {
      this.world.fog.color.copy(this.warmAir).lerp(this.clearAir, presentation.reveal);
      this.renderer.setClearColor(this.world.fog.color);
      this.lastReveal = presentation.reveal;
    }
    this.world.fog.near = entry.distance - .5 - 6 * close;
    this.world.fog.far = entry.distance + 29;
    this.renderer.toneMappingExposure = 1.02 + .045 * presentation.reveal + .22 * close;
    this.fill.intensity = 1.34 + .89 * close;
    this.key.intensity = 2.38 + .64 * close;
    const heroX = (this.navigation.column - this.navigation.columnPosition) * columnPitch;
    const heroZ = -(this.cursor - this.depth) * ROW_PITCH;
    const heroPose = this.filePose(this.navigation.column, this.category, this.cursor, lightScale, extraction);
    const heroY = ARRAY_HEIGHT + heroPose.height * (1 - lift) + lift * CLOSEUP_HEIGHT + .14 * confirmLift;
    const yaw = entry.yaw * DEGREE;
    const pitch = entry.pitch * DEGREE;
    // 在相机目标平面上留出峰顶投影（含待机波约 3.4 单位）和上下留白。
    // 竖屏收窄横向视野，矮横屏先限制放大倍数，再上移取景中心。射线拾取沿用同一投影。
    const arrayWidth = Math.max(entry.width * this.framing, 4.65 * this.aspect);
    const headroom = Math.max(0, 3.42 - .455 * arrayWidth / this.aspect);
    const offset = arrayWidth * entry.offset * (this.stacked ? .44 : 1);
    const follow = this.stacked ? 2.32 : 2.88;
    this.target.set(offset * Math.cos(yaw), entry.height + lift * follow + headroom, -offset * Math.sin(yaw) - .22);
    const horizontal = entry.distance * Math.cos(pitch);
    this.cameraPosition.set(
      this.target.x + horizontal * Math.sin(yaw),
      this.target.y + entry.distance * Math.sin(pitch),
      this.target.z + horizontal * Math.cos(yaw),
    );
    // 窄桌面向右多留出简介空间。横幅下的画布扩展部分不计入特写的可见高度。
    const side = this.stacked ? 0 : .55 + .31 * (1 - smooth(920, 1_200, this.viewportWidth));
    this.target.lerp(this.dummy.position.set(heroX + side, heroY - (this.stacked ? 0 : .21), heroZ), close);
    this.cameraPosition.lerp(this.dummy.position.set(
      heroX - 2.6 * (1 - straighten) + .32 * straighten,
      heroY + 1.42 - .72 * straighten, heroZ + 6.5,
    ), close);
    // 螺钉沿用固定实例池，每帧按镜头距离写入各自的一组。
    const [farScrews, nearScrews] = this.screws;
    for (const mesh of this.screws) mesh.count = 0;
    let tilesChanged = false;
    for (let i = 0; i < this.grid.length; i++) {
      const { col, row } = this.grid[i];
      const slot = this.navigation.slot(col, row);
      this.grid[i].rendered = slot;
      const logical = slot.logicalRow;
      const isHero = slot.column === this.navigation.column && logical === this.cursor;
      const { height, edge, warm } = this.filePose(slot.column, slot.category, logical, lightScale, extraction);
      this.dummy.position.set(slot.x * columnPitch, ARRAY_HEIGHT + height, -slot.z * ROW_PITCH);
      this.dummy.rotation.set(0, 0, 0);
      if (isHero) this.dummy.scale.setScalar(0);
      else this.dummy.scale.set(1, 1, THICKNESS);
      this.dummy.updateMatrix();
      for (const mesh of this.meshes) mesh.setMatrixAt(i, this.dummy.matrix);
      if (!isHero && farScrews) {
        const near = this.dummy.position.distanceToSquared(this.cameraPosition) < NEAR_SCREW_DISTANCE_SQUARED;
        const screws = near ? nearScrews : farScrews;
        screws.setMatrixAt(screws.count++, this.dummy.matrix);
      }
      this.underlight.setX(i, warm);
      this.rail.setColorAt(i, this.edgeTint(edge));
      const { coverTile, numberTile } = this.coverEntries[slot.category][slot.index];
      if (this.coverTiles.getY(i) !== numberTile) {
        this.coverTiles.setXY(i, coverTile, numberTile);
        tilesChanged = true;
      }
    }
    for (const mesh of this.meshes) mesh.instanceMatrix.needsUpdate = true;
    for (const mesh of this.screws) {
      if (mesh.count) mesh.instanceMatrix.needsUpdate = true;
    }
    this.underlight.needsUpdate = true;
    this.rail.instanceColor.needsUpdate = true;
    if (tilesChanged) this.coverTiles.needsUpdate = true;
    this.hero.position.set(heroX, heroY, heroZ);
    this.heroUnderlight.value = heroPose.warm + .22 * confirmGlow;
    this.heroRail.material.color.copy(this.railColor).multiply(this.edgeTint(heroPose.edge + 1.1 * confirmGlow));
    this.hero.scale.set(1, 1, THICKNESS);
    this.hero.rotation.set(-.025 * close, .03 * straighten, 0);
    this.frost.archiveFrostLine.value = archiveFrostEdge(frostReveal);
    this.heroGlass.visible = frostReveal < 1;
    if (this.heroCover) this.heroCover.visible = frostReveal > 0;
    this.coverLabel.visible = frostReveal > 0 && labelOpacity > 0;
    this.labelMaterial.opacity = labelOpacity;
    // 用目标平面上的横向取景宽度换算视角，让前后的文件保留透视差。
    const closeWidth = this.stacked ? Math.max(4.5, 2.85 * this.aspect) : Math.max(5.52, 3.64 * this.aspect);
    const width = arrayWidth * (1 - close) + closeWidth * close;
    this.camera.aspect = this.aspect;
    this.camera.fov = 2 * Math.atan(width / (2 * this.aspect * this.cameraPosition.distanceTo(this.target))) / DEGREE;
    this.camera.updateProjectionMatrix();
    this.camera.position.copy(this.cameraPosition);
    this.camera.lookAt(this.target);
    this.renderer.render(this.world, this.camera);
    this.drawnHero = { column: this.navigation.column, category: this.category, index: this.index, logicalRow: this.cursor };
  }

  edgeTint(edge) {
    return this.tint.setRGB(1 + .34 * edge, 1 + .16 * edge, 1 - .12 * edge);
  }

  // WebGL unavailable or lost: keep selection, looping and algorithm access usable.
  useFallback() {
    this.webglReady = false;
    this.drawnHero = null;
    this.host.dataset.renderer = 'css';
    delete this.host.dataset.instances;
    this.renderer?.dispose();
    this.renderer = null;
    if (this.fallback && this.fallbackCards) return;
    this.fallback = true;
    const field = document.createElement('div'); field.className = 'array-fallback';
    field.style.setProperty('--preview-atlas', `url("${PREVIEW_ATLAS}")`);
    field.style.setProperty('--frost-atlas', `url("${FROST_ATLAS}")`);
    field.style.setProperty('--preview-size', `${PREVIEW_COLUMNS * 100}% ${PREVIEW_ROWS * 100}%`);
    this.fallbackCards = [];
    this.fallbackHits = new WeakMap();
    for (let col = -4; col <= 4; col++) for (let row = -10; row <= 10; row++) {
      const button = document.createElement('button');
      button.className = 'fallback-file';button.type = 'button';
      button.innerHTML = `<span class="fallback-art" aria-hidden="true"></span><span class="fallback-name"></span>
        <span class="fallback-frost" aria-hidden="true"><span class="fallback-frost-art"></span><span class="fallback-index"></span></span>`;
      field.append(button);
      const [art, name, frost] = button.children;
      const [outline, badge] = frost.children;
      this.fallbackCards.push({ button, col, row, art, name, outline, badge });
    }
    this.drawFallback(this.entryPose(), this.extractionPose());
    this.host.replaceChildren(field);
    this.resize();
    this.requestFrame();
  }

  drawFallback(presentation, extraction) {
    const { lift, close, straighten, confirmLift, confirmGlow, labelOpacity, frostReveal } = extraction;
    const { camera } = presentation;
    const light = 1 - close * .90;
    this.updateFallback(light, extraction);
    this.host.style.setProperty('--fallback-lift', `${-(lift * 150 * (1 - smooth(0, .74, close)) + confirmLift * 9)}px`);
    this.host.style.setProperty('--archive-slit', extraction.slit.toFixed(4));
    this.host.style.setProperty('--archive-retreat', extraction.retreat.toFixed(4));
    this.host.style.setProperty('--archive-separation', lift.toFixed(4));
    this.host.style.setProperty('--fallback-close', close.toFixed(4));
    this.host.style.setProperty('--fallback-zoom', String(12.1 / camera.width * (1 + close * .8)));
    this.host.style.setProperty('--fallback-yaw', `${-camera.yaw * (1 - close) + 19 * close * (1 - straighten)}deg`);
    this.host.style.setProperty('--fallback-tilt', `${-camera.pitch * (1 - close) - 7 * close * (1 - straighten)}deg`);
    this.host.style.setProperty('--fallback-label', labelOpacity.toFixed(3));
    this.host.style.setProperty('--fallback-confirm', confirmGlow.toFixed(3));
    this.host.style.setProperty('--fallback-frost-edge', `${(100 * archiveFrostEdge(frostReveal)).toFixed(3)}%`);
    this.host.style.setProperty('--archive-column-scale', presentation.columnScale.toFixed(4));
    this.host.style.setProperty('--archive-floor-light', (presentation.floorLight * light).toFixed(3));
  }

  updateFallback(lightScale = 1, extraction = this.extractionPose()) {
    const { lift } = extraction;
    for (const card of this.fallbackCards || []) {
      const { button, col, row, art, name, outline, badge } = card;
      const slot = this.navigation.slot(col, row);
      const selected = slot.column === this.navigation.column && slot.logicalRow === this.cursor;
      const mod = this.groups[slot.category].modules[slot.index];
      const { key, coverTile, number } = this.coverEntries[slot.category][slot.index];
      const previous = this.fallbackHits.get(button);
      if (slot.x !== previous?.x) button.style.setProperty('--x', String(slot.x * 250));
      if (slot.z !== previous?.z) button.style.setProperty('--z', String(-slot.z * 33));
      const { height, edge, warm } = this.filePose(slot.column, slot.category, slot.logicalRow, lightScale, extraction);
      button.style.setProperty('--wave', `${-height * (selected ? 1 - lift : 1) * 70}px`);
      button.style.setProperty('--edge-light', edge.toFixed(3));
      button.style.setProperty('--row-light', warm.toFixed(3));
      if (previous?.index !== slot.index || previous.category !== slot.category) {
        name.textContent = `${number} · ${mod.name}`;
        badge.textContent = number;
        outline.style.backgroundPosition = coverBackgroundPosition(coverTile);
        button.dataset.cover = key;
        button.dataset.id = mod.id;
        button.setAttribute('aria-label', `${this.groups[slot.category].name} · ${mod.name}`);
      }
      const showArt = selected && this.readRequest?.id === mod.id;
      if (card.artShown !== showArt || (showArt && card.coverTile !== coverTile)) {
        card.artShown = showArt;
        card.coverTile = coverTile;
        art.classList.toggle('fallback-flat', showArt);
        if (showArt) art.style.backgroundPosition = coverBackgroundPosition(coverTile);
      }
      if (card.selected !== selected) {
        card.selected = selected;
        button.tabIndex = selected ? 0 : -1;
        button.classList.toggle('selected', selected);
      }
      this.fallbackHits.set(button, slot);
    }
  }
}
