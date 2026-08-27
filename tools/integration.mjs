// 集成测试：对每个板块（含多模式）用其默认输入跑 parse+run，检查是否有运行时错误。
import { MODULES } from "../web/js/registry.js";
import { runWithContract, validateModuleDefinition } from "../web/js/core/contract.js";

function defaultRaw(inputs) {
  const raw = {};
  for (const f of inputs) raw[f.id] = f.value ?? (f.type === "number" ? 0 : "");
  return raw;
}

let fail = 0, total = 0;
function testOne(id, cfg, raw) {
  total++;
  try {
    validateModuleDefinition(cfg);
    const p = cfg.parse(raw);
    if (!p.ok) { console.log(`✘ ${id}: parse 拒绝默认输入 → ${p.error}`); fail++; return; }
    const steps = runWithContract(cfg, p.value);
    console.log(`✔ ${id} (${steps.length} 步，输出契约通过)`);
  } catch (e) {
    console.log(`✘ ${id}: 运行时错误 → ${e.message}`);
    fail++;
  }
}

for (const mod of MODULES) {
  if (Array.isArray(mod.modes)) {
    for (const mode of mod.modes) testOne(`${mod.id}·${mode.id}`, mode, defaultRaw(mode.inputs));
  } else {
    testOne(mod.id, mod, defaultRaw(mod.inputs));
  }
}

console.log(`\n共 ${total} 个配置，失败 ${fail} 个`);
process.exit(fail ? 1 : 0);
