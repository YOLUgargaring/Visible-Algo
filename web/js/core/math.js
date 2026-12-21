// 数学公式渲染：原理说明使用标准 TeX 语法，MathJax 负责浏览器排版。
// 只有首次进入包含公式的原理说明时才请求 CDN。加载失败时保留原始 TeX 文本，
// 不阻塞算法页面和演示功能。

const MATHJAX_SRC = "https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-mml-chtml.js";
const pendingRoots = new Set();
let mathJaxPromise = null;
let flushPromise = null;
let mathJaxUnavailable = false;

function markFallback(root) {
  if (!root) return;
  root.classList.add("math-fallback");
  root.dataset.mathPending = "true";
}

function ensureMathJax() {
  if (window.MathJax?.typesetPromise) return Promise.resolve();
  if (mathJaxUnavailable) return Promise.reject(new Error("MathJax unavailable"));
  if (mathJaxPromise) return mathJaxPromise;

  mathJaxPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.async = true;
    script.src = MATHJAX_SRC;
    script.onload = () => {
      const startup = window.MathJax?.startup?.promise;
      Promise.resolve(startup).then(() => {
        if (window.MathJax?.typesetPromise) resolve();
        else reject(new Error("MathJax did not expose typesetPromise"));
      }, reject);
    };
    script.onerror = () => reject(new Error("MathJax CDN request failed"));
    document.head.append(script);
  }).catch((error) => {
    mathJaxUnavailable = true;
    mathJaxPromise = null;
    throw error;
  });
  return mathJaxPromise;
}

function flushMath() {
  if (flushPromise || !pendingRoots.size) return;
  const roots = [...pendingRoots];
  pendingRoots.clear();
  flushPromise = ensureMathJax()
    .then(() => window.MathJax.typesetPromise(roots))
    .then(() => roots.forEach((root) => {
      root.classList.remove("math-fallback");
      delete root.dataset.mathPending;
    }))
    .catch(() => roots.forEach(markFallback))
    .finally(() => {
      flushPromise = null;
      if (pendingRoots.size && !mathJaxUnavailable) flushMath();
    });
}

/** 请求指定节点内的 TeX 公式排版；重复调用不会阻塞页面渲染。 */
export function typesetMath(root) {
  if (!root) return;
  pendingRoots.add(root);
  markFallback(root);
  flushMath();
}
