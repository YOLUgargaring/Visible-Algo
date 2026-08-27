// 输入系统：由「字段 schema」驱动生成表单，自动校验并给出格式/界限说明。
// schema 字段：{ type, id, label, value, hint?, min?, max?, step?, options?, placeholder?, rows? }
//   type ∈ number | text | textarea | select | checkbox

export function buildForm(schema, { onRandom = null } = {}) {
  const wrap = document.createElement("div");
  wrap.className = "form-grid";

  const readers = {};   // id -> () => value
  const setters = {};   // id -> (value) => void（供随机示例回填）

  for (const f of schema) {
    const field = document.createElement("div");
    field.className = "field";

    const label = document.createElement("label");
    label.htmlFor = `f-${f.id}`;
    label.textContent = f.label;
    field.appendChild(label);

    let input;
    if (f.type === "textarea") {
      input = document.createElement("textarea");
      input.rows = f.rows || 5;
      input.placeholder = f.placeholder || "";
      input.value = f.value ?? "";
      readers[f.id] = () => input.value;
      setters[f.id] = (v) => { input.value = v; };
    } else if (f.type === "select") {
      input = document.createElement("select");
      for (const o of f.options || []) {
        const opt = document.createElement("option");
        opt.value = o.value;
        opt.textContent = o.label;
        if (o.value === f.value) opt.selected = true;
        input.appendChild(opt);
      }
      readers[f.id] = () => input.value;
      setters[f.id] = (v) => { input.value = v; };
    } else if (f.type === "checkbox") {
      input = document.createElement("input");
      input.type = "checkbox";
      input.checked = !!f.value;
      readers[f.id] = () => input.checked;
      setters[f.id] = (v) => { input.checked = !!v; };
    } else {
      input = document.createElement("input");
      input.type = f.type === "number" ? "number" : "text";
      if (f.type === "number") {
        if (f.min != null) input.min = f.min;
        if (f.max != null) input.max = f.max;
        if (f.step != null) input.step = f.step;
      }
      input.value = f.value ?? "";
      input.placeholder = f.placeholder || "";
      readers[f.id] = () => input.value;
      setters[f.id] = (v) => { input.value = v; };
    }
    input.id = `f-${f.id}`;
    field.appendChild(input);

    if (f.hint) {
      const hint = document.createElement("div");
      hint.className = "hint";
      hint.textContent = f.hint;
      field.appendChild(hint);
    }
    wrap.appendChild(field);
  }

  return {
    element: wrap,
    collect() {
      const out = {};
      for (const f of schema) {
        let v = readers[f.id]();
        if (f.type === "number") v = v === "" ? null : Number(v);
        out[f.id] = v;
      }
      return out;
    },
    set(fieldId, value) { setters[fieldId]?.(value); },
  };
}

/** 由 schema 自动生成「输入格式与界限」说明 HTML */
export function boundsHTML(schema, extra = "") {
  const parts = [];
  for (const f of schema) {
    let s = `<b>${f.label}</b>：`;
    if (f.type === "number") {
      const lo = f.min != null ? f.min : "-∞";
      const hi = f.max != null ? f.max : "+∞";
      s += `${lo} ≤ ${f.id} ≤ ${hi}`;
    } else if (f.type === "select") {
      s += (f.options || []).map((o) => o.label).join(" / ");
    } else if (f.type === "checkbox") {
      s += "勾选或留空";
    } else {
      s += f.hint || "文本输入";
    }
    parts.push(s);
  }
  if (extra) parts.push(extra);
  return parts.map((p) => `<div>${p}</div>`).join("");
}
