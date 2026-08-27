// 数学公式渲染：原理说明使用标准 TeX 语法，MathJax 负责浏览器排版。
// CDN 尚未加载或不可用时保留原始公式文本，不阻塞算法页面和演示功能。

const pendingRoots = new Set();
let retryTimer = null;
let retryCount = 0;

function markFallback(root) {
  if (!root) return;
  root.classList.add("math-fallback");
  root.dataset.mathPending = "true";
}

function flushMath() {
  if (!pendingRoots.size || !window.MathJax?.typesetPromise) return;
  const roots = [...pendingRoots];
  pendingRoots.clear();
  Promise.resolve(window.MathJax.typesetPromise(roots)).then(() => {
    roots.forEach((root) => {
      root.classList.remove("math-fallback");
      delete root.dataset.mathPending;
    });
  }).catch(() => roots.forEach(markFallback));
}

function scheduleRetry() {
  if (retryTimer || !pendingRoots.size) return;
  retryTimer = setTimeout(() => {
    retryTimer = null;
    if (window.MathJax?.typesetPromise) {
      retryCount = 0;
      flushMath();
    } else if (retryCount++ < 24) {
      scheduleRetry();
    } else {
      for (const root of pendingRoots) markFallback(root);
      pendingRoots.clear();
    }
  }, 200);
}

/** 请求指定节点内的 TeX 公式排版；重复调用不会阻塞页面渲染。 */
export function typesetMath(root) {
  if (!root) return;
  pendingRoots.add(root);
  if (window.MathJax?.typesetPromise) flushMath();
  else {
    markFallback(root);
    scheduleRetry();
  }
}
