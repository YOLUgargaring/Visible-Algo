// 动画播放器：统一管理「快照序列」的播放/暂停/单步/调速/进度。
// 每个算法模块把运行过程压成一组快照（steps），播放器按需回放。

export class Player {
  /**
   * @param {(snapshot:any)=>void} render 渲染函数（由调用方绑定到具体模块）
   */
  constructor(render) {
    this.render = render;
    this.steps = [];
    this.i = 0;
    this.playing = false;
    this.timer = null;
    this.speed = 900; // 毫秒/步
    this.onchange = null; // ({index,total,note,done}) => void
  }

  load(steps) {
    this.pause();
    this.steps = steps;
    this.i = 0;
  }

  get total() { return this.steps.length; }
  get current() { return this.steps[this.i]; }

  seek(i) {
    if (!this.steps.length) return;
    this.i = Math.max(0, Math.min(this.total - 1, i));
    this._render();
  }
  next() { if (this.i < this.total - 1) { this.i++; this._render(); } }
  prev() { if (this.i > 0) { this.i--; this._render(); } }

  play() {
    if (this.playing || this.total < 2) return;
    if (this.i === this.total - 1) this.seek(0); // 完成后再次播放，从首帧重播
    this.playing = true;
    this._startTimer();
    this._notify();
  }

  _startTimer() {
    this._stopTimer();
    this.timer = setInterval(() => {
      if (this.i >= this.total - 1) { this.pause(); return; }
      this.next();
      if (this.i >= this.total - 1) this.pause();
    }, this.speed);
  }
  pause() {
    const wasPlaying = this.playing;
    this.playing = false;
    this._stopTimer();
    if (wasPlaying) this._notify();
  }

  setSpeed(ms) {
    const value = Number(ms);
    if (Number.isFinite(value)) this.speed = Math.max(80, value);
    if (this.playing) this._startTimer(); // 保持播放状态并用新速度重设定时器
  }

  _stopTimer() { if (this.timer) { clearInterval(this.timer); this.timer = null; } }

  _render() {
    if (this.render) this.render(this.current);
    this._notify();
  }

  _notify() {
    if (this.onchange) {
      this.onchange({
        index: this.i,
        total: this.total,
        note: this.current?.note ?? "",
        done: this.current?.done ?? false,
      });
    }
  }
}
