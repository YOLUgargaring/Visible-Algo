// C++ 代码查看器：弹出模态框，展示对应 .cpp 源码（高亮）。

import { highlightCpp } from "./highlight.js";

export class CodeViewer {
  constructor() {
    this.modal = document.getElementById("code-modal");
    this.title = document.getElementById("code-title");
    this.code = document.getElementById("code-code");
    this._bind();
  }

  _bind() {
    this.modal.addEventListener("click", (e) => {
      if (e.target.closest("[data-close]")) this.close();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") this.close();
    });
  }

  open(title, codeText) {
    this.title.textContent = title;
    this.code.innerHTML = highlightCpp(codeText || "// 未找到对应源码");
    this.modal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  close() {
    this.modal.classList.add("hidden");
    document.body.style.overflow = "";
  }
}
