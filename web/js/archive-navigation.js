export const wrap = (value, size) => ((value % size) + size) % size;
const shortest = (from, to, size) => wrap(to - from + Math.floor(size / 2), size) - Math.floor(size / 2);

// 章节占横轴；各章独立保存文件纵轴。无界游标保证首尾跨越仍沿原方向移动。
export class ArchiveNavigation {
  constructor(counts) {
    this.counts = counts;
    this.category = 0;
    this.column = 0;
    this.columnPosition = 0;
    this.cursors = counts.map(() => 0);
    this.depths = counts.map(() => 0);
  }
  select(category, index, fileTravel, columnTravel) {
    this.column += columnTravel ?? shortest(this.category, category, this.counts.length);
    this.cursors[category] += fileTravel ?? shortest(wrap(this.cursors[category], this.counts[category]), index, this.counts[category]);
    this.category = category;
  }
  snap() {
    this.columnPosition = this.column;
    this.depths = [...this.cursors];
  }
  advance(blend) {
    this.columnPosition += (this.column - this.columnPosition) * blend;
    this.depths.forEach((depth, i) => { this.depths[i] += (this.cursors[i] - depth) * blend; });
  }
  slot(col, row) {
    const column = Math.round(this.columnPosition) + col;
    const category = wrap(column, this.counts.length);
    const logicalRow = Math.round(this.depths[category]) + row;
    return { column, category, logicalRow, index: wrap(logicalRow, this.counts[category]),
      x: column - this.columnPosition, z: logicalRow - this.depths[category] };
  }
  get moving() {
    return Math.abs(this.column - this.columnPosition) > .001 || this.depths.some((depth, i) => Math.abs(depth - this.cursors[i]) > .001);
  }
}
