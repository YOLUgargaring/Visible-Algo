// 极简 C++ 语法高亮：正则分词，输出带 class 的 span，避免外部依赖、可离线使用。

const KEYWORDS = new Set([
  "alignas", "alignof", "and", "and_eq", "asm", "auto", "bitand", "bitor",
  "bool", "break", "case", "catch", "char", "char8_t", "char16_t", "char32_t",
  "class", "compl", "concept", "const", "consteval", "constexpr", "constinit",
  "const_cast", "continue", "co_await", "co_return", "co_yield", "decltype",
  "default", "delete", "do", "double", "dynamic_cast", "else", "enum", "explicit",
  "export", "extern", "false", "float", "for", "friend", "goto", "if", "inline",
  "int", "long", "mutable", "namespace", "new", "noexcept", "not", "not_eq",
  "nullptr", "operator", "or", "or_eq", "private", "protected", "public",
  "register", "reinterpret_cast", "requires", "return", "short", "signed",
  "sizeof", "static", "static_assert", "static_cast", "struct", "switch",
  "template", "this", "thread_local", "throw", "true", "try", "typedef", "typeid",
  "typename", "union", "unsigned", "using", "virtual", "void", "volatile",
  "wchar_t", "while", "xor", "xor_eq",
]);

const TYPES = new Set([
  "size_t", "int8_t", "int16_t", "int32_t", "int64_t", "uint8_t", "uint16_t",
  "uint32_t", "uint64_t", "uintptr_t", "intptr_t", "string", "vector", "map",
  "set", "unordered_map", "unordered_set", "pair", "array", "stack", "queue",
  "deque", "priority_queue", "list", "tuple", "optional", "function", "bitset",
]);

function esc(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** 将一段 C++ 源码高亮为 HTML */
export function highlightCpp(src) {
  // 组合正则：按优先级依次匹配 注释/字符串/字符/预处理/数字/标识符
  const re = /(\/\*[\s\S]*?\*\/|\/\/[^\n]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(^|\n)(\s*#\s*[^\n]*)|(\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?[uUlLfF]*\b)|([A-Za-z_]\w*)/g;
  let out = "";
  let last = 0;
  let m;
  while ((m = re.exec(src)) !== null) {
    out += esc(src.slice(last, m.index));
    last = m.index + m[0].length;
    if (m[1]) { // 注释
      out += `<span class="tok-com">${esc(m[1])}</span>`;
    } else if (m[2]) { // 字符串/字符
      out += `<span class="tok-str">${esc(m[2])}</span>`;
    } else if (m[3] !== undefined && m[4]) { // 预处理指令（含前导换行）
      out += esc(m[3]) + `<span class="tok-pre">${esc(m[4])}</span>`;
    } else if (m[5]) { // 数字
      out += `<span class="tok-num">${esc(m[5])}</span>`;
    } else if (m[6]) { // 标识符
      const w = m[6];
      if (KEYWORDS.has(w)) out += `<span class="tok-kw">${w}</span>`;
      else if (TYPES.has(w)) out += `<span class="tok-type">${w}</span>`;
      else out += esc(w);
    }
  }
  out += esc(src.slice(last));
  return out;
}
